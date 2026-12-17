import {
  FactoryCounts,
  PowerFacility,
  ResourceDeposit,
  ResourceInventory,
  ResourceType,
  WealthTier,
} from '../types/game';

export const RESOURCE_TYPES: ResourceType[] = [
  'stone',
  'wood',
  'iron',
  'coal',
  'rice',
  'crops',
  'oil',
  'gold',
  'aluminum',
  'copper',
  'steel',
];

export const TECH_GATED_RESOURCES: Record<ResourceType, string | null> = {
  stone: null,
  wood: null,
  iron: null,
  coal: null,
  rice: null,
  crops: null,
  oil: null,
  gold: 'gold-mining',
  aluminum: 'aluminum',
  copper: 'copper',
  steel: 'steel-frame',
};

export interface ResourceDef {
  type: ResourceType;
  nameVi: string;
  factoryNameVi: string;
  unit: string;
  colorHex: string;
  powerCost: number; // Strictly 1..4 (<= 4)
  buildMoneyCost: number; // Strictly <= 30 USD
  buildResourceCost: Partial<Record<ResourceType, number>>;
  buildDays: number;
  dailyOutput: number;
  dailyRevenueUsd: number;
}

export const RESOURCE_DEFS: Record<ResourceType, ResourceDef> = {
  stone: {
    type: 'stone',
    nameVi: 'Đá',
    factoryNameVi: 'Nhà máy Khai thác Đá',
    unit: 'tấn',
    colorHex: '#94A3B8',
    powerCost: 2,
    buildMoneyCost: 14,
    buildResourceCost: { wood: 90, iron: 35 },
    buildDays: 5,
    dailyOutput: 12,
    dailyRevenueUsd: 2.0,
  },
  wood: {
    type: 'wood',
    nameVi: 'Gỗ',
    factoryNameVi: 'Nhà máy Chế biến Gỗ',
    unit: 'm³',
    colorHex: '#15803D',
    powerCost: 2,
    buildMoneyCost: 12,
    buildResourceCost: { stone: 85, iron: 30 },
    buildDays: 5,
    dailyOutput: 14,
    dailyRevenueUsd: 1.8,
  },
  iron: {
    type: 'iron',
    nameVi: 'Sắt',
    factoryNameVi: 'Nhà máy Luyện & Khai thác Sắt',
    unit: 'tấn',
    colorHex: '#B45309',
    powerCost: 3,
    buildMoneyCost: 22,
    buildResourceCost: { stone: 150, wood: 110, coal: 75 },
    buildDays: 6,
    dailyOutput: 10,
    dailyRevenueUsd: 3.2,
  },
  coal: {
    type: 'coal',
    nameVi: 'Than',
    factoryNameVi: 'Nhà máy Khai thác Than',
    unit: 'tấn',
    colorHex: '#334155',
    powerCost: 3,
    buildMoneyCost: 18,
    buildResourceCost: { stone: 140, wood: 100, iron: 55 },
    buildDays: 6,
    dailyOutput: 11,
    dailyRevenueUsd: 2.6,
  },
  rice: {
    type: 'rice',
    nameVi: 'Lúa',
    factoryNameVi: 'Nhà máy Xay xát & Sản xuất Lúa',
    unit: 'tấn',
    colorHex: '#EAB308',
    powerCost: 1,
    buildMoneyCost: 10,
    buildResourceCost: { stone: 60, wood: 80 },
    buildDays: 4,
    dailyOutput: 16,
    dailyRevenueUsd: 1.5,
  },
  crops: {
    type: 'crops',
    nameVi: 'Cây lương thực',
    factoryNameVi: 'Nhà máy Chế biến Cây lương thực',
    unit: 'tấn',
    colorHex: '#65A30D',
    powerCost: 1,
    buildMoneyCost: 11,
    buildResourceCost: { stone: 60, wood: 80 },
    buildDays: 4,
    dailyOutput: 15,
    dailyRevenueUsd: 1.6,
  },
  oil: {
    type: 'oil',
    nameVi: 'Dầu mỏ',
    factoryNameVi: 'Nhà máy Khai thác Dầu mỏ',
    unit: 'thùng',
    colorHex: '#1E293B',
    powerCost: 4,
    buildMoneyCost: 28,
    buildResourceCost: { stone: 320, wood: 140, iron: 160, coal: 90 },
    buildDays: 6,
    dailyOutput: 10,
    dailyRevenueUsd: 5.0,
  },
  gold: {
    type: 'gold',
    nameVi: 'Vàng',
    factoryNameVi: 'Khai thác Vàng',
    unit: 'kg',
    colorHex: '#F59E0B',
    powerCost: 3,
    buildMoneyCost: 28,
    buildResourceCost: { stone: 360, wood: 150, iron: 180, coal: 120 },
    buildDays: 6,
    dailyOutput: 6,
    dailyRevenueUsd: 6.5,
  },
  aluminum: {
    type: 'aluminum',
    nameVi: 'Nhôm',
    factoryNameVi: 'Nhà máy Nhôm',
    unit: 'tấn',
    colorHex: '#CBD5E1',
    powerCost: 4,
    buildMoneyCost: 26,
    buildResourceCost: { stone: 420, wood: 160, iron: 220, coal: 180 },
    buildDays: 6,
    dailyOutput: 9,
    dailyRevenueUsd: 4.2,
  },
  copper: {
    type: 'copper',
    nameVi: 'Đồng',
    factoryNameVi: 'Nhà máy Đồng',
    unit: 'tấn',
    colorHex: '#EA580C',
    powerCost: 3,
    buildMoneyCost: 24,
    buildResourceCost: { stone: 300, wood: 120, iron: 150, coal: 110 },
    buildDays: 5,
    dailyOutput: 10,
    dailyRevenueUsd: 3.8,
  },
  steel: {
    type: 'steel',
    nameVi: 'Thép',
    factoryNameVi: 'Nhà máy Thép',
    unit: 'tấn',
    colorHex: '#64748B',
    powerCost: 4,
    buildMoneyCost: 27,
    buildResourceCost: { stone: 520, wood: 200, iron: 300, coal: 220 },
    buildDays: 6,
    dailyOutput: 10,
    dailyRevenueUsd: 4.5,
  },
};

export interface PowerPlantDef {
  kind: 'hydro' | 'thermal';
  nameVi: string;
  powerOutput: number; // 60 for hydro dam, 20 for thermal plant
  buildMoneyCost: number; // <= 30 USD
  buildResourceCost: Partial<Record<ResourceType, number>>;
  buildIndustrialCost?: Partial<Record<keyof import('../types/game').IndustrialStock, number>>;
  dailyCoalConsumption?: number;
  buildDays: number;
  dailyUpkeepUsd: number;
}

export const POWER_PLANT_DEFS: Record<'hydro' | 'thermal', PowerPlantDef> = {
  thermal: {
    kind: 'thermal',
    nameVi: 'Nhà máy Nhiệt điện',
    powerOutput: 20,
    buildMoneyCost: 20,
    buildResourceCost: { stone: 1500, wood: 700, iron: 200 },
    dailyCoalConsumption: 20,
    buildDays: 5,
    dailyUpkeepUsd: 2.0,
  },
  hydro: {
    kind: 'hydro',
    nameVi: 'Đập Thủy điện',
    powerOutput: 60,
    buildMoneyCost: 30,
    buildResourceCost: { stone: 2500, wood: 1250, aluminum: 50, iron: 500 },
    buildIndustrialCost: { engine: 4 },
    buildDays: 6,
    dailyUpkeepUsd: 1.5,
  },
};

export const OIL_FACTORY_ALLOWED_COUNTRIES = new Set(['840', '643']); // Only USA and Russia

export function canCountryExtractOil(countryId: string): boolean {
  return OIL_FACTORY_ALLOWED_COUNTRIES.has(countryId);
}

type DepositSeed = [ResourceType, string, number, number]; // [type, locationName, lon, lat]
type PowerSeed = ['hydro' | 'thermal', string, string, number, number];

interface CuratedResourceProfile {
  deposits: DepositSeed[];
  power: PowerSeed[];
}

// Accurate real-world resource & power facility geographic coordinates per country
const CURATED_RESOURCES: Record<string, CuratedResourceProfile> = {
  '704': {
    deposits: [
      ['coal', 'Quảng Ninh (Bể than Đông Bắc)', 107.18, 21.02],
      ['stone', 'Ninh Bình – Thanh Hóa', 105.92, 20.15],
      ['wood', 'Tây Nguyên (Kon Tum – Gia Lai)', 108.15, 13.95],
      ['iron', 'Thạch Khê (Hà Tĩnh) & Thái Nguyên', 105.95, 18.35],
      ['rice', 'Đồng bằng Sông Cửu Long (Cần Thơ)', 105.75, 10.02],
      ['crops', 'Đồng bằng Sông Hồng & Sơn La', 105.45, 20.85],
      ['oil', 'Bể Cửu Long (Vũng Tàu – Bạch Hổ)', 107.92, 9.85],
      ['aluminum', 'Bô-xít Tây Nguyên (Tân Rai – Nhân Cơ)', 107.65, 11.98],
      ['copper', 'Mỏ đồng Sinh Quyền (Lào Cai)', 103.82, 22.62],
      ['gold', 'Mỏ vàng Bồng Miêu & Phước Sơn (Quảng Nam)', 107.88, 15.42],
      ['steel', 'Khu liên hợp Gang thép Thái Nguyên & Hà Tĩnh', 106.45, 18.08],
    ],
    power: [
      ['hydro', 'Đập Thủy điện Hòa Bình / Sơn La', 'Sông Đà (Hòa Bình)', 105.32, 20.81],
      ['thermal', 'Nhiệt điện Phả Lại / Quảng Ninh', 'Hải Dương – Quảng Ninh', 106.35, 21.11],
    ],
  },
  '840': {
    deposits: [
      ['oil', 'Lưu vực Permian (Texas)', -102.2, 31.9],
      ['coal', 'Powder River (Wyoming)', -105.5, 44.1],
      ['iron', 'Mesabi Range (Minnesota)', -92.8, 47.4],
      ['stone', 'Dãy Appalachian (Vermont – Georgia)', -79.2, 38.6],
      ['wood', 'Rừng Tây Bắc (Oregon – Washington)', -122.4, 44.6],
      ['rice', 'Thung lũng Arkansas & Sacramento', -91.8, 34.8],
      ['crops', 'Vành đai Ngũ cốc (Iowa – Kansas)', -93.6, 41.6],
      ['gold', 'Vành đai vàng Carlin Trend (Nevada)', -116.1, 40.7],
      ['copper', 'Mỏ đồng Morenci & Bingham Canyon (Arizona/Utah)', -109.4, 33.1],
      ['aluminum', 'Tổ hợp Luyện nhôm Texas & Washington', -122.7, 45.6],
      ['steel', 'Vành đai Thép Pittsburgh – Indiana', -80.0, 40.4],
    ],
    power: [
      ['hydro', 'Đập Thủy điện Hoover / Grand Coulee', 'Sông Colorado (Nevada)', -114.74, 36.02],
      ['thermal', 'Nhiệt điện West County / Texas', 'Texas – Pennsylvania', -95.4, 29.8],
    ],
  },
  '643': {
    deposits: [
      ['oil', 'Tây Siberia (Tyumen – Samotlor)', 76.5, 61.1],
      ['coal', 'Bể than Kuzbass (Kemerovo)', 86.1, 55.3],
      ['iron', 'Khu vực Kursk (KMA)', 36.2, 51.7],
      ['stone', 'Dãy Ural (Sverdlovsk)', 60.6, 56.8],
      ['wood', 'Rừng Taiga Đông Siberia', 104.3, 56.5],
      ['crops', 'Vùng Đất đen Kuban (Krasnodar)', 39.0, 45.0],
      ['rice', 'Đồng bằng Kuban & Primorye', 38.2, 45.2],
      ['gold', 'Mỏ vàng Olimpiada & Sukhoi Log (Siberia)', 93.1, 59.9],
      ['aluminum', 'Tổ hợp Nhôm Krasnoyarsk & Bratsk', 92.9, 56.0],
      ['copper', 'Vành đai đồng Norilsk – Ural', 88.2, 69.3],
      ['steel', 'Tổ hợp Thép Magnitogorsk & Cherepovets', 59.0, 53.4],
    ],
    power: [
      ['hydro', 'Đập Thủy điện Sayano-Shushenskaya', 'Sông Yenisei (Khakassia)', 91.37, 52.83],
      ['thermal', 'Nhiệt điện Surgutskaya GRES-2', 'Tyumen (Tây Siberia)', 73.5, 61.28],
    ],
  },
  '156': {
    deposits: [
      ['coal', 'Sơn Tây – Nội Mông (Ordos)', 111.5, 38.4],
      ['iron', 'An Sơn (Liêu Ninh)', 123.0, 41.1],
      ['stone', 'Vân Nam – Phúc Kiến', 118.1, 25.8],
      ['wood', 'Đại Hưng An Lĩnh (Hắc Long Giang)', 124.1, 50.4],
      ['rice', 'Đồng bằng Dương Tử (Hồ Nam)', 112.9, 28.2],
      ['crops', 'Đồng bằng Hoa Bắc (Hà Nam)', 113.6, 34.7],
      ['oil', 'Đại Khánh (Hắc Long Giang)', 125.1, 46.6],
      ['gold', 'Mỏ vàng Giao Đông (Sơn Đông)', 120.4, 37.4],
      ['aluminum', 'Bô-xít Quảng Tây & Sơn Đông', 106.7, 23.9],
      ['copper', 'Mỏ đồng Đức Hưng (Giang Tây) & Tây Tạng', 117.6, 29.0],
      ['steel', 'Đường Sơn (Hà Bắc) & Bảo Sơn (Thượng Hải)', 118.2, 39.6],
    ],
    power: [
      ['hydro', 'Đập Tam Hiệp', 'Nghi Xương (Hồ Bắc)', 111.0, 30.82],
      ['thermal', 'Nhiệt điện Tuoketuo', 'Hohhot (Nội Mông)', 111.35, 40.2],
    ],
  },
  '392': {
    deposits: [
      ['stone', 'Đá vôi Chichibu & Yamaguchi', 131.4, 34.2],
      ['wood', 'Rừng tuyết tùng Akita & Nagano', 138.1, 36.4],
      ['rice', 'Đồng bằng Niigata & Akita', 139.0, 37.9],
      ['crops', 'Đồng bằng Tokachi (Hokkaido)', 143.2, 42.9],
      ['steel', 'Khu luyện thép Chiba – Kimitsu & Kitakyushu', 139.8, 35.3],
      ['copper', 'Tinh luyện đồng Niihama (Ehime)', 133.3, 33.9],
    ],
    power: [
      ['hydro', 'Đập Thủy điện Kurobe', 'Toyama (Alps Nhật Bản)', 137.66, 36.57],
      ['thermal', 'Nhiệt điện Hekinan', 'Aichi (Vịnh Ise)', 136.96, 34.84],
    ],
  },
  '410': {
    deposits: [
      ['stone', 'Đá hoa cương Pocheon & Gangwon', 127.9, 37.8],
      ['wood', 'Rừng núi Taebaek', 128.8, 37.3],
      ['coal', 'Mỏ than Samcheok', 129.1, 37.4],
      ['rice', 'Đồng bằng Honam (Jeolla)', 126.9, 35.8],
      ['crops', 'Chungcheong & Gyeongsang', 127.5, 36.5],
      ['steel', 'Tổ hợp Thép Pohang & Gwangyang', 129.37, 36.0],
    ],
    power: [
      ['hydro', 'Đập Thủy điện Chungju', 'Sông Namhan (Chungbuk)', 127.98, 37.0],
      ['thermal', 'Nhiệt điện Taean', 'Chungnam', 126.23, 36.9],
    ],
  },
  '276': {
    deposits: [
      ['coal', 'Lưu vực Ruhr & Lusatia', 7.1, 51.4],
      ['stone', 'Bavaria & Eifel', 11.2, 48.9],
      ['wood', 'Rừng Đen (Schwarzwald)', 8.2, 48.2],
      ['iron', 'Harz & Salzgitter', 10.3, 52.1],
      ['crops', 'Đồng bằng Magdeburg & Bavaria', 11.6, 51.9],
      ['steel', 'Tổ hợp Thép Duisburg (Ruhr)', 6.76, 51.43],
      ['aluminum', 'Luyện nhôm Neuss & Hamburg', 9.9, 53.5],
    ],
    power: [
      ['hydro', 'Đập Thủy điện Schluchsee', 'Baden-Württemberg', 8.18, 47.82],
      ['thermal', 'Nhiệt điện Neurath', 'North Rhine-Westphalia', 6.61, 51.04],
    ],
  },
  '250': {
    deposits: [
      ['stone', 'Bourgogne & Normandy', 4.1, 47.2],
      ['wood', 'Rừng Landes & Vosges', -0.8, 44.1],
      ['iron', 'Lorraine (Metz – Nancy)', 6.1, 49.1],
      ['crops', 'Đồng bằng Beauce (Trung Pháp)', 1.5, 48.3],
      ['rice', 'Đồng bằng Camargue', 4.5, 43.6],
      ['aluminum', 'Bô-xít Provence & Dunkirk', 5.8, 43.5],
      ['steel', 'Dunkirk & Fos-sur-Mer', 2.38, 51.03],
    ],
    power: [
      ['hydro', 'Đập Thủy điện Serre-Ponçon', 'Durance (Hautes-Alpes)', 6.34, 44.51],
      ['thermal', 'Nhiệt điện Cordemais', 'Loire-Atlantique', -1.88, 47.28],
    ],
  },
  '826': {
    deposits: [
      ['stone', 'Peak District & Portland', -1.7, 53.2],
      ['wood', 'Cao nguyên Scotland', -4.2, 57.1],
      ['coal', 'Nam Wales & Yorkshire', -3.4, 51.7],
      ['crops', 'Đông Anglia', 0.8, 52.5],
      ['oil', 'Biển Bắc (Aberdeen)', 1.2, 57.5],
      ['steel', 'Port Talbot & Scunthorpe', -3.78, 51.58],
    ],
    power: [
      ['hydro', 'Thủy điện Dinorwig', 'Snowdonia (Wales)', -4.11, 53.12],
      ['thermal', 'Nhiệt điện Drax', 'North Yorkshire', -0.99, 53.73],
    ],
  },
  '356': {
    deposits: [
      ['coal', 'Jharia & Raniganj (Jharkhand)', 86.4, 23.7],
      ['iron', 'Odisha – Bailadila', 85.4, 21.8],
      ['stone', 'Rajasthan (Makrana)', 74.7, 27.0],
      ['wood', 'Madhya Pradesh & Assam', 78.9, 22.9],
      ['rice', 'Tây Bengal & Đồng bằng Sông Hằng', 87.8, 23.2],
      ['crops', 'Punjab & Maharashtra', 75.8, 30.8],
      ['oil', 'Mumbai High & Assam', 71.5, 19.3],
      ['aluminum', 'Bô-xít Odisha (Koraput)', 82.9, 18.8],
      ['copper', 'Khetri (Rajasthan) & Malanjkhand', 75.8, 28.0],
      ['steel', 'Tổ hợp Thép Jamshedpur & Bhilai', 86.2, 22.8],
    ],
    power: [
      ['hydro', 'Đập Thủy điện Tehri', 'Uttarakhand', 78.48, 30.38],
      ['thermal', 'Nhiệt điện Vindhyachal', 'Madhya Pradesh', 82.67, 24.1],
    ],
  },
  '076': {
    deposits: [
      ['iron', 'Carajás (Pará) & Minas Gerais', -50.1, -6.0],
      ['wood', 'Lưu vực Amazon & Paraná', -60.0, -3.5],
      ['stone', 'Minas Gerais & Espírito Santo', -43.9, -19.8],
      ['crops', 'Mato Grosso (Đậu nành & Ngô)', -55.5, -13.0],
      ['rice', 'Rio Grande do Sul', -53.2, -30.0],
      ['oil', 'Bể Pre-salt Santos (Rio)', -42.5, -24.5],
      ['aluminum', 'Bô-xít Trombetas (Pará)', -56.4, -1.5],
      ['gold', 'Paracatu & Tapajós', -46.8, -17.2],
      ['steel', 'Volta Redonda (Rio de Janeiro)', -44.1, -22.5],
    ],
    power: [
      ['hydro', 'Đập Thủy điện Itaipu', 'Sông Paraná', -54.59, -25.41],
      ['thermal', 'Nhiệt điện Porto de Sergipe', 'Sergipe', -37.0, -10.9],
    ],
  },
  '124': {
    deposits: [
      ['wood', 'Rừng Boreal British Columbia & Quebec', -123.5, 52.5],
      ['iron', 'Labrador Trough (Quebec)', -66.8, 54.8],
      ['stone', 'Khiên Canada (Ontario)', -81.0, 46.5],
      ['coal', 'Elk Valley (British Columbia)', -114.9, 49.7],
      ['crops', 'Thảo nguyên Saskatchewan', -106.5, 51.5],
      ['oil', 'Cát dầu Athabasca (Alberta)', -111.4, 57.0],
      ['gold', 'Mỏ vàng Timmins & Malartic (Ontario/Quebec)', -81.3, 48.5],
      ['aluminum', 'Luyện nhôm Saguenay – Kitimat', -71.1, 48.4],
      ['copper', 'Mỏ đồng Highland Valley (BC)', -121.0, 50.5],
    ],
    power: [
      ['hydro', 'Đập Thủy điện Robert-Bourassa', 'James Bay (Quebec)', -77.45, 53.78],
      ['thermal', 'Nhiệt điện Sundance', 'Alberta', -114.55, 53.51],
    ],
  },
  '036': {
    deposits: [
      ['iron', 'Pilbara (Tây Úc)', 118.6, -22.5],
      ['coal', 'Bowen Basin (Queensland)', 148.1, -22.8],
      ['stone', 'New South Wales & Victoria', 147.0, -33.8],
      ['wood', 'Tasmania & Gippsland', 146.5, -42.0],
      ['crops', 'Lưu vực Murray-Darling', 144.2, -34.6],
      ['oil', 'Carnarvon & Eo biển Bass', 115.5, -20.5],
      ['gold', 'Mỏ vàng Kalgoorlie Super Pit (Tây Úc)', 121.5, -30.7],
      ['aluminum', 'Bô-xít Weipa (Queensland) & Darling Range', 141.9, -12.6],
      ['copper', 'Olympic Dam (Nam Úc)', 136.9, -30.4],
    ],
    power: [
      ['hydro', 'Thủy điện Snowy Mountains', 'New South Wales', 148.4, -36.1],
      ['thermal', 'Nhiệt điện Eraring', 'Lake Macquarie (NSW)', 151.52, -33.06],
    ],
  },
  '682': {
    deposits: [
      ['oil', 'Mỏ dầu Ghawar (Đông Ả Rập)', 49.6, 25.4],
      ['stone', 'Cao nguyên Najd & Hijaz', 44.5, 24.2],
      ['crops', 'Ốc đảo Al-Ahsa & Al-Qassim', 43.9, 26.3],
    ],
    power: [
      ['hydro', 'Trạm Tích năng Jabal Al-Nour', 'Taif (Makkah)', 40.4, 21.3],
      ['thermal', 'Nhiệt điện Shoaiba', 'Biển Đỏ (Jeddah)', 39.5, 20.67],
    ],
  },
  '364': {
    deposits: [
      ['oil', 'Khuzestan (Ahvaz)', 48.7, 31.3],
      ['iron', 'Gol Gohar (Kerman)', 55.3, 29.1],
      ['coal', 'Tabas & Kerman', 56.9, 33.6],
      ['stone', 'Isfahan & Fars', 52.5, 31.6],
      ['crops', 'Đồng bằng Khorasan & Mazandaran', 53.1, 36.5],
      ['rice', 'Gilan (Bờ biển Caspi)', 49.6, 37.2],
    ],
    power: [
      ['hydro', 'Đập Thủy điện Karun-3', 'Khuzestan', 50.12, 31.78],
      ['thermal', 'Nhiệt điện Damavand', 'Tehran', 51.7, 35.5],
    ],
  },
  '368': {
    deposits: [
      ['oil', 'Basra (Rumaila) & Kirkuk', 47.4, 30.5],
      ['stone', 'Anbar & Nineveh', 42.8, 34.2],
      ['crops', 'Lưỡng Hà (Tigris – Euphrates)', 44.6, 32.5],
      ['rice', 'Najaf – Al-Diwaniyah', 44.9, 31.9],
    ],
    power: [
      ['hydro', 'Đập Thủy điện Mosul', 'Sông Tigris (Nineveh)', 42.82, 36.63],
      ['thermal', 'Nhiệt điện Bismayah', 'Baghdad', 44.6, 33.1],
    ],
  },
  '764': {
    deposits: [
      ['rice', 'Đồng bằng Chao Phraya (Ayutthaya)', 100.5, 14.5],
      ['crops', 'Cao nguyên Khorat (Isan)', 102.8, 15.6],
      ['wood', 'Rừng Bắc Thái (Chiang Mai – Nan)', 99.5, 18.8],
      ['stone', 'Saraburi & Kanchanaburi', 100.9, 14.6],
      ['coal', 'Mae Moh (Lampang)', 99.7, 18.3],
      ['oil', 'Vịnh Thái Lan & Kamphaeng Phet', 101.2, 10.5],
    ],
    power: [
      ['hydro', 'Đập Thủy điện Bhumibol', 'Tak (Sông Ping)', 98.97, 17.24],
      ['thermal', 'Nhiệt điện Mae Moh', 'Lampang', 99.75, 18.29],
    ],
  },
  '360': {
    deposits: [
      ['coal', 'Đông Kalimantan (Samarinda)', 117.1, -0.5],
      ['wood', 'Rừng Kalimantan & Sumatra', 113.8, -1.2],
      ['rice', 'Đồng bằng Tây Java', 107.6, -6.5],
      ['crops', 'Sumatra & Sulawesi', 103.6, -1.6],
      ['iron', 'Nam Kalimantan', 115.5, -3.2],
      ['stone', 'Trung Java & Đông Java', 111.5, -7.6],
      ['oil', 'Riau (Duri) & Biển Java', 101.4, 1.3],
      ['aluminum', 'Bô-xít Bintan & Tây Kalimantan', 110.2, -1.5],
      ['copper', 'Grasberg (Papua)', 137.1, -4.05],
      ['gold', 'Grasberg & Gosowong', 137.2, -4.1],
    ],
    power: [
      ['hydro', 'Đập Thủy điện Cirata', 'Tây Java', 107.36, -6.7],
      ['thermal', 'Nhiệt điện Paiton', 'Đông Java', 113.58, -7.71],
    ],
  },
  '458': {
    deposits: [
      ['wood', 'Sarawak & Sabah (Borneo)', 114.2, 2.8],
      ['rice', 'Đồng bằng Kedah', 100.4, 6.1],
      ['crops', 'Pahang & Johor', 102.9, 3.2],
      ['stone', 'Perak (Ipoh)', 101.1, 4.6],
      ['oil', 'Ngoài khơi Terengganu & Sarawak', 104.2, 5.1],
      ['aluminum', 'Bô-xít Kuantan (Pahang)', 103.3, 3.8],
    ],
    power: [
      ['hydro', 'Đập Thủy điện Bakun', 'Sarawak', 114.06, 2.76],
      ['thermal', 'Nhiệt điện Manjung', 'Perak', 100.64, 4.16],
    ],
  },
  '608': {
    deposits: [
      ['rice', 'Trung Luzon (Nueva Ecija)', 120.9, 15.5],
      ['crops', 'Mindanao (Bukidnon – Davao)', 125.1, 7.9],
      ['iron', 'Surigao & Zambales', 125.5, 9.7],
      ['stone', 'Rizal & Cebu', 121.3, 14.5],
      ['wood', 'Sierra Madre (Luzon)', 122.1, 16.5],
      ['coal', 'Đảo Semirara (Antique)', 121.4, 12.1],
      ['copper', 'Mỏ đồng Carmen (Cebu) & Tampakan', 123.7, 10.3],
      ['gold', 'Mỏ vàng Masbate & Benguet', 120.6, 16.4],
    ],
    power: [
      ['hydro', 'Đập Thủy điện San Roque', 'Pangasinan', 120.68, 16.13],
      ['thermal', 'Nhiệt điện Sual', 'Pangasinan', 120.1, 16.12],
    ],
  },
  '116': {
    deposits: [
      ['rice', 'Đồng bằng Biển Hồ (Battambang)', 103.3, 13.1],
      ['crops', 'Kampong Cham & Kratie', 105.5, 12.1],
      ['wood', 'Rừng Cardamom & Mondulkiri', 107.2, 12.6],
      ['stone', 'Kampot & Kampong Speu', 104.2, 10.7],
      ['gold', 'Mỏ vàng Okvau (Mondulkiri)', 106.9, 12.8],
    ],
    power: [
      ['hydro', 'Thủy điện Hạ Sesan 2', 'Stung Treng', 106.26, 13.55],
      ['thermal', 'Nhiệt điện Sihanoukville', 'Preah Sihanouk', 103.55, 10.71],
    ],
  },
  '418': {
    deposits: [
      ['wood', 'Rừng Trường Sơn (Bắc – Trung Lào)', 104.6, 18.8],
      ['iron', 'Xiangkhouang & Xaysomboun', 103.2, 19.4],
      ['coal', 'Hongsa (Xayabury)', 101.3, 19.7],
      ['stone', 'Vang Vieng & Khammouane', 102.4, 18.9],
      ['rice', 'Đồng bằng Viêng Chăn & Savannakhet', 104.8, 16.5],
      ['crops', 'Cao nguyên Bolaven (Champasak)', 106.3, 15.2],
      ['copper', 'Mỏ đồng Sepon & Phu Kham', 105.9, 16.9],
      ['gold', 'Mỏ vàng Sepon (Savannakhet)', 105.95, 17.0],
    ],
    power: [
      ['hydro', 'Đập Thủy điện Xayaburi / Nam Theun 2', 'Sông Mekong', 101.81, 19.24],
      ['thermal', 'Nhiệt điện Hongsa', 'Xayabury', 101.33, 19.68],
    ],
  },
  '104': {
    deposits: [
      ['rice', 'Đồng bằng Irrawaddy (Ayeyarwady)', 95.3, 16.8],
      ['crops', 'Vùng khô hạn Mandalay – Sagaing', 95.8, 21.5],
      ['wood', 'Rừng tếch Pegu & Kachin', 96.4, 18.6],
      ['stone', 'Mandalay & Shan', 96.9, 22.1],
      ['coal', 'Kalewa (Sagaing)', 94.3, 23.2],
      ['oil', 'Yenangyaung & Chauk', 94.9, 20.5],
      ['copper', 'Mỏ đồng Letpadaung (Sagaing)', 95.1, 22.1],
    ],
    power: [
      ['hydro', 'Đập Thủy điện Yeywa', 'Sông Myitnge (Mandalay)', 96.46, 21.68],
      ['thermal', 'Nhiệt điện Ahlone / Thaketa', 'Yangon', 96.13, 16.79],
    ],
  },
  '032': {
    deposits: [
      ['crops', 'Đồng bằng Pampas (Buenos Aires)', -61.5, -34.5],
      ['wood', 'Chaco & Patagonia', -60.5, -26.5],
      ['stone', 'Córdoba & Tandil', -64.5, -31.5],
      ['oil', 'Vaca Muerta (Neuquén)', -68.9, -38.4],
      ['iron', 'Sierra Grande (Río Negro)', -65.3, -41.6],
      ['gold', 'Veladero (San Juan) & Santa Cruz', -69.9, -29.4],
      ['copper', 'Bajo de la Alumbrera (Catamarca)', -66.6, -27.3],
    ],
    power: [
      ['hydro', 'Đập Thủy điện Yacyretá', 'Sông Paraná', -56.73, -27.48],
      ['thermal', 'Nhiệt điện Costanera', 'Buenos Aires', -58.34, -34.62],
    ],
  },
  '152': {
    deposits: [
      ['copper', 'Mỏ đồng Chuquicamata & Escondida (Atacama)', -68.9, -22.3],
      ['gold', 'Maricunga & El Peñón', -69.5, -24.4],
      ['iron', 'Los Colorados (Atacama)', -70.8, -28.3],
      ['stone', 'Dãy Andes (Santiago)', -70.3, -33.4],
      ['wood', 'Rừng ôn đới Biobío – Araucanía', -72.5, -37.5],
      ['crops', 'Thung lũng Trung Bộ (Maule)', -71.5, -35.4],
    ],
    power: [
      ['hydro', 'Thủy điện Pangue – Ralco', 'Sông Biobío', -71.6, -37.9],
      ['thermal', 'Nhiệt điện Mejillones', 'Antofagasta', -70.45, -23.1],
    ],
  },
  '604': {
    deposits: [
      ['copper', 'Mỏ đồng Cerro Verde & Antamina', -77.1, -9.5],
      ['gold', 'Mỏ vàng Yanacocha (Cajamarca)', -78.5, -6.97],
      ['iron', 'Marcona (Ica)', -75.1, -15.2],
      ['stone', 'Dãy Andes (Cusco)', -71.9, -13.5],
      ['wood', 'Rừng Amazon Peru (Loreto)', -74.5, -5.5],
      ['crops', 'Thung lũng duyên hải Piura – Ica', -80.6, -5.2],
    ],
    power: [
      ['hydro', 'Thủy điện Mantaro', 'Huancavelica', -74.7, -12.3],
      ['thermal', 'Nhiệt điện Chilca', 'Lima', -76.7, -12.5],
    ],
  },
  '484': {
    deposits: [
      ['oil', 'Vịnh Campeche (Cantarell)', -92.1, 19.4],
      ['iron', 'Colima & Coahuila', -103.7, 19.2],
      ['coal', 'Sabinas (Coahuila)', -101.1, 27.8],
      ['stone', 'Puebla & Oaxaca', -98.2, 19.0],
      ['wood', 'Durango & Chihuahua', -105.5, 24.8],
      ['crops', 'Sinaloa & Bajío', -107.4, 24.8],
      ['gold', 'Mỏ vàng Peñasquito (Zacatecas)', -101.5, 24.8],
      ['copper', 'Cananea & La Caridad (Sonora)', -110.3, 30.9],
      ['steel', 'Monterrey & Monclova (Nuevo León)', -100.3, 25.7],
    ],
    power: [
      ['hydro', 'Đập Thủy điện Chicoasén', 'Chiapas', -93.1, 16.94],
      ['thermal', 'Nhiệt điện Tula', 'Hidalgo', -99.27, 20.05],
    ],
  },
  '818': {
    deposits: [
      ['crops', 'Châu thổ Sông Nile', 31.0, 30.8],
      ['rice', 'Bắc Châu thổ Nile (Dakahlia)', 31.4, 31.1],
      ['stone', 'Núi Đá vôi Sinai & Minya', 30.9, 28.1],
      ['iron', 'Ốc đảo Bahariya', 28.9, 28.3],
      ['oil', 'Vịnh Suez & Sa mạc Tây', 33.2, 28.4],
      ['gold', 'Mỏ vàng Sukari (Sa mạc Đông)', 34.7, 24.9],
    ],
    power: [
      ['hydro', 'Đập Cao Aswan', 'Sông Nile (Aswan)', 32.87, 23.97],
      ['thermal', 'Nhiệt điện Burullus', 'Kafr El Sheikh', 31.18, 31.51],
    ],
  },
  '710': {
    deposits: [
      ['coal', 'Mpumalanga (Emalahleni)', 29.2, -25.9],
      ['iron', 'Sishen (Northern Cape)', 23.0, -27.8],
      ['stone', 'Gauteng & Western Cape', 27.8, -26.0],
      ['wood', 'KwaZulu-Natal', 30.4, -29.6],
      ['crops', 'Free State & Western Cape', 26.8, -28.8],
      ['gold', 'Lưu vực vàng Witwatersrand (Johannesburg)', 27.9, -26.2],
      ['copper', 'Phalaborwa (Limpopo)', 31.1, -23.9],
      ['steel', 'Vanderbijlpark (Gauteng)', 27.8, -26.7],
    ],
    power: [
      ['hydro', 'Đập Thủy điện Gariep', 'Sông Orange (Free State)', 25.51, -30.62],
      ['thermal', 'Nhiệt điện Medupi', 'Limpopo', 27.55, -23.7],
    ],
  },
  '566': {
    deposits: [
      ['oil', 'Châu thổ Niger (Port Harcourt)', 6.9, 4.9],
      ['crops', 'Vành đai Trung Bộ (Benue – Kano)', 8.5, 9.8],
      ['rice', 'Kebbi & Ebonyi', 4.2, 12.1],
      ['wood', 'Rừng Cross River', 8.7, 5.9],
      ['stone', 'Ogun & Kogi', 3.4, 7.1],
      ['coal', 'Enugu', 7.5, 6.4],
      ['gold', 'Osun & Zamfara', 4.6, 7.6],
    ],
    power: [
      ['hydro', 'Đập Thủy điện Kainji', 'Sông Niger (Niger State)', 4.61, 9.86],
      ['thermal', 'Nhiệt điện Egbin', 'Lagos', 3.61, 6.56],
    ],
  },
  '792': {
    deposits: [
      ['crops', 'Cao nguyên Anatolia (Konya)', 32.5, 37.9],
      ['coal', 'Zonguldak & Elbistan', 31.8, 41.4],
      ['iron', 'Divriği (Sivas)', 38.1, 39.4],
      ['stone', 'Đá cẩm thạch Afyon & Marmara', 30.5, 38.7],
      ['wood', 'Vùng Biển Đen (Kastamonu)', 33.8, 41.4],
      ['steel', 'Tổ hợp Thép Ereğli & İskenderun', 36.2, 36.6],
      ['gold', 'Kışladağ (Uşak)', 29.1, 38.5],
      ['copper', 'Murgul & Çayeli (Biển Đen)', 41.5, 41.3],
    ],
    power: [
      ['hydro', 'Đập Thủy điện Atatürk', 'Sông Euphrates (Şanlıurfa)', 38.31, 37.48],
      ['thermal', 'Nhiệt điện Afşin-Elbistan', 'Kahramanmaraş', 36.98, 38.35],
    ],
  },
  '804': {
    deposits: [
      ['crops', 'Đất đen (Chernozem) Trung Ukraine', 32.0, 49.0],
      ['iron', 'Kryvyi Rih', 33.4, 47.9],
      ['coal', 'Bể than Donbas', 37.8, 48.0],
      ['stone', 'Zhytomyr (Đá hoa cương)', 28.7, 50.3],
      ['wood', 'Rừng Carpathian & Polesia', 24.5, 48.5],
      ['steel', 'Zaporizhstal & Kryvorizhstal', 35.1, 47.8],
    ],
    power: [
      ['hydro', 'Đập Thủy điện DniproHES', 'Zaporizhzhia', 35.09, 47.87],
      ['thermal', 'Nhiệt điện Trypilska', 'Kyiv Oblast', 30.75, 50.13],
    ],
  },
  '398': {
    deposits: [
      ['oil', 'Tengiz & Kashagan (Atyrau)', 53.3, 46.2],
      ['coal', 'Karaganda & Ekibastuz', 73.1, 49.8],
      ['iron', 'Kostanay (Rudny)', 63.1, 52.9],
      ['stone', 'Mangystau & Almaty', 76.9, 43.3],
      ['crops', 'Thảo nguyên Bắc Kazakhstan (Akmola)', 69.4, 51.9],
      ['copper', 'Mỏ đồng Zhezkazgan & Bozshakol', 67.7, 47.8],
      ['gold', 'Vasilkovskoye (Altyntau)', 69.1, 53.3],
      ['aluminum', 'Bô-xít Arkalyk & Pavlodar', 66.9, 50.2],
    ],
    power: [
      ['hydro', 'Đập Thủy điện Bukhtarma', 'Sông Irtysh (Đông KZ)', 83.35, 49.66],
      ['thermal', 'Nhiệt điện Ekibastuz GRES-1', 'Pavlodar', 75.37, 51.89],
    ],
  },
  '702': {
    // Singapore: city-state with scarce primary mining/farming resources
    deposits: [
      ['stone', 'Đảo Pulau Ubin (Mỏ đá lịch sử)', 103.96, 1.41],
    ],
    power: [
      ['hydro', 'Hồ chứa & Đập Marina Barrage', 'Vịnh Marina', 103.87, 1.28],
      ['thermal', 'Nhiệt điện Tuas Power', 'Tuas (Tây Singapore)', 103.63, 1.29],
    ],
  },
  '492': {
    deposits: [['stone', 'Vách đá vôi Le Rocher', 7.42, 43.73]],
    power: [
      ['hydro', 'Trạm Thủy điện Tích năng Đô thị', 'Fontvieille', 7.41, 43.72],
      ['thermal', 'Trạm Nhiệt điện Cảng Hercule', 'Monaco', 7.43, 43.74],
    ],
  },
  '336': {
    deposits: [['stone', 'Đồi Vatican', 12.45, 41.9]],
    power: [
      ['hydro', 'Trạm Thủy điện Sông Tiber', 'Vatican', 12.46, 41.9],
      ['thermal', 'Trạm Năng lượng Vatican', 'Vatican', 12.45, 41.91],
    ],
  },
};

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function buildFallbackProfile(
  countryId: string,
  lon: number,
  lat: number,
  region: string,
  wealthTier: WealthTier,
): CuratedResourceProfile {
  const h = hashSeed(countryId);
  const absLat = Math.abs(lat);
  const deposits: DepositSeed[] = [];

  // Every territorial country has local stone unless tiny atoll
  deposits.push(['stone', 'Vùng núi & cao nguyên nội địa', lon - 0.6, lat + 0.35]);

  // Crops nearly everywhere habitable
  if (absLat < 63) {
    deposits.push(['crops', 'Đồng bằng nông nghiệp trung tâm', lon + 0.4, lat - 0.35]);
  }

  // Rice in tropical/subtropical Asia, West Africa, South America
  if (
    region.includes('Á') ||
    region.includes('Tây Phi') ||
    region.includes('Nam Mỹ') ||
    absLat < 26
  ) {
    if (h % 3 !== 0) {
      deposits.push(['rice', 'Lưu vực sông & đồng bằng phù sa', lon + 0.25, lat + 0.2]);
    }
  }

  // Wood in temperate/boreal/tropical forest zones (excluding arid Middle East/Sahara)
  if (!region.includes('Trung Đông') && absLat < 66) {
    if (!(region.includes('Bắc Phi') && h % 2 === 0)) {
      deposits.push(['wood', 'Khu vực rừng tự nhiên', lon - 0.35, lat - 0.3]);
    }
  }

  // Coal & Iron for larger/mineral regions
  if (h % 2 === 0 || wealthTier !== 'poor') {
    deposits.push(['iron', 'Vành đai khoáng sản quặng sắt', lon - 0.45, lat + 0.55]);
  }
  if (h % 3 === 1 || absLat > 34) {
    deposits.push(['coal', 'Bồn địa trầm tích than đá', lon + 0.55, lat + 0.45]);
  }

  // Oil deposits in Middle East, North Africa, Central Asia, or selected coastal/sedimentary basins
  if (
    region.includes('Trung Đông') ||
    region.includes('Trung Á') ||
    countryId === '862' ||
    countryId === '012' ||
    countryId === '434' ||
    countryId === '024' ||
    countryId === '578' ||
    countryId === '031' ||
    countryId === '096'
  ) {
    deposits.push(['oil', 'Bồn địa dầu khí trọng điểm', lon + 0.3, lat - 0.5]);
  }

  // Real-world gold, copper, aluminum/bauxite, and steel deposits by region/mineral belt
  if (
    countryId === '288' || // Ghana
    countryId === '860' || // Uzbekistan
    countryId === '598' || // PNG
    countryId === '170' || // Colombia
    countryId === '834' || // Tanzania
    countryId === '466' || // Mali
    countryId === '854' || // Burkina Faso
    countryId === '736' || // Sudan
    h % 5 === 0
  ) {
    deposits.push(['gold', 'Vành đai khoáng sản vàng sa khoáng & gốc', lon + 0.45, lat + 0.25]);
  }

  if (
    countryId === '180' || // DRC
    countryId === '894' || // Zambia
    countryId === '380' || // Italy
    countryId === '724' || // Spain
    countryId === '616' || // Poland
    countryId === '496' || // Mongolia
    countryId === '760' ||
    region.includes('Nam Mỹ') ||
    region.includes('Trung Á') ||
    h % 4 === 2
  ) {
    deposits.push(['copper', 'Vành đai quặng đồng khu vực', lon - 0.55, lat - 0.25]);
  }

  if (
    countryId === '324' || // Guinea (huge bauxite)
    countryId === '388' || // Jamaica
    countryId === '740' || // Suriname
    countryId === '328' || // Guyana
    countryId === '578' || // Norway (huge aluminum smelting)
    countryId === '352' || // Iceland (aluminum smelting)
    countryId === '784' || // UAE (aluminum)
    countryId === '048' || // Bahrain
    countryId === '300' || // Greece (bauxite)
    (absLat < 24 && h % 3 === 0)
  ) {
    deposits.push(['aluminum', 'Vùng quặng bô-xít & luyện nhôm', lon + 0.25, lat - 0.45]);
  }

  if (
    wealthTier === 'rich' ||
    countryId === '364' || // Iran
    countryId === '380' || // Italy
    countryId === '724' || // Spain
    countryId === '616' || // Poland
    countryId === '158' || // Taiwan
    deposits.some((d) => d[0] === 'iron')
  ) {
    deposits.push(['steel', 'Khu liên hợp luyện thép quốc gia', lon - 0.2, lat + 0.4]);
  }

  const power: PowerSeed[] = [
    ['hydro', 'Đập Thủy điện Quốc gia', 'Thượng nguồn sông chính', lon - 0.5, lat + 0.4],
    ['thermal', 'Nhà máy Nhiệt điện Trung tâm', 'Khu công nghiệp thủ đô', lon + 0.45, lat - 0.2],
  ];

  return { deposits, power };
}

export function getCountryDeposits(
  countryId: string,
  centroidLon: number,
  centroidLat: number,
  region = 'Thế giới',
  wealthTier: WealthTier = 'medium',
): ResourceDeposit[] {
  const profile =
    CURATED_RESOURCES[countryId] ||
    buildFallbackProfile(countryId, centroidLon, centroidLat, region, wealthTier);

  return profile.deposits.map(([type, locationName, lon, lat], idx) => ({
    id: `${countryId}-dep-${type}-${idx}`,
    countryId,
    type,
    locationName,
    lon,
    lat,
  }));
}

export function getCountryPowerLocations(
  countryId: string,
  centroidLon: number,
  centroidLat: number,
  region = 'Thế giới',
  wealthTier: WealthTier = 'medium',
): PowerFacility[] {
  const profile =
    CURATED_RESOURCES[countryId] ||
    buildFallbackProfile(countryId, centroidLon, centroidLat, region, wealthTier);

  return profile.power.map(([kind, name, locationName, lon, lat], idx) => ({
    id: `${countryId}-pwr-${kind}-${idx}`,
    countryId,
    kind,
    name,
    locationName,
    lon,
    lat,
  }));
}

export function getCountryAvailableResourceSet(
  countryId: string,
  centroidLon: number,
  centroidLat: number,
  region = 'Thế giới',
  wealthTier: WealthTier = 'medium',
): Set<ResourceType> {
  const deps = getCountryDeposits(countryId, centroidLon, centroidLat, region, wealthTier);
  return new Set(deps.map((d) => d.type));
}

export function getInitialFactoriesForCountry(
  countryId: string,
  centroidLon: number,
  centroidLat: number,
  region = 'Thế giới',
  wealthTier: WealthTier = 'medium',
): FactoryCounts {
  const available = getCountryAvailableResourceSet(
    countryId,
    centroidLon,
    centroidLat,
    region,
    wealthTier,
  );
  const canOil = canCountryExtractOil(countryId);

  return {
    stone: available.has('stone') ? 2 : 0,
    wood: available.has('wood') ? 2 : 0,
    iron: available.has('iron') ? 2 : 0,
    coal: available.has('coal') ? 2 : 0,
    rice: available.has('rice') ? 2 : 0,
    crops: available.has('crops') ? 2 : 0,
    // Strictly ONLY USA ('840') and Russia ('643') have oil extraction factories
    oil: available.has('oil') && canOil ? 2 : 0,
    // Tech-gated resources stay at 0 until researched & built
    gold: 0,
    aluminum: 0,
    copper: 0,
    steel: 0,
  };
}

export function getInitialInventoryForCountry(
  factories: FactoryCounts,
  wealthTier: WealthTier,
): ResourceInventory {
  const baseMult = wealthTier === 'rich' ? 60 : wealthTier === 'medium' ? 40 : 25;
  return {
    stone: factories.stone > 0 ? baseMult : 15,
    wood: factories.wood > 0 ? baseMult : 15,
    iron: factories.iron > 0 ? Math.round(baseMult * 0.75) : 10,
    coal: factories.coal > 0 ? Math.round(baseMult * 0.75) : 10,
    rice: factories.rice > 0 ? baseMult : 10,
    crops: factories.crops > 0 ? baseMult : 12,
    oil: factories.oil > 0 ? Math.round(baseMult * 0.8) : 0,
    gold: 0,
    aluminum: 0,
    copper: 0,
    steel: 0,
  };
}

export function sumInventory(inv: ResourceInventory): number {
  return (
    (inv.stone || 0) +
    (inv.wood || 0) +
    (inv.iron || 0) +
    (inv.coal || 0) +
    (inv.rice || 0) +
    (inv.crops || 0) +
    (inv.oil || 0) +
    (inv.gold || 0) +
    (inv.aluminum || 0) +
    (inv.copper || 0) +
    (inv.steel || 0)
  );
}
