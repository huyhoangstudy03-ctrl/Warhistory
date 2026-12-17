import {
  ArrowLeft,
  Building,
  Cpu,
  FastForward,
  Flag,
  Landmark,
  MapPin,
  Shield,
  TrendingUp,
  Users,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { IDEOLOGY_DEFS } from '../data/techAndMilitary';
import { formatSimDate, getPlayerMilitaryPower } from '../game/simulation';
import { CapitalBuildingId, CountryRuntimeState, GameState } from '../types/game';
import { CountryFlag } from './CountryFlag';
import { formatUsd } from './GameHud';

export interface BuildingMeta {
  id: CapitalBuildingId;
  num: number;
  name: string;
  subtitle: string;
  anchor: [number, number, number];
}

export const CAPITAL_BUILDINGS: BuildingMeta[] = [
  {
    id: 'ideology',
    num: 1,
    name: 'Đại hội đường',
    subtitle: 'Chọn chủ nghĩa',
    anchor: [0, 7.6, -15.5],
  },
  {
    id: 'military',
    num: 2,
    name: 'Khu quân đội',
    subtitle: 'Tuyển quân · lực lượng',
    anchor: [-13.5, 4.4, -7.2],
  },
  {
    id: 'strategy',
    num: 3,
    name: 'Khu chiến lược',
    subtitle: 'Đặt đường lối · xâm chiếm',
    anchor: [11.8, 6.4, -8.5],
  },
  {
    id: 'mil_economy',
    num: 4,
    name: 'Kinh tế quân sự',
    subtitle: 'Ngân sách · thu chi',
    anchor: [-17.5, 13.8, 4.5],
  },
  {
    id: 'embassy',
    num: 5,
    name: 'Đầu tư & Đại sứ quán',
    subtitle: 'Đồng minh · quan hệ',
    anchor: [16.8, 5.8, 4.2],
  },
  {
    id: 'mil_tech',
    num: 6,
    name: 'Công nghệ quân sự',
    subtitle: 'Nghiên cứu vũ khí',
    anchor: [5.5, 6.2, 13.8],
  },
  {
    id: 'occupied_land',
    num: 7,
    name: 'Quản lí đất chiếm được',
    subtitle: 'Lãnh thổ · lòng dân',
    anchor: [-8.8, 6.8, 12.6],
  },
];

interface ProjectedPin {
  id: CapitalBuildingId;
  x: number;
  y: number;
  visible: boolean;
}

interface CapitalCompound3DProps {
  gameState: GameState;
  playerCountry: CountryRuntimeState;
  activeBuilding: CapitalBuildingId | null;
  onSelectBuilding: (id: CapitalBuildingId) => void;
  onExit: () => void;
  onAdvanceYears: (years: number) => void;
  onCycleSpeed: () => void;
}

function createGrassTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#3c7a26';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 2400; i++) {
    const x = (i * 73) % size;
    const y = (i * 137) % size;
    const shade = i % 3 === 0 ? '#4d8d31' : i % 3 === 1 ? '#2f651c' : '#5aa039';
    ctx.fillStyle = shade;
    ctx.fillRect(x, y, 3, 3);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFlagCanvasTexture(country: CountryRuntimeState): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;
  const iso = (country.iso2 || '').toUpperCase();

  if (iso === 'VN') {
    ctx.fillStyle = '#DA251D';
    ctx.fillRect(0, 0, 256, 160);
    ctx.fillStyle = '#FFFF00';
    ctx.beginPath();
    const cx = 128;
    const cy = 80;
    const outerR = 40;
    const innerR = 16;
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (Math.PI / 5) * i - Math.PI / 2;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  } else if (iso === 'US') {
    for (let i = 0; i < 13; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#B22234' : '#FFFFFF';
      ctx.fillRect(0, (i * 160) / 13, 256, 160 / 13 + 1);
    }
    ctx.fillStyle = '#3C3B6E';
    ctx.fillRect(0, 0, 108, 86);
  } else if (iso === 'JP') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, 256, 160);
    ctx.fillStyle = '#BC002D';
    ctx.beginPath();
    ctx.arc(128, 80, 42, 0, Math.PI * 2);
    ctx.fill();
  } else if (iso === 'FR') {
    ctx.fillStyle = '#0055A4';
    ctx.fillRect(0, 0, 86, 160);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(86, 0, 85, 160);
    ctx.fillStyle = '#EF4135';
    ctx.fillRect(171, 0, 85, 160);
  } else {
    ctx.fillStyle = country.colorHex || '#1D4ED8';
    ctx.fillRect(0, 0, 256, 160);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(0, 52, 256, 56);
    ctx.fillStyle = '#FDE68A';
    ctx.font = 'bold 44px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(iso || '★', 128, 82);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWindowTexture(cols: number, rows: number, frameColor: string, glassColor: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = frameColor;
  ctx.fillRect(0, 0, 256, 256);

  const padX = 256 / cols;
  const padY = 256 / rows;
  ctx.fillStyle = glassColor;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.fillRect(c * padX + 4, r * padY + 4, padX - 8, padY - 8);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createEarthGlobeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#1D6FD8';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#48A14D';
  // Simplified stylized continents
  const blobs = [
    [45, 42, 26, 18],
    [62, 82, 16, 22],
    [126, 38, 30, 18],
    [138, 72, 18, 26],
    [182, 46, 32, 22],
    [206, 92, 16, 12],
  ];
  for (const [x, y, rx, ry] of blobs) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const BUILDING_ICONS: Record<CapitalBuildingId, React.ReactNode> = {
  ideology: <Landmark className="w-4 h-4 text-[#0D1D34]" />,
  military: <Shield className="w-4 h-4 text-[#0D1D34]" />,
  strategy: <MapPin className="w-4 h-4 text-[#0D1D34]" />,
  mil_economy: <TrendingUp className="w-4 h-4 text-[#0D1D34]" />,
  embassy: <Users className="w-4 h-4 text-[#0D1D34]" />,
  mil_tech: <Cpu className="w-4 h-4 text-[#0D1D34]" />,
  occupied_land: <Flag className="w-4 h-4 text-[#0D1D34]" />,
};

export const CapitalCompound3D: React.FC<CapitalCompound3DProps> = ({
  gameState,
  playerCountry,
  activeBuilding,
  onSelectBuilding,
  onExit,
  onAdvanceYears,
  onCycleSpeed,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [hoveredBuilding, setHoveredBuilding] = useState<CapitalBuildingId | null>(null);
  const [pins, setPins] = useState<ProjectedPin[]>([]);

  const onSelectRef = useRef(onSelectBuilding);
  onSelectRef.current = onSelectBuilding;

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
      return;
    }
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#3C7825');
    scene.fog = new THREE.FogExp2('#3C7825', 0.0085);

    const disposables: Array<{ dispose: () => void }> = [];
    let pmrem: THREE.PMREMGenerator | null = null;
    if (!isSoftwareGl) {
      try {
        pmrem = new THREE.PMREMGenerator(renderer);
        const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
        scene.environment = envTex;
        disposables.push(envTex);
      } catch {
        pmrem?.dispose();
        pmrem = null;
      }
    }

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.5, 220);
    camera.position.set(0, 24, 34);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 1.5, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 16;
    controls.maxDistance = 62;
    controls.maxPolarAngle = Math.PI * 0.43;
    controls.minPolarAngle = 0.28;

    // Lighting
    const hemi = new THREE.HemisphereLight(0xeef6ff, 0x2f5a1e, 0.75);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff4de, 2.3);
    sun.position.set(22, 34, 24);
    if (!isSoftwareGl) {
      sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.camera.left = -30;
      sun.shadow.camera.right = 30;
      sun.shadow.camera.top = 30;
      sun.shadow.camera.bottom = -30;
      sun.shadow.camera.near = 4;
      sun.shadow.camera.far = 90;
      sun.shadow.bias = -0.0005;
    }
    scene.add(sun);
    const track = <T extends { dispose: () => void }>(obj: T): T => {
      disposables.push(obj);
      return obj;
    };

    // Grass Ground
    const grassTex = track(createGrassTexture());
    const groundGeo = track(new THREE.PlaneGeometry(180, 180));
    groundGeo.rotateX(-Math.PI / 2);
    const groundMat = track(
      new THREE.MeshStandardMaterial({
        map: grassTex,
        roughness: 0.92,
        metalness: 0.0,
      }),
    );
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.receiveShadow = !isSoftwareGl;
    scene.add(ground);

    // Central Circular Stone Plaza + Concentric Red Accent Ring + Radial Walkways
    const plazaGeo = track(new THREE.CylinderGeometry(10.5, 10.8, 0.16, 48));
    const stoneMat = track(new THREE.MeshStandardMaterial({ color: 0xd9dde3, roughness: 0.85 }));
    const plaza = new THREE.Mesh(plazaGeo, stoneMat);
    plaza.position.y = 0.08;
    plaza.receiveShadow = !isSoftwareGl;
    scene.add(plaza);

    const ringGeo = track(new THREE.RingGeometry(4.4, 4.75, 48));
    ringGeo.rotateX(-Math.PI / 2);
    const redAccentMat = track(new THREE.MeshStandardMaterial({ color: 0xa83232, roughness: 0.7 }));
    const innerRing = new THREE.Mesh(ringGeo, redAccentMat);
    innerRing.position.y = 0.17;
    scene.add(innerRing);

    const roadMat = track(new THREE.MeshStandardMaterial({ color: 0x3b424c, roughness: 0.9 }));
    const roadGeo = track(new THREE.BoxGeometry(2.4, 0.06, 26));
    const roadNS = new THREE.Mesh(roadGeo, roadMat);
    roadNS.position.set(0, 0.03, 0);
    scene.add(roadNS);
    const roadEW = new THREE.Mesh(roadGeo, roadMat);
    roadEW.rotation.y = Math.PI / 2;
    roadEW.position.set(0, 0.03, 0);
    scene.add(roadEW);

    // Central Flagpole + Waving Country Flag
    const poleMat = track(new THREE.MeshStandardMaterial({ color: 0xe5e7eb, metalness: 0.75, roughness: 0.25 }));
    const poleGeo = track(new THREE.CylinderGeometry(0.12, 0.18, 9.2, 12));
    const pole = new THREE.Mesh(poleGeo, poleMat);
    pole.position.set(0, 4.6, 0);
    pole.castShadow = !isSoftwareGl;
    scene.add(pole);

    const finialGeo = track(new THREE.SphereGeometry(0.24, 12, 12));
    const goldMat = track(new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.82, roughness: 0.22 }));
    const finial = new THREE.Mesh(finialGeo, goldMat);
    finial.position.set(0, 9.3, 0);
    scene.add(finial);

    const flagTex = track(createFlagCanvasTexture(playerCountry));
    const flagGeo = track(new THREE.PlaneGeometry(3.8, 2.3, 10, 4));
    const flagMat = track(
      new THREE.MeshStandardMaterial({
        map: flagTex,
        side: THREE.DoubleSide,
        roughness: 0.55,
      }),
    );
    const flagMesh = new THREE.Mesh(flagGeo, flagMat);
    flagMesh.position.set(1.95, 7.8, 0);
    flagMesh.castShadow = !isSoftwareGl;
    scene.add(flagMesh);

    const clickableGroups: THREE.Group[] = [];
    const registerBuilding = (id: CapitalBuildingId, group: THREE.Group) => {
      group.userData.buildingId = id;
      group.traverse((obj) => {
        obj.userData.buildingId = id;
        if ((obj as THREE.Mesh).isMesh) {
          obj.castShadow = !isSoftwareGl;
          obj.receiveShadow = !isSoftwareGl;
        }
      });
      scene.add(group);
      clickableGroups.push(group);
    };

    const whiteWallMat = track(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.65 }));
    const creamWallMat = track(new THREE.MeshStandardMaterial({ color: 0xeae4d7, roughness: 0.7 }));
    const terracottaMat = track(new THREE.MeshStandardMaterial({ color: 0xc96241, roughness: 0.72 }));
    const darkSlateMat = track(new THREE.MeshStandardMaterial({ color: 0x3b4656, roughness: 0.68, metalness: 0.15 }));
    const oliveMat = track(new THREE.MeshStandardMaterial({ color: 0x5c683d, roughness: 0.82 }));
    const glassBlueMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x1e5688,
        roughness: 0.16,
        metalness: 0.65,
      }),
    );
    const windowTexPalace = track(createWindowTexture(6, 3, '#eae4d7', '#1e293b'));
    const palaceFaceMat = track(new THREE.MeshStandardMaterial({ map: windowTexPalace, roughness: 0.65 }));
    const glassGridTex = track(createWindowTexture(5, 10, '#0f3357', '#3b82b6'));
    const towerGlassMat = track(
      new THREE.MeshStandardMaterial({ map: glassGridTex, roughness: 0.18, metalness: 0.55 }),
    );

    // 1. ĐẠI HỘI ĐƯỜNG (ideology) - North Grand Neoclassical Palace
    {
      const g = new THREE.Group();
      g.position.set(0, 0, -15.5);
      const plinth = new THREE.Mesh(track(new THREE.BoxGeometry(15, 0.5, 7.6)), stoneMat);
      plinth.position.y = 0.25;
      g.add(plinth);
      const body = new THREE.Mesh(track(new THREE.BoxGeometry(13.6, 3.6, 5.8)), palaceFaceMat);
      body.position.y = 2.3;
      g.add(body);
      // Wings
      const wingL = new THREE.Mesh(track(new THREE.BoxGeometry(3.4, 2.8, 4.4)), creamWallMat);
      wingL.position.set(-5.6, 1.9, 0.4);
      g.add(wingL);
      const wingR = wingL.clone();
      wingR.position.x = 5.6;
      g.add(wingR);
      const roofL = new THREE.Mesh(track(new THREE.BoxGeometry(3.6, 0.5, 4.6)), terracottaMat);
      roofL.position.set(-5.6, 3.55, 0.4);
      g.add(roofL);
      const roofR = roofL.clone();
      roofR.position.x = 5.6;
      g.add(roofR);
      // Portico columns
      const colGeo = track(new THREE.CylinderGeometry(0.18, 0.2, 3.3, 10));
      for (let i = -3; i <= 3; i++) {
        const col = new THREE.Mesh(colGeo, whiteWallMat);
        col.position.set(i * 0.85, 2.15, 3.15);
        g.add(col);
      }
      const pediment = new THREE.Mesh(track(new THREE.BoxGeometry(6.6, 0.65, 1.2)), whiteWallMat);
      pediment.position.set(0, 4.1, 3.05);
      g.add(pediment);
      // Rotunda & Golden Dome
      const drum = new THREE.Mesh(track(new THREE.CylinderGeometry(2.3, 2.4, 1.6, 24)), whiteWallMat);
      drum.position.set(0, 4.9, 0);
      g.add(drum);
      const dome = new THREE.Mesh(
        track(new THREE.SphereGeometry(2.25, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55)),
        goldMat,
      );
      dome.position.set(0, 5.65, 0);
      g.add(dome);
      registerBuilding('ideology', g);
    }

    // 2. KHU QUÂN ĐỘI (military) - West Barracks & Watchtower
    {
      const g = new THREE.Group();
      g.position.set(-13.5, 0, -7.2);
      g.rotation.y = 0.35;
      const pad = new THREE.Mesh(track(new THREE.BoxGeometry(9.2, 0.25, 5.8)), roadMat);
      pad.position.y = 0.12;
      g.add(pad);
      const barracks = new THREE.Mesh(track(new THREE.BoxGeometry(7.2, 2.4, 3.4)), oliveMat);
      barracks.position.set(-0.4, 1.4, -0.5);
      g.add(barracks);
      const roof = new THREE.Mesh(track(new THREE.BoxGeometry(7.5, 0.45, 3.7)), darkSlateMat);
      roof.position.set(-0.4, 2.8, -0.5);
      g.add(roof);
      const tower = new THREE.Mesh(track(new THREE.BoxGeometry(1.5, 4.1, 1.5)), stoneMat);
      tower.position.set(3.4, 2.15, -1.2);
      g.add(tower);
      const towerCap = new THREE.Mesh(track(new THREE.ConeGeometry(1.3, 1.0, 4)), darkSlateMat);
      towerCap.rotation.y = Math.PI / 4;
      towerCap.position.set(3.4, 4.65, -1.2);
      g.add(towerCap);
      // Two armored vehicle silhouettes
      for (const vx of [-2.0, 0.4]) {
        const hull = new THREE.Mesh(track(new THREE.BoxGeometry(1.6, 0.65, 1.0)), oliveMat);
        hull.position.set(vx, 0.58, 1.75);
        g.add(hull);
        const turret = new THREE.Mesh(track(new THREE.BoxGeometry(0.8, 0.4, 0.7)), darkSlateMat);
        turret.position.set(vx, 1.05, 1.75);
        g.add(turret);
      }
      registerBuilding('military', g);
    }

    // 3. KHU CHIẾN LƯỢC (strategy) - Northeast Octagonal Command Bunker
    {
      const g = new THREE.Group();
      g.position.set(11.8, 0, -8.5);
      const base = new THREE.Mesh(track(new THREE.CylinderGeometry(4.2, 4.5, 2.2, 8)), stoneMat);
      base.position.y = 1.1;
      g.add(base);
      const stripe = new THREE.Mesh(track(new THREE.CylinderGeometry(4.28, 4.28, 0.35, 8)), redAccentMat);
      stripe.position.y = 1.75;
      g.add(stripe);
      const upper = new THREE.Mesh(track(new THREE.CylinderGeometry(2.9, 3.2, 1.6, 8)), darkSlateMat);
      upper.position.y = 3.0;
      g.add(upper);
      const mast = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.14, 3.4, 8)), poleMat);
      mast.position.set(0, 5.4, 0);
      g.add(mast);
      const sideAntenna = new THREE.Mesh(track(new THREE.CylinderGeometry(0.06, 0.09, 2.4, 8)), poleMat);
      sideAntenna.position.set(-1.3, 4.8, 0.8);
      g.add(sideAntenna);
      registerBuilding('strategy', g);
    }

    // 4. KINH TẾ QUÂN SỰ (mil_economy) - Northwest Glass Skyscraper
    {
      const g = new THREE.Group();
      g.position.set(-17.5, 0, 4.5);
      const podium = new THREE.Mesh(track(new THREE.BoxGeometry(7.2, 1.8, 6.2)), stoneMat);
      podium.position.y = 0.9;
      g.add(podium);
      const shaft = new THREE.Mesh(track(new THREE.BoxGeometry(4.4, 10.6, 4.2)), towerGlassMat);
      shaft.position.y = 7.0;
      g.add(shaft);
      const crown = new THREE.Mesh(track(new THREE.BoxGeometry(3.4, 1.1, 3.2)), glassBlueMat);
      crown.position.y = 12.8;
      g.add(crown);
      const spire = new THREE.Mesh(track(new THREE.CylinderGeometry(0.07, 0.14, 2.6, 8)), poleMat);
      spire.position.y = 14.5;
      g.add(spire);
      registerBuilding('mil_economy', g);
    }

    // 5. ĐẦU TƯ & ĐẠI SỨ QUÁN (embassy) - East Terracotta Mansion
    {
      const g = new THREE.Group();
      g.position.set(16.8, 0, 4.2);
      g.rotation.y = -0.25;
      const base = new THREE.Mesh(track(new THREE.BoxGeometry(8.2, 0.4, 6.8)), stoneMat);
      base.position.y = 0.2;
      g.add(base);
      const mainBlock = new THREE.Mesh(track(new THREE.BoxGeometry(6.8, 3.3, 5.2)), creamWallMat);
      mainBlock.position.y = 2.05;
      g.add(mainBlock);
      const roof = new THREE.Mesh(track(new THREE.ConeGeometry(4.8, 2.1, 4)), terracottaMat);
      roof.rotation.y = Math.PI / 4;
      roof.position.y = 4.75;
      g.add(roof);
      const porch = new THREE.Mesh(track(new THREE.BoxGeometry(2.6, 2.2, 2.2)), creamWallMat);
      porch.position.set(-3.6, 1.5, 1.4);
      g.add(porch);
      const porchRoof = new THREE.Mesh(track(new THREE.ConeGeometry(2.0, 1.0, 4)), terracottaMat);
      porchRoof.rotation.y = Math.PI / 4;
      porchRoof.position.set(-3.6, 3.1, 1.4);
      g.add(porchRoof);
      registerBuilding('embassy', g);
    }

    // 6. CÔNG NGHỆ QUÂN SỰ (mil_tech) - South-East Radome & Rotating Radar Lab
    let radarDishGroup: THREE.Group | null = null;
    {
      const g = new THREE.Group();
      g.position.set(5.5, 0, 13.8);
      const lab = new THREE.Mesh(track(new THREE.BoxGeometry(8.0, 3.2, 5.6)), palaceFaceMat);
      lab.position.y = 1.6;
      g.add(lab);
      const roofSlab = new THREE.Mesh(track(new THREE.BoxGeometry(8.2, 0.3, 5.8)), darkSlateMat);
      roofSlab.position.y = 3.35;
      g.add(roofSlab);
      const radome = new THREE.Mesh(track(new THREE.SphereGeometry(1.75, 24, 18)), whiteWallMat);
      radome.position.set(1.6, 4.75, -0.5);
      g.add(radome);

      radarDishGroup = new THREE.Group();
      radarDishGroup.position.set(-1.8, 3.55, 0.8);
      const ped = new THREE.Mesh(track(new THREE.CylinderGeometry(0.32, 0.45, 0.9, 10)), darkSlateMat);
      ped.position.y = 0.45;
      radarDishGroup.add(ped);
      const dish = new THREE.Mesh(
        track(new THREE.SphereGeometry(1.4, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.42)),
        whiteWallMat,
      );
      dish.rotation.x = Math.PI * 0.68;
      dish.position.set(0, 1.35, 0);
      radarDishGroup.add(dish);
      g.add(radarDishGroup);

      registerBuilding('mil_tech', g);
    }

    // 7. QUẢN LÍ ĐẤT CHIẾM ĐƯỢC (occupied_land) - South-West Hall + Rotating Earth Globe
    let earthGlobeMesh: THREE.Mesh | null = null;
    {
      const g = new THREE.Group();
      g.position.set(-8.8, 0, 12.6);
      const hall = new THREE.Mesh(track(new THREE.BoxGeometry(7.6, 3.2, 5.6)), palaceFaceMat);
      hall.position.y = 1.6;
      g.add(hall);
      const trim = new THREE.Mesh(track(new THREE.BoxGeometry(7.9, 0.35, 5.9)), whiteWallMat);
      trim.position.y = 3.35;
      g.add(trim);
      const plinth = new THREE.Mesh(track(new THREE.CylinderGeometry(1.3, 1.5, 0.55, 20)), stoneMat);
      plinth.position.y = 3.8;
      g.add(plinth);
      const earthTex = track(createEarthGlobeTexture());
      const earthGeo = track(new THREE.SphereGeometry(1.65, 24, 18));
      const earthMat = track(new THREE.MeshStandardMaterial({ map: earthTex, roughness: 0.45 }));
      earthGlobeMesh = new THREE.Mesh(earthGeo, earthMat);
      earthGlobeMesh.position.y = 5.6;
      g.add(earthGlobeMesh);
      const brassRing = new THREE.Mesh(track(new THREE.TorusGeometry(1.88, 0.08, 10, 32)), goldMat);
      brassRing.rotation.z = 0.4;
      brassRing.position.y = 5.6;
      g.add(brassRing);
      registerBuilding('occupied_land', g);
    }

    // InstancedMesh Trees surrounding the compound
    const treePositions: Array<[number, number, number]> = [
      [-11.5, -13.5, 1.15], [-9.2, -16.8, 0.95], [10.5, -14.5, 1.2], [13.5, -16.2, 0.9],
      [-21.0, -3.5, 1.2], [-22.5, 1.5, 1.0], [-21.5, 9.5, 1.1], [21.5, -2.5, 1.15],
      [22.5, 6.5, 1.25], [20.5, 11.2, 1.0], [-14.5, 16.5, 1.1], [-2.5, 18.2, 1.25],
      [12.5, 17.2, 1.15], [16.5, 15.0, 0.95], [-19.5, -11.5, 1.1], [18.5, -11.5, 1.05],
      [-7.2, -6.5, 0.78], [7.2, -6.5, 0.78], [-8.0, 5.2, 0.82], [8.2, 5.2, 0.82],
      [0, 10.6, 0.78], [-10.6, 0, 0.8], [10.6, 0, 0.8], [0, -10.5, 0.75],
    ];
    const trunkGeo = track(new THREE.CylinderGeometry(0.18, 0.25, 1.4, 8));
    const trunkMat = track(new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.9 }));
    const canopyGeo = track(new THREE.SphereGeometry(1.15, 14, 12));
    const canopyMat = track(new THREE.MeshStandardMaterial({ color: 0x4b9331, roughness: 0.82 }));

    const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);
    const canopyInst = new THREE.InstancedMesh(canopyGeo, canopyMat, treePositions.length);
    const dummy = new THREE.Object3D();
    const shadeColor = new THREE.Color();

    treePositions.forEach(([tx, tz, sc], idx) => {
      dummy.position.set(tx, 0.7 * sc, tz);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(tx, 2.05 * sc, tz);
      dummy.scale.set(sc, sc * 1.12, sc);
      dummy.updateMatrix();
      canopyInst.setMatrixAt(idx, dummy.matrix);
      shadeColor.setHex(idx % 3 === 0 ? 0x5ca43a : idx % 3 === 1 ? 0x458529 : 0x3b7422);
      canopyInst.setColorAt(idx, shadeColor);
    });
    trunkInst.instanceMatrix.needsUpdate = true;
    canopyInst.instanceMatrix.needsUpdate = true;
    if (canopyInst.instanceColor) canopyInst.instanceColor.needsUpdate = true;
    trunkInst.computeBoundingSphere();
    canopyInst.computeBoundingSphere();
    trunkInst.castShadow = !isSoftwareGl;
    canopyInst.castShadow = !isSoftwareGl;
    scene.add(trunkInst);
    scene.add(canopyInst);

    // Projection + Animation Loop
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const projVec = new THREE.Vector3();
    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsedTotal = 0;

    const projectPins = () => {
      const w = renderer.domElement.clientWidth;
      const h = renderer.domElement.clientHeight;
      const nextPins: ProjectedPin[] = CAPITAL_BUILDINGS.map((b) => {
        projVec.set(b.anchor[0], b.anchor[1], b.anchor[2]).project(camera);
        const visible = projVec.z >= -1 && projVec.z <= 1;
        return {
          id: b.id,
          x: Math.round(((projVec.x + 1) * 0.5) * w),
          y: Math.round(((-projVec.y + 1) * 0.5) * h),
          visible,
        };
      });
      setPins(nextPins);
    };

    const flagPosAttr = flagGeo.attributes.position as THREE.BufferAttribute;
    const baseFlagZ = new Float32Array(flagPosAttr.count);
    for (let i = 0; i < flagPosAttr.count; i++) {
      baseFlagZ[i] = flagPosAttr.getX(i);
    }

    const animateStep = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsedTotal += dt;

      controls.update();

      if (earthGlobeMesh) earthGlobeMesh.rotation.y += dt * 0.45;
      if (radarDishGroup) radarDishGroup.rotation.y = Math.sin(elapsedTotal * 0.8) * 0.65;

      // Gentle flag wave
      for (let i = 0; i < flagPosAttr.count; i++) {
        const lx = baseFlagZ[i] + 1.9;
        const wave = Math.sin(elapsedTotal * 4.2 + lx * 1.8) * 0.08 * (lx / 3.8);
        flagPosAttr.setZ(i, wave);
      }
      flagPosAttr.needsUpdate = true;

      try {
        const glCtx = renderer.getContext();
        if (!glCtx || !glCtx.isContextLost?.()) {
          renderer.render(scene, camera);
        }
        projectPins();
      } catch {
        // Skip broken frame safely
      }

      if (isSoftwareGl) {
        frameId = window.setTimeout(() => animateStep(performance.now()), 90);
      } else {
        frameId = requestAnimationFrame(animateStep);
      }
    };

    if (isSoftwareGl) {
      frameId = window.setTimeout(() => animateStep(performance.now()), 40);
    } else {
      frameId = requestAnimationFrame(animateStep);
    }

    let downX = 0;
    let downY = 0;

    const pickBuilding = (clientX: number, clientY: number): CapitalBuildingId | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(clickableGroups, true);
      if (hits.length > 0) {
        return (hits[0].object.userData.buildingId as CapitalBuildingId) || null;
      }
      return null;
    };

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      const hit = pickBuilding(e.clientX, e.clientY);
      renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';
      setHoveredBuilding(hit);
    };

    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 7) return;
      const hit = pickBuilding(e.clientX, e.clientY);
      if (hit) onSelectRef.current(hit);
    };

    const onResize = () => {
      if (!container || disposed) return;
      const w = Math.max(1, container.clientWidth || window.innerWidth || 1280);
      const h = Math.max(1, container.clientHeight || window.innerHeight || 720);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
    };

    renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    window.addEventListener('resize', onResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost, false);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);
      controls.dispose();
      pmrem?.dispose();
      for (const d of disposables) d.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material?.dispose();
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [playerCountry]);

  const playerPower = getPlayerMilitaryPower(gameState);
  const currentIdeology = IDEOLOGY_DEFS[gameState.playerIdeology];
  const activeConflictsCount = (gameState.conflicts || []).filter((c) => !c.resolved).length;

  return (
    <div
      data-testid="capital-compound-view"
      className="fixed inset-0 z-30 flex bg-[#0A1322] select-none"
    >
      {/* Left 3D Viewport Area (isolated WebGL container + floating HUD) */}
      <div className="relative flex-1 h-full overflow-hidden">
        <div ref={mountRef} className="absolute inset-0 w-full h-full" />

        {/* Projected 2D Building Pins (1..7) */}
        <div className="absolute inset-0 pointer-events-none">
          {CAPITAL_BUILDINGS.map((b) => {
            const p = pins.find((item) => item.id === b.id);
            if (!p || !p.visible) return null;
            const isSelected = activeBuilding === b.id || hoveredBuilding === b.id;
            return (
              <button
                key={b.id}
                type="button"
                data-testid={`capital-pin-${b.id}`}
                onClick={() => onSelectBuilding(b.id)}
                style={{
                  transform: `translate3d(${p.x}px, ${p.y}px, 0) translate(-50%, -100%)`,
                }}
                className="pointer-events-auto absolute top-0 left-0 flex flex-col items-center group cursor-pointer focus:outline-none"
              >
                <span
                  className={`px-2.5 py-0.5 rounded-md text-[11px] font-bold whitespace-nowrap shadow-md border transition-colors ${
                    isSelected
                      ? 'bg-[#C8A252] text-[#0A1322] border-[#FEF08A]'
                      : 'bg-[#0F1B2E]/92 text-[#F8FAFC] border-[#C8A252]/55 group-hover:bg-[#182B47]'
                  }`}
                >
                  {b.name}
                </span>
                <span
                  className={`mt-1 w-7 h-7 rounded-full border-2 flex items-center justify-center text-xs font-extrabold shadow-lg transition-transform group-hover:scale-110 ${
                    isSelected
                      ? 'bg-[#FDE047] border-[#0A1322] text-[#0A1322]'
                      : 'bg-[#FACC15] border-[#1E293B] text-[#0A1322]'
                  }`}
                >
                  {b.num}
                </span>
                <span className="w-0.5 h-3 bg-[#FACC15] shadow-xs" />
              </button>
            );
          })}
        </div>

        {/* Top Bar Inside Capital 3D View */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
          <div className="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              onClick={onExit}
              data-testid="exit-capital-view"
              className="px-3.5 py-2 rounded-xl bg-[#0D1D34] hover:bg-[#163056] border-2 border-[#C8A252] text-[#FDE68A] text-xs font-bold flex items-center gap-1.5 shadow-lg cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Thoát ra bản đồ thế giới</span>
            </button>

            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#0D1D34]/95 border border-[#C8A252]/70 text-white text-xs shadow-md">
              <CountryFlag iso2={playerCountry.iso2} className="w-5 h-3.5 rounded-[1px]" />
              <span className="font-bold text-[#FDE68A]">{playerCountry.nameVi}</span>
              <span className="text-slate-400">·</span>
              <span className="text-sky-300 font-semibold">{currentIdeology.nameVi}</span>
            </div>
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5">
            <div className="px-3 py-1.5 rounded-xl bg-[#0D1D34]/95 border border-[#C8A252]/70 text-xs font-bold text-[#FDE68A] tabular-nums shadow-md">
              {formatUsd(gameState.treasury)}
            </div>
            <div className="hidden md:flex items-center px-3 py-1.5 rounded-xl bg-[#0D1D34]/95 border border-[#C8A252]/70 text-xs font-bold text-emerald-300 tabular-nums shadow-md">
              Quân lực: {playerPower.attack}⚔ / {playerPower.defense}🛡
            </div>
            <button
              type="button"
              onClick={onCycleSpeed}
              className="px-2.5 py-1.5 rounded-xl bg-[#0D1D34]/95 border border-[#C8A252]/70 text-xs font-bold text-white hover:bg-[#163056] tabular-nums cursor-pointer shadow-md"
            >
              {gameState.speed === 0 ? 'II' : `x${gameState.speed}`} · {formatSimDate(gameState.date)}
            </button>
            <button
              type="button"
              onClick={() => onAdvanceYears(25)}
              title="Tua nhanh 25 năm"
              className="px-2.5 py-1.5 rounded-xl bg-[#163056] hover:bg-[#1E4274] border border-[#C8A252] text-xs font-bold text-[#FDE68A] flex items-center gap-1 cursor-pointer shadow-md"
            >
              <FastForward className="w-3.5 h-3.5" />
              <span>+25 năm</span>
            </button>
          </div>
        </div>

        {/* Bottom-Left Capital Badge matching reference */}
        <div className="absolute bottom-4 left-4 pointer-events-none px-4 py-2.5 rounded-xl bg-[#0B1628]/88 border border-[#C8A252]/45 text-white shadow-xl">
          <div className="text-lg sm:text-xl font-extrabold text-white leading-tight flex items-center gap-2">
            <Building className="w-5 h-5 text-[#FACC15]" />
            <span>Thủ đô {playerCountry.capital}</span>
          </div>
          <div className="text-xs text-sky-200/90 mt-0.5">
            Khu quản lí chiến lược · mô hình 3D (nhấn vào từng tòa nhà để mở chức năng)
          </div>
        </div>
      </div>

      {/* Right-Hand Sidebar ("Các khu chức năng") matching reference */}
      <aside className="w-60 sm:w-72 shrink-0 h-full bg-[#091322] border-l border-[#C8A252]/35 flex flex-col justify-between p-4 overflow-y-auto">
        <div>
          <h2 className="text-base font-extrabold text-[#FACC15] mb-3.5 tracking-tight">
            Các khu chức năng
          </h2>

          <div className="space-y-2.5">
            {CAPITAL_BUILDINGS.map((b) => {
              const isSelected = activeBuilding === b.id || hoveredBuilding === b.id;
              const badgeCount =
                b.id === 'strategy'
                  ? activeConflictsCount +
                    (gameState.expeditions || []).filter((e) => e.status === 'in_transit').length
                  : b.id === 'occupied_land'
                    ? (gameState.occupiedProvinces || []).length
                    : 0;
              return (
                <button
                  key={b.id}
                  type="button"
                  data-testid={`capital-sidebar-${b.id}`}
                  onClick={() => onSelectBuilding(b.id)}
                  onMouseEnter={() => setHoveredBuilding(b.id)}
                  onMouseLeave={() => setHoveredBuilding(null)}
                  className={`w-full flex items-center gap-3 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#152B4A] border-[#FACC15] shadow-md'
                      : 'bg-[#0E1D33] border-white/10 hover:bg-[#132642] hover:border-[#C8A252]/50'
                  }`}
                >
                  <div className="w-7 h-7 rounded-full bg-[#FACC15] text-[#0A1322] font-extrabold text-xs flex items-center justify-center shrink-0 shadow-xs">
                    {b.num}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs sm:text-[13px] font-bold text-white truncate flex items-center gap-1.5">
                      <span>{b.name}</span>
                      {badgeCount > 0 && (
                        <span className="px-1.5 py-[1px] rounded-full bg-red-600 text-white text-[9.5px] font-bold tabular-nums">
                          {badgeCount}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-sky-300/85 truncate">{b.subtitle}</div>
                  </div>
                  <div className="w-6 h-6 rounded-md bg-[#FACC15]/90 flex items-center justify-center shrink-0">
                    {BUILDING_ICONS[b.id]}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-4 mt-4 border-t border-white/10 space-y-2">
          <div className="text-[11px] text-slate-300 space-y-1 bg-[#0E1D33] p-2.5 rounded-xl border border-white/10">
            <div className="flex justify-between">
              <span className="text-slate-400">Chủ nghĩa:</span>
              <span className="font-bold text-[#FDE68A]">{currentIdeology.nameVi}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Đất chiếm được:</span>
              <span className="font-bold text-emerald-300 tabular-nums">
                {(gameState.occupiedProvinces || []).length} tỉnh
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Xung đột mở:</span>
              <span className="font-bold text-rose-300 tabular-nums">{activeConflictsCount}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onExit}
            className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-b from-[#DFB654] to-[#AE8129] hover:from-[#ECC96C] hover:to-[#C59638] text-[#1A1205] text-xs font-extrabold cursor-pointer shadow-md"
          >
            Quay lại Bản đồ Thế giới
          </button>
        </div>
      </aside>
    </div>
  );
};
