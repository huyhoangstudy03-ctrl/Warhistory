import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { MapControls } from 'three/addons/controls/MapControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import * as FlagSvgs from 'country-flag-icons/string/3x2';
import world50m from 'world-atlas/countries-50m.json';
import { WORLD_CITIES } from '../data/cities';
import { getCountryBaseData } from '../data/countryMetadata';
import {
  canCountryExtractOil,
  getCountryDeposits,
  getCountryPowerLocations,
  RESOURCE_DEFS,
  RESOURCE_TYPES,
} from '../data/countryResources';
import { IDEOLOGY_DEFS } from '../data/techAndMilitary';
import {
  BORDER_Y,
  buildAllCountryMeshes,
  buildSphereCountryMeshes,
  CountryMeshData,
  LAND_TOP_Y,
  MAP_HALF_W,
  PROVINCE_BORDER_Y,
  robinsonToMapXZ,
  TopoJsonCountryInput,
} from '../game/geoTriangulator';
import {
  CountryRuntimeState,
  GameScreenState,
  MapMode,
  OccupiedProvince,
  PromotedCity,
  ProvinceInfo,
  ResourceType,
  SimSpeed,
  TransportType,
} from '../types/game';

const FLAG_SVG_MAP = FlagSvgs as unknown as Record<string, string>;

export interface CityPin {
  id: string;
  countryId: string;
  name: string;
  isCapital: boolean;
  isPromoted?: boolean;
  x: number;
  y: number;
}

export interface ProvincePin {
  id: string;
  iso2: string;
  name: string;
  x: number;
  y: number;
  isSelected?: boolean;
}

export interface CountryPin {
  id: string;
  iso2: string;
  nameVi: string;
  x: number;
  y: number;
  isPlayer: boolean;
  isSelected: boolean;
  conqueredByIso2?: string;
  conqueredByNameVi?: string;
}

export interface ResourceMapPin {
  id: string;
  label: string;
  sublabel?: string;
  kind: ResourceType | 'hydro' | 'thermal';
  x: number;
  y: number;
  activeExtraction: boolean;
}

export interface WorldMovementInput {
  id: string;
  kind: 'military' | 'aid';
  transportType: TransportType;
  fromCountryId: string;
  fromName: string;
  fromLon: number;
  fromLat: number;
  toCountryId: string;
  toName: string;
  toLon: number;
  toLat: number;
  remainingSeconds: number;
  totalTravelSeconds: number;
  detailLabel: string;
  isPlayerInvolved?: boolean;
}

export interface MovementPin {
  id: string;
  kind: 'military' | 'aid';
  transportType: TransportType;
  fromName: string;
  toName: string;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  curX: number;
  curY: number;
  angleDeg: number;
  remainingSeconds: number;
  totalTravelSeconds: number;
  detailLabel: string;
  isPlayerInvolved?: boolean;
}

export interface WorldGlobeHandle {
  zoomIn: () => void;
  zoomOut: () => void;
  resetView: () => void;
  focusCountry: (lon: number, lat: number, targetDistance?: number) => void;
}

interface WorldGlobeCanvasProps {
  screenState: GameScreenState;
  mapMode: MapMode;
  isNight: boolean;
  showCities: boolean;
  playerCountryId: string;
  selectedCountryId: string | null;
  hoveredCountryId: string | null;
  countriesState: Record<string, CountryRuntimeState>;
  occupiedProvinces?: OccupiedProvince[];
  promotedCities?: PromotedCity[];
  activeMovements?: WorldMovementInput[];
  simSpeed?: SimSpeed;
  invasionMode?: boolean;
  selectedProvinceId?: string | null;
  onMeshesReady: (
    seeds: Array<{ id: string; rawName: string; centroidLon: number; centroidLat: number }>,
  ) => void;
  onProvincesLoaded?: (provinces: ProvinceInfo[]) => void;
  onHoverCountry: (countryId: string | null, clientX: number, clientY: number) => void;
  onHoverProvince?: (
    province: ProvinceInfo | null,
    countryId: string | null,
    clientX: number,
    clientY: number,
  ) => void;
  onSelectCountry: (countryId: string | null) => void;
  onSelectProvince?: (province: ProvinceInfo | null, countryId: string | null) => void;
  onOpenPlayerCapital?: () => void;
  onPinsUpdate?: (
    countryPins: CountryPin[],
    cityPins: CityPin[],
    provincePins: ProvincePin[],
    resourcePins: ResourceMapPin[],
    movementPins: MovementPin[],
  ) => void;
  onMovementTick?: (movementPins: MovementPin[]) => void;
}

interface Admin1RawPayload {
  provinces: Array<[string, string, number, number, number, number]>;
  lines: number[][];
}

interface ProjectedProvince extends ProvinceInfo {
  wx: number;
  wz: number;
}

interface ProjectedCity {
  id: string;
  countryId: string;
  name: string;
  isCapital: boolean;
  populationM: number;
  wx: number;
  wz: number;
  showAtDist: number;
}

function createCityGlowTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(254, 240, 138, 1)');
  grad.addColorStop(0.35, 'rgba(251, 191, 36, 0.72)');
  grad.addColorStop(0.7, 'rgba(245, 158, 11, 0.22)');
  grad.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRobinsonOceanTexture(
  mapHalfW: number,
  rectMinZ: number,
  rectMaxZ: number,
): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Pure white outer backdrop so PlaneGeometry edges match surrounding ocean seamlessly with zero border
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);

  const toCanvasXY = (lon: number, lat: number): [number, number] => {
    const [wx, wz] = robinsonToMapXZ(lon, lat);
    const u = (wx + mapHalfW) / (mapHalfW * 2);
    const v = (wz - rectMinZ) / (rectMaxZ - rectMinZ);
    return [u * w, v * h];
  };

  // Gentle inner bathymetric glow + subtle graticule clipped inside the Robinson silhouette (no dark border)
  ctx.save();
  ctx.beginPath();
  for (let lat = -90; lat <= 90; lat += 2) {
    const [x, y] = toCanvasXY(-180, lat);
    if (lat === -90) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  for (let lat = 90; lat >= -90; lat -= 2) {
    const [x, y] = toCanvasXY(180, lat);
    ctx.lineTo(x, y);
  }
  ctx.closePath();

  const [, eqY] = toCanvasXY(0, 0);
  const ovalGrad = ctx.createRadialGradient(w * 0.5, eqY, w * 0.08, w * 0.5, eqY, w * 0.54);
  ovalGrad.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
  ovalGrad.addColorStop(0.7, 'rgba(255, 255, 255, 0.08)');
  ovalGrad.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
  ctx.fillStyle = ovalGrad;
  ctx.fill();

  ctx.clip();
  for (let lat = -60; lat <= 60; lat += 30) {
    ctx.beginPath();
    for (let lon = -180; lon <= 180; lon += 6) {
      const [x, y] = toCanvasXY(lon, lat);
      if (lon === -180) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = lat === 0 ? 'rgba(254, 240, 138, 0.30)' : 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = lat === 0 ? 1.3 : 0.85;
    ctx.stroke();
  }
  for (let lon = -150; lon <= 150; lon += 30) {
    ctx.beginPath();
    for (let lat = -88; lat <= 88; lat += 4) {
      const [x, y] = toCanvasXY(lon, lat);
      if (lat === -88) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = lon === 0 ? 'rgba(254, 240, 138, 0.24)' : 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = lon === 0 ? 1.1 : 0.85;
    ctx.stroke();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createJunkSailTexture(): THREE.CanvasTexture {
  const w = 128;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#f97316');
  grad.addColorStop(0.5, '#ea580c');
  grad.addColorStop(1, '#c2410c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Horizontal bamboo batten ribs across the Chinese/Vietnamese junk sail
  const ribs = 7;
  for (let i = 1; i < ribs; i++) {
    const y = (i / ribs) * h;
    ctx.fillStyle = 'rgba(255, 237, 213, 0.22)';
    ctx.fillRect(0, y - 3, w, 2);
    ctx.fillStyle = 'rgba(67, 20, 7, 0.65)';
    ctx.fillRect(0, y - 1, w, 2.4);
  }
  ctx.strokeStyle = 'rgba(67, 20, 7, 0.45)';
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, w - 3, h - 3);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCargoContainersTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const palette = ['#1d4ed8', '#e2e8f0', '#b91c1c', '#0f766e', '#d97706', '#475569', '#0284c7'];
  const cols = 8;
  const rows = 4;
  const cw = w / cols;
  const ch = h / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const hex = palette[(r * 5 + c * 3) % palette.length];
      ctx.fillStyle = hex;
      ctx.fillRect(c * cw, r * ch, cw, ch);

      // Corrugated steel vertical ribs inside each container
      ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
      for (let x = c * cw + 3; x < (c + 1) * cw - 2; x += 4) {
        ctx.fillRect(x, r * ch + 2, 1.5, ch - 4);
      }
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.65)';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(c * cw + 0.5, r * ch + 0.5, cw - 1, ch - 1);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createSphereOceanTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#475569');
  grad.addColorStop(0.08, '#0c4a6e');
  grad.addColorStop(0.32, '#0369a1');
  grad.addColorStop(0.5, '#0284c7');
  grad.addColorStop(0.68, '#0369a1');
  grad.addColorStop(0.92, '#0c4a6e');
  grad.addColorStop(1, '#475569');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle oceanic basin highlights
  const spot1 = ctx.createRadialGradient(w * 0.35, h * 0.48, 20, w * 0.35, h * 0.48, w * 0.25);
  spot1.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
  spot1.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = spot1;
  ctx.fillRect(0, 0, w, h);

  // Fine equirectangular graticules
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.16)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 6; i++) {
    const y = (i / 6) * h;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  for (let i = 0; i < 12; i++) {
    const x = (i / 12) * w;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function getCountryColor(
  id: string,
  mapMode: MapMode,
  isNight: boolean,
  playerCountryId: string,
  countriesState: Record<string, CountryRuntimeState>,
  isHovered: boolean,
  isSelected: boolean,
): THREE.Color {
  const c = countriesState[id];
  const baseHex = c?.colorHex || getCountryBaseData(id, id).colorHex;
  const out = new THREE.Color(baseHex);

  if (mapMode === 'economy' && c) {
    const t = Math.min(1, Math.log10(Math.max(1, c.gdpB)) / 4.4);
    out.set('#D1FAE5').lerp(new THREE.Color('#047857'), t);
  } else if (mapMode === 'diplomacy' && c) {
    if (id === playerCountryId) {
      out.set('#F59E0B');
    } else if (c.status === 'ally') {
      out.set('#2563EB');
    } else if (c.status === 'friendly') {
      out.set('#10B981');
    } else if (c.status === 'neutral') {
      out.set('#E2E8F0');
    } else if (c.status === 'cool') {
      out.set('#94A3B8');
    } else if (c.status === 'tense') {
      out.set('#F97316');
    } else {
      out.set('#DC2626');
    }
  } else if (mapMode === 'military' && c) {
    if (c.atWarWithPlayer) {
      out.set('#DC2626');
    } else {
      const t = Math.min(
        1,
        Math.max(0, (Math.log10(Math.max(10000, c.militaryPower)) - 4) / 6.2),
      );
      out.set('#FDE68A').lerp(new THREE.Color('#991B1B'), t);
    }
  } else if (mapMode === 'ideology' && c) {
    const def = IDEOLOGY_DEFS[c.ideology];
    out.set(def?.colorHex ?? '#64748B');
  } else if (mapMode === 'resources' && c) {
    const facSum = RESOURCE_TYPES.reduce((s, r) => s + (c.factories?.[r] || 0), 0);
    if ((c.factories?.oil || 0) > 0) {
      out.set('#0F766E');
    } else {
      const t = Math.min(1, facSum / 14);
      out.set('#FEF3C7').lerp(new THREE.Color('#D97706'), t);
    }
  } else if (id === playerCountryId) {
    out.lerp(new THREE.Color('#F59E0B'), 0.28);
  }

  if (isNight) {
    out.lerp(new THREE.Color('#1E293B'), 0.64);
  }

  if (isSelected) {
    out.lerp(new THREE.Color('#FEF08A'), isNight ? 0.55 : 0.45);
  } else if (isHovered) {
    out.lerp(new THREE.Color('#FFFFFF'), isNight ? 0.42 : 0.32);
  }
  return out;
}

function drawAspectSafeFlag(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  img: HTMLImageElement | null,
  fallbackHex: string,
): void {
  ctx.fillStyle = fallbackHex;
  ctx.fillRect(0, 0, w, h);
  if (!img) return;

  const canvasAspect = w / Math.max(1, h);
  const imgAspect = 1.5;

  let drawX = 0;
  let drawY = 0;
  let drawW = w;
  let drawH = h;

  if (canvasAspect < 0.92) {
    drawW = w;
    drawH = Math.max(10, Math.min(h, Math.round(w / imgAspect)));
    drawX = 0;
    drawY = Math.round((h - drawH) * 0.5);
  } else if (canvasAspect > 2.25) {
    drawH = h;
    drawW = Math.max(10, Math.min(w, Math.round(h * imgAspect * 1.18)));
    drawX = Math.round((w - drawW) * 0.5);
    drawY = 0;
  }

  ctx.drawImage(img, drawX, drawY, drawW, drawH);

  // Seamless edge clamping so top/bottom/left/right stripes or solid backgrounds reach 100% of polygon
  if (drawY > 0) {
    ctx.drawImage(ctx.canvas, drawX, drawY, drawW, 1, drawX, 0, drawW, drawY);
  }
  const bottomStart = drawY + drawH;
  if (bottomStart < h) {
    ctx.drawImage(
      ctx.canvas,
      drawX,
      bottomStart - 1,
      drawW,
      1,
      drawX,
      bottomStart,
      drawW,
      h - bottomStart,
    );
  }
  if (drawX > 0) {
    ctx.drawImage(ctx.canvas, drawX, 0, 1, h, 0, 0, drawX, h);
  }
  const rightStart = drawX + drawW;
  if (rightStart < w) {
    ctx.drawImage(
      ctx.canvas,
      rightStart - 1,
      0,
      1,
      h,
      rightStart,
      0,
      w - rightStart,
      h,
    );
  }

  // Modest cartographic matte softening wash so borders and pins stay legible
  ctx.fillStyle = 'rgba(248, 250, 252, 0.08)';
  ctx.fillRect(0, 0, w, h);
}

/**
 * Assigns deterministic, static zoom-threshold (showAtDist) in Robinson world space
 * so province labels stay 100% locked at their true coordinates and NEVER jump or shuffle while panning.
 */
function buildStaticProvinces(raw: Admin1RawPayload['provinces']): ProjectedProvince[] {
  const sorted = raw
    .map((row, idx) => {
      const [iso2, name, lon, lat, areaDeg2, isAdminCap] = row;
      const [wx, wz] = robinsonToMapXZ(lon, lat);
      return {
        id: `adm1-${iso2}-${idx}`,
        iso2,
        name,
        lon,
        lat,
        areaDeg2,
        isCapitalProvince: isAdminCap === 1,
        wx,
        wz,
        priority: (isAdminCap === 1 ? 20 : 0) + areaDeg2,
        showAtDist: 1.8,
      };
    })
    .sort((a, b) => b.priority - a.priority);

  const tier1Placed: Array<[number, number]> = [];
  const tier2Placed: Array<[number, number]> = [];
  const tier3Placed: Array<[number, number]> = [];

  for (const p of sorted) {
    const farFrom1 = tier1Placed.every(([x, z]) => Math.hypot(x - p.wx, z - p.wz) >= 0.68);
    if (farFrom1 && (p.areaDeg2 >= 1.2 || p.isCapitalProvince)) {
      p.showAtDist = 13.5;
      tier1Placed.push([p.wx, p.wz]);
      tier2Placed.push([p.wx, p.wz]);
      tier3Placed.push([p.wx, p.wz]);
      continue;
    }

    const farFrom2 = tier2Placed.every(([x, z]) => Math.hypot(x - p.wx, z - p.wz) >= 0.28);
    if (farFrom2 && (p.areaDeg2 >= 0.25 || p.isCapitalProvince)) {
      p.showAtDist = 7.5;
      tier2Placed.push([p.wx, p.wz]);
      tier3Placed.push([p.wx, p.wz]);
      continue;
    }

    const farFrom3 = tier3Placed.every(([x, z]) => Math.hypot(x - p.wx, z - p.wz) >= 0.11);
    if (farFrom3) {
      p.showAtDist = 4.2;
      tier3Placed.push([p.wx, p.wz]);
      continue;
    }

    p.showAtDist = 2.0;
  }

  return sorted;
}

function buildStaticCities(): ProjectedCity[] {
  const ordered = [...WORLD_CITIES].sort((a, b) => {
    const sa = (a.isCapital ? 50 : 0) + a.populationM;
    const sb = (b.isCapital ? 50 : 0) + b.populationM;
    return sb - sa;
  });

  const tier1: Array<[number, number]> = [];
  const tier2: Array<[number, number]> = [];
  const tier3: Array<[number, number]> = [];

  return ordered.map((c) => {
    const [wx, wz] = robinsonToMapXZ(c.lon, c.lat);
    let showAtDist = 6.5;

    const far1 = tier1.every(([x, z]) => Math.hypot(x - wx, z - wz) >= 1.25);
    const far2 = tier2.every(([x, z]) => Math.hypot(x - wx, z - wz) >= 0.55);
    const far3 = tier3.every(([x, z]) => Math.hypot(x - wx, z - wz) >= 0.22);

    if (far1 && (c.isCapital || c.populationM >= 8)) {
      showAtDist = 30.0;
      tier1.push([wx, wz]);
      tier2.push([wx, wz]);
      tier3.push([wx, wz]);
    } else if (far2 && (c.isCapital || c.populationM >= 3.5)) {
      showAtDist = 17.5;
      tier2.push([wx, wz]);
      tier3.push([wx, wz]);
    } else if (far3) {
      showAtDist = 10.5;
      tier3.push([wx, wz]);
    }

    return {
      id: c.id,
      countryId: c.countryId,
      name: c.name,
      isCapital: c.isCapital,
      populationM: c.populationM,
      wx,
      wz,
      showAtDist,
    };
  });
}

export const WorldGlobeCanvas = React.forwardRef<WorldGlobeHandle, WorldGlobeCanvasProps>(
  (
    {
      screenState,
      mapMode,
      isNight,
      showCities,
      playerCountryId,
      selectedCountryId,
      hoveredCountryId,
      countriesState,
      occupiedProvinces = [],
      promotedCities = [],
      activeMovements = [],
      simSpeed = 1,
      invasionMode = false,
      selectedProvinceId = null,
      onMeshesReady,
      onProvincesLoaded,
      onHoverCountry,
      onHoverProvince,
      onSelectCountry,
      onSelectProvince,
      onOpenPlayerCapital,
      onPinsUpdate,
      onMovementTick,
    },
    ref,
  ) => {
    const mountRef = useRef<HTMLDivElement | null>(null);

    const propsRef = useRef({
      screenState,
      mapMode,
      isNight,
      showCities,
      playerCountryId,
      selectedCountryId,
      hoveredCountryId,
      countriesState,
      occupiedProvinces,
      promotedCities,
      activeMovements,
      simSpeed,
      invasionMode,
      selectedProvinceId,
      onMeshesReady,
      onProvincesLoaded,
      onHoverCountry,
      onHoverProvince,
      onSelectCountry,
      onSelectProvince,
      onOpenPlayerCapital,
      onPinsUpdate,
      onMovementTick,
    });
    propsRef.current = {
      screenState,
      mapMode,
      isNight,
      showCities,
      playerCountryId,
      selectedCountryId,
      hoveredCountryId,
      countriesState,
      occupiedProvinces,
      promotedCities,
      activeMovements,
      simSpeed,
      invasionMode,
      selectedProvinceId,
      onMeshesReady,
      onProvincesLoaded,
      onHoverCountry,
      onHoverProvince,
      onSelectCountry,
      onSelectProvince,
      onOpenPlayerCapital,
      onPinsUpdate,
      onMovementTick,
    };

    const [webglFailed, setWebglFailed] = useState(false);

    const sceneApiRef = useRef<{
      zoomBy: (factor: number) => void;
      resetView: () => void;
      focusLatLon: (lon: number, lat: number, dist?: number) => void;
      syncVisuals: () => void;
      syncResourceModels: () => void;
      syncRouteLines: () => void;
      syncScreenMode: () => void;
      requestRender: () => void;
    } | null>(null);

    useImperativeHandle(ref, () => ({
      zoomIn: () => sceneApiRef.current?.zoomBy(0.62),
      zoomOut: () => sceneApiRef.current?.zoomBy(1.5),
      resetView: () => sceneApiRef.current?.resetView(),
      focusCountry: (lon: number, lat: number, dist = 6.5) =>
        sceneApiRef.current?.focusLatLon(lon, lat, dist),
    }));

    useEffect(() => {
      sceneApiRef.current?.syncScreenMode();
      sceneApiRef.current?.syncVisuals();
      sceneApiRef.current?.syncResourceModels();
      sceneApiRef.current?.syncRouteLines();
      sceneApiRef.current?.requestRender();
    }, [screenState]);

    useEffect(() => {
      sceneApiRef.current?.syncVisuals();
      sceneApiRef.current?.requestRender();
    }, [
      mapMode,
      isNight,
      showCities,
      playerCountryId,
      selectedCountryId,
      hoveredCountryId,
      countriesState,
      occupiedProvinces,
      promotedCities,
      invasionMode,
      selectedProvinceId,
    ]);

    useEffect(() => {
      sceneApiRef.current?.syncResourceModels();
      sceneApiRef.current?.requestRender();
    }, [playerCountryId, selectedCountryId, countriesState]);

    useEffect(() => {
      sceneApiRef.current?.syncRouteLines();
      sceneApiRef.current?.requestRender();
    }, [activeMovements, simSpeed]);

    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      const isSoftwareGl = (() => {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      })();

      const width = Math.max(1, container.clientWidth || window.innerWidth || 1280);
      const height = Math.max(1, container.clientHeight || window.innerHeight || 720);

      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: !isSoftwareGl,
          powerPreference: 'high-performance',
        });
      } catch {
        setWebglFailed(true);
        return;
      }
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.NoToneMapping;
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height);
      renderer.shadowMap.enabled = false;
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      scene.background = new THREE.Color('#0B1B30');

      let pmremGenerator: THREE.PMREMGenerator | null = null;
      let envRenderTarget: THREE.WebGLRenderTarget | null = null;
      if (!isSoftwareGl) {
        try {
          pmremGenerator = new THREE.PMREMGenerator(renderer);
          envRenderTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
          scene.environment = envRenderTarget.texture;
          scene.environmentIntensity = 0.42;
        } catch {
          pmremGenerator?.dispose();
          pmremGenerator = null;
          envRenderTarget = null;
        }
      }

      const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 240);
      const MAP_RECT_MIN_Z = -16.6;
      const MAP_RECT_MAX_Z = 13.4;
      const MAP_RECT_CENTER_Z = (MAP_RECT_MIN_Z + MAP_RECT_MAX_Z) * 0.5;
      const MAP_RECT_HALF_H = (MAP_RECT_MAX_Z - MAP_RECT_MIN_Z) * 0.5;
      const DEFAULT_2D_DIST = 41.5;

      const controls = new MapControls(camera, renderer.domElement);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.08;
      controls.enableRotate = false;
      controls.screenSpacePanning = false;
      controls.minDistance = 0.65;
      controls.maxDistance = 42.5;
      controls.minPolarAngle = 0.001;
      controls.maxPolarAngle = 0.001;
      controls.panSpeed = 1.05;
      controls.zoomSpeed = 1.05;
      controls.target.set(0, 0, MAP_RECT_CENTER_Z);

      const hemi = new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 1.25);
      scene.add(hemi);

      const keyLight = new THREE.DirectionalLight(0xfffef8, 1.35);
      keyLight.position.set(10, 30, 12);
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0xe0f2fe, 0.35);
      rimLight.position.set(-16, 12, -16);
      scene.add(rimLight);

      // ================================================================
      // 1) TITLE SCREEN ROTATING 3D GLOBE + STARFIELD + ORBITAL RINGS
      // ================================================================
      const titleStarCount = 420;
      const titleStarPos = new Float32Array(titleStarCount * 3);
      for (let i = 0; i < titleStarCount; i++) {
        const theta = ((i * 137.508) % 360) * (Math.PI / 180);
        const phi = Math.acos(1 - (2 * ((i * 73 + 19) % titleStarCount)) / titleStarCount);
        const r = 24 + (i % 7) * 2.2;
        titleStarPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
        titleStarPos[i * 3 + 1] = r * Math.cos(phi);
        titleStarPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
      }
      const titleStarGeo = new THREE.BufferGeometry();
      titleStarGeo.setAttribute('position', new THREE.BufferAttribute(titleStarPos, 3));
      const titleStarMat = new THREE.PointsMaterial({
        color: 0xe2e8f0,
        size: 0.16,
        transparent: true,
        opacity: 0.85,
        sizeAttenuation: true,
      });
      const titleStarPoints = new THREE.Points(titleStarGeo, titleStarMat);
      scene.add(titleStarPoints);

      const titleGlobeGroup = new THREE.Group();
      scene.add(titleGlobeGroup);

      const sphereOceanTex = createSphereOceanTexture();
      const sphereOceanGeo = new THREE.SphereGeometry(5.0, 48, 36);
      const sphereOceanMat = new THREE.MeshStandardMaterial({
        map: sphereOceanTex,
        color: 0xffffff,
        roughness: 0.54,
        metalness: 0.08,
      });
      const sphereOceanMesh = new THREE.Mesh(sphereOceanGeo, sphereOceanMat);
      titleGlobeGroup.add(sphereOceanMesh);

      const sphereHaloGeo = new THREE.SphereGeometry(5.26, 40, 32);
      const sphereHaloMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: isSoftwareGl ? 0.14 : 0.22,
        side: THREE.BackSide,
        depthWrite: false,
      });
      titleGlobeGroup.add(new THREE.Mesh(sphereHaloGeo, sphereHaloMat));

      const orbitRing1Geo = new THREE.TorusGeometry(6.05, 0.024, 10, 96);
      const orbitRing1Mat = new THREE.MeshBasicMaterial({
        color: 0xdfb654,
        transparent: true,
        opacity: 0.52,
      });
      const orbitRing1 = new THREE.Mesh(orbitRing1Geo, orbitRing1Mat);
      orbitRing1.rotation.set(Math.PI * 0.38, 0.25, 0);
      titleGlobeGroup.add(orbitRing1);

      const orbitRing2Geo = new THREE.TorusGeometry(6.55, 0.016, 10, 96);
      const orbitRing2Mat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.34,
      });
      const orbitRing2 = new THREE.Mesh(orbitRing2Geo, orbitRing2Mat);
      orbitRing2.rotation.set(-Math.PI * 0.32, -0.4, 0.18);
      titleGlobeGroup.add(orbitRing2);

      const sphereMeshes = buildSphereCountryMeshes(
        world50m as unknown as TopoJsonCountryInput,
        5.018,
        5.032,
      );
      const sphereBorders: number[] = [];
      const sphereDisposables: Array<{ dispose: () => void }> = [
        titleStarGeo,
        titleStarMat,
        sphereOceanTex,
        sphereOceanGeo,
        sphereOceanMat,
        sphereHaloGeo,
        sphereHaloMat,
        orbitRing1Geo,
        orbitRing1Mat,
        orbitRing2Geo,
        orbitRing2Mat,
      ];

      for (const sm of sphereMeshes) {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(sm.positions, 3));
        g.setAttribute('normal', new THREE.BufferAttribute(sm.normals, 3));
        g.setIndex(new THREE.BufferAttribute(sm.indices, 1));
        const col = getCountryBaseData(sm.id, sm.id).colorHex;
        const m = new THREE.MeshStandardMaterial({
          color: new THREE.Color(col),
          roughness: 0.74,
          metalness: 0.05,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        });
        const mesh = new THREE.Mesh(g, m);
        titleGlobeGroup.add(mesh);
        sphereDisposables.push(g, m);
        for (let i = 0; i < sm.borderPositions.length; i++) {
          sphereBorders.push(sm.borderPositions[i]);
        }
      }

      const sphereBorderGeo = new THREE.BufferGeometry();
      sphereBorderGeo.setAttribute(
        'position',
        new THREE.Float32BufferAttribute(sphereBorders, 3),
      );
      const sphereBorderMat = new THREE.LineBasicMaterial({
        color: 0x0f172a,
        transparent: true,
        opacity: 0.58,
      });
      titleGlobeGroup.add(new THREE.LineSegments(sphereBorderGeo, sphereBorderMat));
      sphereDisposables.push(sphereBorderGeo, sphereBorderMat);
      titleGlobeGroup.position.set(2.7, 0.38, 0);

      // ================================================================
      // 2) PLAYING 2D FLAT ROBINSON WORLD MAP + REAL ADMIN-1 BORDERS + MODELS
      // ================================================================
      const mapRoot = new THREE.Group();
      scene.add(mapRoot);

      const oceanOuterGeo = new THREE.PlaneGeometry(MAP_HALF_W * 8, MAP_RECT_HALF_H * 8);
      oceanOuterGeo.rotateX(-Math.PI / 2);
      const oceanOuterMat = new THREE.MeshStandardMaterial({
        color: 0x3eb4e8,
        roughness: 0.8,
        metalness: 0.04,
      });
      const oceanOuterMesh = new THREE.Mesh(oceanOuterGeo, oceanOuterMat);
      oceanOuterMesh.position.set(0, -0.004, MAP_RECT_CENTER_Z);
      mapRoot.add(oceanOuterMesh);

      const oceanTex = createRobinsonOceanTexture(MAP_HALF_W, MAP_RECT_MIN_Z, MAP_RECT_MAX_Z);
      const oceanGeo = new THREE.PlaneGeometry(MAP_HALF_W * 2, MAP_RECT_HALF_H * 2);
      oceanGeo.rotateX(-Math.PI / 2);
      const oceanMat = new THREE.MeshStandardMaterial({
        map: oceanTex,
        color: 0x3eb4e8,
        roughness: 0.8,
        metalness: 0.04,
      });
      const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
      oceanMesh.position.set(0, 0, MAP_RECT_CENTER_Z);
      mapRoot.add(oceanMesh);

      const junkSailTex = createJunkSailTexture();
      const cargoContainersTex = createCargoContainersTexture();

      const countryDataList: CountryMeshData[] = buildAllCountryMeshes(
        world50m as unknown as TopoJsonCountryInput,
        LAND_TOP_Y,
        BORDER_Y,
      );

      const countryMeshMap = new Map<
        string,
        {
          mesh: THREE.Mesh;
          mat: THREE.MeshStandardMaterial;
          data: CountryMeshData;
        }
      >();
      const clickableMeshes: THREE.Mesh[] = [];
      const allBorderPositions: number[] = [];

      for (const cData of countryDataList) {
        const geom = new THREE.BufferGeometry();
        geom.setAttribute('position', new THREE.BufferAttribute(cData.positions, 3));
        geom.setAttribute('normal', new THREE.BufferAttribute(cData.normals, 3));
        geom.setAttribute('uv', new THREE.BufferAttribute(cData.uvs, 2));
        geom.setIndex(new THREE.BufferAttribute(cData.indices, 1));
        geom.computeBoundingSphere();

        const initColor = getCountryColor(
          cData.id,
          propsRef.current.mapMode,
          propsRef.current.isNight,
          propsRef.current.playerCountryId,
          propsRef.current.countriesState,
          false,
          false,
        );

        const mat = new THREE.MeshStandardMaterial({
          color: initColor,
          roughness: 0.76,
          metalness: 0.04,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        });

        const mesh = new THREE.Mesh(geom, mat);
        mesh.userData.countryId = cData.id;
        mapRoot.add(mesh);
        clickableMeshes.push(mesh);
        countryMeshMap.set(cData.id, { mesh, mat, data: cData });

        for (let i = 0; i < cData.borderPositions.length; i++) {
          allBorderPositions.push(cData.borderPositions[i]);
        }
      }

      const flagImgCache = new Map<string, HTMLImageElement | 'loading' | 'none'>();
      interface CountryTexCacheEntry {
        canvas: HTMLCanvasElement;
        tex: THREE.CanvasTexture;
        cacheKey: string;
      }
      const countryTexCache = new Map<string, CountryTexCacheEntry>();
      const prevFullConqueredIds = new Set<string>();
      const conquestSnapMap = new Map<string, number>();
      const movementAnimMap = new Map<
        string,
        { elapsedSeconds: number; lastTotalSec: number; smoothProg: number }
      >();
      const scratchCanvas = document.createElement('canvas');
      const scratchCtx = scratchCanvas.getContext('2d');
      let flagRefreshTimer: number | null = null;

      const scheduleFlagRefresh = () => {
        if (cancelled || flagRefreshTimer !== null) return;
        flagRefreshTimer = window.setTimeout(() => {
          flagRefreshTimer = null;
          if (cancelled) return;
          sceneApiRef.current?.syncVisuals();
          sceneApiRef.current?.requestRender();
        }, 45);
      };

      const getFlagImage = (iso2: string | undefined): { img: HTMLImageElement | null; tag: string } => {
        if (!iso2) return { img: null, tag: 'none' };
        const code = iso2.toUpperCase();
        const cached = flagImgCache.get(code);
        if (cached && cached !== 'loading' && cached !== 'none') {
          return { img: cached, tag: 'ready' };
        }
        if (cached === 'loading' || cached === 'none') {
          return { img: null, tag: cached };
        }
        const svg = FLAG_SVG_MAP[code];
        if (!svg) {
          flagImgCache.set(code, 'none');
          return { img: null, tag: 'none' };
        }
        flagImgCache.set(code, 'loading');
        const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const img = new Image();
        img.onload = () => {
          URL.revokeObjectURL(url);
          flagImgCache.set(code, img);
          scheduleFlagRefresh();
        };
        img.onerror = () => {
          URL.revokeObjectURL(url);
          flagImgCache.set(code, 'none');
        };
        img.src = url;
        return { img: null, tag: 'loading' };
      };

      // Full real-world Admin-1 Province / State Borders (populated async from /data/admin1-provinces.json)
      let staticProvinces: ProjectedProvince[] = [];
      let provSegsXZ: Float32Array = new Float32Array(0);
      const provincesByIso2 = new Map<string, ProjectedProvince[]>();
      const provBorderGeo = new THREE.BufferGeometry();
      provBorderGeo.setAttribute('position', new THREE.Float32BufferAttribute([], 3));
      const provBorderMat = new THREE.LineBasicMaterial({
        color: 0x334155,
        transparent: true,
        opacity: 0.0,
      });
      const provBorderLines = new THREE.LineSegments(provBorderGeo, provBorderMat);
      provBorderLines.renderOrder = 2;
      mapRoot.add(provBorderLines);

      // National Borders
      const borderGeo = new THREE.BufferGeometry();
      borderGeo.setAttribute(
        'position',
        new THREE.Float32BufferAttribute(allBorderPositions, 3),
      );
      const borderMat = new THREE.LineBasicMaterial({
        color: 0x263240,
        transparent: true,
        opacity: 0.78,
      });
      const borderLines = new THREE.LineSegments(borderGeo, borderMat);
      borderLines.renderOrder = 3;
      mapRoot.add(borderLines);

      // Highlight Border
      const highlightGeo = new THREE.BufferGeometry();
      highlightGeo.setAttribute('position', new THREE.Float32BufferAttribute([], 3));
      const highlightMat = new THREE.LineBasicMaterial({
        color: 0xd97706,
        transparent: true,
        opacity: 1.0,
      });
      const highlightLines = new THREE.LineSegments(highlightGeo, highlightMat);
      highlightLines.renderOrder = 4;
      highlightLines.visible = false;
      mapRoot.add(highlightLines);

      // Capitals & Cities Markers + Glows
      const staticCities = buildStaticCities();
      const capitals = staticCities.filter((c) => c.isCapital);
      const cities = staticCities.filter((c) => !c.isCapital);

      const capGeo = new THREE.CircleGeometry(0.072, 16);
      capGeo.rotateX(-Math.PI / 2);
      const capMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
      const capInst = new THREE.InstancedMesh(capGeo, capMat, capitals.length);
      capInst.renderOrder = 5;

      const cityGeo = new THREE.CircleGeometry(0.044, 12);
      cityGeo.rotateX(-Math.PI / 2);
      const cityMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
      const cityInst = new THREE.InstancedMesh(cityGeo, cityMat, cities.length);
      cityInst.renderOrder = 5;

      const glowTex = createCityGlowTexture();
      const glowGeo = new THREE.PlaneGeometry(0.95, 0.95);
      glowGeo.rotateX(-Math.PI / 2);
      const glowMat = new THREE.MeshBasicMaterial({
        map: glowTex,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const glowInst = new THREE.InstancedMesh(glowGeo, glowMat, staticCities.length);
      glowInst.renderOrder = 6;

      const dummy = new THREE.Object3D();
      capitals.forEach((c, idx) => {
        dummy.position.set(c.wx, BORDER_Y + 0.008, c.wz);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        capInst.setMatrixAt(idx, dummy.matrix);
      });
      capInst.instanceMatrix.needsUpdate = true;
      capInst.computeBoundingSphere();
      mapRoot.add(capInst);

      cities.forEach((c, idx) => {
        dummy.position.set(c.wx, BORDER_Y + 0.006, c.wz);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        cityInst.setMatrixAt(idx, dummy.matrix);
      });
      cityInst.instanceMatrix.needsUpdate = true;
      cityInst.computeBoundingSphere();
      mapRoot.add(cityInst);

      staticCities.forEach((c, idx) => {
        const popScale = c.isCapital
          ? 0.9 + Math.min(0.8, c.populationM * 0.03)
          : 0.65 + Math.min(0.7, c.populationM * 0.025);
        dummy.position.set(c.wx, BORDER_Y + 0.004, c.wz);
        dummy.scale.setScalar(popScale);
        dummy.updateMatrix();
        glowInst.setMatrixAt(idx, dummy.matrix);
      });
      glowInst.instanceMatrix.needsUpdate = true;
      glowInst.computeBoundingSphere();
      mapRoot.add(glowInst);

      // ================================================================
      // 3) 2D MAP PINS FOR RESOURCES, HYDRO DAMS, THERMAL PLANTS (NO 3D MODELS, NO "NM")
      // ================================================================
      interface ActiveResourcePinData {
        id: string;
        label: string;
        sublabel?: string;
        kind: ResourceType | 'hydro' | 'thermal';
        wx: number;
        wz: number;
        activeExtraction: boolean;
      }
      let activeResourcePinList: ActiveResourcePinData[] = [];

      function rebuildResourceModels(): void {
        activeResourcePinList = [];

        const { playerCountryId: pId, selectedCountryId: sId, countriesState: cMap } =
          propsRef.current;
        const targetId = sId || pId;
        const c = targetId ? cMap[targetId] : undefined;
        if (!c) return;

        const canOil = canCountryExtractOil(c.id);
        const deposits = getCountryDeposits(
          c.id,
          c.centroidLon,
          c.centroidLat,
          c.region,
          c.wealthTier,
        );
        const powerLocs = getCountryPowerLocations(
          c.id,
          c.centroidLon,
          c.centroidLat,
          c.region,
          c.wealthTier,
        );

        for (const dep of deposits) {
          const [wx, wz] = robinsonToMapXZ(dep.lon, dep.lat);
          const hasFactory =
            dep.type === 'oil' ? canOil && (c.factories.oil || 0) > 0 : (c.factories[dep.type] || 0) > 0;
          const def = RESOURCE_DEFS[dep.type];
          activeResourcePinList.push({
            id: dep.id,
            label: def.nameVi,
            sublabel: dep.type === 'oil' && !canOil ? 'Mỏ tự nhiên' : undefined,
            kind: dep.type,
            wx,
            wz,
            activeExtraction: hasFactory,
          });
        }

        for (const pf of powerLocs) {
          const [wx, wz] = robinsonToMapXZ(pf.lon, pf.lat);
          activeResourcePinList.push({
            id: pf.id,
            label: pf.kind === 'hydro' ? 'Thủy điện' : 'Nhiệt điện',
            sublabel: pf.kind === 'hydro' ? '+60⚡' : '+20⚡',
            kind: pf.kind,
            wx,
            wz,
            activeExtraction: true,
          });
        }
      }

      // 3D Route Arcs, Ground Rings & Procedural 3D Moving Vehicles
      const routeLineGeo = new THREE.BufferGeometry();
      routeLineGeo.setAttribute('position', new THREE.Float32BufferAttribute([], 3));
      routeLineGeo.setAttribute('color', new THREE.Float32BufferAttribute([], 3));
      const routeLineMat = new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.94,
      });
      const routeLines = new THREE.LineSegments(routeLineGeo, routeLineMat);
      routeLines.renderOrder = 7;
      mapRoot.add(routeLines);

      const movementGroup = new THREE.Group();
      movementGroup.renderOrder = 8;
      mapRoot.add(movementGroup);

      interface MovementVehicle3D {
        id: string;
        vehicle: THREE.Group;
        ringStart: THREE.Mesh;
        ringEnd: THREE.Mesh;
        disposables: Array<{ dispose: () => void }>;
      }
      let movementVehicleEntries: MovementVehicle3D[] = [];
      const movementVehicleById = new Map<string, MovementVehicle3D>();

      function clearMovementVehicles(): void {
        for (const entry of movementVehicleEntries) {
          movementGroup.remove(entry.vehicle);
          movementGroup.remove(entry.ringStart);
          movementGroup.remove(entry.ringEnd);
          for (const d of entry.disposables) d.dispose();
        }
        movementVehicleEntries = [];
        movementVehicleById.clear();
      }

      function buildProceduralVehicle(
        kind: 'military' | 'aid',
        transportType: TransportType,
        isPlayer: boolean,
      ): { vehicle: THREE.Group; disposables: Array<{ dispose: () => void }> } {
        const vehicle = new THREE.Group();
        const disposables: Array<{ dispose: () => void }> = [];
        const accentHex =
          kind === 'military'
            ? isPlayer
              ? 0xdc2626
              : 0xea580c
            : isPlayer
              ? 0x0ea5e9
              : 0x14b8a6;

        if (transportType === 'wooden_ship') {
          // Detailed Vietnamese/East-Asian Wooden Junk Ship matching reference
          const woodDarkMat = new THREE.MeshStandardMaterial({
            color: 0x451a03,
            roughness: 0.72,
            metalness: 0.06,
          });
          const woodGoldTrimMat = new THREE.MeshStandardMaterial({
            color: 0xe59a2e,
            roughness: 0.38,
            metalness: 0.36,
          });
          const cabinRedMat = new THREE.MeshStandardMaterial({
            color: 0x991b1b,
            roughness: 0.56,
            metalness: 0.08,
          });
          const woodDeckMat = new THREE.MeshStandardMaterial({
            color: 0xc28342,
            roughness: 0.78,
            metalness: 0.04,
          });
          const mastMat = new THREE.MeshStandardMaterial({
            color: 0x6b3b18,
            roughness: 0.74,
            metalness: 0.05,
          });
          const junkSailMat = new THREE.MeshStandardMaterial({
            map: junkSailTex,
            color: 0xffffff,
            roughness: 0.62,
            metalness: 0.02,
            side: THREE.DoubleSide,
          });
          const jibSailMat = new THREE.MeshStandardMaterial({
            color: 0xf8fafc,
            roughness: 0.68,
            metalness: 0.0,
            side: THREE.DoubleSide,
          });
          const windowGlowMat = new THREE.MeshStandardMaterial({
            color: 0xfef3c7,
            roughness: 0.25,
            metalness: 0.2,
          });
          disposables.push(
            woodDarkMat,
            woodGoldTrimMat,
            cabinRedMat,
            woodDeckMat,
            mastMat,
            junkSailMat,
            jibSailMat,
            windowGlowMat,
          );

          // 1) Curved sculpted ship hull (top-plan tapered bow +Z & wide stern -Z)
          const hullPlan = new THREE.Shape();
          hullPlan.moveTo(0, 0.29);
          hullPlan.quadraticCurveTo(0.08, 0.17, 0.075, -0.18);
          hullPlan.quadraticCurveTo(0.06, -0.27, 0, -0.28);
          hullPlan.quadraticCurveTo(-0.06, -0.27, -0.075, -0.18);
          hullPlan.quadraticCurveTo(-0.08, 0.17, 0, 0.29);
          const hullGeo = new THREE.ExtrudeGeometry(hullPlan, {
            depth: 0.055,
            bevelEnabled: true,
            bevelThickness: 0.014,
            bevelSize: 0.012,
            bevelSegments: 2,
          });
          hullGeo.rotateX(Math.PI / 2);
          const hull = new THREE.Mesh(hullGeo, woodDarkMat);
          hull.position.set(0, 0.048, 0);
          vehicle.add(hull);

          // 2) Golden hull trim rail wrapping hull perimeter
          const trimPlan = new THREE.Shape();
          trimPlan.moveTo(0, 0.295);
          trimPlan.quadraticCurveTo(0.084, 0.17, 0.079, -0.18);
          trimPlan.quadraticCurveTo(0.064, -0.274, 0, -0.284);
          trimPlan.quadraticCurveTo(-0.064, -0.274, -0.079, -0.18);
          trimPlan.quadraticCurveTo(-0.084, 0.17, 0, 0.295);
          const trimGeo = new THREE.ExtrudeGeometry(trimPlan, {
            depth: 0.014,
            bevelEnabled: false,
          });
          trimGeo.rotateX(Math.PI / 2);
          const trimBand = new THREE.Mesh(trimGeo, woodGoldTrimMat);
          trimBand.position.set(0, 0.058, 0);
          vehicle.add(trimBand);

          // 3) Promenade wooden deck & raised stern roof
          const deckGeo = new THREE.BoxGeometry(0.105, 0.014, 0.38);
          const deck = new THREE.Mesh(deckGeo, woodDeckMat);
          deck.position.set(0, 0.058, -0.02);
          vehicle.add(deck);

          // 4) Red lacquered cabin deckhouse + golden portholes + upper roof
          const cabinGeo = new THREE.BoxGeometry(0.095, 0.068, 0.24);
          const cabin = new THREE.Mesh(cabinGeo, cabinRedMat);
          cabin.position.set(0, 0.094, -0.055);
          vehicle.add(cabin);

          const roofGeo = new THREE.BoxGeometry(0.108, 0.012, 0.26);
          const roof = new THREE.Mesh(roofGeo, woodDeckMat);
          roof.position.set(0, 0.132, -0.058);
          vehicle.add(roof);

          // Side cabin windows + bowsprit & crow's nest mast
          const winGeo = new THREE.BoxGeometry(0.102, 0.022, 0.032);
          const win1 = new THREE.Mesh(winGeo, windowGlowMat);
          win1.position.set(0, 0.096, 0.005);
          const win2 = new THREE.Mesh(winGeo, windowGlowMat);
          win2.position.set(0, 0.096, -0.085);
          vehicle.add(win1, win2);

          const bowspritGeo = new THREE.CylinderGeometry(0.006, 0.011, 0.11, 6);
          bowspritGeo.rotateX(Math.PI / 2 - 0.35);
          const bowsprit = new THREE.Mesh(bowspritGeo, woodGoldTrimMat);
          bowsprit.position.set(0, 0.078, 0.30);
          vehicle.add(bowsprit);

          const sternNestGeo = new THREE.CylinderGeometry(0.006, 0.008, 0.075, 6);
          const sternNest = new THREE.Mesh(sternNestGeo, mastMat);
          sternNest.position.set(0, 0.172, -0.155);
          vehicle.add(sternNest);

          // 5) Foremast & taller Mainmast
          const foreMastGeo = new THREE.CylinderGeometry(0.007, 0.01, 0.31, 8);
          const foreMast = new THREE.Mesh(foreMastGeo, mastMat);
          foreMast.position.set(0, 0.23, 0.135);
          vehicle.add(foreMast);

          const mainMastGeo = new THREE.CylinderGeometry(0.008, 0.012, 0.39, 8);
          const mainMast = new THREE.Mesh(mainMastGeo, mastMat);
          mainMast.position.set(0, 0.27, -0.03);
          vehicle.add(mainMast);

          // 6) Ribbed burnt-orange Junk Sails (fore sail + tall main sail)
          const makeJunkSailMesh = (height: number, topLen: number, botLen: number) => {
            const sShape = new THREE.Shape();
            sShape.moveTo(0, 0);
            sShape.lineTo(-botLen, 0.025);
            sShape.lineTo(-topLen, height * 0.72);
            sShape.lineTo(0, height);
            sShape.closePath();
            const sGeo = new THREE.ShapeGeometry(sShape, 6);
            sGeo.rotateY(-Math.PI / 2); // +X -> +Z so -X sweeps aft toward -Z
            return { sGeo, mesh: new THREE.Mesh(sGeo, junkSailMat) };
          };

          const foreSail = makeJunkSailMesh(0.24, 0.06, 0.145);
          foreSail.mesh.position.set(0, 0.13, 0.135);
          foreSail.mesh.rotation.y = 0.11;
          vehicle.add(foreSail.mesh);

          const mainSail = makeJunkSailMesh(0.31, 0.075, 0.175);
          mainSail.mesh.position.set(0, 0.145, -0.03);
          mainSail.mesh.rotation.y = 0.09;
          vehicle.add(mainSail.mesh);

          // 7) Crisp white triangular staysails (jibs) ahead of both masts
          const jibShape = new THREE.Shape();
          jibShape.moveTo(0, 0);
          jibShape.lineTo(0.085, 0.01);
          jibShape.lineTo(0, 0.21);
          jibShape.closePath();
          const jibGeo = new THREE.ShapeGeometry(jibShape);
          jibGeo.rotateY(-Math.PI / 2);
          const foreJib = new THREE.Mesh(jibGeo, jibSailMat);
          foreJib.position.set(0, 0.135, 0.14);
          const mainJib = new THREE.Mesh(jibGeo, jibSailMat);
          mainJib.position.set(0, 0.15, -0.025);
          mainJib.scale.set(1.1, 1.22, 1);
          vehicle.add(foreJib, mainJib);

          disposables.push(
            hullGeo,
            trimGeo,
            deckGeo,
            cabinGeo,
            roofGeo,
            winGeo,
            bowspritGeo,
            sternNestGeo,
            foreMastGeo,
            mainMastGeo,
            foreSail.sGeo,
            mainSail.sGeo,
            jibGeo,
          );
        } else if (transportType === 'ship') {
          // Modern Container Cargo Ship matching reference (sky-blue hull, red keel, colorful containers, aft bridge)
          const hullBlueMat = new THREE.MeshStandardMaterial({
            color: 0x1da1e0,
            roughness: 0.34,
            metalness: 0.28,
          });
          const keelRedMat = new THREE.MeshStandardMaterial({
            color: 0xdc2626,
            roughness: 0.48,
            metalness: 0.14,
          });
          const deckRedMat = new THREE.MeshStandardMaterial({
            color: 0x7f1d1d,
            roughness: 0.7,
            metalness: 0.06,
          });
          const containerMat = new THREE.MeshStandardMaterial({
            map: cargoContainersTex,
            color: 0xffffff,
            roughness: 0.48,
            metalness: 0.22,
          });
          const bridgeWhiteMat = new THREE.MeshStandardMaterial({
            color: 0xf8fafc,
            roughness: 0.42,
            metalness: 0.1,
          });
          const bridgeGoldMat = new THREE.MeshStandardMaterial({
            color: 0xfacc15,
            roughness: 0.38,
            metalness: 0.25,
          });
          const darkGlassMat = new THREE.MeshStandardMaterial({
            color: 0x0f172a,
            roughness: 0.12,
            metalness: 0.78,
          });
          disposables.push(
            hullBlueMat,
            keelRedMat,
            deckRedMat,
            containerMat,
            bridgeWhiteMat,
            bridgeGoldMat,
            darkGlassMat,
          );

          // 1) Sculpted sky-blue cargo hull (wide rounded stern -Z, pointed bow +Z)
          const cargoShape = new THREE.Shape();
          cargoShape.moveTo(0, 0.34);
          cargoShape.quadraticCurveTo(0.085, 0.21, 0.088, 0.06);
          cargoShape.lineTo(0.088, -0.24);
          cargoShape.quadraticCurveTo(0.082, -0.31, 0, -0.315);
          cargoShape.quadraticCurveTo(-0.082, -0.31, -0.088, -0.24);
          cargoShape.lineTo(-0.088, 0.06);
          cargoShape.quadraticCurveTo(-0.085, 0.21, 0, 0.34);

          const blueHullGeo = new THREE.ExtrudeGeometry(cargoShape, {
            depth: 0.058,
            bevelEnabled: true,
            bevelThickness: 0.008,
            bevelSize: 0.006,
            bevelSegments: 2,
          });
          blueHullGeo.rotateX(Math.PI / 2);
          const blueHull = new THREE.Mesh(blueHullGeo, hullBlueMat);
          blueHull.position.set(0, 0.068, 0);
          vehicle.add(blueHull);

          // 2) Crimson red lower boot-top keel + bulbous bow tip
          const redKeelGeo = new THREE.ExtrudeGeometry(cargoShape, {
            depth: 0.018,
            bevelEnabled: false,
          });
          redKeelGeo.rotateX(Math.PI / 2);
          const redKeel = new THREE.Mesh(redKeelGeo, keelRedMat);
          redKeel.position.set(0, 0.022, 0);
          vehicle.add(redKeel);

          // 3) Brick-red cargo main deck
          const deckGeo = new THREE.BoxGeometry(0.145, 0.014, 0.48);
          const deck = new THREE.Mesh(deckGeo, deckRedMat);
          deck.position.set(0, 0.072, 0.0);
          vehicle.add(deck);

          // 4) Three stepped tiers of colorful corrugated shipping containers
          const contMainGeo = new THREE.BoxGeometry(0.14, 0.078, 0.28);
          const contMain = new THREE.Mesh(contMainGeo, containerMat);
          contMain.position.set(0, 0.118, -0.025);
          vehicle.add(contMain);

          const contUpperGeo = new THREE.BoxGeometry(0.132, 0.042, 0.16);
          const contUpper = new THREE.Mesh(contUpperGeo, containerMat);
          contUpper.position.set(0, 0.172, -0.055);
          vehicle.add(contUpper);

          const contForeGeo = new THREE.BoxGeometry(0.112, 0.052, 0.13);
          const contFore = new THREE.Mesh(contForeGeo, containerMat);
          contFore.position.set(0, 0.104, 0.175);
          vehicle.add(contFore);

          // 5) Tall white/gold aft bridge superstructure + dark bridge windows + funnel smokestack
          const towerGeo = new THREE.BoxGeometry(0.115, 0.135, 0.068);
          const tower = new THREE.Mesh(towerGeo, bridgeWhiteMat);
          tower.position.set(0, 0.145, -0.205);
          vehicle.add(tower);

          const bridgeWingGeo = new THREE.BoxGeometry(0.165, 0.018, 0.036);
          const bridgeWing = new THREE.Mesh(bridgeWingGeo, bridgeGoldMat);
          bridgeWing.position.set(0, 0.208, -0.195);
          vehicle.add(bridgeWing);

          const glassGeo = new THREE.BoxGeometry(0.155, 0.012, 0.039);
          const glass = new THREE.Mesh(glassGeo, darkGlassMat);
          glass.position.set(0, 0.205, -0.193);
          vehicle.add(glass);

          const funnelGeo = new THREE.CylinderGeometry(0.016, 0.022, 0.065, 8);
          const funnel = new THREE.Mesh(funnelGeo, darkGlassMat);
          funnel.position.set(0, 0.235, -0.245);
          vehicle.add(funnel);

          const mastGeo = new THREE.CylinderGeometry(0.004, 0.006, 0.075, 6);
          const mast = new THREE.Mesh(mastGeo, bridgeWhiteMat);
          mast.position.set(0, 0.252, -0.195);
          vehicle.add(mast);

          disposables.push(
            blueHullGeo,
            redKeelGeo,
            deckGeo,
            contMainGeo,
            contUpperGeo,
            contForeGeo,
            towerGeo,
            bridgeWingGeo,
            glassGeo,
            funnelGeo,
            mastGeo,
          );
        } else if (transportType === 'plane') {
          // Sleek Swept-Wing Jet Aircraft (Lathe fuselage + swept bevel wings + twin turbofans + tailfin)
          const bodyMat = new THREE.MeshStandardMaterial({
            color: 0xf1f5f9,
            roughness: 0.24,
            metalness: 0.48,
          });
          const liveryMat = new THREE.MeshStandardMaterial({
            color: accentHex,
            roughness: 0.34,
            metalness: 0.38,
          });
          const glassMat = new THREE.MeshStandardMaterial({
            color: 0x0f172a,
            roughness: 0.1,
            metalness: 0.85,
          });
          const engineDarkMat = new THREE.MeshStandardMaterial({
            color: 0x1e293b,
            roughness: 0.45,
            metalness: 0.65,
          });
          disposables.push(bodyMat, liveryMat, glassMat, engineDarkMat);

          // 1) Lathe aerodynamic fuselage (+Z nose to -Z tail)
          const fusePts: THREE.Vector2[] = [
            new THREE.Vector2(0.001, -0.27),
            new THREE.Vector2(0.016, -0.20),
            new THREE.Vector2(0.036, -0.09),
            new THREE.Vector2(0.042, 0.03),
            new THREE.Vector2(0.041, 0.15),
            new THREE.Vector2(0.031, 0.215),
            new THREE.Vector2(0.015, 0.255),
            new THREE.Vector2(0.001, 0.272),
          ];
          const fuseGeo = new THREE.LatheGeometry(fusePts, 16);
          fuseGeo.rotateX(Math.PI / 2);
          const fuse = new THREE.Mesh(fuseGeo, bodyMat);
          vehicle.add(fuse);

          // 2) Colored fuselage livery stripe + dark cockpit windshield
          const stripeGeo = new THREE.CylinderGeometry(0.0425, 0.0425, 0.22, 12);
          stripeGeo.rotateX(Math.PI / 2);
          const stripe = new THREE.Mesh(stripeGeo, liveryMat);
          stripe.scale.set(1, 0.22, 1);
          stripe.position.set(0, 0.006, 0.04);
          vehicle.add(stripe);

          const cockpitGeo = new THREE.BoxGeometry(0.034, 0.016, 0.045);
          const cockpit = new THREE.Mesh(cockpitGeo, glassMat);
          cockpit.position.set(0, 0.025, 0.192);
          cockpit.rotation.x = 0.35;
          vehicle.add(cockpit);

          // 3) Swept main wings (right & left ExtrudeGeometry airfoils)
          const wingShape = new THREE.Shape();
          wingShape.moveTo(0.025, 0.085);
          wingShape.lineTo(0.285, -0.075);
          wingShape.lineTo(0.285, -0.118);
          wingShape.lineTo(0.025, -0.038);
          wingShape.closePath();
          const wingExtrudeGeo = new THREE.ExtrudeGeometry(wingShape, {
            depth: 0.011,
            bevelEnabled: true,
            bevelThickness: 0.003,
            bevelSize: 0.003,
            bevelSegments: 1,
          });
          wingExtrudeGeo.rotateX(-Math.PI / 2);

          const rightWing = new THREE.Mesh(wingExtrudeGeo, bodyMat);
          rightWing.rotation.z = 0.05;
          const leftWing = new THREE.Mesh(wingExtrudeGeo, bodyMat);
          leftWing.scale.x = -1;
          leftWing.rotation.z = -0.05;
          vehicle.add(rightWing, leftWing);

          // Winglet tips in accent livery
          const wingletGeo = new THREE.BoxGeometry(0.008, 0.034, 0.042);
          const rWinglet = new THREE.Mesh(wingletGeo, liveryMat);
          rWinglet.position.set(0.285, 0.025, -0.095);
          rWinglet.rotation.z = -0.22;
          const lWinglet = new THREE.Mesh(wingletGeo, liveryMat);
          lWinglet.position.set(-0.285, 0.025, -0.095);
          lWinglet.rotation.z = 0.22;
          vehicle.add(rWinglet, lWinglet);

          // 4) Twin under-wing turbofan engine pods
          const engGeo = new THREE.CylinderGeometry(0.017, 0.015, 0.075, 10);
          engGeo.rotateX(Math.PI / 2);
          const engCoreGeo = new THREE.CylinderGeometry(0.013, 0.013, 0.078, 8);
          engCoreGeo.rotateX(Math.PI / 2);
          for (const xSign of [-1, 1]) {
            const pod = new THREE.Mesh(engGeo, bodyMat);
            pod.position.set(xSign * 0.115, -0.016, 0.035);
            const core = new THREE.Mesh(engCoreGeo, engineDarkMat);
            core.position.set(xSign * 0.115, -0.016, 0.036);
            vehicle.add(pod, core);
          }

          // 5) Swept vertical tail stabilizer + horizontal tailplanes
          const vTailShape = new THREE.Shape();
          vTailShape.moveTo(0, 0);
          vTailShape.lineTo(0.085, 0);
          vTailShape.lineTo(0.015, 0.115);
          vTailShape.lineTo(-0.03, 0.115);
          vTailShape.closePath();
          const vTailGeo = new THREE.ExtrudeGeometry(vTailShape, {
            depth: 0.008,
            bevelEnabled: false,
          });
          vTailGeo.rotateY(-Math.PI / 2);
          const vTail = new THREE.Mesh(vTailGeo, liveryMat);
          vTail.position.set(0.004, 0.015, -0.245);
          vehicle.add(vTail);

          const hTailGeo = new THREE.BoxGeometry(0.175, 0.008, 0.044);
          const hTail = new THREE.Mesh(hTailGeo, bodyMat);
          hTail.position.set(0, 0.012, -0.22);
          vehicle.add(hTail);

          disposables.push(
            fuseGeo,
            stripeGeo,
            cockpitGeo,
            wingExtrudeGeo,
            wingletGeo,
            engGeo,
            engCoreGeo,
            vTailGeo,
            hTailGeo,
          );
        } else if (transportType === 'foot') {
          // On-Foot Marching Infantry Squad (3 soldiers in tactical formation — NO tank, NO ship)
          const tunicMat = new THREE.MeshStandardMaterial({
            color: kind === 'military' ? 0x4d7c0f : 0x0284c7,
            roughness: 0.82,
            metalness: 0.05,
          });
          const helmetMat = new THREE.MeshStandardMaterial({
            color: kind === 'military' ? (isPlayer ? 0xca8a04 : 0x365314) : 0xfacc15,
            roughness: 0.42,
            metalness: 0.3,
          });
          const skinMat = new THREE.MeshStandardMaterial({
            color: 0xf1c27d,
            roughness: 0.72,
            metalness: 0.0,
          });
          const gearMat = new THREE.MeshStandardMaterial({
            color: 0x27272a,
            roughness: 0.55,
            metalness: 0.45,
          });
          const basePadMat = new THREE.MeshStandardMaterial({
            color: 0x785a3a,
            roughness: 0.94,
            metalness: 0.0,
          });
          disposables.push(tunicMat, helmetMat, skinMat, gearMat, basePadMat);

          const padGeo = new THREE.CylinderGeometry(0.145, 0.155, 0.012, 16);
          const pad = new THREE.Mesh(padGeo, basePadMat);
          pad.position.set(0, 0.006, 0);
          vehicle.add(pad);

          const legGeo = new THREE.BoxGeometry(0.018, 0.048, 0.02);
          const torsoGeo = new THREE.BoxGeometry(0.048, 0.058, 0.028);
          const packGeo = new THREE.BoxGeometry(0.036, 0.042, 0.016);
          const headGeo = new THREE.SphereGeometry(0.018, 10, 8);
          const helmGeo = new THREE.SphereGeometry(0.022, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58);
          const rifleGeo = new THREE.BoxGeometry(0.009, 0.01, 0.088);

          const offsets: Array<[number, number, number]> = [
            [0, 0.012, 0.065],
            [-0.062, 0.012, -0.045],
            [0.062, 0.012, -0.045],
          ];
          for (const [sx, sy, sz] of offsets) {
            const soldier = new THREE.Group();
            soldier.position.set(sx, sy, sz);

            const legL = new THREE.Mesh(legGeo, gearMat);
            legL.position.set(-0.012, 0.024, 0.008);
            legL.rotation.x = 0.22;
            const legR = new THREE.Mesh(legGeo, gearMat);
            legR.position.set(0.012, 0.024, -0.008);
            legR.rotation.x = -0.22;

            const torso = new THREE.Mesh(torsoGeo, tunicMat);
            torso.position.set(0, 0.072, 0);

            const pack = new THREE.Mesh(packGeo, gearMat);
            pack.position.set(0, 0.076, -0.022);

            const head = new THREE.Mesh(headGeo, skinMat);
            head.position.set(0, 0.114, 0);

            const helm = new THREE.Mesh(helmGeo, helmetMat);
            helm.position.set(0, 0.118, 0);

            const rifle = new THREE.Mesh(rifleGeo, gearMat);
            rifle.position.set(0.026, 0.076, 0.032);
            rifle.rotation.x = -0.18;

            soldier.add(legL, legR, torso, pack, head, helm, rifle);
            vehicle.add(soldier);
          }

          disposables.push(padGeo, legGeo, torsoGeo, packGeo, headGeo, helmGeo, rifleGeo);
        } else {
          // APC / Ground carrier fallback
          const bodyMat = new THREE.MeshStandardMaterial({
            color: accentHex,
            roughness: 0.48,
            metalness: 0.35,
          });
          const trimMat = new THREE.MeshStandardMaterial({
            color: 0xfbbf24,
            roughness: 0.38,
            metalness: 0.42,
          });
          const darkMat = new THREE.MeshStandardMaterial({
            color: 0x0f172a,
            roughness: 0.72,
            metalness: 0.2,
          });
          disposables.push(bodyMat, trimMat, darkMat);

          const chassisGeo = new THREE.BoxGeometry(0.13, 0.06, 0.24);
          const chassis = new THREE.Mesh(chassisGeo, bodyMat);
          chassis.position.set(0, 0.045, 0);
          vehicle.add(chassis);

          const turretGeo = new THREE.CylinderGeometry(0.042, 0.05, 0.042, 8);
          const turret = new THREE.Mesh(turretGeo, trimMat);
          turret.position.set(0, 0.09, -0.01);
          vehicle.add(turret);

          const wheelGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.016, 10);
          wheelGeo.rotateZ(Math.PI / 2);
          for (const wx of [-0.07, 0.07]) {
            for (const wz of [-0.08, 0, 0.08]) {
              const wMesh = new THREE.Mesh(wheelGeo, darkMat);
              wMesh.position.set(wx, 0.022, wz);
              vehicle.add(wMesh);
            }
          }
          disposables.push(chassisGeo, turretGeo, wheelGeo);
        }

        return { vehicle, disposables };
      }

      interface ProjectedRouteData {
        mv: WorldMovementInput;
        fromX: number;
        fromZ: number;
        toX: number;
        toZ: number;
      }
      interface FinishingRouteEntry {
        route: ProjectedRouteData;
        startProg: number;
        curProg: number;
        startedAtMs: number;
        durationMs: number;
      }
      let activeProjectedRoutes: ProjectedRouteData[] = [];
      let prevProjectedById = new Map<string, ProjectedRouteData>();
      const finishingRoutes = new Map<string, FinishingRouteEntry>();
      let pinsDirty = true;

      function rebuildRouteLines(): void {
        pinsDirty = true;
        const list = propsRef.current.activeMovements || [];
        const nextIds = new Set(list.map((m) => m.id));
        const nowMs = performance.now();

        // Any movement that just completed in simulation finishes its visual flight all the way to the destination capital
        for (const [oldId, oldRoute] of prevProjectedById.entries()) {
          if (!nextIds.has(oldId) && !finishingRoutes.has(oldId)) {
            const anim = movementAnimMap.get(oldId);
            const len = Math.hypot(oldRoute.toX - oldRoute.fromX, oldRoute.toZ - oldRoute.fromZ);
            if (len >= 0.02) {
              const startProg = THREE.MathUtils.clamp(anim ? anim.smoothProg : 0.72, 0.05, 0.99);
              const durationMs = Math.max(420, Math.min(920, Math.round((1 - startProg) * 1450)));
              finishingRoutes.set(oldId, {
                route: oldRoute,
                startProg,
                curProg: startProg,
                startedAtMs: nowMs,
                durationMs,
              });
            }
            movementAnimMap.delete(oldId);
          }
        }

        activeProjectedRoutes = [];
        const nextProjectedById = new Map<string, ProjectedRouteData>();
        for (const mv of list) {
          finishingRoutes.delete(mv.id);
          const [fx, fz] = robinsonToMapXZ(mv.fromLon, mv.fromLat);
          const [tx, tz] = robinsonToMapXZ(mv.toLon, mv.toLat);
          const route: ProjectedRouteData = { mv, fromX: fx, fromZ: fz, toX: tx, toZ: tz };
          activeProjectedRoutes.push(route);
          nextProjectedById.set(mv.id, route);
        }
        prevProjectedById = nextProjectedById;

        clearMovementVehicles();
        const pos: number[] = [];
        const col: number[] = [];
        const y = LAND_TOP_Y + 0.04;

        const routesToRender: Array<{ route: ProjectedRouteData; isFinishing: boolean; curProg?: number }> = [
          ...activeProjectedRoutes.map((route) => ({ route, isFinishing: false })),
          ...Array.from(finishingRoutes.values()).map((f) => ({
            route: f.route,
            isFinishing: true,
            curProg: f.curProg,
          })),
        ];

        for (const item of routesToRender) {
          const { route, isFinishing, curProg } = item;
          const { mv, fromX: fx, fromZ: fz, toX: tx, toZ: tz } = route;

          const dx = tx - fx;
          const dz = tz - fz;
          const len = Math.hypot(dx, dz);
          if (len < 0.02) continue;

          const isPlayer = mv.isPlayerInvolved !== false;
          const r = mv.kind === 'military' ? (isPlayer ? 0.96 : 0.92) : isPlayer ? 0.16 : 0.22;
          const g = mv.kind === 'military' ? (isPlayer ? 0.25 : 0.44) : isPlayer ? 0.84 : 0.68;
          const b = mv.kind === 'military' ? (isPlayer ? 0.25 : 0.12) : isPlayer ? 0.56 : 0.9;

          const arcHeight =
            mv.transportType === 'plane'
              ? Math.min(0.65, Math.max(0.14, len * 0.1))
              : mv.transportType === 'foot' || mv.transportType === 'apc'
                ? 0.02
                : Math.min(0.12, Math.max(0.03, len * 0.015));
          const segs = Math.max(16, Math.min(44, Math.round(len * 8)));
          for (let i = 0; i < segs; i++) {
            const t0 = i / segs;
            const t1 = (i + 1) / segs;
            const arc0 = Math.sin(t0 * Math.PI) * arcHeight;
            const arc1 = Math.sin(t1 * Math.PI) * arcHeight;
            pos.push(
              fx + dx * t0,
              y + arc0,
              fz + dz * t0,
              fx + dx * t1,
              y + arc1,
              fz + dz * t1,
            );
            const bright0 = 0.65 + 0.35 * Math.sin(t0 * Math.PI);
            const bright1 = 0.65 + 0.35 * Math.sin(t1 * Math.PI);
            col.push(
              Math.min(1, r * bright0),
              Math.min(1, g * bright0),
              Math.min(1, b * bright0),
              Math.min(1, r * bright1),
              Math.min(1, g * bright1),
              Math.min(1, b * bright1),
            );
          }

          const ringColor = new THREE.Color(r, g, b);
          const ringGeo = new THREE.RingGeometry(0.1, 0.155, 24);
          ringGeo.rotateX(-Math.PI / 2);
          const ringMat = new THREE.MeshBasicMaterial({
            color: ringColor,
            transparent: true,
            opacity: 0.82,
            side: THREE.DoubleSide,
          });
          const ringStart = new THREE.Mesh(ringGeo, ringMat);
          ringStart.position.set(fx, y + 0.005, fz);
          movementGroup.add(ringStart);

          const ringEnd = new THREE.Mesh(ringGeo, ringMat);
          ringEnd.position.set(tx, y + 0.005, tz);
          movementGroup.add(ringEnd);

          const { vehicle, disposables } = buildProceduralVehicle(
            mv.kind,
            mv.transportType,
            isPlayer,
          );
          disposables.push(ringGeo, ringMat);
          const totalS = Math.max(1, mv.totalTravelSeconds);
          const existingAnim = movementAnimMap.get(mv.id);
          const initProg = isFinishing
            ? THREE.MathUtils.clamp(curProg ?? 0.85, 0, 1)
            : existingAnim
              ? existingAnim.smoothProg
              : THREE.MathUtils.clamp((totalS - mv.remainingSeconds) / totalS, 0, 0.98);
          const initArc = Math.sin(initProg * Math.PI) * arcHeight;
          vehicle.position.set(fx + dx * initProg, y + initArc + 0.04, fz + dz * initProg);
          vehicle.lookAt(tx + dx * 0.02, y + 0.04, tz + dz * 0.02);
          movementGroup.add(vehicle);

          const entry: MovementVehicle3D = {
            id: mv.id,
            vehicle,
            ringStart,
            ringEnd,
            disposables,
          };
          movementVehicleEntries.push(entry);
          movementVehicleById.set(mv.id, entry);
        }

        routeLineGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        routeLineGeo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
        routeLineGeo.computeBoundingSphere();
        routeLines.visible = routesToRender.length > 0;
        movementGroup.visible = routesToRender.length > 0;
      }

      // Emit country seeds immediately so App builds gameState right away
      propsRef.current.onMeshesReady(
        countryDataList.map((d) => ({
          id: d.id,
          rawName: d.rawName,
          centroidLon: d.centroidLon,
          centroidLat: d.centroidLat,
        })),
      );

      // Load full Google-Maps-grade Admin-1 borders & 4,588 provinces
      let cancelled = false;
      fetch('/data/admin1-provinces.json')
        .then((res) => (res.ok ? res.json() : null))
        .then((payload: Admin1RawPayload | null) => {
          if (cancelled || !payload) return;
          const verts: number[] = [];
          const segsXZ: number[] = [];
          for (const line of payload.lines) {
            if (!Array.isArray(line) || line.length < 4) continue;
            for (let i = 0; i + 3 < line.length; i += 2) {
              const lonA = line[i];
              const latA = line[i + 1];
              const lonB = line[i + 2];
              const latB = line[i + 3];
              if (
                !Number.isFinite(lonA) ||
                !Number.isFinite(latA) ||
                !Number.isFinite(lonB) ||
                !Number.isFinite(latB)
              ) {
                continue;
              }
              if (Math.abs(lonB - lonA) > 160) continue;
              const [ax, az] = robinsonToMapXZ(lonA, latA);
              const [bx, bz] = robinsonToMapXZ(lonB, latB);
              if (
                Number.isFinite(ax) &&
                Number.isFinite(az) &&
                Number.isFinite(bx) &&
                Number.isFinite(bz)
              ) {
                verts.push(ax, PROVINCE_BORDER_Y, az, bx, PROVINCE_BORDER_Y, bz);
                segsXZ.push(ax, az, bx, bz);
              }
            }
          }
          provSegsXZ = new Float32Array(segsXZ);
          provBorderGeo.setAttribute(
            'position',
            new THREE.Float32BufferAttribute(verts, 3),
          );
          provBorderGeo.computeBoundingSphere();
          staticProvinces = buildStaticProvinces(payload.provinces);
          provincesByIso2.clear();
          for (const p of staticProvinces) {
            let bucket = provincesByIso2.get(p.iso2);
            if (!bucket) {
              bucket = [];
              provincesByIso2.set(p.iso2, bucket);
            }
            bucket.push(p);
          }
          propsRef.current.onProvincesLoaded?.(staticProvinces);
          pinsDirty = true;
          sceneApiRef.current?.syncVisuals();
          sceneApiRef.current?.requestRender();
        })
        .catch(() => {
          // Graceful fallback if offline
        });

      const raycaster = new THREE.Raycaster();
      const pointerNdc = new THREE.Vector2();
      const _fromTarget = new THREE.Vector3();
      const _fromCamPos = new THREE.Vector3();
      const _goalTarget = new THREE.Vector3();
      const _goalCamPos = new THREE.Vector3();
      const _pinWorld = new THREE.Vector3();
      const _pinProj = new THREE.Vector3();

      let flyActive = false;
      let flyStartMs = 0;
      const FLY_DURATION_MS = isSoftwareGl ? 220 : 420;
      let lastCityScale = -1;
      let frameId = 0;
      let renderBusy = false;
      let renderDirty = false;
      let lastTime = performance.now();
      const heldKeys = new Set<string>();

      const _mvPos = new THREE.Vector3();
      const _mvNextPos = new THREE.Vector3();

      function updateCityAndModelScales(camDist: number): void {
        const dotScale = THREE.MathUtils.clamp(camDist / 28, 0.08, 0.95);
        if (Math.abs(dotScale - lastCityScale) >= 0.015) {
          lastCityScale = dotScale;
          const glowScaleFactor = THREE.MathUtils.clamp(camDist / 24, 0.22, 0.92);

          capitals.forEach((c, idx) => {
            dummy.position.set(c.wx, BORDER_Y + 0.008, c.wz);
            dummy.scale.set(dotScale, 1, dotScale);
            dummy.updateMatrix();
            capInst.setMatrixAt(idx, dummy.matrix);
          });
          capInst.instanceMatrix.needsUpdate = true;

          cities.forEach((c, idx) => {
            dummy.position.set(c.wx, BORDER_Y + 0.006, c.wz);
            dummy.scale.set(dotScale, 1, dotScale);
            dummy.updateMatrix();
            cityInst.setMatrixAt(idx, dummy.matrix);
          });
          cityInst.instanceMatrix.needsUpdate = true;

          staticCities.forEach((c, idx) => {
            const popScale =
              (c.isCapital
                ? 0.8 + Math.min(0.65, c.populationM * 0.025)
                : 0.58 + Math.min(0.55, c.populationM * 0.02)) * glowScaleFactor;
            dummy.position.set(c.wx, BORDER_Y + 0.004, c.wz);
            dummy.scale.set(popScale, 1, popScale);
            dummy.updateMatrix();
            glowInst.setMatrixAt(idx, dummy.matrix);
          });
          glowInst.instanceMatrix.needsUpdate = true;
        }

        if (movementVehicleEntries.length > 0) {
          const vehicleScale = THREE.MathUtils.clamp(camDist / 16.5, 0.34, 1.45);
          const ringScale = THREE.MathUtils.clamp(camDist / 19, 0.45, 1.65);
          for (const entry of movementVehicleEntries) {
            entry.vehicle.scale.setScalar(vehicleScale);
            entry.ringStart.scale.setScalar(ringScale);
            entry.ringEnd.scale.setScalar(ringScale);
          }
        }
      }

      const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));

      function getDynamicMaxDist(): number {
        const maxByW = MAP_HALF_W / (Math.max(0.35, camera.aspect) * tanHalfFov);
        const maxByH = MAP_RECT_HALF_H / tanHalfFov;
        return Math.max(controls.minDistance + 2, Math.min(DEFAULT_2D_DIST, maxByW, maxByH));
      }

      function getClampBounds(dist: number): {
        minX: number;
        maxX: number;
        minZ: number;
        maxZ: number;
      } {
        const visHalfH = dist * tanHalfFov;
        const visHalfW = visHalfH * camera.aspect;
        const slackX = Math.max(0, MAP_HALF_W - visHalfW);
        const slackZ = Math.max(0, MAP_RECT_HALF_H - visHalfH);
        return {
          minX: -slackX,
          maxX: slackX,
          minZ: MAP_RECT_CENTER_Z - slackZ,
          maxZ: MAP_RECT_CENTER_Z + slackZ,
        };
      }

      function clampTargetToMap(): void {
        if (propsRef.current.screenState === 'title') return;
        const maxAllowed = getDynamicMaxDist();
        controls.maxDistance = maxAllowed;
        const rawDist = camera.position.distanceTo(controls.target);
        const dist = THREE.MathUtils.clamp(rawDist, controls.minDistance, maxAllowed);
        const { minX, maxX, minZ, maxZ } = getClampBounds(dist);
        const cx = THREE.MathUtils.clamp(controls.target.x, minX, maxX);
        const cz = THREE.MathUtils.clamp(controls.target.z, minZ, maxZ);
        controls.target.set(cx, 0, cz);
        camera.position.set(cx, dist, cz + dist * 0.001);
      }

      function afterDraw(cb: () => void): void {
        const hasSmoothAnim =
          flyActive ||
          heldKeys.size > 0 ||
          (activeProjectedRoutes.length > 0 && (propsRef.current.simSpeed ?? 1) > 0) ||
          conquestSnapMap.size > 0;
        if (hasSmoothAnim) {
          // Let requestAnimationFrame drive smooth 60fps VSync cadence directly with zero setTimeout jitter
          cb();
          return;
        }
        const cadence = 64;
        try {
          const gl = renderer.getContext() as WebGL2RenderingContext;
          if (!gl || gl.isContextLost?.() || typeof gl.fenceSync !== 'function') {
            frameId = window.setTimeout(cb, cadence);
            return;
          }
          const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
          if (!sync) {
            frameId = window.setTimeout(cb, cadence);
            return;
          }
          gl.flush();
          const poll = () => {
            if (cancelled || gl.isContextLost?.()) {
              frameId = window.setTimeout(cb, cadence);
              return;
            }
            const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
            if (state === gl.UNSIGNALED) {
              frameId = window.setTimeout(poll, 4);
            } else {
              gl.deleteSync(sync);
              frameId = window.setTimeout(cb, cadence);
            }
          };
          frameId = window.setTimeout(poll, 4);
        } catch {
          frameId = window.setTimeout(cb, cadence);
        }
      }

      /**
       * Projects all currently active pins synchronously on every rendered frame with ZERO
       * viewport-edge neighbor culling so every label stays locked at its fixed geographic coordinates.
       */
      function computeVisiblePins(): void {
        const cb = propsRef.current.onPinsUpdate;
        if (!cb || propsRef.current.screenState !== 'playing') return;

        const w = renderer.domElement.clientWidth;
        const h = renderer.domElement.clientHeight;
        const camDist = camera.position.distanceTo(controls.target);

        const cPins: CountryPin[] = [];
        const {
          playerCountryId: pId,
          selectedCountryId: sId,
          countriesState: cMap,
          occupiedProvinces: occList,
        } = propsRef.current;

        const occByCountry = new Map<string, Set<string>>();
        for (const occ of occList || []) {
          let set = occByCountry.get(occ.originalCountryId);
          if (!set) {
            set = new Set<string>();
            occByCountry.set(occ.originalCountryId, set);
          }
          set.add(occ.provinceId);
        }

        const pinCountryIds = new Set<string>();
        if (pId) pinCountryIds.add(pId);
        if (sId) pinCountryIds.add(sId);
        for (const [origId, occSet] of occByCountry.entries()) {
          const meta = cMap[origId];
          if (!meta) continue;
          const provs = provincesByIso2.get(meta.iso2);
          if (provs && provs.length > 0 && occSet.size >= provs.length) {
            pinCountryIds.add(origId);
          }
        }

        const playerMetaForPin = cMap[pId];
        for (const id of pinCountryIds) {
          const entry = countryMeshMap.get(id);
          const meta = cMap[id];
          if (!entry || !meta) continue;
          const [wx, wz] = robinsonToMapXZ(entry.data.centroidLon, entry.data.centroidLat);
          _pinWorld.set(wx, LAND_TOP_Y + 0.02, wz);
          _pinProj.copy(_pinWorld).project(camera);
          if (_pinProj.z < -1 || _pinProj.z > 1) continue;
          const sx = ((_pinProj.x + 1) * 0.5) * w;
          const sy = ((-_pinProj.y + 1) * 0.5) * h;
          if (sx < -60 || sx > w + 60 || sy < -40 || sy > h + 40) continue;

          const occSet = occByCountry.get(id);
          const countryProvs = provincesByIso2.get(meta.iso2);
          const isConquered = Boolean(
            id !== pId && occSet && countryProvs && countryProvs.length > 0 && occSet.size >= countryProvs.length,
          );

          cPins.push({
            id,
            iso2: meta.iso2,
            nameVi: meta.nameVi,
            x: Math.round(sx * 10) / 10,
            y: Math.round(sy * 10) / 10,
            isPlayer: id === pId,
            isSelected: id === sId,
            conqueredByIso2: isConquered ? playerMetaForPin?.iso2 : undefined,
            conqueredByNameVi: isConquered ? playerMetaForPin?.nameVi : undefined,
          });
        }

        const cityPins: CityPin[] = [];
        if (propsRef.current.showCities && camDist < 31) {
          for (const city of staticCities) {
            const isSelectedCap =
              city.isCapital && (city.countryId === pId || city.countryId === sId);
            if (!isSelectedCap && camDist > city.showAtDist) continue;
            _pinWorld.set(city.wx, BORDER_Y + 0.01, city.wz);
            _pinProj.copy(_pinWorld).project(camera);
            if (_pinProj.z < -1 || _pinProj.z > 1) continue;
            const sx = ((_pinProj.x + 1) * 0.5) * w;
            const sy = ((-_pinProj.y + 1) * 0.5) * h;
            if (sx < -60 || sx > w + 60 || sy < -30 || sy > h + 30) continue;

            cityPins.push({
              id: city.id,
              countryId: city.countryId,
              name: city.name,
              isCapital: city.isCapital,
              x: Math.round(sx * 10) / 10,
              y: Math.round(sy * 10) / 10,
            });
          }

          for (const pc of propsRef.current.promotedCities || []) {
            if (camDist > 24 && pc.countryId !== pId && pc.countryId !== sId) continue;
            const [wx, wz] = robinsonToMapXZ(pc.lon, pc.lat);
            _pinWorld.set(wx, BORDER_Y + 0.01, wz);
            _pinProj.copy(_pinWorld).project(camera);
            if (_pinProj.z < -1 || _pinProj.z > 1) continue;
            const sx = ((_pinProj.x + 1) * 0.5) * w;
            const sy = ((-_pinProj.y + 1) * 0.5) * h;
            if (sx < -60 || sx > w + 60 || sy < -30 || sy > h + 30) continue;

            cityPins.push({
              id: `promoted-${pc.provinceId}`,
              countryId: pc.countryId,
              name: pc.name,
              isCapital: false,
              isPromoted: true,
              x: Math.round(sx * 10) / 10,
              y: Math.round(sy * 10) / 10,
            });
          }
        }

        // Province names: shown only when zoomed closer (hidden completely when zoomed out)
        const provincePins: ProvincePin[] = [];
        const invMode = Boolean(propsRef.current.invasionMode);
        const selProvId = propsRef.current.selectedProvinceId;
        const provMaxCamDist = invMode ? 24.0 : 14.0;
        if (sId && camDist < provMaxCamDist) {
          const selectedMeta = cMap[sId];
          const selectedIso2 = selectedMeta?.iso2;
          const countryProvs = selectedIso2 ? provincesByIso2.get(selectedIso2) || [] : [];
          const showAllThreshold = countryProvs.length <= 32 ? provMaxCamDist : invMode ? 22.0 : 16.0;

          for (const prov of countryProvs) {
            const isSelProv = prov.id === selProvId;
            if (!isSelProv && camDist > showAllThreshold && !prov.isCapitalProvince && prov.showAtDist < 7.0) {
              continue;
            }
            _pinWorld.set(prov.wx, LAND_TOP_Y + 0.01, prov.wz);
            _pinProj.copy(_pinWorld).project(camera);
            if (_pinProj.z < -1 || _pinProj.z > 1) continue;
            const sx = ((_pinProj.x + 1) * 0.5) * w;
            const sy = ((-_pinProj.y + 1) * 0.5) * h;
            if (sx < -60 || sx > w + 60 || sy < -30 || sy > h + 30) continue;

            provincePins.push({
              id: prov.id,
              iso2: prov.iso2,
              name: prov.name,
              x: Math.round(sx * 10) / 10,
              y: Math.round(sy * 10) / 10,
              isSelected: isSelProv,
            });
          }
        }

        // 2D Resource & Power icons on map (shown for selected country, or player country when zoomed in)
        const resourcePins: ResourceMapPin[] = [];
        const resourceDistLimit = invMode ? 0 : sId ? 24.0 : 14.0;
        if (camDist < resourceDistLimit && activeResourcePinList.length > 0) {
          for (const rp of activeResourcePinList) {
            _pinWorld.set(rp.wx, LAND_TOP_Y + 0.02, rp.wz);
            _pinProj.copy(_pinWorld).project(camera);
            if (_pinProj.z < -1 || _pinProj.z > 1) continue;
            const sx = ((_pinProj.x + 1) * 0.5) * w;
            const sy = ((-_pinProj.y + 1) * 0.5) * h;
            if (sx < -60 || sx > w + 60 || sy < -30 || sy > h + 30) continue;
            resourcePins.push({
              id: rp.id,
              label: rp.label,
              sublabel: rp.sublabel,
              kind: rp.kind,
              x: Math.round(sx * 10) / 10,
              y: Math.round(sy * 10) / 10,
              activeExtraction: rp.activeExtraction,
            });
          }
        }

        // 2D Smooth Route & Transport movement pins (military expeditions & aid shipments)
        const movementPins = computeMovementPins(w, h);

        cb(cPins, cityPins, provincePins, resourcePins, movementPins);
      }

      function computeMovementPins(w: number, h: number): MovementPin[] {
        const movementPins: MovementPin[] = [];
        const combinedRoutes: Array<{ route: ProjectedRouteData; forcedProg?: number }> = [
          ...activeProjectedRoutes.map((route) => ({ route })),
          ...Array.from(finishingRoutes.values()).map((f) => ({
            route: f.route,
            forcedProg: f.curProg,
          })),
        ];

        for (const item of combinedRoutes) {
          const { route, forcedProg } = item;
          const { mv, fromX, fromZ, toX, toZ } = route;
          const anim = movementAnimMap.get(mv.id);
          const totalS = Math.max(1, mv.totalTravelSeconds);
          const baseProg = (totalS - mv.remainingSeconds) / totalS;
          const rawProg = forcedProg !== undefined ? forcedProg : anim ? anim.smoothProg : baseProg;
          const prog = THREE.MathUtils.clamp(rawProg, 0.0, 1.0);

          const dx = toX - fromX;
          const dz = toZ - fromZ;
          const len = Math.hypot(dx, dz);
          const arcY = Math.sin(prog * Math.PI) * Math.min(0.65, Math.max(0.12, len * 0.1));
          const curX = fromX + dx * prog;
          const curZ = fromZ + dz * prog;

          _pinWorld.set(fromX, LAND_TOP_Y + 0.04, fromZ);
          _pinProj.copy(_pinWorld).project(camera);
          const fSx = ((_pinProj.x + 1) * 0.5) * w;
          const fSy = ((-_pinProj.y + 1) * 0.5) * h;

          _pinWorld.set(toX, LAND_TOP_Y + 0.04, toZ);
          _pinProj.copy(_pinWorld).project(camera);
          const tSx = ((_pinProj.x + 1) * 0.5) * w;
          const tSy = ((-_pinProj.y + 1) * 0.5) * h;

          _pinWorld.set(curX, LAND_TOP_Y + 0.08 + arcY, curZ);
          _pinProj.copy(_pinWorld).project(camera);
          if (_pinProj.z < -1 || _pinProj.z > 1) continue;
          const cSx = ((_pinProj.x + 1) * 0.5) * w;
          const cSy = ((-_pinProj.y + 1) * 0.5) * h;
          if (cSx < -120 || cSx > w + 120 || cSy < -80 || cSy > h + 80) continue;

          const angleDeg = (Math.atan2(tSy - fSy, tSx - fSx) * 180) / Math.PI;
          movementPins.push({
            id: mv.id,
            kind: mv.kind,
            transportType: mv.transportType,
            fromName: mv.fromName,
            toName: mv.toName,
            fromX: Math.round(fSx * 10) / 10,
            fromY: Math.round(fSy * 10) / 10,
            toX: Math.round(tSx * 10) / 10,
            toY: Math.round(tSy * 10) / 10,
            curX: cSx,
            curY: cSy,
            angleDeg,
            remainingSeconds: forcedProg !== undefined ? 0 : mv.remainingSeconds,
            totalTravelSeconds: mv.totalTravelSeconds,
            detailLabel: mv.detailLabel,
            isPlayerInvolved: mv.isPlayerInvolved,
          });
        }
        return movementPins;
      }

      function stepScene(dt: number): boolean {
        let keepRunning = false;

        if (propsRef.current.screenState === 'title') {
          titleGlobeGroup.rotation.y += dt * 0.16;
          titleGlobeGroup.rotation.x = 0.2;
          orbitRing1.rotation.z += dt * 0.22;
          orbitRing2.rotation.z -= dt * 0.17;
          titleStarPoints.rotation.y += dt * 0.018;
          camera.position.set(0, 0.25, 16.0);
          camera.lookAt(0, 0, 0);
          keepRunning = true;
          return keepRunning;
        }

        const speed = propsRef.current.simSpeed ?? 1;
        const animTimeSec = performance.now() * 0.001;
        if (activeProjectedRoutes.length > 0) {
          const activeIds = new Set<string>();
          const lerpAlpha = 1 - Math.exp(-dt * (5.5 + speed * 1.8));
          const speedCap = Math.max(0.65, 0.35 * Math.max(1, speed));
          for (const route of activeProjectedRoutes) {
            const { mv, fromX, fromZ, toX, toZ } = route;
            activeIds.add(mv.id);
            const totalS = Math.max(1, mv.totalTravelSeconds);
            const simElapsed = Math.max(0, totalS - mv.remainingSeconds);
            let rec = movementAnimMap.get(mv.id);
            if (!rec) {
              const initElapsed = simElapsed;
              const initProg = THREE.MathUtils.clamp(initElapsed / totalS, 0.0, 0.99);
              rec = { elapsedSeconds: initElapsed, lastTotalSec: totalS, smoothProg: initProg };
              movementAnimMap.set(mv.id, rec);
            }
            if (rec.elapsedSeconds < simElapsed) {
              rec.elapsedSeconds = Math.min(
                simElapsed + speedCap,
                rec.elapsedSeconds +
                  (simElapsed - rec.elapsedSeconds) * Math.min(1, dt * (4.0 + speed * 1.5)),
              );
            }
            if (speed > 0) {
              const softCeil = Math.min(totalS, simElapsed + speedCap);
              const headroom = Math.max(0, softCeil - rec.elapsedSeconds);
              const rateFactor = headroom < 0.18 ? Math.max(0.25, headroom / 0.18) : 1;
              rec.elapsedSeconds = Math.min(
                softCeil,
                rec.elapsedSeconds + dt * speed * rateFactor,
              );
              keepRunning = true;
            }
            const targetProg = THREE.MathUtils.clamp(rec.elapsedSeconds / totalS, 0.0, 1.0);
            rec.smoothProg += (targetProg - rec.smoothProg) * lerpAlpha;
            if (Math.abs(targetProg - rec.smoothProg) > 0.00025) {
              keepRunning = true;
            }

            const vEntry = movementVehicleById.get(mv.id);
            if (vEntry) {
              const dx = toX - fromX;
              const dz = toZ - fromZ;
              const len = Math.hypot(dx, dz);
              const arcHeight =
                mv.transportType === 'plane'
                  ? Math.min(0.65, Math.max(0.14, len * 0.1))
                  : mv.transportType === 'foot' || mv.transportType === 'apc'
                    ? 0.02
                    : Math.min(0.12, Math.max(0.03, len * 0.015));
              const p0 = rec.smoothProg;
              const p1 = Math.min(1, p0 + 0.025);
              const yBase = LAND_TOP_Y + (mv.transportType === 'foot' ? 0.035 : 0.075);
              _mvPos.set(fromX + dx * p0, yBase + Math.sin(p0 * Math.PI) * arcHeight, fromZ + dz * p0);
              const lookX = p1 > p0 ? fromX + dx * p1 : toX + dx * 0.025;
              const lookZ = p1 > p0 ? fromZ + dz * p1 : toZ + dz * 0.025;
              _mvNextPos.set(lookX, yBase + Math.sin(p1 * Math.PI) * arcHeight, lookZ);
              vEntry.vehicle.position.copy(_mvPos);
              vEntry.vehicle.lookAt(_mvNextPos);
              if (mv.transportType === 'wooden_ship' || mv.transportType === 'ship') {
                vEntry.vehicle.rotateZ(Math.sin(animTimeSec * 2.2 * Math.max(1, speed * 0.4)) * 0.045);
              } else if (mv.transportType === 'foot' && speed > 0) {
                vEntry.vehicle.position.y += Math.abs(Math.sin(animTimeSec * 5.0 * Math.max(1, speed * 0.5))) * 0.014;
              }
            }
          }
          for (const k of movementAnimMap.keys()) {
            if (!activeIds.has(k)) movementAnimMap.delete(k);
          }
        } else if (movementAnimMap.size > 0) {
          movementAnimMap.clear();
        }

        if (finishingRoutes.size > 0) {
          const nowMs = performance.now();
          let finishedAny = false;
          for (const [fId, fEntry] of Array.from(finishingRoutes.entries())) {
            const rawT = Math.min(1, Math.max(0, (nowMs - fEntry.startedAtMs) / fEntry.durationMs));
            const eased = 1 - Math.pow(1 - rawT, 2);
            const curProg = fEntry.startProg + (1.0 - fEntry.startProg) * eased;
            fEntry.curProg = curProg;
            const vEntry = movementVehicleById.get(fId);
            if (vEntry) {
              const { fromX, fromZ, toX, toZ, mv } = fEntry.route;
              const dx = toX - fromX;
              const dz = toZ - fromZ;
              const len = Math.hypot(dx, dz);
              const arcHeight =
                mv.transportType === 'plane'
                  ? Math.min(0.65, Math.max(0.14, len * 0.1))
                  : mv.transportType === 'foot' || mv.transportType === 'apc'
                    ? 0.02
                    : Math.min(0.12, Math.max(0.03, len * 0.015));
              const yBase = LAND_TOP_Y + (mv.transportType === 'foot' ? 0.035 : 0.075);
              _mvPos.set(
                fromX + dx * curProg,
                yBase + Math.sin(curProg * Math.PI) * arcHeight,
                fromZ + dz * curProg,
              );
              const nextP = Math.min(1, curProg + 0.025);
              const lookX = nextP > curProg ? fromX + dx * nextP : toX + dx * 0.025;
              const lookZ = nextP > curProg ? fromZ + dz * nextP : toZ + dz * 0.025;
              _mvNextPos.set(lookX, yBase + Math.sin(nextP * Math.PI) * arcHeight, lookZ);
              vEntry.vehicle.position.copy(_mvPos);
              vEntry.vehicle.lookAt(_mvNextPos);
            }
            if (rawT >= 1) {
              finishingRoutes.delete(fId);
              finishedAny = true;
            } else {
              keepRunning = true;
            }
          }
          if (finishedAny) {
            rebuildRouteLines();
          }
        }

        if (conquestSnapMap.size > 0) {
          const now = performance.now();
          for (const [cid, startMs] of Array.from(conquestSnapMap.entries())) {
            const entry = countryMeshMap.get(cid);
            if (!entry) {
              conquestSnapMap.delete(cid);
              continue;
            }
            const t = (now - startMs) / 480;
            if (t >= 1) {
              entry.mesh.scale.set(1, 1, 1);
              entry.mesh.position.set(0, 0, 0);
              conquestSnapMap.delete(cid);
            } else {
              const pulse = Math.sin(t * Math.PI * 2.2) * Math.exp(-t * 4.5) * 0.085;
              const [cx, cz] = robinsonToMapXZ(entry.data.centroidLon, entry.data.centroidLat);
              const s = 1 + pulse * 0.48;
              entry.mesh.scale.set(s, 1, s);
              entry.mesh.position.set(cx * (1 - s), Math.max(0, pulse * 1.6), cz * (1 - s));
              keepRunning = true;
            }
          }
        }

        if (propsRef.current.screenState === 'playing' && heldKeys.size > 0) {
          const dist = camera.position.y;
          const panRate = dt * Math.max(0.8, dist * 0.65);
          let dx = 0;
          let dz = 0;
          if (heldKeys.has('KeyA') || heldKeys.has('ArrowLeft')) dx -= panRate;
          if (heldKeys.has('KeyD') || heldKeys.has('ArrowRight')) dx += panRate;
          if (heldKeys.has('KeyW') || heldKeys.has('ArrowUp')) dz -= panRate;
          if (heldKeys.has('KeyS') || heldKeys.has('ArrowDown')) dz += panRate;

          controls.target.x += dx;
          controls.target.z += dz;
          camera.position.x += dx;
          camera.position.z += dz;
          clampTargetToMap();
          pinsDirty = true;
          keepRunning = true;
        }

        if (flyActive) {
          const elapsed = performance.now() - flyStartMs;
          const rawT = Math.min(1, Math.max(0, elapsed / FLY_DURATION_MS));
          const eased = 1 - Math.pow(1 - rawT, 3);
          controls.target.lerpVectors(_fromTarget, _goalTarget, eased);
          camera.position.lerpVectors(_fromCamPos, _goalCamPos, eased);
          clampTargetToMap();
          pinsDirty = true;
          if (rawT >= 1) {
            controls.target.copy(_goalTarget);
            camera.position.copy(_goalCamPos);
            clampTargetToMap();
            flyActive = false;
          } else {
            keepRunning = true;
          }
        }

        const dampedChanged = controls.update();
        if (dampedChanged) {
          clampTargetToMap();
          pinsDirty = true;
          keepRunning = true;
        }

        return keepRunning;
      }

      function requestRender(): void {
        if (cancelled) return;
        if (renderBusy) {
          renderDirty = true;
          return;
        }
        renderBusy = true;
        frameId = requestAnimationFrame((now) => {
          if (cancelled) {
            renderBusy = false;
            return;
          }
          renderDirty = false;
          const rawDt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
          lastTime = now;

          let needsMore = false;
          try {
            needsMore = stepScene(rawDt);
            if (propsRef.current.screenState === 'playing') {
              const camDist = camera.position.distanceTo(controls.target);
              const isPol = propsRef.current.mapMode === 'political';
              const showProvBorders = camDist < 14.0;
              provBorderLines.visible = showProvBorders;
              provBorderMat.opacity = showProvBorders
                ? camDist < 8.5
                  ? isPol
                    ? 0.78
                    : 0.62
                  : (isPol ? 0.52 : 0.38) * Math.min(1, (14.0 - camDist) / 5.5)
                : 0.0;
              updateCityAndModelScales(camDist);
            }
            const glCtx = renderer.getContext();
            if (!glCtx || !glCtx.isContextLost?.()) {
              renderer.render(scene, camera);
            }

            if (propsRef.current.screenState === 'playing') {
              if (pinsDirty) {
                pinsDirty = false;
                computeVisiblePins();
              } else if (
                (activeProjectedRoutes.length > 0 || finishingRoutes.size > 0) &&
                propsRef.current.onMovementTick
              ) {
                const w = Math.max(1, renderer.domElement.clientWidth);
                const h = Math.max(1, renderer.domElement.clientHeight);
                propsRef.current.onMovementTick(computeMovementPins(w, h));
              }
            }
          } catch {
            // Guard against transient WebGL frame errors causing a blank screen
          }

          const done = () => {
            renderBusy = false;
            if (!cancelled && (renderDirty || needsMore)) {
              requestRender();
            }
          };
          if (isSoftwareGl) {
            afterDraw(done);
          } else {
            done();
          }
        });
      }

      const onControlsStart = () => {
        flyActive = false;
      };
      const onControlsChange = () => {
        clampTargetToMap();
        pinsDirty = true;
        requestRender();
      };
      controls.addEventListener('start', onControlsStart);
      controls.addEventListener('change', onControlsChange);

      let pointerDownX = 0;
      let pointerDownY = 0;
      let lastMoveRaycast = 0;

      const updateNdc = (clientX: number, clientY: number) => {
        const rect = renderer.domElement.getBoundingClientRect();
        pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
        pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      };

      const pickCountryAndPointAt = (
        clientX: number,
        clientY: number,
      ): { countryId: string | null; point: THREE.Vector3 | null } => {
        updateNdc(clientX, clientY);
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(clickableMeshes, false);
        if (hits.length > 0) {
          return {
            countryId: (hits[0].object.userData.countryId as string) || null,
            point: hits[0].point,
          };
        }
        return { countryId: null, point: null };
      };

      const findClosestProvince = (
        countryId: string,
        point: THREE.Vector3,
      ): ProvinceInfo | null => {
        const meta = propsRef.current.countriesState[countryId];
        if (!meta) return null;
        const list = provincesByIso2.get(meta.iso2);
        if (!list || list.length === 0) return null;
        let best: ProjectedProvince | null = null;
        let bestD2 = Infinity;
        for (const p of list) {
          const dx = p.wx - point.x;
          const dz = p.wz - point.z;
          const d2 = dx * dx + dz * dz;
          if (d2 < bestD2) {
            bestD2 = d2;
            best = p;
          }
        }
        return best;
      };

      const onPointerDown = (e: PointerEvent) => {
        pointerDownX = e.clientX;
        pointerDownY = e.clientY;
      };

      const onPointerMove = (e: PointerEvent) => {
        if (propsRef.current.screenState !== 'playing') return;
        const now = performance.now();
        if (now - lastMoveRaycast < 32) return;
        lastMoveRaycast = now;

        const { countryId, point } = pickCountryAndPointAt(e.clientX, e.clientY);
        renderer.domElement.style.cursor = countryId ? 'pointer' : 'grab';
        propsRef.current.onHoverCountry(countryId, e.clientX, e.clientY);

        const camDist = camera.position.distanceTo(controls.target);
        if (
          countryId &&
          point &&
          (camDist < 24.0 || countryId === propsRef.current.selectedCountryId)
        ) {
          const prov = findClosestProvince(countryId, point);
          propsRef.current.onHoverProvince?.(prov, countryId, e.clientX, e.clientY);
        } else {
          propsRef.current.onHoverProvince?.(null, null, 0, 0);
        }
      };

      const onPointerLeave = () => {
        renderer.domElement.style.cursor = 'grab';
        propsRef.current.onHoverCountry(null, 0, 0);
        propsRef.current.onHoverProvince?.(null, null, 0, 0);
      };

      const onPointerUp = (e: PointerEvent) => {
        if (propsRef.current.screenState !== 'playing') return;
        const dist = Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY);
        if (dist > 6) return;
        const { countryId, point } = pickCountryAndPointAt(e.clientX, e.clientY);
        const camDist = camera.position.distanceTo(controls.target);
        if (
          !propsRef.current.invasionMode &&
          countryId &&
          countryId === propsRef.current.playerCountryId &&
          point &&
          camDist < 18 &&
          propsRef.current.onOpenPlayerCapital
        ) {
          const playerCap = capitals.find((c) => c.countryId === countryId);
          if (playerCap && Math.hypot(point.x - playerCap.wx, point.z - playerCap.wz) < 0.14) {
            propsRef.current.onOpenPlayerCapital();
            return;
          }
        }
        const clickedProv = countryId && point ? findClosestProvince(countryId, point) : null;
        propsRef.current.onSelectProvince?.(clickedProv, countryId);
        propsRef.current.onSelectCountry(countryId);
      };

      const onKeyDown = (e: KeyboardEvent) => {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        if (
          ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(
            e.code,
          )
        ) {
          heldKeys.add(e.code);
          flyActive = false;
          requestRender();
        }
      };

      const onKeyUp = (e: KeyboardEvent) => {
        heldKeys.delete(e.code);
      };

      const onWindowBlur = () => {
        heldKeys.clear();
      };

      const onResize = () => {
        if (!container || cancelled) return;
        const w = Math.max(1, container.clientWidth || window.innerWidth || 1280);
        const h = Math.max(1, container.clientHeight || window.innerHeight || 720);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        titleGlobeGroup.position.set(w >= 768 ? 2.7 : 0, 0.38, 0);
        renderer.setSize(w, h);
        clampTargetToMap();
        pinsDirty = true;
        requestRender();
      };

      const onContextLost = (e: Event) => {
        e.preventDefault();
        renderBusy = false;
        setWebglFailed(true);
      };
      const onContextRestored = () => {
        setWebglFailed(false);
        pinsDirty = true;
        requestRender();
      };

      renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);
      renderer.domElement.addEventListener('webglcontextrestored', onContextRestored, false);
      renderer.domElement.addEventListener('pointerdown', onPointerDown);
      renderer.domElement.addEventListener('pointermove', onPointerMove);
      renderer.domElement.addEventListener('pointerleave', onPointerLeave);
      renderer.domElement.addEventListener('pointerup', onPointerUp);
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      window.addEventListener('blur', onWindowBlur);
      window.addEventListener('resize', onResize);

      sceneApiRef.current = {
        zoomBy: (factor: number) => {
          if (propsRef.current.screenState === 'title') return;
          const maxAllowed = getDynamicMaxDist();
          controls.maxDistance = maxAllowed;
          const baseTarget = flyActive ? _goalTarget : controls.target;
          const baseDist = flyActive
            ? _goalCamPos.y
            : camera.position.distanceTo(controls.target);
          const nextLen = THREE.MathUtils.clamp(
            baseDist * factor,
            controls.minDistance,
            maxAllowed,
          );
          const { minX, maxX, minZ, maxZ } = getClampBounds(nextLen);
          const tx = THREE.MathUtils.clamp(baseTarget.x, minX, maxX);
          const tz = THREE.MathUtils.clamp(baseTarget.z, minZ, maxZ);
          _fromTarget.copy(controls.target);
          _fromCamPos.copy(camera.position);
          _goalTarget.set(tx, 0, tz);
          _goalCamPos.set(tx, nextLen, tz + nextLen * 0.001);
          flyStartMs = performance.now();
          flyActive = true;
          requestRender();
        },
        resetView: () => {
          if (propsRef.current.screenState === 'title') return;
          const maxAllowed = getDynamicMaxDist();
          controls.maxDistance = maxAllowed;
          _fromTarget.copy(controls.target);
          _fromCamPos.copy(camera.position);
          _goalTarget.set(0, 0, MAP_RECT_CENTER_Z);
          _goalCamPos.set(0, maxAllowed, MAP_RECT_CENTER_Z + maxAllowed * 0.001);
          flyStartMs = performance.now();
          flyActive = true;
          requestRender();
        },
        focusLatLon: (lon: number, lat: number, dist = 6.5) => {
          if (propsRef.current.screenState === 'title') return;
          const [wx, wz] = robinsonToMapXZ(lon, lat);
          const maxAllowed = getDynamicMaxDist();
          controls.maxDistance = maxAllowed;
          const clampedDist = THREE.MathUtils.clamp(dist, controls.minDistance, maxAllowed);
          const { minX, maxX, minZ, maxZ } = getClampBounds(clampedDist);
          const tx = THREE.MathUtils.clamp(wx, minX, maxX);
          const tz = THREE.MathUtils.clamp(wz, minZ, maxZ);
          _fromTarget.copy(controls.target);
          _fromCamPos.copy(camera.position);
          _goalTarget.set(tx, 0, tz);
          _goalCamPos.set(tx, clampedDist, tz + clampedDist * 0.001);
          flyStartMs = performance.now();
          flyActive = true;
          requestRender();
        },
        syncScreenMode: () => {
          const isTitle = propsRef.current.screenState === 'title';
          titleGlobeGroup.visible = isTitle;
          titleStarPoints.visible = isTitle;
          mapRoot.visible = !isTitle;
          controls.enabled = !isTitle;
          flyActive = false;

          if (isTitle) {
            finishingRoutes.clear();
            prevProjectedById.clear();
            movementAnimMap.clear();
            const w = renderer.domElement.clientWidth || window.innerWidth;
            titleGlobeGroup.position.set(w >= 768 ? 2.7 : 0, 0.38, 0);
            camera.position.set(0, 0.25, 16.0);
            camera.lookAt(0, 0, 0);
          } else {
            const maxAllowed = getDynamicMaxDist();
            controls.maxDistance = maxAllowed;
            controls.target.set(0, 0, MAP_RECT_CENTER_Z);
            camera.position.set(0, maxAllowed, MAP_RECT_CENTER_Z + maxAllowed * 0.001);
            camera.lookAt(0, 0, MAP_RECT_CENTER_Z);
            clampTargetToMap();
          }
          pinsDirty = true;
        },
        syncResourceModels: () => {
          rebuildResourceModels();
          pinsDirty = true;
        },
        syncRouteLines: rebuildRouteLines,
        syncVisuals: () => {
          pinsDirty = true;
          const {
            screenState: modeScreen,
            mapMode: mode,
            isNight: night,
            showCities: citiesVisible,
            playerCountryId: pId,
            countriesState: cState,
            occupiedProvinces: occList,
            hoveredCountryId: hId,
            selectedCountryId: sId,
          } = propsRef.current;

          const effectiveNight = modeScreen === 'playing' && night;
          const bgHex =
            modeScreen === 'title' ? 0x071324 : effectiveNight ? 0x0d2748 : 0x3eb4e8;

          (scene.background as THREE.Color).setHex(bgHex);
          oceanMat.color.setHex(effectiveNight ? 0x0d2748 : 0x3eb4e8);
          oceanOuterMat.color.setHex(effectiveNight ? 0x0d2748 : 0x3eb4e8);
          borderMat.color.setHex(effectiveNight ? 0x64748b : 0x1e293b);
          borderMat.opacity = effectiveNight ? 0.62 : 0.84;
          provBorderMat.color.setHex(
            mode === 'political'
              ? effectiveNight
                ? 0x94a3b8
                : 0xe2e8f0
              : effectiveNight
                ? 0x64748b
                : 0x334155,
          );

          hemi.color.setHex(effectiveNight ? 0x3b82f6 : 0xffffff);
          hemi.groundColor.setHex(effectiveNight ? 0x0f172a : 0xcbd5e1);
          hemi.intensity = effectiveNight ? 0.38 : 1.25;
          keyLight.color.setHex(effectiveNight ? 0x7c9cf5 : 0xfffef8);
          keyLight.intensity = effectiveNight ? 0.38 : 1.35;

          capInst.visible = citiesVisible;
          cityInst.visible = citiesVisible;
          glowInst.visible = citiesVisible && effectiveNight;
          glowMat.opacity = effectiveNight ? 0.92 : 0.0;
          capMat.color.setHex(effectiveNight ? 0xfde047 : 0xd97706);
          cityMat.color.setHex(effectiveNight ? 0xfde68a : 0xf8fafc);

          // Group conquered provinces by original country id
          const occupiedByCountry = new Map<string, Set<string>>();
          for (const op of occList) {
            let set = occupiedByCountry.get(op.originalCountryId);
            if (!set) {
              set = new Set<string>();
              occupiedByCountry.set(op.originalCountryId, set);
            }
            set.add(op.provinceId);
          }

          const playerMeta = cState[pId];
          const playerIso2 = playerMeta?.iso2;
          const playerFallbackHex = playerMeta?.colorHex || '#F59E0B';
          const playerFlagInfo = getFlagImage(playerIso2);

          for (const [id, entry] of countryMeshMap.entries()) {
            const meta = cState[id];
            const baseInfo = getCountryBaseData(id, entry.data.rawName);
            const iso2 = meta?.iso2 || baseInfo.iso2;
            const fallbackHex = meta?.colorHex || baseInfo.colorHex;
            const occSet = occupiedByCountry.get(id);
            const countryProvs = provincesByIso2.get(iso2);
            const hasOccupiedVoronoi = Boolean(
              occSet && occSet.size > 0 && countryProvs && countryProvs.length > 0 && playerMeta,
            );
            const isFullyConquered = Boolean(
              hasOccupiedVoronoi && occSet && countryProvs && occSet.size >= countryProvs.length,
            );

            if (isFullyConquered) {
              if (!prevFullConqueredIds.has(id)) {
                prevFullConqueredIds.add(id);
                conquestSnapMap.set(id, performance.now());
              }
            } else {
              prevFullConqueredIds.delete(id);
            }

            const useFlagTexture = mode === 'political';
            const useCanvasTexture = useFlagTexture || hasOccupiedVoronoi;
            const hadMap = Boolean(entry.mat.map);
            const isHovered = id === hId;
            const isSelected = id === sId;

            if (useCanvasTexture) {
              const spanX = Math.max(0.05, entry.data.mainBounds.maxX - entry.data.mainBounds.minX);
              const spanZ = Math.max(0.05, entry.data.mainBounds.maxZ - entry.data.mainBounds.minZ);
              const ratio = spanX / spanZ;
              const baseSize = hasOccupiedVoronoi && !isFullyConquered ? 420 : 224;
              const minSize = hasOccupiedVoronoi && !isFullyConquered ? 160 : 112;
              const maxSize = hasOccupiedVoronoi && !isFullyConquered ? 480 : 256;
              let texW = ratio >= 1 ? baseSize : Math.max(minSize, Math.round(baseSize * ratio));
              let texH = ratio >= 1 ? Math.max(minSize, Math.round(baseSize / ratio)) : baseSize;
              if (texW > maxSize) texW = maxSize;
              if (texH > maxSize) texH = maxSize;

              const flagInfo = useFlagTexture
                ? getFlagImage(iso2)
                : { img: null, tag: 'solid' };
              const baseTintHex = useFlagTexture
                ? fallbackHex
                : `#${getCountryColor(id, mode, false, pId, cState, false, false).getHexString()}`;
              const playerTintHex = useFlagTexture
                ? playerFallbackHex
                : `#${getCountryColor(pId, mode, false, pId, cState, false, false).getHexString()}`;
              const occSig =
                hasOccupiedVoronoi && occSet
                  ? isFullyConquered
                    ? 'FULL'
                    : Array.from(occSet).sort().join(',')
                  : '';

              const cacheKey = `${mode}|${baseTintHex}|${flagInfo.tag}|${
                hasOccupiedVoronoi
                  ? `${playerIso2}|${playerFlagInfo.tag}|${playerTintHex}|${occSig}|${countryProvs?.length || 0}|${provSegsXZ.length}`
                  : ''
              }`;

              let cached = countryTexCache.get(id);
              if (!cached) {
                const canvas = document.createElement('canvas');
                canvas.width = texW;
                canvas.height = texH;
                const tex = new THREE.CanvasTexture(canvas);
                tex.colorSpace = THREE.SRGBColorSpace;
                tex.wrapS = THREE.ClampToEdgeWrapping;
                tex.wrapT = THREE.ClampToEdgeWrapping;
                cached = { canvas, tex, cacheKey: '' };
                countryTexCache.set(id, cached);
              }

              if (cached.cacheKey !== cacheKey) {
                if (cached.canvas.width !== texW || cached.canvas.height !== texH) {
                  cached.canvas.width = texW;
                  cached.canvas.height = texH;
                }
                const ctx = cached.canvas.getContext('2d');
                if (ctx) {
                  if (isFullyConquered) {
                    if (useFlagTexture) {
                      drawAspectSafeFlag(ctx, texW, texH, playerFlagInfo.img, playerFallbackHex);
                      // Draw inset badge of former country's flag in bottom-right corner
                      if (flagInfo.img) {
                        const bw = Math.max(24, Math.round(texW * 0.34));
                        const bh = Math.max(16, Math.round(bw * 0.66));
                        const bx = texW - bw - Math.max(6, Math.round(texW * 0.06));
                        const by = texH - bh - Math.max(6, Math.round(texH * 0.06));
                        ctx.save();
                        ctx.fillStyle = 'rgba(13, 29, 52, 0.88)';
                        ctx.fillRect(bx - 3, by - 3, bw + 6, bh + 6);
                        ctx.strokeStyle = '#FDE68A';
                        ctx.lineWidth = 2;
                        ctx.strokeRect(bx - 2, by - 2, bw + 4, bh + 4);
                        ctx.drawImage(flagInfo.img, bx, by, bw, bh);
                        ctx.restore();
                      }
                    } else {
                      ctx.fillStyle = playerTintHex;
                      ctx.fillRect(0, 0, texW, texH);
                    }
                  } else if (useFlagTexture) {
                    drawAspectSafeFlag(ctx, texW, texH, flagInfo.img, fallbackHex);
                  } else {
                    ctx.fillStyle = baseTintHex;
                    ctx.fillRect(0, 0, texW, texH);
                  }

                  if (hasOccupiedVoronoi && !isFullyConquered && occSet && countryProvs && scratchCtx) {
                    const totalPx = texW * texH;
                    const { minX, maxX, minZ, maxZ } = entry.data.mainBounds;
                    const bSpanX = maxX - minX || 1e-4;
                    const bSpanZ = maxZ - minZ || 1e-4;

                    // 1) Rasterize Admin-1 internal province borders onto barrier mask using Bresenham
                    const wall = new Uint8Array(totalPx);
                    const padX = bSpanX * 0.05;
                    const padZ = bSpanZ * 0.05;
                    const segMinX = minX - padX;
                    const segMaxX = maxX + padX;
                    const segMinZ = minZ - padZ;
                    const segMaxZ = maxZ + padZ;

                    for (let i = 0; i + 3 < provSegsXZ.length; i += 4) {
                      const ax = provSegsXZ[i];
                      const az = provSegsXZ[i + 1];
                      const bx = provSegsXZ[i + 2];
                      const bz = provSegsXZ[i + 3];
                      if (
                        (ax < segMinX && bx < segMinX) ||
                        (ax > segMaxX && bx > segMaxX) ||
                        (az < segMinZ && bz < segMinZ) ||
                        (az > segMaxZ && bz > segMaxZ)
                      ) {
                        continue;
                      }
                      let x0 = Math.floor(((ax - minX) / bSpanX) * texW);
                      let y0 = Math.floor(((az - minZ) / bSpanZ) * texH);
                      const x1 = Math.floor(((bx - minX) / bSpanX) * texW);
                      const y1 = Math.floor(((bz - minZ) / bSpanZ) * texH);
                      const dx = Math.abs(x1 - x0);
                      const dy = Math.abs(y1 - y0);
                      const sx = x0 < x1 ? 1 : -1;
                      const sy = y0 < y1 ? 1 : -1;
                      let err = dx - dy;
                      let guard = 0;
                      while (guard++ < 2048) {
                        if (x0 >= 0 && x0 < texW && y0 >= 0 && y0 < texH) {
                          wall[y0 * texW + x0] = 1;
                        }
                        if (x0 === x1 && y0 === y1) break;
                        const e2 = 2 * err;
                        const prevX = x0;
                        const prevY = y0;
                        let steppedX = false;
                        let steppedY = false;
                        if (e2 > -dy) {
                          err -= dy;
                          x0 += sx;
                          steppedX = true;
                        }
                        if (e2 < dx) {
                          err += dx;
                          y0 += sy;
                          steppedY = true;
                        }
                        // 4-connected barrier reinforcement so diagonal steps never leak
                        if (steppedX && steppedY) {
                          if (prevX >= 0 && prevX < texW && y0 >= 0 && y0 < texH) {
                            wall[y0 * texW + prevX] = 1;
                          }
                          if (x0 >= 0 && x0 < texW && prevY >= 0 && prevY < texH) {
                            wall[prevY * texW + x0] = 1;
                          }
                        }
                      }
                    }

                    // 2) Multi-source BFS flood-fill from every province centroid inside Admin-1 borders
                    const owner = new Int16Array(totalPx);
                    owner.fill(-1);
                    const queue = new Int32Array(totalPx);
                    let qHead = 0;
                    let qTail = 0;

                    for (let k = 0; k < countryProvs.length; k++) {
                      const pt = countryProvs[k];
                      const sx = Math.max(0, Math.min(texW - 1, Math.floor(((pt.wx - minX) / bSpanX) * texW)));
                      const sy = Math.max(0, Math.min(texH - 1, Math.floor(((pt.wz - minZ) / bSpanZ) * texH)));
                      let seedIdx = sy * texW + sx;
                      if (wall[seedIdx] === 1) {
                        let found = -1;
                        for (let r = 1; r <= 3 && found === -1; r++) {
                          for (let oy = -r; oy <= r && found === -1; oy++) {
                            for (let ox = -r; ox <= r; ox++) {
                              const nx = sx + ox;
                              const ny = sy + oy;
                              if (nx >= 0 && nx < texW && ny >= 0 && ny < texH) {
                                const ni = ny * texW + nx;
                                if (wall[ni] === 0 && owner[ni] === -1) {
                                  found = ni;
                                  break;
                                }
                              }
                            }
                          }
                        }
                        if (found !== -1) seedIdx = found;
                      }
                      if (owner[seedIdx] === -1) {
                        owner[seedIdx] = k;
                        queue[qTail++] = seedIdx;
                      }
                    }

                    while (qHead < qTail) {
                      const cur = queue[qHead++];
                      const own = owner[cur];
                      const cx = cur % texW;
                      const cy = (cur - cx) / texW;

                      if (cx > 0) {
                        const ni = cur - 1;
                        if (wall[ni] === 0 && owner[ni] === -1) {
                          owner[ni] = own;
                          queue[qTail++] = ni;
                        }
                      }
                      if (cx + 1 < texW) {
                        const ni = cur + 1;
                        if (wall[ni] === 0 && owner[ni] === -1) {
                          owner[ni] = own;
                          queue[qTail++] = ni;
                        }
                      }
                      if (cy > 0) {
                        const ni = cur - texW;
                        if (wall[ni] === 0 && owner[ni] === -1) {
                          owner[ni] = own;
                          queue[qTail++] = ni;
                        }
                      }
                      if (cy + 1 < texH) {
                        const ni = cur + texW;
                        if (wall[ni] === 0 && owner[ni] === -1) {
                          owner[ni] = own;
                          queue[qTail++] = ni;
                        }
                      }
                    }

                    // 3) Dilate 2px across barrier pixels so border seams never leave uncolored edges
                    for (let pass = 0; pass < 2; pass++) {
                      const prevOwner = owner.slice();
                      for (let py = 0; py < texH; py++) {
                        for (let px = 0; px < texW; px++) {
                          const idx = py * texW + px;
                          if (prevOwner[idx] !== -1) continue;
                          if (px > 0 && prevOwner[idx - 1] !== -1) owner[idx] = prevOwner[idx - 1];
                          else if (px + 1 < texW && prevOwner[idx + 1] !== -1) owner[idx] = prevOwner[idx + 1];
                          else if (py > 0 && prevOwner[idx - texW] !== -1) owner[idx] = prevOwner[idx - texW];
                          else if (py + 1 < texH && prevOwner[idx + texW] !== -1) owner[idx] = prevOwner[idx + texW];
                        }
                      }
                    }

                    // 4) Fallback Voronoi for any isolated pocket/peninsula untouched by BFS
                    const provPts = countryProvs.map((p, k) => ({
                      wx: p.wx,
                      wz: p.wz,
                      occ: occSet.has(p.id) ? 1 : 0,
                      k,
                    }));

                    for (let py = 0; py < texH; py++) {
                      const wz = minZ + ((py + 0.5) / texH) * bSpanZ;
                      for (let px = 0; px < texW; px++) {
                        const idx = py * texW + px;
                        if (owner[idx] !== -1) continue;
                        const wx = minX + ((px + 0.5) / texW) * bSpanX;
                        let bestD2 = Infinity;
                        let bestK = 0;
                        for (let k = 0; k < provPts.length; k++) {
                          const pt = provPts[k];
                          const dx = wx - pt.wx;
                          const dz = wz - pt.wz;
                          const d2 = dx * dx + dz * dz;
                          if (d2 < bestD2) {
                            bestD2 = d2;
                            bestK = k;
                          }
                        }
                        owner[idx] = bestK;
                      }
                    }

                    // 5) Partially occupied territory: translucent player-color wash + crisp player-colored perimeter border
                    const pCol = new THREE.Color(playerFallbackHex);
                    const pR = Math.round(pCol.r * 255);
                    const pG = Math.round(pCol.g * 255);
                    const pB = Math.round(pCol.b * 255);

                    const dstImg = ctx.getImageData(0, 0, texW, texH);
                    const dst = dstImg.data;
                    const occMask = new Uint8Array(totalPx);
                    for (let idx = 0; idx < totalPx; idx++) {
                      const k = owner[idx];
                      if (k >= 0 && provPts[k].occ === 1) occMask[idx] = 1;
                    }

                    const borderThickness = 2;
                    for (let py = 0; py < texH; py++) {
                      for (let px = 0; px < texW; px++) {
                        const idx = py * texW + px;
                        if (occMask[idx] === 0) continue;

                        let isBorder =
                          px < borderThickness ||
                          px >= texW - borderThickness ||
                          py < borderThickness ||
                          py >= texH - borderThickness;
                        if (!isBorder) {
                          for (let oy = -borderThickness; oy <= borderThickness && !isBorder; oy++) {
                            for (let ox = -borderThickness; ox <= borderThickness; ox++) {
                              if (occMask[(py + oy) * texW + (px + ox)] === 0) {
                                isBorder = true;
                                break;
                              }
                            }
                          }
                        }

                        const off = idx * 4;
                        if (isBorder) {
                          // Solid crisp player-color perimeter border around occupied zone
                          dst[off] = pR;
                          dst[off + 1] = pG;
                          dst[off + 2] = pB;
                          dst[off + 3] = 255;
                        } else {
                          // Clean translucent player-color tint preserving underlying territory readability
                          dst[off] = Math.round(dst[off] * 0.56 + pR * 0.44);
                          dst[off + 1] = Math.round(dst[off + 1] * 0.56 + pG * 0.44);
                          dst[off + 2] = Math.round(dst[off + 2] * 0.56 + pB * 0.44);
                          dst[off + 3] = 255;
                        }
                      }
                    }
                    ctx.putImageData(dstImg, 0, 0);
                  }
                }
                cached.cacheKey = cacheKey;
                cached.tex.needsUpdate = true;
              }

              entry.mat.map = cached.tex;
              if (!hadMap) entry.mat.needsUpdate = true;
              if (effectiveNight) {
                entry.mat.color.setHex(isSelected ? 0xb8a97c : isHovered ? 0x94a3b8 : 0x5c6e87);
              } else {
                entry.mat.color.setHex(isSelected ? 0xfef3c7 : isHovered ? 0xffffff : 0xf1f5f9);
              }
              entry.mat.emissive.setHex(
                isSelected ? 0x3b2f0c : isHovered ? 0x1e293b : 0x000000,
              );
            } else {
              if (hadMap) {
                entry.mat.map = null;
                entry.mat.needsUpdate = true;
              }
              entry.mat.emissive.setHex(0x000000);
              const col = getCountryColor(
                id,
                mode,
                effectiveNight,
                pId,
                cState,
                isHovered,
                isSelected,
              );
              entry.mat.color.copy(col);
            }
          }

          const targetId = sId || hId;
          if (!targetId) {
            highlightLines.visible = false;
          } else {
            const entry = countryMeshMap.get(targetId);
            if (!entry) {
              highlightLines.visible = false;
            } else {
              const src = entry.data.borderPositions;
              const lifted = new Float32Array(src.length);
              for (let i = 0; i < src.length; i += 3) {
                lifted[i] = src[i];
                lifted[i + 1] = src[i + 1] + 0.004;
                lifted[i + 2] = src[i + 2];
              }
              highlightGeo.setAttribute('position', new THREE.BufferAttribute(lifted, 3));
              highlightGeo.computeBoundingSphere();
              highlightMat.color.setHex(sId === targetId ? 0xf59e0b : 0xfbbf24);
              highlightLines.visible = true;
            }
          }
        },
        requestRender,
      };

      sceneApiRef.current.syncScreenMode();
      sceneApiRef.current.syncVisuals();
      sceneApiRef.current.syncResourceModels();
      sceneApiRef.current.syncRouteLines();
      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }
      requestRender();

      return () => {
        cancelled = true;
        if (flagRefreshTimer !== null) clearTimeout(flagRefreshTimer);
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        controls.removeEventListener('start', onControlsStart);
        controls.removeEventListener('change', onControlsChange);
        renderer.domElement.removeEventListener('webglcontextlost', onContextLost, false);
        renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored, false);
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer.domElement.removeEventListener('pointermove', onPointerMove);
        renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
        renderer.domElement.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        window.removeEventListener('blur', onWindowBlur);
        window.removeEventListener('resize', onResize);

        controls.dispose();
        for (const d of sphereDisposables) d.dispose();
        oceanOuterGeo.dispose();
        oceanOuterMat.dispose();
        oceanTex.dispose();
        oceanGeo.dispose();
        oceanMat.dispose();
        junkSailTex.dispose();
        cargoContainersTex.dispose();
        if (envRenderTarget) envRenderTarget.dispose();
        if (pmremGenerator) pmremGenerator.dispose();
        provBorderGeo.dispose();
        provBorderMat.dispose();
        borderGeo.dispose();
        borderMat.dispose();
        highlightGeo.dispose();
        highlightMat.dispose();
        clearMovementVehicles();
        routeLineGeo.dispose();
        routeLineMat.dispose();
        capGeo.dispose();
        capMat.dispose();
        cityGeo.dispose();
        cityMat.dispose();
        glowGeo.dispose();
        glowMat.dispose();
        glowTex.dispose();
        for (const entry of countryTexCache.values()) {
          entry.tex.dispose();
        }
        countryTexCache.clear();
        for (const entry of countryMeshMap.values()) {
          entry.mesh.geometry.dispose();
          entry.mat.dispose();
        }
        renderer.dispose();
        if (renderer.domElement.parentElement === container) {
          container.removeChild(renderer.domElement);
        }
      };
    }, []);

    return (
      <div
        ref={mountRef}
        data-testid="world-globe-canvas"
        className="absolute inset-0 w-full h-full overflow-hidden select-none bg-[#0B1B30]"
      >
        {webglFailed && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#0B1B30]/95 text-slate-100 p-6">
            <div className="max-w-sm w-full rounded-2xl bg-[#0D1D34] border-2 border-[#C8A252] p-5 text-center space-y-3 shadow-2xl">
              <div className="text-sm font-extrabold text-[#FDE68A]">
                Đồ họa 3D tạm mất kết nối
              </div>
              <p className="text-xs text-slate-300">
                Trình duyệt vừa giải phóng bộ nhớ đồ họa WebGL. Nhấn nút bên dưới để khôi phục ngay bản đồ thế giới.
              </p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="w-full py-2 px-4 rounded-xl bg-[#C8A252] hover:bg-[#DFB964] text-[#0D1D34] text-xs font-bold cursor-pointer"
              >
                Khôi phục bản đồ 3D
              </button>
            </div>
          </div>
        )}
      </div>
    );
  },
);
