import earcut from 'earcut';
import * as topojson from 'topojson-client';

export interface TopoJsonCountryInput {
  type: 'Topology';
  transform?: {
    scale: [number, number];
    translate: [number, number];
  };
  arcs: number[][][];
  objects: {
    countries: {
      type: 'GeometryCollection';
      geometries: Array<{
        type: string;
        id?: string;
        properties?: { name?: string };
        arcs?: unknown;
      }>;
    };
  };
}

export interface CountryMeshData {
  id: string;
  rawName: string;
  positions: Float32Array;
  normals: Float32Array;
  uvs: Float32Array;
  indices: Uint32Array;
  borderPositions: Float32Array;
  centroidLon: number;
  centroidLat: number;
  mainBounds: {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
  };
}

export interface SphereCountryMeshData {
  id: string;
  positions: Float32Array;
  normals: Float32Array;
  indices: Uint32Array;
  borderPositions: Float32Array;
}

export const MAP_HALF_W = 24.0;
export const MAP_HALF_H = 12.2;
export const LAND_TOP_Y = 0.012;
export const PROVINCE_BORDER_Y = 0.017;
export const BORDER_Y = 0.022;

// Official Robinson projection coefficients (5-degree intervals from 0 to 90 deg)
const ROB_PLEN = [
  1.0, 0.9986, 0.9954, 0.99, 0.9822, 0.973, 0.96, 0.9427, 0.9216, 0.8962,
  0.8679, 0.835, 0.7986, 0.7597, 0.7186, 0.6732, 0.6213, 0.5722, 0.5322,
];
const ROB_PDFE = [
  0.0, 0.062, 0.124, 0.186, 0.248, 0.31, 0.372, 0.434, 0.4958, 0.5571,
  0.6176, 0.6769, 0.7346, 0.7903, 0.8435, 0.8936, 0.9394, 0.9761, 1.0,
];

export function robinsonToMapXZ(
  lonDeg: number,
  latDeg: number,
): [number, number] {
  const clampedLon = Math.max(-180, Math.min(180, lonDeg));
  const clampedLat = Math.max(-85, Math.min(85, latDeg));
  const absLat = Math.abs(clampedLat);
  const idx = Math.min(17, Math.floor(absLat / 5));
  const t = (absLat - idx * 5) / 5;

  const plen = ROB_PLEN[idx] + (ROB_PLEN[idx + 1] - ROB_PLEN[idx]) * t;
  const pdfe = ROB_PDFE[idx] + (ROB_PDFE[idx + 1] - ROB_PDFE[idx]) * t;

  const x = (clampedLon / 180) * plen * MAP_HALF_W;
  const z = (clampedLat >= 0 ? -1 : 1) * pdfe * MAP_HALF_H;
  return [x, z];
}

export function mapXZToApproxLonLat(x: number, z: number): [number, number] {
  const targetPdfe = Math.min(1, Math.abs(z) / MAP_HALF_H);
  let idx = 0;
  for (let i = 0; i < ROB_PDFE.length - 1; i++) {
    if (targetPdfe >= ROB_PDFE[i] && targetPdfe <= ROB_PDFE[i + 1]) {
      idx = i;
      break;
    }
  }
  const span = ROB_PDFE[idx + 1] - ROB_PDFE[idx] || 1e-6;
  const t = (targetPdfe - ROB_PDFE[idx]) / span;
  const absLat = (idx + t) * 5;
  const lat = (z <= 0 ? 1 : -1) * absLat;
  const plen = ROB_PLEN[idx] + (ROB_PLEN[idx + 1] - ROB_PLEN[idx]) * t;
  const lon = Math.max(-180, Math.min(180, (x / (plen * MAP_HALF_W || 1)) * 180));
  return [lon, lat];
}

export function robinsonOutlinePoints(segmentsPerEdge = 36): Array<[number, number]> {
  const pts: Array<[number, number]> = [];
  for (let i = 0; i <= segmentsPerEdge; i++) {
    const lon = -180 + (360 * i) / segmentsPerEdge;
    pts.push(robinsonToMapXZ(lon, 85));
  }
  for (let i = 1; i <= segmentsPerEdge; i++) {
    const lat = 85 - (145 * i) / segmentsPerEdge;
    pts.push(robinsonToMapXZ(180, lat));
  }
  for (let i = 1; i <= segmentsPerEdge; i++) {
    const lon = 180 - (360 * i) / segmentsPerEdge;
    pts.push(robinsonToMapXZ(lon, -60));
  }
  for (let i = 1; i <= segmentsPerEdge; i++) {
    const lat = -60 + (145 * i) / segmentsPerEdge;
    pts.push(robinsonToMapXZ(-180, lat));
  }
  return pts;
}

export function latLonToVec3(
  lonDeg: number,
  latDeg: number,
  radius: number,
): [number, number, number] {
  const lat = (latDeg * Math.PI) / 180;
  const lon = (lonDeg * Math.PI) / 180;
  const cosLat = Math.cos(lat);
  return [
    radius * cosLat * Math.cos(lon),
    radius * Math.sin(lat),
    -radius * cosLat * Math.sin(lon),
  ];
}

export function simplifyTopologyArcs(
  topology: TopoJsonCountryInput,
  minStepQuantized = 22,
): TopoJsonCountryInput {
  const minSq = minStepQuantized * minStepQuantized;
  const simplifiedArcs = topology.arcs.map((arc) => {
    if (arc.length <= 4) return arc;
    const absPts: Array<[number, number]> = [];
    let cx = 0;
    let cy = 0;
    for (let i = 0; i < arc.length; i++) {
      cx += arc[i][0];
      cy += arc[i][1];
      absPts.push([cx, cy]);
    }

    const kept: Array<[number, number]> = [absPts[0]];
    let lastKept = absPts[0];
    for (let i = 1; i < absPts.length - 1; i++) {
      const dx = absPts[i][0] - lastKept[0];
      const dy = absPts[i][1] - lastKept[1];
      if (dx * dx + dy * dy >= minSq) {
        kept.push(absPts[i]);
        lastKept = absPts[i];
      }
    }
    kept.push(absPts[absPts.length - 1]);

    const reEncoded: number[][] = [kept[0]];
    for (let i = 1; i < kept.length; i++) {
      reEncoded.push([
        kept[i][0] - kept[i - 1][0],
        kept[i][1] - kept[i - 1][1],
      ]);
    }
    return reEncoded;
  });

  return {
    ...topology,
    arcs: simplifiedArcs,
  };
}

export function unwrapRing(ring: number[][]): Array<[number, number]> {
  if (ring.length === 0) return [];
  const out: Array<[number, number]> = [[ring[0][0], ring[0][1]]];
  for (let i = 1; i < ring.length; i++) {
    let lon = ring[i][0];
    const lat = ring[i][1];
    const prevLon = out[i - 1][0];
    while (lon - prevLon > 180) lon -= 360;
    while (lon - prevLon < -180) lon += 360;
    out.push([lon, lat]);
  }
  return out;
}

function clipPolygonLonRange(
  ring: Array<[number, number]>,
  minLon: number,
  maxLon: number,
  minLat = -60,
): Array<[number, number]> {
  type EdgeFn = (p: [number, number]) => boolean;
  type IntersectFn = (a: [number, number], b: [number, number]) => [number, number];

  const clipEdge = (
    pts: Array<[number, number]>,
    inside: EdgeFn,
    intersect: IntersectFn,
  ): Array<[number, number]> => {
    if (pts.length === 0) return [];
    const out: Array<[number, number]> = [];
    let prev = pts[pts.length - 1];
    let prevIn = inside(prev);
    for (const curr of pts) {
      const currIn = inside(curr);
      if (currIn) {
        if (!prevIn) out.push(intersect(prev, curr));
        out.push(curr);
      } else if (prevIn) {
        out.push(intersect(prev, curr));
      }
      prev = curr;
      prevIn = currIn;
    }
    return out;
  };

  let res = clipEdge(
    ring,
    (p) => p[0] >= minLon,
    (a, b) => {
      const t = (minLon - a[0]) / (b[0] - a[0] || 1e-9);
      return [minLon, a[1] + (b[1] - a[1]) * t];
    },
  );
  res = clipEdge(
    res,
    (p) => p[0] <= maxLon,
    (a, b) => {
      const t = (maxLon - a[0]) / (b[0] - a[0] || 1e-9);
      return [maxLon, a[1] + (b[1] - a[1]) * t];
    },
  );
  res = clipEdge(
    res,
    (p) => p[1] >= minLat,
    (a, b) => {
      const t = (minLat - a[1]) / (b[1] - a[1] || 1e-9);
      return [a[0] + (b[0] - a[0]) * t, minLat];
    },
  );
  return res;
}

function splitAndClipAtAntimeridian(
  rawOuter: number[][],
): Array<Array<[number, number]>> {
  const unwrapped = unwrapRing(rawOuter);
  if (unwrapped.length >= 4) {
    const f = unwrapped[0];
    const l = unwrapped[unwrapped.length - 1];
    if (Math.hypot(f[0] - l[0], f[1] - l[1]) < 1e-6) unwrapped.pop();
  }
  if (unwrapped.length < 3) return [];

  let minX = Infinity;
  let maxX = -Infinity;
  for (const p of unwrapped) {
    if (p[0] < minX) minX = p[0];
    if (p[0] > maxX) maxX = p[0];
  }

  const pieces: Array<Array<[number, number]>> = [];
  for (const shift of [-360, 0, 360]) {
    if (maxX + shift < -180 || minX + shift > 180) continue;
    const shifted = unwrapped.map((p): [number, number] => [p[0] + shift, p[1]]);
    const clipped = clipPolygonLonRange(shifted, -180, 180, -60);
    if (clipped.length >= 3) {
      pieces.push(clipped);
    }
  }
  return pieces;
}

function ringSignedArea(ring: Array<[number, number]>): number {
  let area = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    area += (ring[j][0] + ring[i][0]) * (ring[j][1] - ring[i][1]);
  }
  return Math.abs(area * 0.5);
}

function ringCentroid(ring: Array<[number, number]>): [number, number] {
  if (ring.length === 0) return [0, 0];
  let sumLon = 0;
  let sumLat = 0;
  for (let i = 0; i < ring.length; i++) {
    sumLon += ring[i][0];
    sumLat += ring[i][1];
  }
  let lon = sumLon / ring.length;
  while (lon > 180) lon -= 360;
  while (lon < -180) lon += 360;
  return [lon, sumLat / ring.length];
}

export function resolveFeatureId(
  rawId: string | undefined,
  rawName: string | undefined,
): string {
  const name = (rawName || 'Unknown').trim();
  if (rawId === '036' && name.includes('Ashmore')) {
    return '036';
  }
  if (rawId && rawId.trim().length > 0) {
    return rawId.trim();
  }
  return name;
}


export function buildAllCountryMeshes(
  topology: TopoJsonCountryInput,
  landTopY = LAND_TOP_Y,
  borderY = BORDER_Y,
): CountryMeshData[] {
  const simplified = simplifyTopologyArcs(topology, 16);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const geo = topojson.feature(simplified as any, simplified.objects.countries as any) as unknown as {
    features: Array<{
      id?: string;
      properties?: { name?: string };
      geometry: {
        type: 'Polygon' | 'MultiPolygon';
        coordinates: number[][][] | number[][][][];
      } | null;
    }>;
  };

  interface PatchRecord {
    startVert: number;
    vertCount: number;
    centroidXZ: [number, number];
    area: number;
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
  }

  interface CountryAccum {
    id: string;
    rawName: string;
    pos: number[];
    norm: number[];
    idx: number[];
    border: number[];
    patches: PatchRecord[];
    largestArea: number;
    centroidLon: number;
    centroidLat: number;
  }

  const byCountry = new Map<string, CountryAccum>();

  for (const ft of geo.features) {
    if (!ft.geometry) continue;
    const rawName = ft.properties?.name || ft.id || 'Unknown';
    const id = resolveFeatureId(ft.id, rawName);

    // Match reference map: omit Antarctica (010) and tiny sub-antarctic territories below -60
    if (id === '010' || id === '260' || id === '334' || id === '239') continue;

    let accum = byCountry.get(id);
    if (!accum) {
      accum = {
        id,
        rawName,
        pos: [],
        norm: [],
        idx: [],
        border: [],
        patches: [],
        largestArea: -1,
        centroidLon: 0,
        centroidLat: 0,
      };
      byCountry.set(id, accum);
    }

    const polygons: number[][][][] =
      ft.geometry.type === 'Polygon'
        ? [ft.geometry.coordinates as number[][][]]
        : (ft.geometry.coordinates as number[][][][]);

    for (const poly of polygons) {
      if (!poly || poly.length === 0 || poly[0].length < 3) continue;

      const clippedOuters = splitAndClipAtAntimeridian(poly[0]);
      if (clippedOuters.length === 0) continue;

      const holes: Array<Array<[number, number]>> = [];
      if (clippedOuters.length === 1 && poly.length > 1) {
        for (let r = 1; r < poly.length; r++) {
          const hPieces = splitAndClipAtAntimeridian(poly[r]);
          for (const hp of hPieces) holes.push(hp);
        }
      }

      for (let oIdx = 0; oIdx < clippedOuters.length; oIdx++) {
        const outer = clippedOuters[oIdx];
        const area = ringSignedArea(outer);
        if (area > accum.largestArea) {
          accum.largestArea = area;
          const [cLon, cLat] = ringCentroid(outer);
          accum.centroidLon = cLon;
          accum.centroidLat = cLat;
        }

        const rings = oIdx === 0 ? [outer, ...holes] : [outer];
        const projectedRings: Array<Array<[number, number]>> = rings.map((ring) =>
          ring.map(([lon, lat]) => robinsonToMapXZ(lon, lat)),
        );

        for (const projRing of projectedRings) {
          for (let i = 0; i < projRing.length; i++) {
            const a = projRing[i];
            const b = projRing[(i + 1) % projRing.length];
            accum.border.push(a[0], borderY, a[1], b[0], borderY, b[1]);
          }
        }

        const flatCoords: number[] = [];
        const holeIndices: number[] = [];
        const allPtsXZ: Array<[number, number]> = [];

        for (let r = 0; r < projectedRings.length; r++) {
          if (r > 0) holeIndices.push(allPtsXZ.length);
          for (const pt of projectedRings[r]) {
            allPtsXZ.push(pt);
            flatCoords.push(pt[0], pt[1]);
          }
        }

        const tris = earcut(
          flatCoords,
          holeIndices.length > 0 ? holeIndices : undefined,
          2,
        );
        if (tris.length === 0) continue;

        const baseTop = accum.pos.length / 3;
        let pMinX = Infinity;
        let pMaxX = -Infinity;
        let pMinZ = Infinity;
        let pMaxZ = -Infinity;
        for (const [px, pz] of allPtsXZ) {
          accum.pos.push(px, landTopY, pz);
          accum.norm.push(0, 1, 0);
          if (px < pMinX) pMinX = px;
          if (px > pMaxX) pMaxX = px;
          if (pz < pMinZ) pMinZ = pz;
          if (pz > pMaxZ) pMaxZ = pz;
        }

        const [oLon, oLat] = ringCentroid(outer);
        accum.patches.push({
          startVert: baseTop,
          vertCount: allPtsXZ.length,
          centroidXZ: robinsonToMapXZ(oLon, oLat),
          area,
          minX: pMinX,
          maxX: pMaxX,
          minZ: pMinZ,
          maxZ: pMaxZ,
        });

        for (let i = 0; i < tris.length; i += 3) {
          const a = baseTop + tris[i];
          const b = baseTop + tris[i + 1];
          const c = baseTop + tris[i + 2];

          const ax = accum.pos[a * 3], az = accum.pos[a * 3 + 2];
          const bx = accum.pos[b * 3], bz = accum.pos[b * 3 + 2];
          const cx = accum.pos[c * 3], cz = accum.pos[c * 3 + 2];
          const crossY = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
          if (crossY >= 0) {
            accum.idx.push(a, b, c);
          } else {
            accum.idx.push(a, c, b);
          }
        }
      }
    }
  }

  const results: CountryMeshData[] = [];
  for (const accum of byCountry.values()) {
    if (accum.idx.length === 0 || accum.patches.length === 0) continue;

    let mainPatch = accum.patches[0];
    for (const p of accum.patches) {
      if (p.area > mainPatch.area) mainPatch = p;
    }

    const [mainCx, mainCz] = mainPatch.centroidXZ;
    const threshX = Math.max(3.2, (mainPatch.maxX - mainPatch.minX) * 0.72);
    const threshZ = Math.max(2.6, (mainPatch.maxZ - mainPatch.minZ) * 0.72);

    const mainBounds = {
      minX: mainPatch.minX,
      maxX: mainPatch.maxX,
      minZ: mainPatch.minZ,
      maxZ: mainPatch.maxZ,
    };

    for (const p of accum.patches) {
      if (
        Math.abs(p.centroidXZ[0] - mainCx) <= threshX &&
        Math.abs(p.centroidXZ[1] - mainCz) <= threshZ
      ) {
        if (p.minX < mainBounds.minX) mainBounds.minX = p.minX;
        if (p.maxX > mainBounds.maxX) mainBounds.maxX = p.maxX;
        if (p.minZ < mainBounds.minZ) mainBounds.minZ = p.minZ;
        if (p.maxZ > mainBounds.maxZ) mainBounds.maxZ = p.maxZ;
      }
    }

    const uvs = new Float32Array((accum.pos.length / 3) * 2);
    for (const p of accum.patches) {
      const isNearMain =
        Math.abs(p.centroidXZ[0] - mainCx) <= threshX &&
        Math.abs(p.centroidXZ[1] - mainCz) <= threshZ;
      const box = isNearMain ? mainBounds : p;
      const spanX = box.maxX - box.minX || 1e-4;
      const spanZ = box.maxZ - box.minZ || 1e-4;

      for (let v = 0; v < p.vertCount; v++) {
        const vi = p.startVert + v;
        const px = accum.pos[vi * 3];
        const pz = accum.pos[vi * 3 + 2];
        const u = Math.max(0, Math.min(1, (px - box.minX) / spanX));
        const vv = Math.max(0, Math.min(1, 1 - (pz - box.minZ) / spanZ));
        uvs[vi * 2] = u;
        uvs[vi * 2 + 1] = vv;
      }
    }

    results.push({
      id: accum.id,
      rawName: accum.rawName,
      positions: new Float32Array(accum.pos),
      normals: new Float32Array(accum.norm),
      uvs,
      indices: new Uint32Array(accum.idx),
      borderPositions: new Float32Array(accum.border),
      centroidLon: accum.centroidLon,
      centroidLat: accum.centroidLat,
      mainBounds,
    });
  }

  return results;
}

/**
 * Builds spherical 3D globe country meshes for the rotating Title Screen globe.
 */
export function buildSphereCountryMeshes(
  topology: TopoJsonCountryInput,
  radius = 5.02,
  borderRadius = 5.032,
): SphereCountryMeshData[] {
  const simplified = simplifyTopologyArcs(topology, 32);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const geo = topojson.feature(simplified as any, simplified.objects.countries as any) as unknown as {
    features: Array<{
      id?: string;
      properties?: { name?: string };
      geometry: {
        type: 'Polygon' | 'MultiPolygon';
        coordinates: number[][][] | number[][][][];
      } | null;
    }>;
  };

  interface SphereAccum {
    id: string;
    pos: number[];
    norm: number[];
    idx: number[];
    border: number[];
  }

  const byCountry = new Map<string, SphereAccum>();

  for (const ft of geo.features) {
    if (!ft.geometry) continue;
    const rawName = ft.properties?.name || ft.id || 'Unknown';
    const id = resolveFeatureId(ft.id, rawName);
    if (id === '010' || id === '260' || id === '334' || id === '239') continue;

    let accum = byCountry.get(id);
    if (!accum) {
      accum = { id, pos: [], norm: [], idx: [], border: [] };
      byCountry.set(id, accum);
    }

    const polygons: number[][][][] =
      ft.geometry.type === 'Polygon'
        ? [ft.geometry.coordinates as number[][][]]
        : (ft.geometry.coordinates as number[][][][]);

    for (const poly of polygons) {
      if (!poly || poly.length === 0 || poly[0].length < 3) continue;
      const outer = unwrapRing(poly[0]);
      if (outer.length >= 4) {
        const f = outer[0], l = outer[outer.length - 1];
        if (Math.hypot(f[0] - l[0], f[1] - l[1]) < 1e-6) outer.pop();
      }
      if (outer.length < 3) continue;

      const flatCoords: number[] = [];
      const pts: Array<[number, number]> = [];
      for (const p of outer) {
        pts.push(p);
        flatCoords.push(p[0], p[1]);
      }

      for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % pts.length];
        const [ax, ay, az] = latLonToVec3(a[0], a[1], borderRadius);
        const [bx, by, bz] = latLonToVec3(b[0], b[1], borderRadius);
        accum.border.push(ax, ay, az, bx, by, bz);
      }

      const tris = earcut(flatCoords, undefined, 2);
      if (tris.length === 0) continue;

      const base = accum.pos.length / 3;
      const vertLonLat: Array<[number, number]> = [];
      for (const [lon, lat] of pts) {
        const [vx, vy, vz] = latLonToVec3(lon, lat, radius);
        const inv = 1 / radius;
        accum.pos.push(vx, vy, vz);
        accum.norm.push(vx * inv, vy * inv, vz * inv);
        vertLonLat.push([lon, lat]);
      }

      // Subdivide large triangles slightly so chords stay above ocean sphere
      const addSubTri = (iA: number, iB: number, iC: number, depth: number) => {
        const [lonA, latA] = vertLonLat[iA];
        const [lonB, latB] = vertLonLat[iB];
        const [lonC, latC] = vertLonLat[iC];
        const maxSpan = Math.max(
          Math.hypot(lonA - lonB, latA - latB),
          Math.hypot(lonB - lonC, latB - latC),
          Math.hypot(lonC - lonA, latC - latA),
        );
        if (depth >= 2 || maxSpan < 7.5) {
          const gA = base + iA, gB = base + iB, gC = base + iC;
          const ax = accum!.pos[gA * 3], ay = accum!.pos[gA * 3 + 1], az = accum!.pos[gA * 3 + 2];
          const bx = accum!.pos[gB * 3], by = accum!.pos[gB * 3 + 1], bz = accum!.pos[gB * 3 + 2];
          const cx = accum!.pos[gC * 3], cy = accum!.pos[gC * 3 + 1], cz = accum!.pos[gC * 3 + 2];
          const ux = bx - ax, uy = by - ay, uz = bz - az;
          const vx = cx - ax, vy = cy - ay, vz = cz - az;
          const nx = uy * vz - uz * vy;
          const ny = uz * vx - ux * vz;
          const nz = ux * vy - uy * vx;
          if (nx * ax + ny * ay + nz * az >= 0) {
            accum!.idx.push(gA, gB, gC);
          } else {
            accum!.idx.push(gA, gC, gB);
          }
          return;
        }
        const addMid = (m1: number, m2: number) => {
          const [l1, t1] = vertLonLat[m1];
          const [l2, t2] = vertLonLat[m2];
          const mlon = (l1 + l2) * 0.5;
          const mlat = (t1 + t2) * 0.5;
          const [px, py, pz] = latLonToVec3(mlon, mlat, radius);
          const idx = vertLonLat.length;
          vertLonLat.push([mlon, mlat]);
          accum!.pos.push(px, py, pz);
          accum!.norm.push(px / radius, py / radius, pz / radius);
          return idx;
        };
        const mAB = addMid(iA, iB);
        const mBC = addMid(iB, iC);
        const mCA = addMid(iC, iA);
        addSubTri(iA, mAB, mCA, depth + 1);
        addSubTri(mAB, iB, mBC, depth + 1);
        addSubTri(mCA, mBC, iC, depth + 1);
        addSubTri(mAB, mBC, mCA, depth + 1);
      };

      for (let i = 0; i < tris.length; i += 3) {
        addSubTri(tris[i], tris[i + 1], tris[i + 2], 0);
      }
    }
  }

  const out: SphereCountryMeshData[] = [];
  for (const accum of byCountry.values()) {
    if (accum.idx.length === 0) continue;
    out.push({
      id: accum.id,
      positions: new Float32Array(accum.pos),
      normals: new Float32Array(accum.norm),
      indices: new Uint32Array(accum.idx),
      borderPositions: new Float32Array(accum.border),
    });
  }
  return out;
}
