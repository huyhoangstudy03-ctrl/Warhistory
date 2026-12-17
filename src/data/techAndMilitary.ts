import {
  GameMode,
  IdeologyId,
  IndustrialFactoryCounts,
  IndustrialFactoryId,
  IndustrialStock,
  InfrastructureCounts,
  InfrastructureId,
  MilitaryInventory,
  MilitaryUnitId,
  ProductionItemId,
  ResearchProject,
  ResourceType,
  TransportFleet,
  TransportType,
  WealthTier,
} from '../types/game';

export const UNIT_IMAGE_PATHS: Record<
  'wooden_ship' | 'ship' | 'plane' | 'infantry' | 'tank' | 'fighter_jet',
  string
> = {
  wooden_ship: '/src/assets/images/icon_wooden_ship_1797384779236.jpg',
  ship: '/src/assets/images/icon_steel_ship_1797384779714.jpg',
  plane: '/src/assets/images/icon_transport_plane_1797384779819.jpg',
  infantry: '/src/assets/images/icon_army_infantry_1797384779993.jpg',
  tank: '/src/assets/images/icon_battle_tank_1797384780210.jpg',
  fighter_jet: '/src/assets/images/icon_fighter_jet_1797384778615.jpg',
};

export const RESEARCH_IMAGE_PATHS: Record<
  'aluminum' | 'gold' | 'copper' | 'engine' | 'oil' | 'spacecraft',
  string
> = {
  aluminum: '/src/assets/images/research_aluminum_1797386489894.jpg',
  gold: '/src/assets/images/research_gold_1797386490599.jpg',
  copper: '/src/assets/images/research_copper_1797386491691.jpg',
  engine: '/src/assets/images/research_engine_1797386492064.jpg',
  oil: '/src/assets/images/research_oil_1797386491417.jpg',
  spacecraft: '/src/assets/images/research_spacecraft_1797386492511.jpg',
};

export interface GameModeDef {
  id: GameMode;
  nameVi: string;
  tagline: string;
  description: string;
  accentHex: string;
}

export const GAME_MODE_DEFS: Record<GameMode, GameModeDef> = {
  standard: {
    id: 'standard',
    nameVi: 'Tiêu chuẩn',
    tagline: 'Cân bằng toàn diện',
    description: 'Nhịp độ lịch sử cân bằng giữa kinh tế, ngoại giao, nghiên cứu và chiến tranh.',
    accentHex: '#38BDF8',
  },
  conquest: {
    id: 'conquest',
    nameVi: 'Chinh phạt',
    tagline: '+25% Sức mạnh quân sự · Tuyển quân rẻ',
    description: 'Ưu tiên mở rộng lãnh thổ nhanh với chi phí tuyển quân giảm 20% và quân lực +25%.',
    accentHex: '#EF4444',
  },
  economic: {
    id: 'economic',
    nameVi: 'Kinh tế & Kiến thiết',
    tagline: '+25% Thu nhập · Xây dựng nhanh',
    description: 'Tăng 25% ngân sách mỗi ngày và rút ngắn thời gian xây dựng nhà máy, công trình điện.',
    accentHex: '#10B981',
  },
  hardcore: {
    id: 'hardcore',
    nameVi: 'Khắc nghiệt',
    tagline: '-20% Thu nhập · Áp lực dân cao',
    description: 'Thử thách sinh tồn khắt khe với ngân sách hạn hẹp và phản ứng thuế nhạy cảm hơn.',
    accentHex: '#F59E0B',
  },
};

export const GAME_MODE_LIST: GameModeDef[] = Object.values(GAME_MODE_DEFS);

export interface IdeologyDef {
  id: IdeologyId;
  nameVi: string;
  tagline: string;
  description: string;
  colorHex: string;
  gdpBonus: number;
  approvalBonus: number;
  militaryBonusPct: number;
  diplomacyBonus: number;
}

export const IDEOLOGY_DEFS: Record<IdeologyId, IdeologyDef> = {
  republic: {
    id: 'republic',
    nameVi: 'Cộng hòa Dân chủ',
    tagline: 'Hiến pháp · Đồng thuận · Ngoại giao đa phương',
    description: 'Ưu tiên thể chế dân chủ, tự do thương mại và cải thiện quan hệ với các tổ chức quốc tế.',
    colorHex: '#2563EB',
    gdpBonus: 0.7,
    approvalBonus: 6,
    militaryBonusPct: 5,
    diplomacyBonus: 4,
  },
  socialist: {
    id: 'socialist',
    nameVi: 'Xã hội Chủ nghĩa',
    tagline: 'An sinh · Công nghiệp nặng · Đoàn kết toàn dân',
    description: 'Tập trung an sinh xã hội, sản lượng tài nguyên công nghiệp và sức bền quốc phòng toàn dân.',
    colorHex: '#DC2626',
    gdpBonus: 0.5,
    approvalBonus: 8,
    militaryBonusPct: 12,
    diplomacyBonus: 2,
  },
  monarchy: {
    id: 'monarchy',
    nameVi: 'Quân chủ Lập hiến',
    tagline: 'Truyền thống · Ổn định vương triều · Uy nghi',
    description: 'Duy trì ổn định nội bộ bền vững, giảm nguy cơ bạo loạn và giữ vững kỷ cương quân đội.',
    colorHex: '#D97706',
    gdpBonus: 0.4,
    approvalBonus: 5,
    militaryBonusPct: 10,
    diplomacyBonus: 3,
  },
  capitalist: {
    id: 'capitalist',
    nameVi: 'Tư bản Tự do',
    tagline: 'Thị trường · Tập đoàn · Tăng trưởng tốc độ cao',
    description: 'Tối đa hóa tăng trưởng GDP và ngân sách quốc phòng nhờ công nghiệp tư nhân.',
    colorHex: '#059669',
    gdpBonus: 1.4,
    approvalBonus: 1,
    militaryBonusPct: 8,
    diplomacyBonus: 2,
  },
  nationalist: {
    id: 'nationalist',
    nameVi: 'Dân tộc Thống nhất',
    tagline: 'Chủ quyền · Quân lực · Mở rộng biên cương',
    description: 'Tăng cường tối đa sức mạnh tác chiến, tốc độ tuyển quân và tinh thần phòng vệ.',
    colorHex: '#B91C1C',
    gdpBonus: 0.3,
    approvalBonus: 2,
    militaryBonusPct: 24,
    diplomacyBonus: -1,
  },
  technocracy: {
    id: 'technocracy',
    nameVi: 'Liên bang Kỹ trị',
    tagline: 'Khoa học · Tự động hóa · Công nghệ mũi nhọn',
    description: 'Đẩy nhanh tốc độ nghiên cứu khoa học quân sự và hiệu suất lưới điện công nghiệp.',
    colorHex: '#0284C7',
    gdpBonus: 1.1,
    approvalBonus: 3,
    militaryBonusPct: 14,
    diplomacyBonus: 2,
  },
};

export const IDEOLOGY_LIST: IdeologyDef[] = Object.values(IDEOLOGY_DEFS);

export const STRATEGIC_DOCTRINES = [
  'Phòng thủ chủ động & Răn đe chiến lược',
  'Cơ động thần tốc & Đánh phủ đầu',
  'Chiến tranh nhân dân & Bảo vệ biên cương',
  'Liên hoàn hải - không quân viễn chinh',
  'Kinh tế quốc phòng tự chủ toàn diện',
];

export interface MilitaryUnitDef {
  id: MilitaryUnitId;
  nameVi: string;
  role: string;
  attack: number;
  defense: number;
  costUsd: number;
  resourceCost: Partial<Record<ResourceType, number>>;
  recruitBatch?: number;
  minYear: number;
  requiredTechId: string | null;
  imageUrl?: string;
}

export const MILITARY_UNIT_DEFS: Record<MilitaryUnitId, MilitaryUnitDef> = {
  infantry: {
    id: 'infantry',
    nameVi: 'Quân đội (Bộ binh)',
    role: 'Lực lượng chủ lực chiếm giữ & phòng thủ tỉnh thành',
    attack: 2,
    defense: 2.5,
    costUsd: 0.0012,
    resourceCost: { rice: 0.0008, iron: 0.0004 },
    recruitBatch: 10000,
    minYear: 1000,
    requiredTechId: null,
    imageUrl: UNIT_IMAGE_PATHS.infantry,
  },
  artillery: {
    id: 'artillery',
    nameVi: 'Pháo binh',
    role: 'Hỏa lực tầm xa công phá phòng tuyến đối phương',
    attack: 2500,
    defense: 1500,
    costUsd: 24,
    resourceCost: { iron: 10, coal: 6 },
    minYear: 1000,
    requiredTechId: null,
  },
  apc: {
    id: 'apc',
    nameVi: 'Xe chở quân',
    role: 'Cơ giới hóa bộ binh, giảm tổn thất khi đổ bộ',
    attack: 5000,
    defense: 4500,
    costUsd: 35,
    resourceCost: { iron: 14, oil: 4 },
    minYear: 1200,
    requiredTechId: 'apc',
  },
  tank: {
    id: 'tank',
    nameVi: 'Xe tăng',
    role: 'Mũi nhọn bọc thép đột kích xuyên phòng tuyến',
    attack: 16000,
    defense: 12000,
    costUsd: 55,
    resourceCost: { iron: 20, coal: 10, oil: 6 },
    minYear: 1300,
    requiredTechId: 'tank',
    imageUrl: UNIT_IMAGE_PATHS.tank,
  },
  spg: {
    id: 'spg',
    nameVi: 'Pháo tự hành',
    role: 'Pháo binh cơ giới hỏa lực cực mạnh',
    attack: 22000,
    defense: 10000,
    costUsd: 62,
    resourceCost: { iron: 22, oil: 8 },
    minYear: 1300,
    requiredTechId: 'spg',
  },
  air_defense: {
    id: 'air_defense',
    nameVi: 'Hệ thống phòng không',
    role: 'Đánh chặn máy bay tiêm kích & bảo vệ lãnh thổ',
    attack: 7000,
    defense: 30000,
    costUsd: 58,
    resourceCost: { iron: 18, coal: 8 },
    minYear: 1300,
    requiredTechId: 'air-defense',
  },
  fighter_jet: {
    id: 'fighter_jet',
    nameVi: 'Máy bay tiêm kích',
    role: 'Chiếm ưu thế bầu trời & yểm trợ không kích',
    attack: 45000,
    defense: 25000,
    costUsd: 85,
    resourceCost: { iron: 24, oil: 14 },
    minYear: 1300,
    requiredTechId: 'fighter-jet',
    imageUrl: UNIT_IMAGE_PATHS.fighter_jet,
  },
  missile: {
    id: 'missile',
    nameVi: 'Tên lửa chiến lược',
    role: 'Tên lửa đạn đạo tầm xa phá hủy cứ điểm',
    attack: 95000,
    defense: 15000,
    costUsd: 110,
    resourceCost: { iron: 26, coal: 14, oil: 12 },
    minYear: 1300,
    requiredTechId: 'missile',
  },
};

export const MILITARY_UNIT_ORDER: MilitaryUnitId[] = [
  'infantry',
  'artillery',
  'apc',
  'tank',
  'spg',
  'air_defense',
  'fighter_jet',
  'missile',
];

export interface TransportDef {
  id: TransportType;
  nameVi: string;
  domain: 'land' | 'sea' | 'air';
  speedKmh: number;
  capacityFactor: number;
  attackStat: number;
  defenseStat: number;
  commandStat: number;
  costUsd: number;
  resourceCost: Partial<Record<ResourceType, number>>;
  minYear: number;
  requiredTechId: string | null;
  description: string;
  imageUrl: string;
}

export const TRANSPORT_DEFS: Record<TransportType, TransportDef> = {
  foot: {
    id: 'foot',
    nameVi: 'Đi bộ',
    domain: 'land',
    speedKmh: 18,
    capacityFactor: 1,
    attackStat: 1,
    defenseStat: 1,
    commandStat: 0,
    costUsd: 0,
    resourceCost: {},
    minYear: 1000,
    requiredTechId: null,
    description: 'Hành quân đường bộ (18 km/h), thời gian tính theo giây dựa trên cự ly km.',
    imageUrl: UNIT_IMAGE_PATHS.infantry,
  },
  apc: {
    id: 'apc',
    nameVi: 'Xe chở quân',
    domain: 'land',
    speedKmh: 55,
    capacityFactor: 2.2,
    attackStat: 3,
    defenseStat: 3,
    commandStat: 1,
    costUsd: 35,
    resourceCost: { iron: 14, oil: 4 },
    minYear: 1200,
    requiredTechId: 'apc',
    description: 'Cơ giới hóa đường bộ tốc độ 55 km/h, rút ngắn thời gian hành quân theo giây.',
    imageUrl: '',
  },
  wooden_ship: {
    id: 'wooden_ship',
    nameVi: 'Tàu gỗ',
    domain: 'sea',
    speedKmh: 30,
    capacityFactor: 1,
    attackStat: 0,
    defenseStat: 1,
    commandStat: 0,
    costUsd: 15,
    resourceCost: { wood: 18 },
    minYear: 1000,
    requiredTechId: null,
    description: 'Phương tiện vượt biển thời kỳ đầu vận tốc 30 km/h, tính thời gian theo giây.',
    imageUrl: UNIT_IMAGE_PATHS.wooden_ship,
  },
  ship: {
    id: 'ship',
    nameVi: 'Tàu',
    domain: 'sea',
    speedKmh: 75,
    capacityFactor: 2.5,
    attackStat: 5,
    defenseStat: 5,
    commandStat: 1,
    costUsd: 45,
    resourceCost: { iron: 20, coal: 10 },
    minYear: 1100,
    requiredTechId: 'ship',
    description: 'Tàu thép hiện đại vận tốc 75 km/h, vượt biển nhanh gấp 2.5 lần Tàu gỗ.',
    imageUrl: UNIT_IMAGE_PATHS.ship,
  },
  plane: {
    id: 'plane',
    nameVi: 'Máy bay',
    domain: 'air',
    speedKmh: 800,
    capacityFactor: 4,
    attackStat: 4,
    defenseStat: 1,
    commandStat: 0,
    costUsd: 78,
    resourceCost: { iron: 22, oil: 14 },
    minYear: 1300,
    requiredTechId: 'aircraft',
    description: 'Vận tốc 800 km/h — nhanh nhất toàn cầu, đổ bộ và tiếp tế đường không tính bằng giây.',
    imageUrl: UNIT_IMAGE_PATHS.plane,
  },
};

export function getInitialMilitaryForCountry(
  tier: WealthTier,
  populationM = 20,
  gdpB = 200,
): MilitaryInventory {
  // Starting 1/1/1000: EVERY country starts with Quân đội (infantry) and Pháo (artillery),
  // scaled by wealth tier & population:
  // - Rich: >= 1,000,000 infantry, 500 artillery
  // - Medium: >= 500,000 infantry (Vietnam exact 500,000), 200 artillery
  // - Poor: >= 200,000 (large >=30M), >= 100,000 (standard), >= 10,000 (small <2.5M), 50 artillery
  let infantry: number;
  let artillery: number;

  if (tier === 'rich') {
    infantry = 1_000_000 + Math.round(Math.min(1_500_000, gdpB * 35 + populationM * 1_200));
    artillery = 500;
  } else if (tier === 'medium') {
    const popExtra = Math.max(0, populationM - 105) * 280;
    const gdpExtra = Math.max(0, gdpB - 500) * 20;
    infantry = 500_000 + Math.max(0, Math.round(Math.min(480_000, popExtra + gdpExtra)));
    artillery = 200;
  } else {
    artillery = 50;
    if (populationM < 2.5) {
      infantry = Math.max(10_000, Math.min(95_000, Math.round(10_000 + populationM * 32_000)));
    } else if (populationM < 30) {
      infantry = Math.min(195_000, Math.round(100_000 + (populationM - 2.5) * 3_400));
    } else {
      infantry = Math.min(460_000, Math.round(200_000 + (populationM - 30) * 1_100));
    }
  }

  return {
    infantry,
    artillery,
    apc: 0,
    tank: 0,
    spg: 0,
    air_defense: 0,
    fighter_jet: 0,
    missile: 0,
  };
}

export function getInitialMilitaryForTier(tier: WealthTier): MilitaryInventory {
  return getInitialMilitaryForCountry(tier, tier === 'rich' ? 60 : tier === 'medium' ? 40 : 12, tier === 'rich' ? 1200 : tier === 'medium' ? 350 : 30);
}

export function getInitialFleetForTier(tier: WealthTier): TransportFleet {
  // Starting 1/1/1000: Land foot march + Tàu gỗ (wooden_ship) for sea routes!
  return {
    foot: 1,
    apc: 0,
    wooden_ship: tier === 'rich' ? 4 : tier === 'medium' ? 3 : 2,
    ship: 0,
    plane: 0,
  };
}

export function getAiTierYearOffset(tier: WealthTier): number {
  if (tier === 'rich') return 0;
  if (tier === 'medium') return 18;
  return 40;
}

export interface InfrastructureDef {
  id: InfrastructureId;
  nameVi: string;
  description: string;
  buildDays: number;
  buildDurationLabel: string;
  capacityPerUnit: number;
  capacityLabel: string;
  requiredTechIds: string[];
  buildMoneyCost: number;
  buildResourceCost: Partial<Record<ResourceType, number>>;
  powerCost: number;
}

export const INFRASTRUCTURE_ORDER: InfrastructureId[] = [
  'shipyard',
  'aircraft_factory',
  'airport',
  'missile_factory',
];

export const INFRASTRUCTURE_DEFS: Record<InfrastructureId, InfrastructureDef> = {
  shipyard: {
    id: 'shipyard',
    nameVi: 'Xưởng đóng tàu',
    description: 'Bến đóng & neo đậu tàu thép. Mỗi xưởng chứa tối đa 2 tàu.',
    buildDays: 150, // 5 tháng
    buildDurationLabel: '5 tháng',
    capacityPerUnit: 2,
    capacityLabel: '2 tàu / 1 xưởng',
    requiredTechIds: ['ship'],
    buildMoneyCost: 45,
    buildResourceCost: { stone: 1200, wood: 650, iron: 500 },
    powerCost: 3,
  },
  aircraft_factory: {
    id: 'aircraft_factory',
    nameVi: 'Xưởng máy bay',
    description: 'Dây chuyền lắp ráp phi cơ. Mỗi xưởng chứa tối đa 5 máy bay.',
    buildDays: 150, // 5 tháng
    buildDurationLabel: '5 tháng',
    capacityPerUnit: 5,
    capacityLabel: '5 máy bay / 1 xưởng',
    requiredTechIds: ['aircraft', 'fighter-jet'],
    buildMoneyCost: 60,
    buildResourceCost: { stone: 1500, iron: 750, aluminum: 120, coal: 300 },
    powerCost: 4,
  },
  airport: {
    id: 'airport',
    nameVi: 'Sân bay',
    description: 'Cảng hàng không bắt buộc để đưa máy bay vào thị trường và khai thác.',
    buildDays: 360, // 1 năm
    buildDurationLabel: '1 năm',
    capacityPerUnit: 0,
    capacityLabel: 'Mở thị trường máy bay',
    requiredTechIds: ['aircraft', 'fighter-jet'],
    buildMoneyCost: 85,
    buildResourceCost: { stone: 2400, wood: 700, iron: 850, coal: 400 },
    powerCost: 4,
  },
  missile_factory: {
    id: 'missile_factory',
    nameVi: 'Xưởng tên lửa',
    description: 'Tổ hợp bệ phóng & lắp ráp tên lửa chiến lược. Mỗi xưởng chứa 1 tên lửa.',
    buildDays: 720, // 2 năm
    buildDurationLabel: '2 năm',
    capacityPerUnit: 1,
    capacityLabel: '1 tên lửa / 1 xưởng',
    requiredTechIds: ['missile'],
    buildMoneyCost: 110,
    buildResourceCost: { stone: 3000, iron: 1100, steel: 180, coal: 600 },
    powerCost: 5,
  },
};

export interface IndustrialFactoryDef {
  id: IndustrialFactoryId;
  nameVi: string;
  productNameVi: string;
  requiredTechId: string;
  buildDays: number;
  buildMoneyCost: number;
  buildResourceCost: Partial<Record<ResourceType, number>>;
  powerCost: number;
  dailyOutput: number;
  dailyRevenueUsd: number;
}

export const INDUSTRIAL_FACTORY_ORDER: IndustrialFactoryId[] = [
  'plastic',
  'propeller',
  'airframe',
  'jet_engine',
  'vehicle_frame',
  'rocket_engine',
  'heat_shield',
  'engine',
  'ammo',
  'radar',
  'telephone',
  'computer',
];

export const INDUSTRIAL_FACTORY_DEFS: Record<IndustrialFactoryId, IndustrialFactoryDef> = {
  plastic: {
    id: 'plastic',
    nameVi: 'Nhà máy Nhựa',
    productNameVi: 'Nhựa công nghiệp',
    requiredTechId: 'plastic',
    buildDays: 6,
    buildMoneyCost: 24,
    buildResourceCost: { stone: 180, coal: 120, wood: 140 },
    powerCost: 2,
    dailyOutput: 10,
    dailyRevenueUsd: 3.4,
  },
  propeller: {
    id: 'propeller',
    nameVi: 'Nhà máy Chân vịt',
    productNameVi: 'Chân vịt tàu thủy',
    requiredTechId: 'propeller',
    buildDays: 6,
    buildMoneyCost: 26,
    buildResourceCost: { stone: 220, iron: 180, coal: 100, copper: 20 },
    powerCost: 2,
    dailyOutput: 6,
    dailyRevenueUsd: 3.6,
  },
  airframe: {
    id: 'airframe',
    nameVi: 'Nhà máy Khung máy bay',
    productNameVi: 'Khung máy bay',
    requiredTechId: 'airframe',
    buildDays: 8,
    buildMoneyCost: 36,
    buildResourceCost: { stone: 320, iron: 240, aluminum: 60, coal: 140 },
    powerCost: 3,
    dailyOutput: 4,
    dailyRevenueUsd: 4.8,
  },
  jet_engine: {
    id: 'jet_engine',
    nameVi: 'Nhà máy Động cơ phản lực',
    productNameVi: 'Động cơ phản lực',
    requiredTechId: 'jet-engine',
    buildDays: 10,
    buildMoneyCost: 48,
    buildResourceCost: { stone: 420, iron: 320, aluminum: 80, steel: 40, coal: 180 },
    powerCost: 4,
    dailyOutput: 3,
    dailyRevenueUsd: 6.2,
  },
  vehicle_frame: {
    id: 'vehicle_frame',
    nameVi: 'Nhà máy Khung xe',
    productNameVi: 'Khung xe cơ giới',
    requiredTechId: 'vehicle-frame',
    buildDays: 6,
    buildMoneyCost: 28,
    buildResourceCost: { stone: 260, iron: 220, steel: 30, coal: 120 },
    powerCost: 2,
    dailyOutput: 6,
    dailyRevenueUsd: 3.8,
  },
  rocket_engine: {
    id: 'rocket_engine',
    nameVi: 'Nhà máy Động cơ tên lửa',
    productNameVi: 'Động cơ tên lửa',
    requiredTechId: 'rocket-engine',
    buildDays: 12,
    buildMoneyCost: 62,
    buildResourceCost: { stone: 650, iron: 500, steel: 140, aluminum: 80, coal: 280 },
    powerCost: 4,
    dailyOutput: 2,
    dailyRevenueUsd: 7.5,
  },
  heat_shield: {
    id: 'heat_shield',
    nameVi: 'Nhà máy Vật liệu chống nhiệt',
    productNameVi: 'Vật liệu chống nhiệt',
    requiredTechId: 'heat-shield',
    buildDays: 10,
    buildMoneyCost: 54,
    buildResourceCost: { stone: 480, iron: 260, aluminum: 75, copper: 40, coal: 200 },
    powerCost: 3,
    dailyOutput: 3,
    dailyRevenueUsd: 6.8,
  },
  engine: {
    id: 'engine',
    nameVi: 'Nhà máy Động cơ',
    productNameVi: 'Động cơ đốt trong',
    requiredTechId: 'engine',
    buildDays: 7,
    buildMoneyCost: 30,
    buildResourceCost: { stone: 300, iron: 260, copper: 35, coal: 150 },
    powerCost: 3,
    dailyOutput: 6,
    dailyRevenueUsd: 4.2,
  },
  ammo: {
    id: 'ammo',
    nameVi: 'Nhà máy Sản xuất Đạn',
    productNameVi: 'Đạn dược',
    requiredTechId: 'ammo',
    buildDays: 6,
    buildMoneyCost: 25,
    buildResourceCost: { stone: 240, iron: 200, copper: 45, coal: 160 },
    powerCost: 2,
    dailyOutput: 18,
    dailyRevenueUsd: 3.2,
  },
  radar: {
    id: 'radar',
    nameVi: 'Nhà máy Rada',
    productNameVi: 'Tổ hợp Rada',
    requiredTechId: 'radar',
    buildDays: 8,
    buildMoneyCost: 42,
    buildResourceCost: { stone: 360, iron: 240, copper: 80, aluminum: 35, coal: 150 },
    powerCost: 3,
    dailyOutput: 3,
    dailyRevenueUsd: 5.2,
  },
  telephone: {
    id: 'telephone',
    nameVi: 'Nhà máy Điện thoại',
    productNameVi: 'Thiết bị Điện thoại',
    requiredTechId: 'telephone',
    buildDays: 6,
    buildMoneyCost: 28,
    buildResourceCost: { stone: 200, wood: 140, iron: 120, copper: 50 },
    powerCost: 2,
    dailyOutput: 12,
    dailyRevenueUsd: 4.4,
  },
  computer: {
    id: 'computer',
    nameVi: 'Nhà máy Máy tính',
    productNameVi: 'Máy tính điện tử',
    requiredTechId: 'computer',
    buildDays: 9,
    buildMoneyCost: 56,
    buildResourceCost: { stone: 400, iron: 220, copper: 110, gold: 15, coal: 160 },
    powerCost: 3,
    dailyOutput: 6,
    dailyRevenueUsd: 7.2,
  },
};

export interface ProductionItemDef {
  id: ProductionItemId;
  nameVi: string;
  description: string;
  requiredTechId: string;
  baseMonths: number; // Lv 1 duration in months (1 month = 30 days)
  requiresInfra?: InfrastructureId;
  requiresAirport?: boolean;
  costUsd: number;
  resourceCost: Partial<Record<ResourceType, number>>;
  marketRevenueUsd: number;
}

export const TROOP_TRAINING_DAYS = 150; // 5 tháng huấn luyện bộ binh

export const ARMAMENT_UNIT_DAYS: Partial<Record<ProductionItemId, number>> = {
  artillery: 10,
  apc: 10,
  tank: 10,
  spg: 12,
  air_defense: 12,
  fighter_jet: 20,
};

export const PRODUCTION_ITEM_ORDER: ProductionItemId[] = [
  'ship',
  'plane',
  'fighter_jet',
  'missile',
  'car',
  'spacecraft',
  'artillery',
  'apc',
  'tank',
  'spg',
  'air_defense',
];

export const PRODUCTION_ITEM_DEFS: Record<ProductionItemId, ProductionItemDef> = {
  ship: {
    id: 'ship',
    nameVi: 'Tàu',
    description: 'Đóng tàu thép xuất xưởng ra thị trường & hạm đội biển. Yêu cầu Xưởng đóng tàu.',
    requiredTechId: 'ship',
    baseMonths: 24, // 2 năm
    requiresInfra: 'shipyard',
    costUsd: 45,
    resourceCost: { iron: 20, coal: 10 },
    marketRevenueUsd: 3.5,
  },
  plane: {
    id: 'plane',
    nameVi: 'Máy bay',
    description: 'Sản xuất máy bay vận tải. Yêu cầu Xưởng máy bay (5 máy bay/xưởng) & Sân bay.',
    requiredTechId: 'aircraft',
    baseMonths: 24, // 2 năm
    requiresInfra: 'aircraft_factory',
    requiresAirport: true,
    costUsd: 78,
    resourceCost: { iron: 22, oil: 14 },
    marketRevenueUsd: 5.5,
  },
  fighter_jet: {
    id: 'fighter_jet',
    nameVi: 'Máy bay tiêm kích',
    description: 'Sản xuất tiêm kích chiến đấu (20 ngày/chiếc). Yêu cầu Xưởng máy bay & Sân bay.',
    requiredTechId: 'fighter-jet',
    baseMonths: 24,
    requiresInfra: 'aircraft_factory',
    requiresAirport: true,
    costUsd: 85,
    resourceCost: { iron: 24, oil: 14 },
    marketRevenueUsd: 6.0,
  },
  missile: {
    id: 'missile',
    nameVi: 'Tên lửa',
    description: 'Chế tạo tên lửa chiến lược tầm xa. Yêu cầu Xưởng tên lửa (1 tên lửa/xưởng).',
    requiredTechId: 'missile',
    baseMonths: 60, // 5 năm
    requiresInfra: 'missile_factory',
    costUsd: 110,
    resourceCost: { iron: 26, coal: 14, oil: 12 },
    marketRevenueUsd: 8.0,
  },
  car: {
    id: 'car',
    nameVi: 'Ô tô',
    description: 'Sản xuất ô tô thương mại tăng doanh thu thị trường & GDP.',
    requiredTechId: 'car',
    baseMonths: 6,
    costUsd: 38,
    resourceCost: { iron: 12, coal: 6 },
    marketRevenueUsd: 4.5,
  },
  spacecraft: {
    id: 'spacecraft',
    nameVi: 'Tàu vũ trụ',
    description: 'Chế tạo tàu vũ trụ chinh phục quỹ đạo & tăng uy tín khoa học toàn cầu.',
    requiredTechId: 'spacecraft',
    baseMonths: 24,
    costUsd: 160,
    resourceCost: { iron: 28, coal: 14, oil: 14 },
    marketRevenueUsd: 12.0,
  },
  artillery: {
    id: 'artillery',
    nameVi: 'Pháo binh',
    description: 'Chế tạo pháo binh (10 ngày/khẩu). Có thể tích đơn sản xuất nhiều khẩu.',
    requiredTechId: '',
    baseMonths: 1,
    costUsd: 24,
    resourceCost: { iron: 10, coal: 6 },
    marketRevenueUsd: 2.2,
  },
  apc: {
    id: 'apc',
    nameVi: 'Xe chở quân',
    description: 'Sản xuất xe bọc thép chở quân (10 ngày/chiếc) cho bộ binh cơ giới.',
    requiredTechId: 'apc',
    baseMonths: 1,
    costUsd: 35,
    resourceCost: { iron: 14, oil: 4 },
    marketRevenueUsd: 3.0,
  },
  tank: {
    id: 'tank',
    nameVi: 'Xe tank',
    description: 'Chế tạo chiến xa bọc thép chủ lực (10 ngày/chiếc). Có thể tích đơn nhiều chiếc.',
    requiredTechId: 'tank',
    baseMonths: 1,
    costUsd: 55,
    resourceCost: { iron: 20, coal: 10, oil: 6 },
    marketRevenueUsd: 4.2,
  },
  spg: {
    id: 'spg',
    nameVi: 'Pháo tự hành',
    description: 'Chế tạo pháo tự hành cơ giới hỏa lực mạnh (12 ngày/chiếc).',
    requiredTechId: 'spg',
    baseMonths: 1,
    costUsd: 62,
    resourceCost: { iron: 22, oil: 8 },
    marketRevenueUsd: 4.8,
  },
  air_defense: {
    id: 'air_defense',
    nameVi: 'Hệ thống phòng không',
    description: 'Chế tạo tổ hợp phòng không đánh chặn tiêm kích (12 ngày/tổ hợp).',
    requiredTechId: 'air-defense',
    baseMonths: 1,
    costUsd: 58,
    resourceCost: { iron: 18, coal: 8 },
    marketRevenueUsd: 4.5,
  },
};

export function computeProductionDurationDays(baseMonths: number, techLevel: number): number {
  const clampedLv = Math.max(1, Math.min(5, Math.floor(techLevel || 1)));
  const months = Math.max(1, baseMonths - (clampedLv - 1) * 2);
  return months * 30;
}

export function getInitialInfrastructure(): InfrastructureCounts {
  return {
    shipyard: 0,
    aircraft_factory: 0,
    airport: 0,
    missile_factory: 0,
  };
}

export function getInitialIndustrialFactories(): IndustrialFactoryCounts {
  return {
    plastic: 0,
    propeller: 0,
    airframe: 0,
    jet_engine: 0,
    vehicle_frame: 0,
    rocket_engine: 0,
    heat_shield: 0,
    engine: 0,
    ammo: 0,
    radar: 0,
    telephone: 0,
    computer: 0,
  };
}

export function getInitialIndustrialStock(): IndustrialStock {
  return {
    plastic: 0,
    propeller: 0,
    airframe: 0,
    jet_engine: 0,
    vehicle_frame: 0,
    rocket_engine: 0,
    heat_shield: 0,
    engine: 0,
    ammo: 0,
    radar: 0,
    telephone: 0,
    computer: 0,
    car: 0,
    spacecraft: 0,
  };
}

export function createTechTreeResearch(): ResearchProject[] {
  const mk = (
    p: Omit<ResearchProject, 'progressDays' | 'completed' | 'level' | 'maxLevel'> & {
      maxLevel?: number;
    },
  ): ResearchProject => ({
    ...p,
    progressDays: 0,
    completed: false,
    level: 0,
    maxLevel: p.maxLevel ?? 5,
  });

  return [
    // --- FROM REFERENCE IMAGE + BASIC MATERIALS & ECONOMY ---
    mk({
      id: 'aluminum',
      name: 'Sản xuất nhôm',
      category: 'tech',
      techGroup: 'materials',
      description: 'Nghiên cứu công nghệ luyện nhôm siêu nhẹ cho hàng không và khí tài.',
      costUsd: 120,
      durationDays: 18,
      minYear: 1000,
      prereqIds: [],
      bonusLabel: '+0.8% GDP · Vật liệu hàng không',
      gdpBonus: 0.8,
      approvalBonus: 1,
      diplomacyBonus: 1,
      iconKey: 'aluminum',
      imageUrl: RESEARCH_IMAGE_PATHS.aluminum,
    }),
    mk({
      id: 'gold-mining',
      name: 'Khai thác vàng',
      category: 'economy',
      techGroup: 'materials',
      description: 'Tăng hiệu suất khai thác vàng, bổ sung dự trữ ngân khố quốc gia.',
      costUsd: 95,
      durationDays: 16,
      minYear: 1000,
      prereqIds: [],
      bonusLabel: '+1.4% GDP · Tăng thu ngân sách',
      gdpBonus: 1.4,
      approvalBonus: 2,
      diplomacyBonus: 1,
      iconKey: 'gold',
      imageUrl: RESEARCH_IMAGE_PATHS.gold,
    }),
    mk({
      id: 'copper',
      name: 'Sản xuất đồng',
      category: 'economy',
      techGroup: 'materials',
      description: 'Tăng sản lượng và chất lượng đồng cho điện lực & truyền thông.',
      costUsd: 18,
      durationDays: 12,
      minYear: 1000,
      prereqIds: [],
      bonusLabel: '+0.6% GDP · Nền tảng điện tử',
      gdpBonus: 0.6,
      approvalBonus: 1,
      diplomacyBonus: 1,
      iconKey: 'copper',
      imageUrl: RESEARCH_IMAGE_PATHS.copper,
    }),
    mk({
      id: 'oil-extraction',
      name: 'Khai thác dầu mỏ',
      category: 'economy',
      techGroup: 'materials',
      description: 'Khai thác và chế biến dầu mỏ phục vụ cơ giới hóa.',
      costUsd: 24,
      durationDays: 15,
      minYear: 1000,
      prereqIds: [],
      bonusLabel: '+1.0% GDP · Nhiên liệu cơ giới',
      gdpBonus: 1.0,
      approvalBonus: 1,
      diplomacyBonus: 1,
      iconKey: 'oil',
      imageUrl: RESEARCH_IMAGE_PATHS.oil,
    }),
    mk({
      id: 'oil-refinery',
      name: 'Máy xử lí dầu',
      category: 'economy',
      techGroup: 'materials',
      description: 'Tháp chưng cất tinh lọc nhiên liệu phản lực và dầu diesel.',
      costUsd: 32,
      durationDays: 18,
      minYear: 1000,
      prereqIds: ['oil-extraction'],
      bonusLabel: '+1.1% GDP · Giảm chi phí hậu cần',
      gdpBonus: 1.1,
      approvalBonus: 1,
      diplomacyBonus: 0,
      iconKey: 'refinery',
    }),
    mk({
      id: 'steel-frame',
      name: 'Khung thép',
      category: 'tech',
      techGroup: 'materials',
      description: 'Luyện thép cường độ cao làm khung tàu, xe tăng, tên lửa và tàu vũ trụ.',
      costUsd: 22,
      durationDays: 14,
      minYear: 1000,
      prereqIds: [],
      bonusLabel: '+0.7% GDP · Mở khóa khung cơ giới',
      gdpBonus: 0.7,
      approvalBonus: 1,
      diplomacyBonus: 0,
      iconKey: 'steel_frame',
    }),
    mk({
      id: 'plastic',
      name: 'Nhựa',
      category: 'tech',
      techGroup: 'materials',
      description: 'Tổng hợp polymer và vật liệu nhựa công nghiệp cho nội thất & vỏ bọc.',
      costUsd: 20,
      durationDays: 14,
      minYear: 1000,
      prereqIds: [],
      bonusLabel: '+0.5% GDP · Mở khóa Ô tô',
      gdpBonus: 0.5,
      approvalBonus: 2,
      diplomacyBonus: 0,
      iconKey: 'plastic',
    }),
    mk({
      id: 'gunpowder',
      name: 'Thuốc súng',
      category: 'defense',
      techGroup: 'materials',
      description: 'Công thức thuốc phóng và thuốc nổ cho đạn pháo & tên lửa.',
      costUsd: 16,
      durationDays: 12,
      minYear: 1000,
      prereqIds: [],
      bonusLabel: '+10% Hỏa lực · Mở khóa Tên lửa',
      gdpBonus: 0.2,
      approvalBonus: 0,
      diplomacyBonus: 0,
      iconKey: 'gunpowder',
    }),
    mk({
      id: 'heat-shield',
      name: 'Vật liệu chống nhiệt',
      category: 'tech',
      techGroup: 'materials',
      description: 'Gốm chịu nhiệt và hợp kim siêu bền chịu ma sát khí quyển.',
      costUsd: 85,
      durationDays: 22,
      minYear: 1400,
      prereqIds: [],
      bonusLabel: 'Điều kiện năm 1400 · Mở khóa Tàu vũ trụ',
      gdpBonus: 0.9,
      approvalBonus: 1,
      diplomacyBonus: 2,
      iconKey: 'heat_shield',
    }),

    // --- ENGINES, COMPONENTS & TRANSPORT ---
    mk({
      id: 'engine',
      name: 'Động cơ',
      category: 'tech',
      techGroup: 'industry',
      description: 'Cải tiến công nghệ động cơ đốt trong và cơ khí truyền động.',
      costUsd: 20,
      durationDays: 14,
      minYear: 1000,
      prereqIds: [],
      bonusLabel: '+0.9% GDP · Nền tảng tàu, ô tô, xe tăng',
      gdpBonus: 0.9,
      approvalBonus: 2,
      diplomacyBonus: 1,
      iconKey: 'engine',
      imageUrl: RESEARCH_IMAGE_PATHS.engine,
    }),
    mk({
      id: 'propeller',
      name: 'Chân vịt',
      category: 'tech',
      techGroup: 'industry',
      description: 'Cánh quạt đẩy thủy lực hiệu suất cao cho tàu biển hiện đại.',
      costUsd: 16,
      durationDays: 12,
      minYear: 1000,
      prereqIds: [],
      bonusLabel: '+0.4% GDP · Mở khóa Tàu thép',
      gdpBonus: 0.4,
      approvalBonus: 1,
      diplomacyBonus: 1,
      iconKey: 'propeller',
    }),
    mk({
      id: 'vehicle-frame',
      name: 'Khung xe',
      category: 'tech',
      techGroup: 'industry',
      description: 'Hệ thống gầm bệ, trục bánh và giảm xóc cơ giới đường bộ.',
      costUsd: 18,
      durationDays: 13,
      minYear: 1000,
      prereqIds: [],
      bonusLabel: '+0.4% GDP · Mở khóa Ô tô & Xe chở quân',
      gdpBonus: 0.4,
      approvalBonus: 1,
      diplomacyBonus: 0,
      iconKey: 'vehicle_frame',
    }),
    mk({
      id: 'airframe',
      name: 'Khung máy bay',
      category: 'tech',
      techGroup: 'industry',
      description: 'Kết cấu khí động học cánh nâng siêu nhẹ cho hàng không.',
      costUsd: 34,
      durationDays: 16,
      minYear: 1000,
      prereqIds: ['aluminum'],
      bonusLabel: '+0.5% GDP · Mở khóa Máy bay',
      gdpBonus: 0.5,
      approvalBonus: 1,
      diplomacyBonus: 1,
      iconKey: 'airframe',
    }),
    mk({
      id: 'jet-engine',
      name: 'Động cơ phản lực',
      category: 'tech',
      techGroup: 'industry',
      description: 'Tuabin nén khí tốc độ siêu thanh. Yêu cầu năm 1195.',
      costUsd: 52,
      durationDays: 20,
      minYear: 1195,
      prereqIds: [],
      bonusLabel: 'Từ năm 1195 · Mở khóa Máy bay',
      gdpBonus: 1.0,
      approvalBonus: 1,
      diplomacyBonus: 2,
      iconKey: 'jet_engine',
    }),
    mk({
      id: 'rocket-engine',
      name: 'Động cơ tên lửa',
      category: 'tech',
      techGroup: 'industry',
      description: 'Động cơ đẩy nhiên liệu lỏng thoát lực hút Trái Đất. Yêu cầu năm 1450.',
      costUsd: 95,
      durationDays: 24,
      minYear: 1450,
      prereqIds: [],
      bonusLabel: 'Từ năm 1450 · Mở khóa Tàu vũ trụ',
      gdpBonus: 1.1,
      approvalBonus: 2,
      diplomacyBonus: 3,
      iconKey: 'rocket_engine',
    }),

    // --- TRANSPORT VEHICLES ---
    mk({
      id: 'ship',
      name: 'Tàu',
      category: 'economy',
      techGroup: 'transport',
      description: 'Cải tiến tàu vận tải và giao thương biển. Cần năm 1100, Động cơ, Khung thép, Chân vịt.',
      costUsd: 26,
      durationDays: 16,
      minYear: 1100,
      prereqIds: ['engine', 'steel-frame', 'propeller'],
      bonusLabel: 'Mở khóa Tàu thép (vận chuyển nhanh gấp 4x)',
      gdpBonus: 1.2,
      approvalBonus: 3,
      diplomacyBonus: 3,
      iconKey: 'ship',
      imageUrl: UNIT_IMAGE_PATHS.ship,
    }),
    mk({
      id: 'car',
      name: 'Ô tô',
      category: 'economy',
      techGroup: 'transport',
      description: 'Phương tiện cơ giới dân dụng & hậu cần. Cần năm 1200, Động cơ, Khung xe, Nhựa.',
      costUsd: 38,
      durationDays: 18,
      minYear: 1200,
      prereqIds: ['engine', 'vehicle-frame', 'plastic'],
      bonusLabel: '+1.4% GDP · +4% Hài lòng dân',
      gdpBonus: 1.4,
      approvalBonus: 4,
      diplomacyBonus: 2,
      iconKey: 'car',
    }),
    mk({
      id: 'aircraft',
      name: 'Máy bay',
      category: 'economy',
      techGroup: 'transport',
      description: 'Vận tải hàng không toàn cầu siêu tốc. Cần năm 1300, Động cơ phản lực, Khung máy bay.',
      costUsd: 65,
      durationDays: 20,
      minYear: 1300,
      prereqIds: ['jet-engine', 'airframe'],
      bonusLabel: 'Mở khóa Máy bay vận tải (nhanh nhất)',
      gdpBonus: 1.5,
      approvalBonus: 3,
      diplomacyBonus: 4,
      iconKey: 'plane',
      imageUrl: UNIT_IMAGE_PATHS.plane,
    }),
    mk({
      id: 'spacecraft',
      name: 'Tàu vũ trụ',
      category: 'tech',
      techGroup: 'transport',
      description: 'Chinh phục quỹ đạo & không gian. Cần năm 1500, Động cơ tên lửa, Vật liệu chống nhiệt, Khung thép.',
      costUsd: 160,
      durationDays: 28,
      minYear: 1500,
      prereqIds: ['rocket-engine', 'heat-shield', 'steel-frame'],
      bonusLabel: '+2.5% GDP · +10 Uy tín & +6% Hài lòng',
      gdpBonus: 2.5,
      approvalBonus: 6,
      diplomacyBonus: 10,
      iconKey: 'spacecraft',
      imageUrl: RESEARCH_IMAGE_PATHS.spacecraft,
    }),

    // --- MILITARY WEAPONRY ---
    mk({
      id: 'ammo',
      name: 'Đạn',
      category: 'defense',
      techGroup: 'military',
      description: 'Sản xuất hàng loạt đạn dược chuẩn hóa cho bộ binh và pháo.',
      costUsd: 14,
      durationDays: 12,
      minYear: 1000,
      prereqIds: ['gunpowder'],
      bonusLabel: '+12% Sức mạnh Bộ binh & Pháo',
      gdpBonus: 0.2,
      approvalBonus: 0,
      diplomacyBonus: 0,
      iconKey: 'ammo',
    }),
    mk({
      id: 'artillery-tech',
      name: 'Pháo',
      category: 'defense',
      techGroup: 'military',
      description: 'Cải tiến nòng pháo xoắn và thước ngắm tầm xa chính xác.',
      costUsd: 20,
      durationDays: 14,
      minYear: 1000,
      prereqIds: ['gunpowder'],
      bonusLabel: '+20% Sát thương Pháo binh',
      gdpBonus: 0.2,
      approvalBonus: 0,
      diplomacyBonus: 0,
      iconKey: 'artillery',
    }),
    mk({
      id: 'apc',
      name: 'Xe chở quân',
      category: 'defense',
      techGroup: 'military',
      description: 'Xe bọc thép chở quân cơ động bảo vệ bộ binh xung kích.',
      costUsd: 40,
      durationDays: 16,
      minYear: 1200,
      prereqIds: ['engine', 'vehicle-frame'],
      bonusLabel: 'Mở khóa đơn vị Xe chở quân',
      gdpBonus: 0.3,
      approvalBonus: 1,
      diplomacyBonus: 0,
      iconKey: 'apc',
    }),
    mk({
      id: 'tank',
      name: 'Xe tăng',
      category: 'defense',
      techGroup: 'military',
      description: 'Chiến xa bọc thép hỏa lực mạnh. Cần năm 1300, Động cơ, Khung thép.',
      costUsd: 58,
      durationDays: 18,
      minYear: 1300,
      prereqIds: ['engine', 'steel-frame'],
      bonusLabel: 'Mở khóa đơn vị Xe tăng chủ lực',
      gdpBonus: 0.4,
      approvalBonus: 1,
      diplomacyBonus: 1,
      iconKey: 'tank',
      imageUrl: UNIT_IMAGE_PATHS.tank,
    }),
    mk({
      id: 'spg',
      name: 'Pháo tự hành',
      category: 'defense',
      techGroup: 'military',
      description: 'Lựu pháo hạng nặng đặt trên khung gầm bánh xích cơ động.',
      costUsd: 64,
      durationDays: 18,
      minYear: 1300,
      prereqIds: ['tank', 'artillery-tech'],
      bonusLabel: 'Mở khóa đơn vị Pháo tự hành',
      gdpBonus: 0.3,
      approvalBonus: 0,
      diplomacyBonus: 0,
      iconKey: 'spg',
    }),
    mk({
      id: 'fighter-jet',
      name: 'Máy bay tiêm kích',
      category: 'defense',
      techGroup: 'military',
      description: 'Chiến đấu cơ siêu thanh đánh chặn & không kích. Cần năm 1300, Động cơ phản lực, Khung máy bay.',
      costUsd: 78,
      durationDays: 20,
      minYear: 1300,
      prereqIds: ['jet-engine', 'airframe'],
      bonusLabel: 'Mở khóa Máy bay tiêm kích',
      gdpBonus: 0.5,
      approvalBonus: 2,
      diplomacyBonus: 2,
      iconKey: 'fighter_jet',
      imageUrl: UNIT_IMAGE_PATHS.fighter_jet,
    }),
    mk({
      id: 'air-defense',
      name: 'Hệ thống phòng không',
      category: 'defense',
      techGroup: 'military',
      description: 'Tổ hợp pháo & tên lửa phòng không bảo vệ bầu trời các tỉnh.',
      costUsd: 60,
      durationDays: 18,
      minYear: 1300,
      prereqIds: ['radar', 'artillery-tech'],
      bonusLabel: 'Mở khóa Hệ thống phòng không',
      gdpBonus: 0.2,
      approvalBonus: 3,
      diplomacyBonus: 0,
      iconKey: 'air_defense',
    }),
    mk({
      id: 'missile',
      name: 'Tên lửa',
      category: 'defense',
      techGroup: 'military',
      description: 'Vũ khí tên lửa dẫn đường tầm xa. Cần năm 1300, Thuốc súng, Khung thép.',
      costUsd: 75,
      durationDays: 20,
      minYear: 1300,
      prereqIds: ['gunpowder', 'steel-frame'],
      bonusLabel: 'Mở khóa đơn vị Tên lửa chiến lược',
      gdpBonus: 0.4,
      approvalBonus: 0,
      diplomacyBonus: 2,
      iconKey: 'missile',
    }),

    // --- ELECTRONICS & COMMUNICATIONS ---
    mk({
      id: 'telephone',
      name: 'Điện thoại',
      category: 'society',
      techGroup: 'electronics',
      description: 'Mạng lưới liên lạc hữu tuyến và chỉ huy chiến trường tức thời.',
      costUsd: 24,
      durationDays: 14,
      minYear: 1000,
      prereqIds: ['copper'],
      bonusLabel: '+0.8% GDP · +4 Điểm ngoại giao',
      gdpBonus: 0.8,
      approvalBonus: 3,
      diplomacyBonus: 4,
      iconKey: 'telephone',
    }),
    mk({
      id: 'radar',
      name: 'Rada',
      category: 'defense',
      techGroup: 'electronics',
      description: 'Hệ thống sóng vô tuyến phát hiện sớm mục tiêu không quân & hải quân.',
      costUsd: 38,
      durationDays: 16,
      minYear: 1150,
      prereqIds: ['telephone'],
      bonusLabel: '+15% Phòng thủ · Mở khóa Phòng không',
      gdpBonus: 0.4,
      approvalBonus: 2,
      diplomacyBonus: 1,
      iconKey: 'radar',
    }),
    mk({
      id: 'computer',
      name: 'Máy tính',
      category: 'tech',
      techGroup: 'electronics',
      description: 'Máy tính điện tử xử lý dữ liệu kinh tế, mật mã và dẫn đường.',
      costUsd: 68,
      durationDays: 20,
      minYear: 1350,
      prereqIds: ['radar', 'copper'],
      bonusLabel: '+1.6% GDP · +5 Điểm ngoại giao',
      gdpBonus: 1.6,
      approvalBonus: 3,
      diplomacyBonus: 5,
      iconKey: 'computer',
    }),
  ];
}
