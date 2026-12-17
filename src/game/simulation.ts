import { getCountryCapitalCoords } from '../data/cities';
import {
  getBaseDailyIncomeByTier,
  getCountryBaseData,
  getInitialMoneyByTier,
} from '../data/countryMetadata';
import {
  canCountryExtractOil,
  getCountryAvailableResourceSet,
  getInitialFactoriesForCountry,
  getInitialInventoryForCountry,
  POWER_PLANT_DEFS,
  RESOURCE_DEFS,
  RESOURCE_TYPES,
  sumInventory,
  TECH_GATED_RESOURCES,
} from '../data/countryResources';
import {
  ARMAMENT_UNIT_DAYS,
  computeProductionDurationDays,
  createTechTreeResearch,
  getAiTierYearOffset,
  getInitialFleetForTier,
  getInitialIndustrialFactories,
  getInitialIndustrialStock,
  getInitialInfrastructure,
  getInitialMilitaryForCountry,
  getInitialMilitaryForTier,
  IDEOLOGY_DEFS,
  IDEOLOGY_LIST,
  INDUSTRIAL_FACTORY_DEFS,
  INDUSTRIAL_FACTORY_ORDER,
  INFRASTRUCTURE_DEFS,
  MILITARY_UNIT_DEFS,
  MILITARY_UNIT_ORDER,
  PRODUCTION_ITEM_DEFS,
  STRATEGIC_DOCTRINES,
  TRANSPORT_DEFS,
  TROOP_TRAINING_DAYS,
} from '../data/techAndMilitary';
import {
  ActiveCountryBan,
  AiDiplomaticRequest,
  AidShipment,
  AuthorizedInvasion,
  ConflictSeverity,
  ConflictType,
  ConstructionJob,
  CouncilBanType,
  CouncilChamber,
  CouncilDurationDays,
  CouncilProposal,
  CountryBaseData,
  CountryRuntimeState,
  DiplomaticStatus,
  FactoryCounts,
  GameMode,
  GameState,
  IdeologyId,
  IndustrialFactoryCounts,
  IndustrialFactoryId,
  IndustrialStock,
  InfrastructureCounts,
  InfrastructureId,
  InternationalOrg,
  MilitaryExpedition,
  MilitaryInventory,
  MilitaryUnitId,
  NewsItem,
  NonPermanentBanType,
  OccupiedProvince,
  OrgElectionResult,
  OrgVoteRecord,
  PeaceDurationDays,
  PeaceTreaty,
  PermanentBanType,
  ProductionItemId,
  ProductionJob,
  PromotedCity,
  ProvinceInfo,
  ResearchProject,
  ResourceInventory,
  ResourceType,
  SecurityResolution,
  SimDate,
  TaxBreakdown,
  TrainingJob,
  TransportFleet,
  TransportType,
  WealthTier,
  WorldConflict,
} from '../types/game';

export { ARMAMENT_UNIT_DAYS, TROOP_TRAINING_DAYS };

const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

export const INITIAL_RELATION = 50;
export const RELATION_DECAY_DAYS = 70;
export const MS_PER_DAY_X1 = 7000;
export const PROTEST_APPROVAL_THRESHOLD = 20;
export const STIMULUS_COST_USD = 25;
export const PROMOTE_CITY_COST_USD = 60;
export const PROMOTE_CITY_DAILY_BONUS_USD = 4;
export const EMBASSY_COST_USD = 40;
export const EMBASSY_COST_DIP = 10;
export const INVASION_AUTH_COST_USD = 25;
export const INVASION_AUTH_COST_DIP = 14;
export const MERGER_COST_USD = 80;
export const MERGER_COST_DIP = 25;
export const UNAUTHORIZED_INVASION_RELATION_PENALTY = 20;

export const PEACE_DURATION_OPTIONS: Array<{ days: PeaceDurationDays; label: string }> = [
  { days: 150, label: '5 tháng' },
  { days: 360, label: '1 năm' },
  { days: 1800, label: '5 năm' },
  { days: 3600, label: '10 năm' },
];

export const P5_MEMBER_IDS = ['840', '826', '250', '643', '156'] as const;
export const PERMANENT_DELIBERATION_DAYS = 20;

export const AI_TECH_CATALOG = createTechTreeResearch().sort(
  (a, b) => a.minYear - b.minYear || a.durationDays - b.durationDays,
);

export const PERMANENT_BAN_TYPES: PermanentBanType[] = [
  'war_ban',
  'research_ban',
  'military_ban',
  'embargo',
];

export const NON_PERMANENT_BAN_TYPES: NonPermanentBanType[] = [
  'war_ban',
  'production_ban',
  'economic_ban',
];

export const COUNCIL_DURATION_OPTIONS: Array<{
  days: CouncilDurationDays;
  label: string;
}> = [
  { days: 150, label: '5 tháng' },
  { days: 450, label: '15 tháng' },
  { days: 1800, label: '5 năm' },
  { days: 3600, label: '10 năm' },
  { days: 7200, label: '20 năm' },
];

export function formatCouncilDuration(days: number): string {
  const exact = COUNCIL_DURATION_OPTIONS.find((o) => o.days === days);
  if (exact) return exact.label;
  if (days >= 360 && days % 360 === 0) return `${days / 360} năm`;
  if (days >= 30 && days % 30 === 0) return `${days / 30} tháng`;
  return `${days} ngày`;
}

export function isBanAllowedInChamber(
  chamber: CouncilChamber,
  banType: CouncilBanType,
): boolean {
  return chamber === 'permanent'
    ? (PERMANENT_BAN_TYPES as readonly string[]).includes(banType)
    : (NON_PERMANENT_BAN_TYPES as readonly string[]).includes(banType);
}

export interface CouncilBanDef {
  id: CouncilBanType;
  chamber: CouncilChamber;
  nameVi: string;
  shortDesc: string;
  effectSummary: string;
  durationDays: number;
  costDip: number;
  costUsd: number;
}

export const COUNCIL_BAN_DEFS: Record<CouncilBanType, CouncilBanDef> = {
  war_ban: {
    id: 'war_ban',
    chamber: 'permanent',
    nameVi: 'CẤM CHIẾN TRANH',
    shortDesc: 'Cấm TẤT CẢ quốc gia phát động hoặc tiếp tục chiến tranh cho đến khi hết hạn.',
    effectSummary: 'Thông qua tại Thường trực hoặc Không thường trực sẽ đình chỉ chiến tranh toàn cầu cho mọi quốc gia.',
    durationDays: 450,
    costDip: 14,
    costUsd: 20,
  },
  research_ban: {
    id: 'research_ban',
    chamber: 'permanent',
    nameVi: 'CẤM NGHIÊN CỨU',
    shortDesc: 'Cấm chuyển giao công nghệ và đình chỉ nghiên cứu khoa học.',
    effectSummary: 'Khóa khởi tạo & đóng băng tiến độ nghiên cứu theo thời hạn nghị quyết.',
    durationDays: 450,
    costDip: 12,
    costUsd: 15,
  },
  military_ban: {
    id: 'military_ban',
    chamber: 'permanent',
    nameVi: 'CẤM QUÂN SỰ',
    shortDesc: 'Cấm tuyển quân, mua sắm khí tài và cắt giảm năng lực tác chiến.',
    effectSummary: 'Cấm tuyển quân mới và giảm 25% sức mạnh quân sự theo thời hạn nghị quyết.',
    durationDays: 450,
    costDip: 15,
    costUsd: 25,
  },
  embargo: {
    id: 'embargo',
    chamber: 'permanent',
    nameVi: 'CẤM VẬN',
    shortDesc: 'Phong tỏa giao thương, viện trợ và ký kết hiệp ước ngoại giao.',
    effectSummary: 'Đóng băng thương mại, viện trợ & hiệp định theo thời hạn nghị quyết.',
    durationDays: 450,
    costDip: 14,
    costUsd: 18,
  },
  production_ban: {
    id: 'production_ban',
    chamber: 'non_permanent',
    nameVi: 'CẤM SẢN XUẤT VŨ KHÍ',
    shortDesc: 'Đình chỉ sản xuất vũ khí, đạn dược, xe bọc thép, tên lửa và khí tài quân sự.',
    effectSummary: 'Khóa xây xưởng vũ khí, chế tạo khí tài & tuyển quân hỏa lực nặng theo thời hạn nghị quyết.',
    durationDays: 450,
    costDip: 14,
    costUsd: 20,
  },
  economic_ban: {
    id: 'economic_ban',
    chamber: 'non_permanent',
    nameVi: 'CẤM KINH TẾ',
    shortDesc: 'Trừng phạt tài chính toàn diện, đóng băng nguồn thu ngân sách.',
    effectSummary: 'Giảm 60% thu nhập ròng & suy giảm GDP hàng tháng theo thời hạn nghị quyết.',
    durationDays: 450,
    costDip: 18,
    costUsd: 30,
  },
};

export const WEAPONS_BAN_FACILITIES = new Set<string>([
  'shipyard',
  'aircraft_factory',
  'missile_factory',
  'ammo',
  'radar',
  'rocket_engine',
  'jet_engine',
  'airframe',
  'vehicle_frame',
]);

export const WEAPONS_BAN_PRODUCTION_ITEMS = new Set<ProductionItemId>([
  'ship',
  'plane',
  'fighter_jet',
  'missile',
  'artillery',
  'apc',
  'tank',
  'spg',
  'air_defense',
]);

export const WEAPONS_BAN_MILITARY_UNITS = new Set<MilitaryUnitId>([
  'artillery',
  'apc',
  'tank',
  'spg',
  'air_defense',
  'fighter_jet',
  'missile',
]);

export function getActiveGlobalWarBan(
  state: Pick<GameState, 'activeBans'>,
): ActiveCountryBan | null {
  return (
    (state.activeBans || []).find(
      (b) => b.banType === 'war_ban' && b.remainingDays > 0,
    ) ?? null
  );
}

export function hasActiveBan(
  state: Pick<GameState, 'activeBans'>,
  countryId: string,
  banType: CouncilBanType,
): boolean {
  if (banType === 'war_ban') {
    return Boolean(getActiveGlobalWarBan(state));
  }
  return (state.activeBans || []).some(
    (b) => b.targetCountryId === countryId && b.banType === banType && b.remainingDays > 0,
  );
}

function haltOngoingWarsForWarBan(
  countries: Record<string, CountryRuntimeState>,
  expeditions: MilitaryExpedition[],
  military: MilitaryInventory,
  playerCountryId: string,
): {
  nextCountries: Record<string, CountryRuntimeState>;
  nextExpeditions: MilitaryExpedition[];
  nextMilitary: MilitaryInventory;
} {
  let nextCountries = countries;
  for (const [cid, c] of Object.entries(countries)) {
    if (c.atWarWithPlayer) {
      if (nextCountries === countries) nextCountries = { ...countries };
      nextCountries[cid] = { ...c, atWarWithPlayer: false };
    }
  }
  let nextMilitary = military;
  const nextExpeditions: MilitaryExpedition[] = [];
  for (const ex of expeditions || []) {
    if (ex.status !== 'in_transit') {
      nextExpeditions.push(ex);
      continue;
    }
    if (ex.attackerCountryId === playerCountryId) {
      if (nextMilitary === military) nextMilitary = { ...military };
      for (const uid of MILITARY_UNIT_ORDER) {
        const q = ex.units[uid] || 0;
        if (q > 0) {
          nextMilitary[uid] = (nextMilitary[uid] || 0) + q;
        }
      }
    }
    nextExpeditions.push({ ...ex, remainingDays: 0, status: 'repelled' });
  }
  return { nextCountries, nextExpeditions, nextMilitary };
}

export function hasAuthorizedInvasion(
  state: Pick<GameState, 'authorizedInvasions'>,
  targetCountryId: string,
): boolean {
  return (state.authorizedInvasions || []).some(
    (a) => a.targetCountryId === targetCountryId && a.remainingDays > 0,
  );
}

export function formatUsd(amount: number): string {
  if (!Number.isFinite(amount)) return '$0';
  const sign = amount < 0 ? '-' : '';
  const abs = Math.abs(amount);
  const trim = (val: number) => Number(val.toFixed(2)).toString();
  if (abs >= 1_000_000_000_000) {
    return `${sign}$${trim(abs / 1_000_000_000_000)}T`;
  }
  if (abs >= 1_000_000_000) {
    return `${sign}$${trim(abs / 1_000_000_000)}B`;
  }
  if (abs >= 1_000_000) {
    return `${sign}$${trim(abs / 1_000_000)}M`;
  }
  if (abs >= 1_000) {
    return `${sign}$${trim(abs / 1_000)}K`;
  }
  return `${sign}$${trim(abs)}`;
}

export function formatGdpUsd(gdpB: number): string {
  return formatUsd(gdpB * 1_000_000_000);
}

export const DEFAULT_TAXES: TaxBreakdown = {
  incomeTax: 18,
  housingTax: 16,
  propertyTax: 16,
  factoryTax: 18,
  businessTax: 20,
  corporateTax: 20,
};

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function haversineDistanceKm(
  lon1: number,
  lat1: number,
  lon2: number,
  lat2: number,
): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.max(120, Math.round(R * c));
}

export function getAverageTaxRate(taxes: TaxBreakdown): number {
  const sum =
    taxes.incomeTax +
    taxes.housingTax +
    taxes.propertyTax +
    taxes.factoryTax +
    taxes.businessTax +
    taxes.corporateTax;
  return Number((sum / 6).toFixed(1));
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function getDaysInMonth(year: number, month: number): number {
  if (month === 2 && isLeapYear(year)) return 29;
  return DAYS_IN_MONTH[month - 1] ?? 30;
}

export function advanceSimDate(date: SimDate, daysToAdd: number): SimDate {
  let { year, month, day } = date;
  day += daysToAdd;
  while (day > getDaysInMonth(year, month)) {
    day -= getDaysInMonth(year, month);
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }
  return { year, month, day };
}

export function formatSimDate(date: SimDate): string {
  const dd = String(date.day).padStart(2, '0');
  const mm = String(date.month).padStart(2, '0');
  return `${dd}/${mm}/${date.year}`;
}

export function relationToStatus(relation: number): DiplomaticStatus {
  if (relation >= 80) return 'ally';
  if (relation >= 60) return 'friendly';
  if (relation >= 40) return 'neutral';
  if (relation >= 25) return 'cool';
  if (relation >= 10) return 'tense';
  return 'enemy';
}

export function getRelationTierLabel(relation: number): string {
  const status = relationToStatus(relation);
  switch (status) {
    case 'ally':
      return 'Đồng minh';
    case 'friendly':
      return 'Thân thiện';
    case 'neutral':
      return 'Trung lập';
    case 'cool':
      return 'Lạnh nhạt';
    case 'tense':
      return 'Căng thẳng';
    case 'enemy':
      return 'Kẻ thù';
  }
}

export function getSatisfactionLabel(approval: number): {
  label: string;
  tone: 'emerald' | 'sky' | 'amber' | 'red';
} {
  if (approval <= PROTEST_APPROVAL_THRESHOLD) return { label: 'Biểu tình!', tone: 'red' };
  if (approval >= 80) return { label: 'Phấn khởi', tone: 'emerald' };
  if (approval >= 60) return { label: 'Hài lòng', tone: 'sky' };
  if (approval >= 40) return { label: 'Bình thường', tone: 'amber' };
  return { label: 'Lo ngại', tone: 'amber' };
}

export function getPowerStats(
  factories: FactoryCounts,
  hydroDams: number,
  thermalPlants: number,
  infrastructure?: InfrastructureCounts,
  industrialFactories?: IndustrialFactoryCounts,
): {
  produced: number;
  used: number;
  surplus: number;
  efficiency: number;
} {
  const produced =
    hydroDams * POWER_PLANT_DEFS.hydro.powerOutput +
    thermalPlants * POWER_PLANT_DEFS.thermal.powerOutput;
  let used = 0;
  for (const type of RESOURCE_TYPES) {
    used += (factories[type] || 0) * RESOURCE_DEFS[type].powerCost;
  }
  if (infrastructure) {
    for (const id of Object.keys(INFRASTRUCTURE_DEFS) as InfrastructureId[]) {
      used += (infrastructure[id] || 0) * INFRASTRUCTURE_DEFS[id].powerCost;
    }
  }
  if (industrialFactories) {
    for (const id of INDUSTRIAL_FACTORY_ORDER) {
      used += (industrialFactories[id] || 0) * INDUSTRIAL_FACTORY_DEFS[id].powerCost;
    }
  }
  const surplus = produced - used;
  const efficiency = used <= 0 ? 1 : produced >= used ? 1 : Math.max(0.25, produced / used);
  return { produced, used, surplus, efficiency };
}

export function getFactoryCapacityStats(state: GameState): {
  shipyards: number;
  maxShips: number;
  usedShips: number;
  aircraftFactories: number;
  maxAircraft: number;
  usedAircraft: number;
  airports: number;
  hasAirport: boolean;
  missileFactories: number;
  maxMissiles: number;
  usedMissiles: number;
} {
  const infra = state.infrastructure || getInitialInfrastructure();
  const queue = state.productionQueue || [];
  const remainingOf = (q: ProductionJob) => Math.max(0, q.quantity - (q.deliveredQuantity || 0));
  const queuedShips = queue
    .filter((q) => q.itemId === 'ship')
    .reduce((s, q) => s + remainingOf(q), 0);
  const queuedAircraft = queue
    .filter((q) => q.itemId === 'plane' || q.itemId === 'fighter_jet')
    .reduce((s, q) => s + remainingOf(q), 0);
  const queuedMissiles = queue
    .filter((q) => q.itemId === 'missile')
    .reduce((s, q) => s + remainingOf(q), 0);

  const shipyards = infra.shipyard || 0;
  const aircraftFactories = infra.aircraft_factory || 0;
  const airports = infra.airport || 0;
  const missileFactories = infra.missile_factory || 0;

  return {
    shipyards,
    maxShips: shipyards * 2,
    usedShips: (state.fleet?.ship || 0) + queuedShips,
    aircraftFactories,
    maxAircraft: aircraftFactories * 5,
    usedAircraft: (state.fleet?.plane || 0) + (state.military?.fighter_jet || 0) + queuedAircraft,
    airports,
    hasAirport: airports >= 1,
    missileFactories,
    maxMissiles: missileFactories * 1,
    usedMissiles: (state.military?.missile || 0) + queuedMissiles,
  };
}

export function isResourceExtractionUnlocked(
  state: GameState,
  type: ResourceType,
): { unlocked: boolean; requiredTechName: string | null } {
  const reqId = TECH_GATED_RESOURCES[type];
  if (!reqId) return { unlocked: true, requiredTechName: null };
  const tech = state.research.find((r) => r.id === reqId);
  const unlocked = Boolean(tech && (tech.level >= 1 || tech.completed));
  return { unlocked, requiredTechName: tech?.name ?? reqId };
}

export function isInfrastructureUnlocked(
  state: GameState,
  infraId: InfrastructureId,
): { unlocked: boolean; reason: string | null } {
  const def = INFRASTRUCTURE_DEFS[infraId];
  const anyDone = def.requiredTechIds.some((id) => {
    const t = state.research.find((r) => r.id === id);
    return Boolean(t && (t.level >= 1 || t.completed));
  });
  if (!anyDone) {
    const names = def.requiredTechIds
      .map((id) => state.research.find((r) => r.id === id)?.name || id)
      .join(' hoặc ');
    return { unlocked: false, reason: `Cần nghiên cứu cấp 1: ${names}` };
  }
  return { unlocked: true, reason: null };
}

export function isIndustrialFactoryUnlocked(
  state: GameState,
  factoryId: IndustrialFactoryId,
): { unlocked: boolean; techLevel: number; reason: string | null } {
  const def = INDUSTRIAL_FACTORY_DEFS[factoryId];
  const tech = state.research.find((r) => r.id === def.requiredTechId);
  const techLevel = tech?.level || 0;
  if (!tech || (techLevel < 1 && !tech.completed)) {
    return {
      unlocked: false,
      techLevel: 0,
      reason: `Chỉ mở khóa sau khi nghiên cứu cấp 1: ${tech?.name ?? def.requiredTechId}`,
    };
  }
  return { unlocked: true, techLevel: Math.max(1, techLevel), reason: null };
}

export function isProductionItemUnlocked(
  state: GameState,
  itemId: ProductionItemId,
): { unlocked: boolean; techLevel: number; durationDays: number; reason: string | null } {
  const def = PRODUCTION_ITEM_DEFS[itemId];
  const fixedUnitDays = ARMAMENT_UNIT_DAYS[itemId];
  if (!def.requiredTechId) {
    return {
      unlocked: true,
      techLevel: 1,
      durationDays: fixedUnitDays ?? computeProductionDurationDays(def.baseMonths, 1),
      reason: null,
    };
  }
  const tech = state.research.find((r) => r.id === def.requiredTechId);
  const techLevel = tech?.level || 0;
  if (!tech || (techLevel < 1 && !tech.completed)) {
    return {
      unlocked: false,
      techLevel: 0,
      durationDays: fixedUnitDays ?? computeProductionDurationDays(def.baseMonths, 1),
      reason: `Chỉ mở khóa sau khi nghiên cứu cấp 1: ${tech?.name ?? def.requiredTechId}`,
    };
  }
  const effectiveLv = Math.max(1, Math.min(5, techLevel));
  return {
    unlocked: true,
    techLevel: effectiveLv,
    durationDays: fixedUnitDays ?? computeProductionDurationDays(def.baseMonths, effectiveLv),
    reason: null,
  };
}

export function getConqueredCountriesMap(
  occupiedProvinces: OccupiedProvince[],
  countries: Record<string, CountryRuntimeState>,
  provincesByIso2: Record<string, ProvinceInfo[]>,
  playerCountryId: string,
): Record<string, string> {
  const countsByOrig = new Map<string, Set<string>>();
  for (const occ of occupiedProvinces || []) {
    let set = countsByOrig.get(occ.originalCountryId);
    if (!set) {
      set = new Set<string>();
      countsByOrig.set(occ.originalCountryId, set);
    }
    set.add(occ.provinceId);
  }
  const map: Record<string, string> = {};
  for (const [origId, occSet] of countsByOrig.entries()) {
    const c = countries[origId];
    if (!c) continue;
    const provs = provincesByIso2[c.iso2] || [];
    if (provs.length > 0 && occSet.size >= provs.length) {
      map[origId] = playerCountryId;
    }
  }
  return map;
}

export function calculateDemographicsAndTolerance(
  taxes: TaxBreakdown | number,
  publicSpending: number,
  approval: number,
  populationM: number,
  gameMode: GameMode = 'standard',
): {
  taxTolerance: number;
  dailyBirths: number;
} {
  const taxRate = typeof taxes === 'number' ? taxes : getAverageTaxRate(taxes);
  const taxOver = Math.max(0, taxRate - 15);
  const modeSensitivity = gameMode === 'hardcore' ? 1.25 : 1.0;
  const spendingRelief = (publicSpending - 24) * 0.45;
  const taxTolerance = Math.max(
    0,
    Math.min(100, Math.round(96 - taxOver * 1.13 * modeSensitivity + spendingRelief)),
  );

  // Daily births scale smoothly with population, citizen tax tolerance, and public healthcare spending
  const popPeople = Math.max(0.05, populationM) * 1_000_000;
  const baseDailyRate = 0.000046; // ~46 births per million people/day baseline (~1.68%/yr gross)
  const toleranceFactor = 0.25 + (taxTolerance / 100) * 0.65;
  const healthcareFactor = 0.85 + ((publicSpending - 10) / 30) * 0.35;
  const protestFactor = approval <= PROTEST_APPROVAL_THRESHOLD ? 0.58 : 1;

  const dailyBirths = Math.max(
    1,
    Math.round(popPeople * baseDailyRate * toleranceFactor * healthcareFactor * protestFactor),
  );

  return { taxTolerance, dailyBirths };
}

export function calculateEconomicRates(
  taxes: TaxBreakdown | number,
  publicSpending: number,
  completedResearch: ResearchProject[],
  tradePactCount: number,
  orgBonusCount: number,
  currentApproval = 72,
  ideologyId: IdeologyId = 'republic',
  gameMode: GameMode = 'standard',
): {
  taxRate: number;
  gdpGrowthRate: number;
  approvalTarget: number;
  inflationRate: number;
  protestActive: boolean;
} {
  const taxRate = typeof taxes === 'number' ? taxes : getAverageTaxRate(taxes);
  const researchGdp = completedResearch.reduce((s, r) => s + r.gdpBonus * Math.max(1, r.level || 1) * 0.55, 0);
  const researchApproval = completedResearch.reduce((s, r) => s + r.approvalBonus, 0);
  const ideo = IDEOLOGY_DEFS[ideologyId] ?? IDEOLOGY_DEFS.republic;
  const hardcoreMult = gameMode === 'hardcore' ? 1.2 : 1.0;

  const businessDrag =
    typeof taxes === 'number'
      ? Math.max(0, taxRate - 18) * 0.14
      : Math.max(0, (taxes.factoryTax + taxes.businessTax + taxes.corporateTax) / 3 - 19) * 0.16;

  const citizenTaxPressure =
    (typeof taxes === 'number'
      ? (taxRate - 18) * 2.2
      : ((taxes.incomeTax + taxes.housingTax + taxes.propertyTax) / 3 - 16.7) * 1.45 +
        ((taxes.factoryTax + taxes.businessTax + taxes.corporateTax) / 3 - 19.3) * 0.85) *
    hardcoreMult;

  const spendingStimulus = publicSpending * 0.08;
  const tradeBoost = Math.min(2.5, tradePactCount * 0.28);
  const orgBoost = Math.min(1.5, orgBonusCount * 0.25);

  const approvalTarget = Math.max(
    4,
    Math.min(
      98,
      Math.round(72 - citizenTaxPressure + (publicSpending - 24) * 0.55 + researchApproval + ideo.approvalBonus),
    ),
  );

  const protestActive = currentApproval <= PROTEST_APPROVAL_THRESHOLD;
  const protestGdpPenalty = protestActive ? 4.8 : 0;

  const gdpGrowthRate = Number(
    Math.max(
      -8.5,
      Math.min(
        14.0,
        3.2 -
          businessDrag +
          spendingStimulus +
          researchGdp +
          tradeBoost +
          orgBoost +
          ideo.gdpBonus -
          protestGdpPenalty,
      ),
    ).toFixed(2),
  );

  const inflationRate = Number(
    Math.max(
      0.8,
      Math.min(
        16.0,
        2.1 + Math.max(0, publicSpending - 25) * 0.16 - Math.max(0, taxRate - 25) * 0.04 + (protestActive ? 1.8 : 0),
      ),
    ).toFixed(2),
  );

  return { taxRate, gdpGrowthRate, approvalTarget, inflationRate, protestActive };
}

export function createInitialResearch(): ResearchProject[] {
  return createTechTreeResearch();
}

export function isResearchUnlocked(
  state: GameState,
  proj: ResearchProject,
): { unlocked: boolean; reason: string | null } {
  if (proj.level >= proj.maxLevel) {
    return { unlocked: false, reason: 'Đã đạt cấp tối đa' };
  }
  if (state.date.year < proj.minYear) {
    return { unlocked: false, reason: `Cần đến năm ${proj.minYear}` };
  }
  if (proj.prereqIds.length > 0) {
    const missingNames: string[] = [];
    for (const pid of proj.prereqIds) {
      const req = state.research.find((r) => r.id === pid);
      if (!req || !req.completed) {
        missingNames.push(req ? req.name : pid);
      }
    }
    if (missingNames.length > 0) {
      return { unlocked: false, reason: `Cần: ${missingNames.join(', ')}` };
    }
  }
  return { unlocked: true, reason: null };
}

export const MAX_CONSECUTIVE_RESEARCH = 3;

export function startResearchProject(
  state: GameState,
  projectId: string,
): { nextState: GameState; ok: boolean; message: string } {
  if (hasActiveBan(state, state.playerCountryId, 'research_ban')) {
    return {
      nextState: state,
      ok: false,
      message: 'Quốc gia đang chịu lệnh CẤM NGHIÊN CỨU của Hội đồng Quốc tế!',
    };
  }
  const proj = state.research.find((r) => r.id === projectId);
  if (!proj) {
    return { nextState: state, ok: false, message: 'Không tìm thấy đề án nghiên cứu.' };
  }
  const check = isResearchUnlocked(state, proj);
  if (!check.unlocked) {
    return { nextState: state, ok: false, message: check.reason || 'Chưa đủ điều kiện nghiên cứu.' };
  }
  const currentQueue = state.researchQueue || [];
  if (state.activeResearchId === projectId || currentQueue.includes(projectId)) {
    return { nextState: state, ok: false, message: 'Đề án này đã nằm trong danh sách nghiên cứu.' };
  }
  const totalSlotsUsed = (state.activeResearchId ? 1 : 0) + currentQueue.length;
  if (totalSlotsUsed >= MAX_CONSECUTIVE_RESEARCH) {
    return {
      nextState: state,
      ok: false,
      message: `Chỉ được xếp tối đa ${MAX_CONSECUTIVE_RESEARCH} nghiên cứu liên tiếp.`,
    };
  }

  const effectiveCost = Math.round(proj.costUsd * (1 + proj.level * 0.45));
  if (state.treasury < effectiveCost) {
    return {
      nextState: state,
      ok: false,
      message: `Cần $${effectiveCost.toLocaleString('en-US')} USD để nghiên cứu ${proj.name}.`,
    };
  }

  if (!state.activeResearchId) {
    return {
      ok: true,
      message: `Bắt đầu nghiên cứu ${proj.name} (Cấp ${proj.level + 1}/${proj.maxLevel})`,
      nextState: {
        ...state,
        treasury: Number((state.treasury - effectiveCost).toFixed(2)),
        activeResearchId: projectId,
        researchQueue: currentQueue,
      },
    };
  }

  const nextQueue = [...currentQueue, projectId];
  return {
    ok: true,
    message: `Đã xếp ${proj.name} vào hàng đợi nghiên cứu (#${nextQueue.length + 1}/3)`,
    nextState: {
      ...state,
      treasury: Number((state.treasury - effectiveCost).toFixed(2)),
      researchQueue: nextQueue,
    },
  };
}

export function cancelQueuedResearch(
  state: GameState,
  projectId: string,
): { nextState: GameState; ok: boolean; message: string } {
  const queue = state.researchQueue || [];
  if (!queue.includes(projectId)) {
    return { nextState: state, ok: false, message: 'Đề án không nằm trong hàng đợi.' };
  }
  const proj = state.research.find((r) => r.id === projectId);
  const refund = proj ? Math.round(proj.costUsd * (1 + proj.level * 0.45)) : 0;
  return {
    ok: true,
    message: `Đã hủy hàng đợi ${proj?.name ?? projectId} (+$${refund} USD)`,
    nextState: {
      ...state,
      treasury: Number((state.treasury + refund).toFixed(2)),
      researchQueue: queue.filter((id) => id !== projectId),
    },
  };
}

export function isMilitaryUnitUnlocked(
  state: GameState,
  unitId: MilitaryUnitId,
): { unlocked: boolean; reason: string | null } {
  const def = MILITARY_UNIT_DEFS[unitId];
  if (state.date.year < def.minYear) {
    return { unlocked: false, reason: `Mở khóa từ năm ${def.minYear}` };
  }
  if (def.requiredTechId) {
    const tech = state.research.find((r) => r.id === def.requiredTechId);
    if (!tech || !tech.completed) {
      return { unlocked: false, reason: `Cần nghiên cứu: ${tech?.name ?? def.requiredTechId}` };
    }
  }
  return { unlocked: true, reason: null };
}

const ISLAND_ONLY_IDS = new Set([
  '392', // Japan
  '158', // Taiwan
  '608', // Philippines
  '826', // UK
  '372', // Ireland
  '352', // Iceland
  '144', // Sri Lanka
  '450', // Madagascar
  '174', // Comoros
  '480', // Mauritius
  '690', // Seychelles
  '036', // Australia
  '554', // New Zealand
  '702', // Singapore
  '360', // Indonesia
  '096', // Brunei
  '626', // Timor-Leste
  '192', // Cuba
  '388', // Jamaica
  '214', // Dominican Republic
  '332', // Haiti
  '196', // Cyprus
  'N. Cyprus',
  '470', // Malta
  '304', // Greenland
  '234', // Faroe Islands
  '248', // Aland
  '238', // Falkland Islands
  '048', // Bahrain
  '462', // Maldives
  '132', // Cabo Verde
  '678', // Sao Tome
  '060', // Bermuda
  '666', // St. Pierre
  '832', // Jersey
  '831', // Guernsey
  '833', // Isle of Man
  '598', // Papua New Guinea
  '090', // Solomon Islands
  '540', // New Caledonia
  '242', // Fiji
  '548', // Vanuatu
  '044', // Bahamas
  '780', // Trinidad & Tobago
  '630', // Puerto Rico
]);

export function getLandmassBlock(
  country: Pick<CountryRuntimeState, 'id' | 'region'>,
): string {
  if (country.id === '214' || country.id === '332') return 'island-hispaniola';
  if (country.id === '196' || country.id === 'N. Cyprus') return 'island-cyprus';
  if (
    ISLAND_ONLY_IDS.has(country.id) ||
    country.region === 'Caribe' ||
    country.region === 'Châu Đại Dương' ||
    country.region === 'Nam Đại Tây Dương' ||
    country.region === 'Ấn Độ Dương' ||
    country.region === 'Nam Đại Dương' ||
    country.region === 'Nam Cực'
  ) {
    return `island-${country.id}`;
  }
  if (country.region === 'Bắc Mỹ' || country.region === 'Trung Mỹ') {
    return 'americas_north_central';
  }
  if (country.region === 'Nam Mỹ') {
    return 'south_america';
  }
  return 'afro_eurasia';
}

export function isLandRouteBetween(
  fromCountry: Pick<CountryRuntimeState, 'id' | 'region' | 'centroidLon' | 'centroidLat'>,
  toCountry: Pick<CountryRuntimeState, 'id' | 'region' | 'centroidLon' | 'centroidLat'>,
  targetLon?: number,
  targetLat?: number,
): boolean {
  if (getLandmassBlock(fromCountry) !== getLandmassBlock(toCountry)) {
    return false;
  }
  const fromCap = getCountryCapitalCoords(fromCountry);
  const toCap = getCountryCapitalCoords(toCountry);
  const capDistKm = haversineDistanceKm(
    fromCap.lon,
    fromCap.lat,
    targetLon ?? toCap.lon,
    targetLat ?? toCap.lat,
  );
  const centroidDistKm = haversineDistanceKm(
    fromCountry.centroidLon,
    fromCountry.centroidLat,
    targetLon ?? toCountry.centroidLon,
    targetLat ?? toCountry.centroidLat,
  );
  return Math.min(capDistKm, centroidDistKm) <= 5200;
}

export function getAllowedTransportsForRoute(isLandRoute: boolean): TransportType[] {
  return isLandRoute ? ['foot'] : ['wooden_ship', 'ship', 'plane'];
}

export function isTransportUnlocked(
  state: GameState,
  transportType: TransportType,
): { unlocked: boolean; reason: string | null } {
  const def = TRANSPORT_DEFS[transportType];
  if (state.date.year < def.minYear) {
    return { unlocked: false, reason: `Mở khóa từ năm ${def.minYear}` };
  }
  if (def.requiredTechId) {
    const tech = state.research.find((r) => r.id === def.requiredTechId);
    if (!tech || !tech.completed) {
      return { unlocked: false, reason: `Cần nghiên cứu: ${tech?.name ?? def.requiredTechId}` };
    }
  }
  return { unlocked: true, reason: null };
}

export function getBestUnlockedTransport(
  state: GameState,
  isLandRoute = false,
): TransportType {
  if (isLandRoute) {
    return 'foot';
  }
  if (isTransportUnlocked(state, 'plane').unlocked && (state.fleet.plane || 0) > 0) {
    return 'plane';
  }
  if (isTransportUnlocked(state, 'ship').unlocked && (state.fleet.ship || 0) > 0) {
    return 'ship';
  }
  return 'wooden_ship';
}

export function getAiCountryTransport(
  country: CountryRuntimeState,
  year: number,
  isLandRoute = false,
): TransportType {
  const offset = getAiTierYearOffset(country.wealthTier);
  if (isLandRoute) {
    return 'foot';
  }
  if (year >= 1300 + offset) return 'plane';
  if (year >= 1100 + offset) return 'ship';
  return 'wooden_ship';
}

export function getAiCountryUnlockedUnits(
  country: CountryRuntimeState,
  year: number,
): MilitaryUnitId[] {
  const offset = getAiTierYearOffset(country.wealthTier);
  const unlocked: MilitaryUnitId[] = ['infantry', 'artillery'];
  if (year >= 1200 + offset) unlocked.push('apc');
  if (year >= 1300 + offset) {
    unlocked.push('tank', 'spg', 'air_defense', 'fighter_jet', 'missile');
  }
  return unlocked;
}

export function getAiCountryEraMultiplier(
  country: CountryRuntimeState,
  year: number,
): number {
  const offset = getAiTierYearOffset(country.wealthTier);
  let mult = 1.0;
  if (year >= 1100 + offset) mult += 0.25;
  if (year >= 1200 + offset) mult += 0.35;
  if (year >= 1300 + offset) mult += 0.75;
  if (year >= 1450 + offset) mult += 0.35;
  return mult;
}

export const TRAVEL_HOURS_PER_GAME_SECOND = 1.0;

export function computeTransportTravelSeconds(
  distanceKm: number,
  transportType: TransportType,
  research: ResearchProject[],
  _isLandRoute?: boolean,
): number {
  const dist = Math.max(1, distanceKm);
  const baseSpeedKmh = TRANSPORT_DEFS[transportType]?.speedKmh ?? 30;
  const techLevel =
    transportType === 'ship'
      ? research.find((r) => r.id === 'ship')?.level || 0
      : transportType === 'plane'
        ? research.find((r) => r.id === 'aircraft')?.level || 0
        : transportType === 'apc'
          ? research.find((r) => r.id === 'apc')?.level || 0
          : 0;
  const effectiveSpeedKmh = baseSpeedKmh * (1 + techLevel * 0.1);
  const travelHours = dist / effectiveSpeedKmh;
  return Math.max(3, Math.ceil(travelHours / TRAVEL_HOURS_PER_GAME_SECOND));
}

export function computeTransportTravelDays(
  distanceKm: number,
  transportType: TransportType,
  research: ResearchProject[],
  isLandRoute?: boolean,
): number {
  return computeTransportTravelSeconds(distanceKm, transportType, research, isLandRoute);
}

export function formatMilitaryPower(power: number): string {
  const abs = Math.max(0, power);
  if (abs >= 1_000_000_000) {
    return `${(abs / 1_000_000_000).toFixed(2)}B`;
  }
  if (abs >= 1_000_000) {
    return `${(abs / 1_000_000).toFixed(1)}M`;
  }
  if (abs >= 1_000) {
    return `${(abs / 1_000).toFixed(1)}K`;
  }
  return `${Math.round(abs)}`;
}

export function formatMilitaryPowerFull(power: number): string {
  return `${Math.round(Math.max(0, power)).toLocaleString('vi-VN')} điểm`;
}

export function getCountryPowerTier(power: number): {
  tier: 'weak' | 'medium' | 'strong';
  label: string;
  shortLabel: string;
  unitLabel: 'K' | 'M' | 'B';
} {
  if (power >= 1_000_000_000) {
    return { tier: 'strong', label: 'Mạnh (B)', shortLabel: 'Mạnh', unitLabel: 'B' };
  }
  if (power >= 1_000_000) {
    return { tier: 'medium', label: 'Trung bình (M)', shortLabel: 'Trung bình', unitLabel: 'M' };
  }
  return { tier: 'weak', label: 'Yếu (K)', shortLabel: 'Yếu', unitLabel: 'K' };
}

export function getCountryBaseMilitaryPower(
  id: string,
  gdpB: number,
  populationM: number,
): number {
  const milWeight = id === '643' ? 2.4 : id === '840' ? 1.35 : id === '156' ? 1.2 : 1.0;
  const s = (gdpB * 0.65 + populationM * 1.8) * milWeight;
  if (s < 160) {
    const t = Math.max(0, Math.min(1, (s - 4) / 156));
    return Math.round(12500 + Math.pow(t, 1.35) * 890000);
  }
  if (s < 2100) {
    const t = Math.max(0, Math.min(1, (s - 160) / 1940));
    return Math.round(1200000 + Math.pow(t, 1.55) * 940000000);
  }
  const t = Math.max(0, Math.min(1, (s - 2100) / 24000));
  return Math.round(1150000000 + Math.pow(t, 0.88) * 13850000000);
}

export function getCountryForceScale(
  country: Pick<CountryBaseData, 'id' | 'gdpB' | 'populationM' | 'wealthTier'>,
): number {
  const initMil = getInitialMilitaryForCountry(
    country.wealthTier,
    country.populationM,
    country.gdpB,
  );
  let rawTotal = 0;
  for (const uid of MILITARY_UNIT_ORDER) {
    const cnt = initMil[uid] || 0;
    if (cnt > 0) {
      rawTotal += cnt * (MILITARY_UNIT_DEFS[uid].attack + MILITARY_UNIT_DEFS[uid].defense);
    }
  }
  const basePower = getCountryBaseMilitaryPower(country.id, country.gdpB, country.populationM);
  return basePower / Math.max(1, rawTotal);
}

export function getPlayerMilitaryPower(state: GameState): {
  attack: number;
  defense: number;
  totalPower: number;
  totalUnits: number;
  scale: number;
} {
  const player = state.countries[state.playerCountryId];
  const scale = player ? getCountryForceScale(player) : 1;
  const ideo = IDEOLOGY_DEFS[state.playerIdeology] ?? IDEOLOGY_DEFS.republic;
  const ammoLv = state.research.find((r) => r.id === 'ammo')?.level || 0;
  const artLv = state.research.find((r) => r.id === 'artillery-tech')?.level || 0;
  const radarLv = state.research.find((r) => r.id === 'radar')?.level || 0;
  const budgetMult = Math.max(0.7, 1 + ((state.militaryBudgetPct ?? 12) - 12) * 0.015);
  const ideoMult = 1 + ideo.militaryBonusPct / 100;
  const modeMult = state.gameMode === 'conquest' ? 1.25 : 1.0;

  let rawAttack = 0;
  let rawDefense = 0;
  let totalUnits = 0;

  for (const uid of MILITARY_UNIT_ORDER) {
    const count = state.military[uid] || 0;
    if (count <= 0) continue;
    totalUnits += count;
    const def = MILITARY_UNIT_DEFS[uid];
    let unitMult = 1;
    if (uid === 'infantry') unitMult += ammoLv * 0.08;
    if (uid === 'artillery' || uid === 'spg') unitMult += artLv * 0.12 + ammoLv * 0.05;
    if (uid === 'air_defense') unitMult += radarLv * 0.12;
    rawAttack += count * def.attack * unitMult;
    rawDefense += count * def.defense * unitMult;
  }

  const milBanMult = hasActiveBan(state, state.playerCountryId, 'military_ban') ? 0.75 : 1.0;
  const combinedMult = scale * budgetMult * ideoMult * modeMult * milBanMult;
  const attack = Math.round(rawAttack * combinedMult);
  const defense = Math.round(rawDefense * combinedMult);

  return {
    attack,
    defense,
    totalPower: attack + defense,
    totalUnits,
    scale,
  };
}

export function computeExpeditionAttackPower(
  state: GameState,
  units: Partial<MilitaryInventory>,
): number {
  const player = state.countries[state.playerCountryId];
  const scale = player ? getCountryForceScale(player) : 1;
  const ideo = IDEOLOGY_DEFS[state.playerIdeology] ?? IDEOLOGY_DEFS.republic;
  const ammoLv = state.research.find((r) => r.id === 'ammo')?.level || 0;
  const artLv = state.research.find((r) => r.id === 'artillery-tech')?.level || 0;
  const budgetMult = Math.max(0.7, 1 + ((state.militaryBudgetPct ?? 12) - 12) * 0.015);
  const ideoMult = 1 + ideo.militaryBonusPct / 100;
  const modeMult = state.gameMode === 'conquest' ? 1.25 : 1.0;

  let rawAttack = 0;
  for (const uid of MILITARY_UNIT_ORDER) {
    const qty = Math.max(0, Math.floor(units[uid] || 0));
    if (qty <= 0) continue;
    let unitMult = 1;
    if (uid === 'infantry') unitMult += ammoLv * 0.08;
    if (uid === 'artillery' || uid === 'spg') unitMult += artLv * 0.12 + ammoLv * 0.05;
    rawAttack += qty * MILITARY_UNIT_DEFS[uid].attack * unitMult;
  }

  return Math.round(rawAttack * scale * budgetMult * ideoMult * modeMult);
}

export function computeUnitsTotalPower(
  state: GameState,
  units: Partial<MilitaryInventory>,
): number {
  const player = state.countries[state.playerCountryId];
  const scale = player ? getCountryForceScale(player) : 1;
  const ideo = IDEOLOGY_DEFS[state.playerIdeology] ?? IDEOLOGY_DEFS.republic;
  const ammoLv = state.research.find((r) => r.id === 'ammo')?.level || 0;
  const artLv = state.research.find((r) => r.id === 'artillery-tech')?.level || 0;
  const radarLv = state.research.find((r) => r.id === 'radar')?.level || 0;
  const budgetMult = Math.max(0.7, 1 + ((state.militaryBudgetPct ?? 12) - 12) * 0.015);
  const ideoMult = 1 + ideo.militaryBonusPct / 100;
  const modeMult = state.gameMode === 'conquest' ? 1.25 : 1.0;

  let rawTotal = 0;
  for (const uid of MILITARY_UNIT_ORDER) {
    const qty = Math.max(0, Math.floor(units[uid] || 0));
    if (qty <= 0) continue;
    const def = MILITARY_UNIT_DEFS[uid];
    let unitMult = 1;
    if (uid === 'infantry') unitMult += ammoLv * 0.08;
    if (uid === 'artillery' || uid === 'spg') unitMult += artLv * 0.12 + ammoLv * 0.05;
    if (uid === 'air_defense') unitMult += radarLv * 0.12;
    rawTotal += qty * (def.attack + def.defense) * unitMult;
  }

  return Math.round(rawTotal * scale * budgetMult * ideoMult * modeMult);
}

export function computeWarCasualtyProfile(
  myCountryPower: number,
  enemyCountryPower: number,
  won: boolean,
): {
  tier: 'low' | 'medium' | 'high';
  labelVi: string;
  lossRate: number;
} {
  const ratio = enemyCountryPower / Math.max(1, myCountryPower);
  if (ratio < 0.65) {
    return {
      tier: 'low',
      labelVi: 'Mất ít (đối thủ yếu hơn)',
      lossRate: won ? 0.14 : 0.3,
    };
  }
  if (ratio <= 1.35) {
    return {
      tier: 'medium',
      labelVi: 'Mất trung bình (đối thủ ngang sức)',
      lossRate: won ? 0.3 : 0.5,
    };
  }
  return {
    tier: 'high',
    labelVi: 'Mất nhiều (đối thủ mạnh hơn)',
    lossRate: won ? 0.5 : 0.72,
  };
}

export function computeProvinceGarrisonPower(
  target: CountryRuntimeState,
  year: number,
  isCapitalProvince = false,
  targetProvinceCount?: number,
): number {
  const eraMult = getAiCountryEraMultiplier(target, year);
  const capMult = isCapitalProvince ? 1.45 : 1.0;
  const estProvCount = Math.max(
    4,
    targetProvinceCount ??
      (target.wealthTier === 'rich' ? 18 : target.wealthTier === 'medium' ? 14 : 10),
  );
  const provinceShare = Math.max(0.08, Math.min(0.24, 1.4 / estProvCount));
  return Math.max(1000, Math.round(target.militaryPower * provinceShare * eraMult * capMult));
}

export interface ScheduledOrgTemplate {
  id: string;
  acronym: string;
  name: string;
  focus: string;
  triggerDay: number;
  candidateMembers: string[];
  membershipCostUsd: number;
  benefitLabel: string;
}

export const SCHEDULED_ORGANIZATIONS: ScheduledOrgTemplate[] = [
  {
    id: 'silk-trade',
    acronym: 'LMTL',
    name: 'Liên minh Thương mại Con đường Tơ lụa',
    focus: 'Giao thương liên lục địa, thuế quan ưu đãi & bảo hộ thương nhân',
    triggerDay: 5,
    candidateMembers: ['156', '356', '364', '792', '764'],
    membershipCostUsd: 3,
    benefitLabel: '+0.6% Tăng trưởng GDP · +8 Điểm Ngoại giao',
  },
  {
    id: 'maritime-pact',
    acronym: 'HĐHH',
    name: 'Hội đồng Hàng hải & Đô thị Biển',
    focus: 'An toàn hải trình, trao đổi công nghệ đóng tàu & cảng biển',
    triggerDay: 14,
    candidateMembers: ['392', '826', '250', '702', '724'],
    membershipCostUsd: 4,
    benefitLabel: '+0.7% GDP · +4% Hài lòng dân',
  },
  {
    id: 'world-peace-council',
    acronym: 'HĐHB',
    name: 'Hội đồng Hòa bình & Trọng tài Quốc tế',
    focus: 'Hòa giải tranh chấp biên giới, gìn giữ hòa bình & chuẩn mực ngoại giao',
    triggerDay: 25,
    candidateMembers: ['840', '276', '643', '076', '818', '410'],
    membershipCostUsd: 5,
    benefitLabel: '+1.0% GDP · +15 Uy tín quốc tế',
  },
  {
    id: 'global-academy',
    acronym: 'HHKT',
    name: 'Hiệp hội Tri thức & Canh tân Toàn cầu',
    focus: 'Chia sẻ học thuật, y học & công trình hạ tầng công cộng',
    triggerDay: 40,
    candidateMembers: ['124', '036', '380', '756', '752'],
    membershipCostUsd: 4,
    benefitLabel: '+6% Hài lòng dân · +0.5% GDP',
  },
];

function getInitialIdeologyForCountry(id: string): IdeologyId {
  const idx = hashSeed(id) % IDEOLOGY_LIST.length;
  return IDEOLOGY_LIST[idx].id;
}

function createInitialConflicts(
  countries: Record<string, CountryRuntimeState>,
  playerCountryId: string,
  dateStr: string,
): WorldConflict[] {
  // Sparse ~30% world conflicts among major pairs; NO org conflict for player at start since player is in 0 orgs!
  const conflicts: WorldConflict[] = [];
  const all = Object.values(countries);
  if (all.length < 4) return conflicts;

  const candidatePairs: Array<[string, string, ConflictType, ConflictSeverity]> = [
    ['840', '643', 'ideology', 'high'],
    ['156', '356', 'border', 'medium'],
    ['364', '682', 'thought', 'medium'],
    ['250', '826', 'border', 'low'],
    ['704', '156', 'border', 'medium'],
  ];

  for (const [aId, bId, cType, sev] of candidatePairs) {
    if (!countries[aId] || !countries[bId]) continue;
    // Apply ~30% probability check deterministically at boot so conflicts are occasional (~30%)
    const roll = (hashSeed(`${aId}-${bId}-boot`) % 100) / 100;
    if (roll > 0.35) continue;
    // Extra safety: never spawn org conflict for player if player has no org
    if (cType === 'organization' && (aId === playerCountryId || bId === playerCountryId)) continue;

    const a = countries[aId];
    const b = countries[bId];
    const labelMap: Record<ConflictType, string> = {
      ideology: 'Xung đột Khác chủ nghĩa',
      thought: 'Xung đột Khác tư tưởng',
      border: 'Xung đột Biên giới',
      organization: 'Xung đột Tổ chức Quốc tế',
    };
    conflicts.push({
      id: `conf-init-${aId}-${bId}`,
      type: cType,
      countryAId: aId,
      countryBId: bId,
      title: `${labelMap[cType]}: ${a.nameVi} – ${b.nameVi}`,
      description:
        cType === 'border'
          ? `Tranh chấp phân định đường biên giới và vùng ảnh hưởng giữa ${a.nameVi} và ${b.nameVi}.`
          : `Bất đồng sâu sắc về ${IDEOLOGY_DEFS[a.ideology].nameVi} và ${IDEOLOGY_DEFS[b.ideology].nameVi}.`,
      severity: sev,
      createdDateStr: dateStr,
      resolved: false,
    });
  }

  return conflicts;
}

export function createInitialGameState(
  countrySeeds: Array<{ id: string; rawName: string; centroidLon: number; centroidLat: number }>,
  playerCountryId = '704',
  playerLeaderName = 'Nguyễn Minh',
  gameMode: GameMode = 'standard',
  options?: { randomFriendlyCount?: number; rng?: () => number },
): GameState {
  const rng = options?.rng ?? Math.random;
  const countries: Record<string, CountryRuntimeState> = {};

  for (const seed of countrySeeds) {
    const base = getCountryBaseData(seed.id, seed.rawName);
    const isPlayer = seed.id === playerCountryId;
    const initialRel = isPlayer ? 100 : INITIAL_RELATION;
    const factories = getInitialFactoriesForCountry(
      seed.id,
      seed.centroidLon,
      seed.centroidLat,
      base.region,
      base.wealthTier,
    );
    const ideology = getInitialIdeologyForCountry(seed.id);

    countries[seed.id] = {
      ...base,
      leaderName: isPlayer ? playerLeaderName : base.leaderName,
      centroidLon: seed.centroidLon,
      centroidLat: seed.centroidLat,
      relation: initialRel,
      status: relationToStatus(initialRel),
      hasTradePact: false,
      hasAlliance: false,
      sanctioned: false,
      goodwillSent: false,
      growthRate: Number((2.2 + ((seed.id.charCodeAt(0) % 5) * 0.6)).toFixed(1)),
      factories,
      hydroDams: 1,
      thermalPlants: 1,
      ideology,
      doctrine: STRATEGIC_DOCTRINES[hashSeed(seed.id) % STRATEGIC_DOCTRINES.length],
      militaryPower: getCountryBaseMilitaryPower(seed.id, base.gdpB, base.populationM),
      atWarWithPlayer: false,
      zeroRelationAttackRolled: false,
      hasEmbassy: false,
      aiTreasury: getInitialMoneyByTier(base.wealthTier),
      aiCompletedTechIds: [],
      aiActiveTechId: null,
      aiTechProgressDays: 0,
      aiIndustrialFactories: {},
      aiInfrastructure: {},
      aiDiplomacyBonus: 0,
    };
  }

  // Pick 5 random non-player countries to begin with good diplomatic relations (friendly/ally)
  const targetFriendlyCount =
    options?.randomFriendlyCount ?? (countrySeeds.length >= 20 ? 5 : 0);
  const friendlyPicks: CountryRuntimeState[] = [];
  if (targetFriendlyCount > 0) {
    const pool = Object.keys(countries).filter((id) => id !== playerCountryId);
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    for (const pickId of pool.slice(0, targetFriendlyCount)) {
      const rel = 76 + Math.floor(rng() * 11); // 76..86
      const updated: CountryRuntimeState = {
        ...countries[pickId],
        relation: rel,
        status: relationToStatus(rel),
      };
      countries[pickId] = updated;
      friendlyPicks.push(updated);
    }
  }

  const playerCountry = countries[playerCountryId] || Object.values(countries)[0];
  const initialDate: SimDate = { year: 1000, month: 1, day: 1 };
  const dateStr = formatSimDate(initialDate);
  const research = createInitialResearch();
  const organizations: InternationalOrg[] = [];
  const playerIdeology = playerCountry?.ideology ?? 'republic';

  const taxes = { ...DEFAULT_TAXES };
  const rates = calculateEconomicRates(taxes, 24, [], 0, 0, 72, playerIdeology, gameMode);
  const demo = calculateDemographicsAndTolerance(
    taxes,
    24,
    rates.approvalTarget,
    playerCountry?.populationM ?? 20,
    gameMode,
  );

  const playerTier = playerCountry?.wealthTier ?? 'medium';
  const baseInitialTreasury = getInitialMoneyByTier(playerTier);
  const initialTreasury =
    gameMode === 'hardcore' ? Math.round(baseInitialTreasury * 0.8) : baseInitialTreasury;
  const initialFactories: FactoryCounts = playerCountry?.factories ?? {
    stone: 2,
    wood: 2,
    iron: 2,
    coal: 2,
    rice: 2,
    crops: 2,
    oil: canCountryExtractOil(playerCountryId) ? 2 : 0,
    gold: 0,
    aluminum: 0,
    copper: 0,
    steel: 0,
  };
  const resourceInventory = getInitialInventoryForCountry(initialFactories, playerTier);
  const military = playerCountry
    ? getInitialMilitaryForCountry(
        playerCountry.wealthTier,
        playerCountry.populationM,
        playerCountry.gdpB,
      )
    : getInitialMilitaryForTier(playerTier);
  const fleet = getInitialFleetForTier(playerTier);
  const conflicts = createInitialConflicts(countries, playerCountry?.id ?? playerCountryId, dateStr);

  const initialNews: NewsItem[] = [
    {
      id: 'news-boot-1',
      dateStr,
      headline: `Khởi nguyên kỷ nguyên mới tại ${playerCountry?.nameVi ?? 'Quốc gia'} (01/01/1000)`,
      summary: `Lãnh đạo ${playerLeaderName} khởi đầu với $${initialTreasury.toLocaleString('en-US')} USD, Quân đội, Pháo và Tàu gỗ vận chuyển. Nhấn vào thủ đô ${playerCountry?.capital ?? ''} để mở khu quản lý 3D.`,
      category: 'global',
      countryId: playerCountryId,
    },
    ...(friendlyPicks.length > 0
      ? [
          {
            id: 'news-boot-friendly-5',
            dateStr,
            headline: `5 quốc gia khởi đầu có quan hệ hữu nghị với ${playerCountry?.nameVi ?? 'bạn'}`,
            summary: `Các đối tác thân thiện ngẫu nhiên ban đầu: ${friendlyPicks.map((f) => `${f.nameVi} (${f.relation}/100)`).join(', ')}.`,
            category: 'diplomacy' as const,
            countryId: playerCountryId,
          },
        ]
      : []),
    {
      id: 'news-boot-2',
      dateStr,
      headline: 'Chưa có tổ chức quốc tế nào được thành lập',
      summary: 'Theo thời gian, các cường quốc sẽ khởi xướng những tổ chức quốc tế đầu tiên. Hãy xây dựng quan hệ tốt để nhận phiếu ủng hộ gia nhập.',
      category: 'organization',
    },
  ];

  const initialState: GameState = {
    playerCountryId: playerCountry?.id ?? playerCountryId,
    playerLeaderName,
    playerIdeology,
    playerDoctrine: STRATEGIC_DOCTRINES[0],
    gameMode,
    date: initialDate,
    totalDays: 0,
    speed: 1,
    treasury: initialTreasury,
    resources: sumInventory(resourceInventory),
    maxResources: 2500,
    resourceInventory,
    factories: { ...initialFactories },
    hydroDams: 1,
    thermalPlants: 1,
    infrastructure: getInitialInfrastructure(),
    industrialFactories: getInitialIndustrialFactories(),
    industrialStock: getInitialIndustrialStock(),
    constructionQueue: [],
    productionQueue: [],
    trainingQueue: [],
    taxes,
    taxRate: rates.taxRate,
    taxTolerance: demo.taxTolerance,
    dailyBirths: demo.dailyBirths,
    publicSpending: 24,
    militaryBudgetPct: 12,
    oilRefineryLevel: 0,
    approval: rates.approvalTarget,
    protestActive: false,
    gdpGrowthRate: rates.gdpGrowthRate,
    inflationRate: rates.inflationRate,
    diplomaticPoints: 45,
    military,
    fleet,
    selectedTransport: 'wooden_ship',
    expeditions: [],
    aidShipments: [],
    occupiedProvinces: [],
    promotedCities: [],
    conflicts,
    peaceTreaties: [],
    securityResolutions: [],
    activeBans: [],
    councilProposals: [],
    authorizedInvasions: [],
    mergedCountryIds: [],
    aiRequests: [],
    aidRequestCooldownDays: {},
    countries,
    bilateralRelations: {},
    research,
    activeResearchId: null,
    researchQueue: [],
    organizations,
    news: initialNews,
    unreadNewsCount: 1,
  };

  if (playerCountry && initialState.countries[playerCountry.id]) {
    const syncedPower = getPlayerMilitaryPower(initialState).totalPower;
    initialState.countries[playerCountry.id] = {
      ...initialState.countries[playerCountry.id],
      militaryPower: syncedPower,
    };
  }

  return initialState;
}

export function getDailyNetIncomeUsd(state: GameState): number {
  const player = state.countries[state.playerCountryId];
  if (!player) return 0;

  const baseDaily = getBaseDailyIncomeByTier(player.wealthTier); // Rich 50, Medium 25, Poor 10
  const power = getPowerStats(
    state.factories,
    state.hydroDams,
    state.thermalPlants,
    state.infrastructure,
    state.industrialFactories,
  );

  // Realistic Laffer-curve tax revenue for 0% - 100%:
  // At baseline 18%, multiplier === 1.00 (exact 50/25/10 daily USD).
  // Increases up to ~55%, then suffers tax evasion & diminishing returns toward 100%.
  const r = Math.max(0, Math.min(100, state.taxRate));
  let taxMultiplier = 1;
  if (r <= 18) {
    taxMultiplier = Math.max(0.45, 1 + (r - 18) * 0.02);
  } else if (r <= 55) {
    taxMultiplier = 1 + (r - 18) * 0.022;
  } else {
    taxMultiplier = Math.max(
      1.15,
      1.814 + (r - 55) * 0.004 - Math.pow((r - 55) / 45, 2) * 0.65,
    );
  }

  const modeMult =
    state.gameMode === 'economic' ? 1.25 : state.gameMode === 'hardcore' ? 0.8 : 1.0;

  const spendingDelta = (state.publicSpending - 24) * 0.25;

  const baseFactories = getInitialFactoriesForCountry(
    player.id,
    player.centroidLon,
    player.centroidLat,
    player.region,
    player.wealthTier,
  );
  let extraFactoryProfit = 0;
  for (const type of RESOURCE_TYPES) {
    const extraCount = Math.max(0, (state.factories[type] || 0) - (baseFactories[type] || 0));
    extraFactoryProfit += extraCount * RESOURCE_DEFS[type].dailyRevenueUsd * power.efficiency;
  }
  const indFactories = state.industrialFactories || getInitialIndustrialFactories();
  for (const id of INDUSTRIAL_FACTORY_ORDER) {
    const cnt = indFactories[id] || 0;
    if (cnt > 0) {
      extraFactoryProfit += cnt * INDUSTRIAL_FACTORY_DEFS[id].dailyRevenueUsd * power.efficiency;
    }
  }
  const indStock = state.industrialStock || getInitialIndustrialStock();
  const marketVehicleBonus =
    Math.min(30, (indStock.car || 0) * 0.8 + (indStock.spacecraft || 0) * 2.5);
  extraFactoryProfit += marketVehicleBonus;

  const extraPowerUpkeep =
    Math.max(0, state.hydroDams - 1) * POWER_PLANT_DEFS.hydro.dailyUpkeepUsd +
    Math.max(0, state.thermalPlants - 1) * POWER_PLANT_DEFS.thermal.dailyUpkeepUsd;

  const joinedOrgs = state.organizations.filter((o) => o.joined);
  const orgCostPerDay = joinedOrgs.reduce((s, o) => s + o.membershipCostUsd / 30, 0);

  // Integrated occupied provinces contribute steady daily income
  const occupiedBonus = (state.occupiedProvinces || [])
    .filter((p) => p.integrated)
    .reduce((s, p) => s + p.dailyIncomeUsd, 0);

  // Rich provinces promoted to Cities contribute steady daily development income
  const promotedCityBonus = (state.promotedCities || [])
    .filter((c) => c.countryId === player.id)
    .reduce((s, c) => s + c.dailyBonusUsd, 0);

  // Military budget delta only applies above default 12%
  const extraMilSpend = Math.max(0, (state.militaryBudgetPct ?? 12) - 12) * 0.15;

  let net =
    (baseDaily * taxMultiplier + extraFactoryProfit + occupiedBonus + promotedCityBonus) * modeMult -
    spendingDelta -
    extraPowerUpkeep -
    orgCostPerDay -
    extraMilSpend;

  if (state.approval <= PROTEST_APPROVAL_THRESHOLD || state.protestActive) {
    net *= 0.45;
  }
  if (hasActiveBan(state, player.id, 'embargo')) {
    net *= 0.85;
  }
  if (hasActiveBan(state, player.id, 'economic_ban')) {
    net *= 0.4;
  }
  return Number(net.toFixed(2));
}

function maybeTriggerZeroRelationInvasion(
  countries: Record<string, CountryRuntimeState>,
  player: CountryRuntimeState,
  existingExpeditions: MilitaryExpedition[],
  date: SimDate,
  totalDays: number,
  rng: () => number,
  activeBans: ActiveCountryBan[] = [],
  peaceTreaties: PeaceTreaty[] = [],
): {
  nextCountries: Record<string, CountryRuntimeState>;
  newExpeditions: MilitaryExpedition[];
  newNews: NewsItem[];
} {
  let nextCountries = countries;
  const newExpeditions: MilitaryExpedition[] = [];
  const newNews: NewsItem[] = [];
  const dateStr = formatSimDate(date);

  for (const [id, c] of Object.entries(countries)) {
    if (id === player.id) continue;
    if (c.relation > 0 || c.zeroRelationAttackRolled) continue;
    if (hasActiveBan({ activeBans }, id, 'war_ban')) continue;
    if (peaceTreaties.some((p) => p.countryId === id && p.remainingDays > 0)) continue;

    if (nextCountries === countries) nextCountries = { ...countries };
    const roll = rng();
    const launches = roll < 0.7; // 70% chance when relation reaches 0!

    nextCountries[id] = {
      ...c,
      zeroRelationAttackRolled: true,
      atWarWithPlayer: launches ? true : c.atWarWithPlayer,
    };

    if (launches) {
      const alreadyInbound = existingExpeditions.some(
        (ex) => ex.attackerCountryId === id && ex.status === 'in_transit',
      );
      if (alreadyInbound) continue;

      const fromCap = getCountryCapitalCoords(c);
      const toCap = getCountryCapitalCoords(player);
      const isLand = isLandRouteBetween(c, player, toCap.lon, toCap.lat);
      const aiTransport = getAiCountryTransport(c, date.year, isLand);
      const distKm = haversineDistanceKm(fromCap.lon, fromCap.lat, toCap.lon, toCap.lat);
      const travelSeconds = computeTransportTravelSeconds(distKm, aiTransport, [], isLand);
      const eraMult = getAiCountryEraMultiplier(c, date.year);
      const attackPower = Math.max(1000, Math.round(c.militaryPower * 0.22 * eraMult * (0.85 + rng() * 0.35)));
      const aiInit = getInitialMilitaryForCountry(c.wealthTier, c.populationM, c.gdpB);

      const exp: MilitaryExpedition = {
        id: `exp-ai-${id}-${totalDays}`,
        attackerCountryId: id,
        defenderCountryId: player.id,
        targetProvinceId: `cap-${player.id}`,
        targetProvinceName: player.capital,
        targetIso2: player.iso2,
        lon: toCap.lon,
        lat: toCap.lat,
        transportType: aiTransport,
        distanceKm: distKm,
        totalTravelSeconds: travelSeconds,
        remainingSeconds: travelSeconds,
        units: {
          infantry: Math.max(2, Math.round(aiInit.infantry * 0.55 * eraMult)),
          artillery: Math.max(1, Math.round(aiInit.artillery * 0.5 * eraMult)),
        },
        attackPower,
        defenderGarrisonPower: 0, // Evaluated upon arrival against player defense
        status: 'in_transit',
      };
      newExpeditions.push(exp);
      newNews.push({
        id: `ai-invade-${id}-${totalDays}`,
        dateStr,
        headline: `Cảnh báo khẩn: ${c.nameVi} phát động xâm chiếm ${player.nameVi}!`,
        summary: `Do quan hệ về 0, ${c.nameVi} đang điều động quân bằng ${TRANSPORT_DEFS[aiTransport].nameVi} (${TRANSPORT_DEFS[aiTransport].speedKmh} km/h) hướng tới ${player.capital} (dự kiến ${travelSeconds} giây tới nơi).`,
        category: 'military',
        countryId: id,
      });
    }
  }

  return { nextCountries, newExpeditions, newNews };
}

function maybeSpawnWarCounterInvasions(
  countries: Record<string, CountryRuntimeState>,
  player: CountryRuntimeState,
  occupiedProvinces: OccupiedProvince[],
  existingExpeditions: MilitaryExpedition[],
  date: SimDate,
  totalDays: number,
  rng: () => number,
  activeBans: ActiveCountryBan[] = [],
  peaceTreaties: PeaceTreaty[] = [],
): {
  nextCountries: Record<string, CountryRuntimeState>;
  newExpeditions: MilitaryExpedition[];
  newNews: NewsItem[];
} {
  if (hasActiveBan({ activeBans }, player.id, 'war_ban')) {
    return { nextCountries: countries, newExpeditions: [], newNews: [] };
  }

  let nextCountries = countries;
  const newExpeditions: MilitaryExpedition[] = [];
  const newNews: NewsItem[] = [];
  const dateStr = formatSimDate(date);
  const allActive = [...existingExpeditions];

  for (const [id, c] of Object.entries(countries)) {
    if (id === player.id || c.mergedIntoCountryId) continue;
    if (!c.atWarWithPlayer) continue;
    if (hasActiveBan({ activeBans }, id, 'war_ban')) continue;
    if (peaceTreaties.some((p) => p.countryId === id && p.remainingDays > 0)) continue;
    if (c.militaryPower < 3000) continue;

    if (c.lastCounterWaveDay !== undefined && totalDays - c.lastCounterWaveDay < 3) {
      continue;
    }

    const inboundCount = allActive.filter(
      (ex) =>
        ex.attackerCountryId === id &&
        ex.defenderCountryId === player.id &&
        ex.status === 'in_transit',
    ).length;
    if (inboundCount >= 2) continue;

    const ownOccupied = occupiedProvinces.filter((op) => op.originalCountryId === id);
    const targetPool = ownOccupied.length > 0 ? ownOccupied : occupiedProvinces;
    const targetProv =
      targetPool.length > 0 ? targetPool[Math.floor(rng() * targetPool.length)] : null;

    const fromCap = getCountryCapitalCoords(c);
    const toCap = getCountryCapitalCoords(player);
    const destLon = targetProv ? targetProv.lon : toCap.lon;
    const destLat = targetProv ? targetProv.lat : toCap.lat;
    const targetId = targetProv ? targetProv.provinceId : `cap-${player.id}`;
    const targetName = targetProv ? targetProv.name : player.capital;
    const isLand = isLandRouteBetween(c, player, destLon, destLat);
    const aiTransport = getAiCountryTransport(c, date.year, isLand);
    const distKm = haversineDistanceKm(fromCap.lon, fromCap.lat, destLon, destLat);
    const travelSeconds = computeTransportTravelSeconds(distKm, aiTransport, [], isLand);
    const eraMult = getAiCountryEraMultiplier(c, date.year);
    const attackPower = Math.max(
      1200,
      Math.round(c.militaryPower * (0.2 + rng() * 0.14) * eraMult),
    );
    const aiInit = getInitialMilitaryForCountry(c.wealthTier, c.populationM, c.gdpB);
    const waveNum = inboundCount + 1;

    const exp: MilitaryExpedition = {
      id: `exp-counter-${id}-${totalDays}-${waveNum}-${Math.round(rng() * 999)}`,
      attackerCountryId: id,
      defenderCountryId: player.id,
      targetProvinceId: targetId,
      targetProvinceName: targetName,
      targetIso2: player.iso2,
      lon: destLon,
      lat: destLat,
      transportType: aiTransport,
      distanceKm: distKm,
      totalTravelSeconds: travelSeconds,
      remainingSeconds: travelSeconds,
      units: {
        infantry: Math.max(1000, Math.round(aiInit.infantry * 0.45 * eraMult)),
        artillery: Math.max(5, Math.round(aiInit.artillery * 0.4 * eraMult)),
      },
      attackPower,
      defenderGarrisonPower: 0,
      status: 'in_transit',
    };

    allActive.push(exp);
    newExpeditions.push(exp);

    if (nextCountries === countries) nextCountries = { ...countries };
    nextCountries[id] = {
      ...c,
      lastCounterWaveDay: totalDays,
    };

    newNews.push({
      id: `ai-counter-${id}-${totalDays}-${waveNum}`,
      dateStr,
      headline: `${c.nameVi} mở đợt phản công đánh ${targetName}!`,
      summary: `Do đang trong tình trạng chiến tranh, ${c.nameVi} điều đợt quân mới bằng ${TRANSPORT_DEFS[aiTransport].nameVi} (${travelSeconds} giây) sang tấn công ${targetName}.`,
      category: 'military',
      countryId: id,
    });
  }

  return { nextCountries, newExpeditions, newNews };
}

export function spawnAiWorldMovements(
  state: Pick<GameState, 'playerCountryId' | 'conflicts' | 'date'> & { activeBans?: ActiveCountryBan[] },
  countries: Record<string, CountryRuntimeState>,
  existingExpeditions: MilitaryExpedition[],
  existingAid: AidShipment[],
  totalDays: number,
  rng: () => number,
  allowAmbientWars = true,
): {
  newExpeditions: MilitaryExpedition[];
  newAid: AidShipment[];
  newNews: NewsItem[];
} {
  const newExpeditions: MilitaryExpedition[] = [];
  const newAid: AidShipment[] = [];
  const newNews: NewsItem[] = [];
  const playerId = state.playerCountryId;
  const bans = state.activeBans || [];
  const nonPlayer = Object.values(countries).filter((c) => c.id !== playerId);
  if (nonPlayer.length < 4) return { newExpeditions, newAid, newNews };

  const dateStr = formatSimDate(state.date);
  const activeAiWars = existingExpeditions.filter(
    (e) =>
      e.status === 'in_transit' &&
      e.attackerCountryId !== playerId &&
      e.defenderCountryId !== playerId,
  );
  const activeAiAid = existingAid.filter(
    (s) =>
      s.status === 'in_transit' &&
      s.fromCountryId !== playerId &&
      s.toCountryId !== playerId,
  );

  // Spawn sporadic AI-vs-AI war expeditions only when ambient wars are enabled and global war_ban is inactive
  const targetWars = 1;
  if (
    allowAmbientWars &&
    !getActiveGlobalWarBan({ activeBans: bans }) &&
    activeAiWars.length < targetWars &&
    (totalDays <= 2 || rng() < 0.35)
  ) {
    let att: CountryRuntimeState | undefined;
    let def: CountryRuntimeState | undefined;

    const aiConflicts = (state.conflicts || []).filter(
      (cf) => !cf.resolved && cf.countryAId !== playerId && cf.countryBId !== playerId,
    );
    for (const cf of aiConflicts) {
      const a = countries[cf.countryAId];
      const b = countries[cf.countryBId];
      if (!a || !b) continue;
      const busy = activeAiWars.some(
        (ex) =>
          (ex.attackerCountryId === a.id && ex.defenderCountryId === b.id) ||
          (ex.attackerCountryId === b.id && ex.defenderCountryId === a.id),
      );
      if (!busy) {
        att = rng() < 0.5 ? a : b;
        def = att.id === a.id ? b : a;
        break;
      }
    }

    if (!att || !def) {
      const strongPool = nonPlayer.filter(
        (c) => c.militaryPower >= 300_000 && !hasActiveBan({ activeBans: bans }, c.id, 'war_ban'),
      );
      const nonBanned = nonPlayer.filter((c) => !hasActiveBan({ activeBans: bans }, c.id, 'war_ban'));
      const pool = strongPool.length >= 4 ? strongPool : nonBanned.length >= 2 ? nonBanned : nonPlayer;
      for (let attempt = 0; attempt < 6; attempt++) {
        const a = pool[Math.floor(rng() * pool.length)];
        const diffIdeology = pool.filter((b) => b.id !== a.id && b.ideology !== a.ideology);
        const defPool = diffIdeology.length > 0 ? diffIdeology : pool.filter((b) => b.id !== a.id);
        const b = defPool[Math.floor(rng() * defPool.length)];
        if (!a || !b || a.id === b.id) continue;
        if (hasActiveBan({ activeBans: bans }, a.id, 'war_ban')) continue;
        const busy = [...activeAiWars, ...newExpeditions].some(
          (ex) =>
            (ex.attackerCountryId === a.id && ex.defenderCountryId === b.id) ||
            (ex.attackerCountryId === b.id && ex.defenderCountryId === a.id),
        );
        if (!busy) {
          att = a;
          def = b;
          break;
        }
      }
    }

    if (att && def) {
      const fromCap = getCountryCapitalCoords(att);
      const toCap = getCountryCapitalCoords(def);
      const isLand = isLandRouteBetween(att, def, toCap.lon, toCap.lat);
      const aiTransport = getAiCountryTransport(att, state.date.year, isLand);
      const distKm = haversineDistanceKm(fromCap.lon, fromCap.lat, toCap.lon, toCap.lat);
      const travelSeconds = computeTransportTravelSeconds(distKm, aiTransport, [], isLand);
      const eraMult = getAiCountryEraMultiplier(att, state.date.year);
      const attackPower = Math.max(
        1000,
        Math.round(att.militaryPower * 0.2 * eraMult * (0.85 + rng() * 0.35)),
      );
      const defenderGarrisonPower = computeProvinceGarrisonPower(def, state.date.year, true);
      const aiInit = getInitialMilitaryForCountry(att.wealthTier, att.populationM, att.gdpB);

      newExpeditions.push({
        id: `exp-aivsai-${att.id}-${def.id}-${totalDays}`,
        attackerCountryId: att.id,
        defenderCountryId: def.id,
        targetProvinceId: `cap-${def.id}`,
        targetProvinceName: toCap.name || def.capital,
        targetIso2: def.iso2,
        lon: toCap.lon,
        lat: toCap.lat,
        transportType: aiTransport,
        distanceKm: distKm,
        totalTravelSeconds: travelSeconds,
        remainingSeconds: travelSeconds,
        units: {
          infantry: Math.max(1000, Math.round(aiInit.infantry * 0.3 * eraMult)),
          artillery: Math.max(10, Math.round(aiInit.artillery * 0.35 * eraMult)),
        },
        attackPower,
        defenderGarrisonPower,
        status: 'in_transit',
      });
      newNews.push({
        id: `ai-war-start-${att.id}-${def.id}-${totalDays}`,
        dateStr,
        headline: `Chiến sự quốc tế: ${att.nameVi} điều quân tiến đánh ${def.nameVi}`,
        summary: `Lực lượng ${att.nameVi} xuất phát từ ${fromCap.name || att.capital} bằng ${TRANSPORT_DEFS[aiTransport].nameVi} (${TRANSPORT_DEFS[aiTransport].speedKmh} km/h) hướng tới ${toCap.name || def.capital} (${travelSeconds} giây, ${distKm.toLocaleString('en-US')} km).`,
        category: 'military',
        countryId: att.id,
      });
    }
  }

  // Spawn AI-to-AI trade / aid shipments (keep ~2 active on map)
  if (activeAiAid.length < 2 && (totalDays <= 2 || rng() < 0.55)) {
    const richOrMed = nonPlayer.filter(
      (c) => c.wealthTier !== 'poor' && !hasActiveBan({ activeBans: bans }, c.id, 'embargo'),
    );
    const nonEmbargo = nonPlayer.filter((c) => !hasActiveBan({ activeBans: bans }, c.id, 'embargo'));
    const senders = richOrMed.length >= 2 ? richOrMed : nonEmbargo;
    const fromC = senders.length > 0 ? senders[Math.floor(rng() * senders.length)] : undefined;
    const receivers = nonPlayer.filter(
      (c) => fromC && c.id !== fromC.id && !hasActiveBan({ activeBans: bans }, c.id, 'embargo'),
    );
    const toC = receivers.length > 0 ? receivers[Math.floor(rng() * receivers.length)] : undefined;
    if (fromC && toC) {
      const dup = activeAiAid.some(
        (s) => s.fromCountryId === fromC.id && s.toCountryId === toC.id,
      );
      if (!dup) {
        const fromCap = getCountryCapitalCoords(fromC);
        const toCap = getCountryCapitalCoords(toC);
        const isLand = isLandRouteBetween(fromC, toC, toCap.lon, toCap.lat);
        const aiTransport = getAiCountryTransport(fromC, state.date.year, isLand);
        const distKm = haversineDistanceKm(fromCap.lon, fromCap.lat, toCap.lon, toCap.lat);
        const travelSeconds = computeTransportTravelSeconds(distKm, aiTransport, [], isLand);
        const aidKind: 'money' | 'resource' = rng() < 0.5 ? 'money' : 'resource';
        const resPick: ResourceType = (['rice', 'iron', 'wood', 'coal'] as const)[
          Math.floor(rng() * 4)
        ];
        newAid.push({
          id: `aid-ai-${fromC.id}-${toC.id}-${totalDays}`,
          fromCountryId: fromC.id,
          toCountryId: toC.id,
          aidKind,
          amount: aidKind === 'money' ? 30 + Math.floor(rng() * 40) : 25 + Math.floor(rng() * 35),
          resourceType: aidKind === 'resource' ? resPick : undefined,
          transportType: aiTransport,
          distanceKm: distKm,
          totalTravelSeconds: travelSeconds,
          remainingSeconds: travelSeconds,
          status: 'in_transit',
        });
      }
    }
  }

  return { newExpeditions, newAid, newNews };
}

function maybeSpawnConflict(
  state: GameState,
  countries: Record<string, CountryRuntimeState>,
  date: SimDate,
  totalDays: number,
  rng: () => number,
): { newConflict: WorldConflict | null; newNews: NewsItem | null } {
  // Conflicts appear sporadically: ~30% chance on check cycles (every 20 days)
  if (totalDays === 0 || totalDays % 20 !== 0) {
    return { newConflict: null, newNews: null };
  }
  const activeCount = state.conflicts.filter((c) => !c.resolved).length;
  if (activeCount >= 8) return { newConflict: null, newNews: null };
  if (rng() >= 0.3) return { newConflict: null, newNews: null };

  const player = countries[state.playerCountryId];
  const allOther = Object.values(countries).filter((c) => c.id !== state.playerCountryId);
  if (!player || allOther.length < 2) return { newConflict: null, newNews: null };

  const joinedOrgs = state.organizations.filter((o) => o.joined);
  const involvePlayer = rng() < 0.45;
  const countryA = involvePlayer
    ? player
    : allOther[Math.floor(rng() * allOther.length)];

  // Pick a plausible opponent
  const candidates = allOther.filter((c) => c.id !== countryA.id);
  const countryB = candidates[Math.floor(rng() * candidates.length)];
  if (!countryB) return { newConflict: null, newNews: null };

  // Avoid duplicate active conflict between same pair
  const dup = state.conflicts.some(
    (cf) =>
      !cf.resolved &&
      ((cf.countryAId === countryA.id && cf.countryBId === countryB.id) ||
        (cf.countryAId === countryB.id && cf.countryBId === countryA.id)),
  );
  if (dup) return { newConflict: null, newNews: null };

  const distKm = haversineDistanceKm(
    countryA.centroidLon,
    countryA.centroidLat,
    countryB.centroidLon,
    countryB.centroidLat,
  );
  const aIdeo = countryA.id === player.id ? state.playerIdeology : countryA.ideology;
  const bIdeo = countryB.id === player.id ? state.playerIdeology : countryB.ideology;

  // Build eligible conflict types
  const possibleTypes: ConflictType[] = ['thought'];
  if (aIdeo !== bIdeo) possibleTypes.push('ideology');
  if (distKm < 2600) possibleTypes.push('border');

  // Organization conflict ONLY if player joined an org (when player involved) or orgs exist with non-members
  let chosenOrg: InternationalOrg | undefined;
  if (involvePlayer) {
    if (joinedOrgs.length > 0) {
      const org = joinedOrgs[Math.floor(rng() * joinedOrgs.length)];
      if (!org.memberIds.includes(countryB.id)) {
        possibleTypes.push('organization');
        chosenOrg = org;
      }
    }
  } else if (state.organizations.length > 0) {
    const org = state.organizations[Math.floor(rng() * state.organizations.length)];
    if (org.memberIds.includes(countryA.id) && !org.memberIds.includes(countryB.id)) {
      possibleTypes.push('organization');
      chosenOrg = org;
    }
  }

  const chosenType = possibleTypes[Math.floor(rng() * possibleTypes.length)];
  const severities: ConflictSeverity[] = ['low', 'medium', 'high'];
  const severity = severities[Math.floor(rng() * severities.length)];
  const dateStr = formatSimDate(date);

  const typeMeta: Record<ConflictType, { title: string; desc: string }> = {
    ideology: {
      title: `Xung đột Chủ nghĩa: ${countryA.nameVi} – ${countryB.nameVi}`,
      desc: `Bất đồng gay gắt giữa ${IDEOLOGY_DEFS[aIdeo].nameVi} và ${IDEOLOGY_DEFS[bIdeo].nameVi}.`,
    },
    thought: {
      title: `Xung đột Tư tưởng: ${countryA.nameVi} – ${countryB.nameVi}`,
      desc: `Khác biệt sâu sắc về đường lối phát triển và hệ giá trị văn hóa - chính trị.`,
    },
    border: {
      title: `Tranh chấp Biên giới: ${countryA.nameVi} – ${countryB.nameVi}`,
      desc: `Căng thẳng tại vùng giáp ranh (cách nhau ${distKm.toLocaleString('en-US')} km) đe dọa an ninh khu vực.`,
    },
    organization: {
      title: `Bất mãn Tổ chức (${chosenOrg?.acronym ?? 'QT'}): ${countryB.nameVi} phản đối ${countryA.nameVi}`,
      desc: `${countryB.nameVi} bất mãn vì không được kết nạp vào ${chosenOrg?.name ?? 'tổ chức quốc tế'} trong khi ${countryA.nameVi} là thành viên.`,
    },
  };

  const conflict: WorldConflict = {
    id: `conf-${totalDays}-${countryA.id}-${countryB.id}`,
    type: chosenType,
    countryAId: countryA.id,
    countryBId: countryB.id,
    title: typeMeta[chosenType].title,
    description: typeMeta[chosenType].desc,
    severity,
    createdDateStr: dateStr,
    orgId: chosenOrg?.id,
    resolved: false,
  };

  const newsItem: NewsItem = {
    id: `news-${conflict.id}`,
    dateStr,
    headline: conflict.title,
    summary: `${conflict.description} Có thể giải quyết bằng thỏa thuận ngoại giao hoặc chiến tranh.`,
    category: 'conflict',
    countryId: involvePlayer ? countryB.id : countryA.id,
  };

  return { newConflict: conflict, newNews: newsItem };
}

function resolveInTransitMovements(
  state: GameState,
  countries: Record<string, CountryRuntimeState>,
  military: MilitaryInventory,
  occupiedProvinces: OccupiedProvince[],
  research: ResearchProject[],
  expeditions: MilitaryExpedition[],
  aidShipments: AidShipment[],
  elapsedSeconds: number,
  dateStr: string,
  totalDays: number,
  rng: () => number,
): {
  nextCountries: Record<string, CountryRuntimeState>;
  nextMilitary: MilitaryInventory;
  nextOccupied: OccupiedProvince[];
  nextExpeditions: MilitaryExpedition[];
  nextAidShipments: AidShipment[];
  generatedNews: NewsItem[];
} {
  let nextCountries = countries;
  const nextMilitary: MilitaryInventory = { ...military };
  const nextOccupied: OccupiedProvince[] = [...occupiedProvinces];
  const generatedNews: NewsItem[] = [];
  const stepSec = Math.max(0, elapsedSeconds);
  const player = nextCountries[state.playerCountryId];

  let nextExpeditions: MilitaryExpedition[] = [];
  for (const exp of expeditions) {
    if (exp.status !== 'in_transit') {
      nextExpeditions.push(exp);
      continue;
    }
    const currRem = exp.remainingSeconds ?? (exp.remainingDays ?? 0) * (MS_PER_DAY_X1 / 1000);
    const rem = Math.max(0, Number((currRem - stepSec).toFixed(3)));
    if (rem > 0) {
      nextExpeditions.push({ ...exp, remainingSeconds: rem });
      continue;
    }

    const playerStandingPower = getPlayerMilitaryPower({
      ...state,
      military: nextMilitary,
      research,
      countries: nextCountries,
    }).totalPower;

    if (exp.attackerCountryId === state.playerCountryId) {
      const defCountry = nextCountries[exp.defenderCountryId];
      const won = exp.attackPower > exp.defenderGarrisonPower;
      const myFullPower = playerStandingPower + computeUnitsTotalPower(state, exp.units);
      const enemyFullPower = defCountry?.militaryPower ?? exp.defenderGarrisonPower * 4;
      const casualty = computeWarCasualtyProfile(myFullPower, enemyFullPower, won);

      const unitsLost: Partial<MilitaryInventory> = {};
      let totalLostCount = 0;

      for (const uid of MILITARY_UNIT_ORDER) {
        const sent = exp.units[uid] || 0;
        if (sent <= 0) continue;
        let lost = Math.round(sent * casualty.lossRate);
        if (sent >= 3) {
          lost = Math.max(1, Math.min(sent, lost));
        } else if (sent === 2 && casualty.lossRate >= 0.25 && (!won || casualty.tier !== 'low')) {
          lost = Math.max(1, lost);
        } else if (sent === 1 && ((!won && casualty.lossRate >= 0.45) || casualty.lossRate >= 0.65)) {
          lost = 1;
        }
        lost = Math.min(sent, Math.max(0, lost));
        const survived = sent - lost;
        if (survived > 0) {
          nextMilitary[uid] = (nextMilitary[uid] || 0) + survived;
        }
        if (lost > 0) {
          unitsLost[uid] = lost;
          totalLostCount += lost;
        }
      }

      const powerLost = computeUnitsTotalPower(state, unitsLost);

      if (won) {
        const alreadyOwned = nextOccupied.some((op) => op.provinceId === exp.targetProvinceId);
        if (!alreadyOwned) {
          const provIncome = defCountry?.wealthTier === 'rich' ? 6 : defCountry?.wealthTier === 'medium' ? 3.5 : 2;
          nextOccupied.push({
            provinceId: exp.targetProvinceId,
            originalCountryId: exp.defenderCountryId,
            originalIso2: exp.targetIso2,
            name: exp.targetProvinceName,
            lon: exp.lon,
            lat: exp.lat,
            wealthTier: defCountry?.wealthTier ?? 'medium',
            dailyIncomeUsd: provIncome,
            loyalty: 30,
            integrated: false,
            foodNeed: 25,
            resourceNeed: 20,
            moneyNeed: 18,
            rebellionCount: 0,
            capturedDateStr: dateStr,
          });
        }
        if (defCountry) {
          if (nextCountries === countries) nextCountries = { ...countries };
          const nextRel = Math.max(0, defCountry.relation - 30);
          const defPowerAfter = Math.max(
            1000,
            Math.round(defCountry.militaryPower - Math.min(defCountry.militaryPower * 0.35, exp.defenderGarrisonPower * 0.85)),
          );
          nextCountries[defCountry.id] = {
            ...defCountry,
            relation: nextRel,
            status: relationToStatus(nextRel),
            atWarWithPlayer: true,
            militaryPower: defPowerAfter,
          };
        }
        generatedNews.push({
          id: `win-prov-${exp.targetProvinceId}-${totalDays}-${Math.round(Math.random() * 999)}`,
          dateStr,
          headline: `Chiến thắng! Đã chiếm được tỉnh ${exp.targetProvinceName}`,
          summary: `Lực lượng (${formatMilitaryPower(exp.attackPower)}) thắng phòng thủ (${formatMilitaryPower(exp.defenderGarrisonPower)}). ${casualty.labelVi}: hao hụt ${totalLostCount.toLocaleString('vi-VN')} đơn vị (-${formatMilitaryPower(powerLost)} sức mạnh).`,
          category: 'military',
          countryId: exp.defenderCountryId,
        });
        nextExpeditions.push({
          ...exp,
          remainingSeconds: 0,
          status: 'won',
          casualtyTier: casualty.tier,
          unitsLost,
          powerLost,
        });
      } else {
        if (defCountry) {
          if (nextCountries === countries) nextCountries = { ...countries };
          const defPowerAfter = Math.max(
            1000,
            Math.round(defCountry.militaryPower - Math.min(defCountry.militaryPower * 0.2, exp.attackPower * 0.35)),
          );
          const nextRel = Math.max(0, defCountry.relation - 25);
          const treatyActive = hasActivePeaceTreaty(state, defCountry.id);
          const bannedWar = hasActiveBan(state, defCountry.id, 'war_ban');
          nextCountries[defCountry.id] = {
            ...defCountry,
            relation: nextRel,
            status: relationToStatus(nextRel),
            atWarWithPlayer: !treatyActive && !bannedWar ? true : defCountry.atWarWithPlayer,
            militaryPower: defPowerAfter,
          };
        }
        generatedNews.push({
          id: `lose-prov-${exp.targetProvinceId}-${totalDays}-${Math.round(Math.random() * 999)}`,
          dateStr,
          headline: `Tấn công ${exp.targetProvinceName} bị đẩy lùi!`,
          summary: `Quân phòng thủ của ${defCountry?.nameVi ?? 'địch'} (${formatMilitaryPower(exp.defenderGarrisonPower)}) mạnh hơn (${formatMilitaryPower(exp.attackPower)}). ${casualty.labelVi}: tổn thất ${totalLostCount.toLocaleString('vi-VN')} đơn vị (-${formatMilitaryPower(powerLost)} sức mạnh).`,
          category: 'military',
          countryId: exp.defenderCountryId,
        });
        nextExpeditions.push({
          ...exp,
          remainingSeconds: 0,
          status: 'repelled',
          casualtyTier: casualty.tier,
          unitsLost,
          powerLost,
        });
      }
    } else if (exp.defenderCountryId === state.playerCountryId) {
      const attCountry = nextCountries[exp.attackerCountryId];
      const playerDef = getPlayerMilitaryPower({ ...state, military: nextMilitary, research, countries: nextCountries }).defense;
      const won = exp.attackPower > playerDef;
      const enemyFullPower = attCountry?.militaryPower ?? exp.attackPower * 3;
      const casualty = computeWarCasualtyProfile(playerStandingPower, enemyFullPower, !won);
      const defLossScale = won ? 0.78 : 0.48;
      const unitsLost: Partial<MilitaryInventory> = {};
      let totalLostCount = 0;

      for (const uid of MILITARY_UNIT_ORDER) {
        const have = nextMilitary[uid] || 0;
        if (have <= 0) continue;
        const rate = casualty.lossRate * defLossScale;
        let lost = Math.round(have * rate);
        if (uid === 'infantry' && have - lost < 1 && have >= 1) {
          lost = Math.max(0, have - 1);
        } else if (have >= 4 && rate >= 0.08) {
          lost = Math.max(1, lost);
        }
        lost = Math.min(have, Math.max(0, lost));
        if (lost > 0) {
          nextMilitary[uid] = have - lost;
          unitsLost[uid] = lost;
          totalLostCount += lost;
        }
      }

      const powerLost = computeUnitsTotalPower(state, unitsLost);

      if (attCountry) {
        if (nextCountries === countries) nextCountries = { ...countries };
        const attLoss = won ? exp.attackPower * 0.35 : exp.attackPower * 0.75;
        nextCountries[attCountry.id] = {
          ...attCountry,
          militaryPower: Math.max(1000, Math.round(attCountry.militaryPower - Math.min(attCountry.militaryPower * 0.35, attLoss))),
        };
      }

      if (won) {
        if (nextOccupied.length > 0) {
          const targetIdx = nextOccupied.findIndex((op) => op.provinceId === exp.targetProvinceId);
          const lostProv =
            targetIdx >= 0 ? nextOccupied.splice(targetIdx, 1)[0] : nextOccupied.pop()!;
          generatedNews.push({
            id: `ai-win-lost-${totalDays}-${Math.round(Math.random() * 999)}`,
            dateStr,
            headline: `Thất thủ! ${attCountry?.nameVi ?? 'Địch'} tái chiếm ${lostProv.name}`,
            summary: `Quân địch (${formatMilitaryPower(exp.attackPower)}) vượt qua phòng tuyến (${formatMilitaryPower(playerDef)}). ${casualty.labelVi}: tổn thất ${totalLostCount.toLocaleString('vi-VN')} đơn vị (-${formatMilitaryPower(powerLost)} sức mạnh).`,
            category: 'military',
            countryId: exp.attackerCountryId,
          });
        } else {
          generatedNews.push({
            id: `ai-win-raid-${totalDays}-${Math.round(Math.random() * 999)}`,
            dateStr,
            headline: `${attCountry?.nameVi ?? 'Địch'} đột kích thành công vào ${player?.capital ?? 'Thủ đô'}!`,
            summary: `Quân phòng thủ bị áp đảo (${formatMilitaryPower(exp.attackPower)} vs ${formatMilitaryPower(playerDef)}). ${casualty.labelVi}: mất ${totalLostCount.toLocaleString('vi-VN')} đơn vị (-${formatMilitaryPower(powerLost)} sức mạnh).`,
            category: 'military',
            countryId: exp.attackerCountryId,
          });
        }
        nextExpeditions.push({
          ...exp,
          remainingSeconds: 0,
          status: 'won',
          casualtyTier: casualty.tier,
          unitsLost,
          powerLost,
        });
      } else {
        generatedNews.push({
          id: `ai-repelled-${totalDays}-${Math.round(Math.random() * 999)}`,
          dateStr,
          headline: `Đẩy lùi cuộc xâm lược của ${attCountry?.nameVi ?? 'địch'}!`,
          summary: `Phòng tuyến ${player?.nameVi ?? 'quốc gia'} (${formatMilitaryPower(playerDef)}) đã chặn đứng đợt tiến công (${formatMilitaryPower(exp.attackPower)}). ${casualty.labelVi}: hao hụt ${totalLostCount.toLocaleString('vi-VN')} đơn vị (-${formatMilitaryPower(powerLost)} sức mạnh).`,
          category: 'military',
          countryId: exp.attackerCountryId,
        });
        nextExpeditions.push({
          ...exp,
          remainingSeconds: 0,
          status: 'repelled',
          casualtyTier: casualty.tier,
          unitsLost,
          powerLost,
        });
      }
    } else {
      const attCountry = nextCountries[exp.attackerCountryId];
      const defCountry = nextCountries[exp.defenderCountryId];
      const attRoll = exp.attackPower * (0.85 + rng() * 0.35);
      const defRoll = Math.max(1000, exp.defenderGarrisonPower) * (0.85 + rng() * 0.35);
      const won = attRoll > defRoll;

      if (attCountry || defCountry) {
        if (nextCountries === countries) nextCountries = { ...countries };
      }
      if (attCountry) {
        const lossFrac = won ? 0.08 : 0.18;
        nextCountries[attCountry.id] = {
          ...attCountry,
          militaryPower: Math.max(1000, Math.round(attCountry.militaryPower * (1 - lossFrac))),
        };
      }
      if (defCountry) {
        const lossFrac = won ? 0.18 : 0.08;
        nextCountries[defCountry.id] = {
          ...defCountry,
          militaryPower: Math.max(1000, Math.round(defCountry.militaryPower * (1 - lossFrac))),
        };
      }
      generatedNews.push({
        id: `aivsai-res-${exp.id}-${totalDays}`,
        dateStr,
        headline: won
          ? `${attCountry?.nameVi ?? 'Quân tấn công'} thắng trận tại ${exp.targetProvinceName} (${defCountry?.nameVi ?? ''})`
          : `${defCountry?.nameVi ?? 'Quân phòng thủ'} đẩy lùi đợt tấn công của ${attCountry?.nameVi ?? ''}`,
        summary: `Giao tranh giữa ${attCountry?.nameVi ?? 'đối phương'} (${formatMilitaryPower(exp.attackPower)}) và ${defCountry?.nameVi ?? 'đối phương'} (${formatMilitaryPower(exp.defenderGarrisonPower)}) đã kết thúc.`,
        category: 'military',
        countryId: won ? exp.attackerCountryId : exp.defenderCountryId,
      });
      nextExpeditions.push({
        ...exp,
        remainingSeconds: 0,
        status: won ? 'won' : 'repelled',
      });
    }
  }

  const inTransit = nextExpeditions.filter((e) => e.status === 'in_transit');
  const recentDone = nextExpeditions.filter((e) => e.status !== 'in_transit').slice(-8);
  nextExpeditions = [...inTransit, ...recentDone];

  const rawAidShipments: AidShipment[] = [];
  for (const sh of aidShipments) {
    if (sh.status !== 'in_transit') {
      rawAidShipments.push(sh);
      continue;
    }
    const currRem = sh.remainingSeconds ?? (sh.remainingDays ?? 0) * (MS_PER_DAY_X1 / 1000);
    const rem = Math.max(0, Number((currRem - stepSec).toFixed(3)));
    if (rem > 0) {
      rawAidShipments.push({ ...sh, remainingSeconds: rem });
    } else {
      if (
        sh.aidKind === 'arms_purchase' &&
        sh.toCountryId === state.playerCountryId &&
        sh.militaryUnitType &&
        sh.amount > 0
      ) {
        const uid = sh.militaryUnitType;
        nextMilitary[uid] = (nextMilitary[uid] || 0) + sh.amount;
        const fromC = nextCountries[sh.fromCountryId];
        generatedNews.push({
          id: `arms-deliv-${sh.id}-${totalDays}`,
          dateStr,
          headline: `Nhận lô vũ khí nhập khẩu: +${sh.amount} ${MILITARY_UNIT_DEFS[uid]?.nameVi ?? uid}`,
          summary: `Đoàn vận tải ${TRANSPORT_DEFS[sh.transportType].nameVi} từ ${fromC?.nameVi ?? 'nước ngoài'} đã bàn giao đầy đủ vào kho quân sự.`,
          category: 'military',
          countryId: sh.fromCountryId,
        });
      }
      rawAidShipments.push({ ...sh, remainingSeconds: 0, status: 'delivered' });
    }
  }
  const activeAid = rawAidShipments.filter((s) => s.status === 'in_transit');
  const recentDeliveredAid = rawAidShipments.filter((s) => s.status === 'delivered').slice(-5);

  return {
    nextCountries,
    nextMilitary,
    nextOccupied,
    nextExpeditions,
    nextAidShipments: [...activeAid, ...recentDeliveredAid],
    generatedNews,
  };
}

export function stepMovementsTick(
  state: GameState,
  elapsedSeconds = 1,
  rng: () => number = Math.random,
): GameState {
  if (state.speed === 0 || elapsedSeconds <= 0) return state;
  const hasInTransitExp = (state.expeditions || []).some((e) => e.status === 'in_transit');
  const hasInTransitAid = (state.aidShipments || []).some((a) => a.status === 'in_transit');
  if (!hasInTransitExp && !hasInTransitAid) return state;

  const dateStr = formatSimDate(state.date);
  const res = resolveInTransitMovements(
    state,
    state.countries,
    state.military,
    state.occupiedProvinces || [],
    state.research,
    state.expeditions || [],
    state.aidShipments || [],
    elapsedSeconds,
    dateStr,
    state.totalDays,
    rng,
  );

  let nextCountries = res.nextCountries;
  const player = nextCountries[state.playerCountryId];
  if (player) {
    const syncedPlayerPower = getPlayerMilitaryPower({
      ...state,
      military: res.nextMilitary,
      countries: nextCountries,
    }).totalPower;
    nextCountries = {
      ...nextCountries,
      [player.id]: {
        ...nextCountries[player.id],
        militaryPower: syncedPlayerPower,
      },
    };
  }

  const allNews =
    res.generatedNews.length > 0 ? [...res.generatedNews, ...state.news].slice(0, 60) : state.news;

  return {
    ...state,
    countries: nextCountries,
    military: res.nextMilitary,
    occupiedProvinces: res.nextOccupied,
    expeditions: res.nextExpeditions,
    aidShipments: res.nextAidShipments,
    news: allNews,
    unreadNewsCount: state.unreadNewsCount + res.generatedNews.length,
  };
}

export function stepSimulationDay(
  state: GameState,
  rng: () => number = Math.random,
  options?: { advanceMovementSeconds?: number },
): GameState {
  if (state.speed === 0) return state;

  const nextTotalDays = state.totalDays + 1;
  const nextDate = advanceSimDate(state.date, 1);
  const dateStr = formatSimDate(nextDate);
  const player = state.countries[state.playerCountryId];
  if (!player) return { ...state, date: nextDate, totalDays: nextTotalDays };

  const completedResearch = state.research.filter((r) => r.completed);
  const tradePactCount = Object.values(state.countries).filter((c) => c.hasTradePact).length;
  const joinedOrgs = state.organizations.filter((o) => o.joined);

  const preRates = calculateEconomicRates(
    state.taxes,
    state.publicSpending,
    completedResearch,
    tradePactCount,
    joinedOrgs.length,
    state.approval,
    state.playerIdeology,
    state.gameMode,
  );

  const approvalDiff = preRates.approvalTarget - state.approval;
  let nextApproval =
    Math.abs(approvalDiff) < 0.5
      ? preRates.approvalTarget
      : Number((state.approval + approvalDiff * 0.16).toFixed(1));

  const postRates = calculateEconomicRates(
    state.taxes,
    state.publicSpending,
    completedResearch,
    tradePactCount,
    joinedOrgs.length,
    nextApproval,
    state.playerIdeology,
    state.gameMode,
  );

  const demographics = calculateDemographicsAndTolerance(
    state.taxes,
    state.publicSpending,
    nextApproval,
    player.populationM,
    state.gameMode,
  );

  const generatedNews: NewsItem[] = [];
  if (postRates.protestActive && !state.protestActive) {
    generatedNews.push({
      id: `protest-start-${nextTotalDays}`,
      dateStr,
      headline: `Biểu tình bùng phát tại ${player.nameVi} do bất mãn thuế khóa!`,
      summary: `Mức độ hài lòng dân xuống ${Math.round(nextApproval)}% (≤ 20%). Kinh tế suy giảm và thu nhập hàng ngày sụt mạnh.`,
      category: 'protest',
      countryId: player.id,
    });
  } else if (!postRates.protestActive && state.protestActive) {
    generatedNews.push({
      id: `protest-end-${nextTotalDays}`,
      dateStr,
      headline: `Biểu tình tại ${player.nameVi} đã lắng dịu`,
      summary: `Mức độ hài lòng dân phục hồi lên ${Math.round(nextApproval)}%. Hoạt động sản xuất và thu nhập dần ổn định.`,
      category: 'economy',
      countryId: player.id,
    });
  }

  const dailyNetUsd = getDailyNetIncomeUsd({
    ...state,
    approval: nextApproval,
    protestActive: postRates.protestActive,
  });
  let nextTreasury = Math.max(0, Number((state.treasury + dailyNetUsd).toFixed(2)));

  let nextCountries = state.countries;
  let nextDiplomaticPoints = state.diplomaticPoints;
  let nextOrganizations = state.organizations;
  let nextMilitary: MilitaryInventory = { ...state.military };
  let nextFleet: TransportFleet = { ...state.fleet };
  let nextOccupied: OccupiedProvince[] = [...(state.occupiedProvinces || [])];
  let nextFactories: FactoryCounts = { ...state.factories };
  let nextHydroDams = state.hydroDams;
  let nextThermalPlants = state.thermalPlants;
  const nextInfrastructure: InfrastructureCounts = {
    ...getInitialInfrastructure(),
    ...(state.infrastructure || {}),
  };
  const nextIndustrialFactories: IndustrialFactoryCounts = {
    ...getInitialIndustrialFactories(),
    ...(state.industrialFactories || {}),
  };
  const nextIndustrialStock: IndustrialStock = {
    ...getInitialIndustrialStock(),
    ...(state.industrialStock || {}),
  };
  const nextConstructionQueue: ConstructionJob[] = [];

  // Advance facility construction queue (unlimited queue supported)
  for (const job of state.constructionQueue || []) {
    const rem = job.remainingDays - 1;
    if (rem > 0) {
      nextConstructionQueue.push({ ...job, remainingDays: rem });
    } else {
      if (job.target === 'hydro') {
        nextHydroDams += 1;
      } else if (job.target === 'thermal') {
        nextThermalPlants += 1;
      } else if (job.target in INFRASTRUCTURE_DEFS) {
        const infraId = job.target as InfrastructureId;
        nextInfrastructure[infraId] = (nextInfrastructure[infraId] || 0) + 1;
      } else if (job.target in INDUSTRIAL_FACTORY_DEFS) {
        const indId = job.target as IndustrialFactoryId;
        nextIndustrialFactories[indId] = (nextIndustrialFactories[indId] || 0) + 1;
      } else {
        const rKey = job.target as ResourceType;
        nextFactories[rKey] = (nextFactories[rKey] || 0) + 1;
      }
      generatedNews.push({
        id: `build-done-${job.id}-${nextTotalDays}`,
        dateStr,
        headline: `Hoàn tất xây dựng ${job.nameVi}!`,
        summary: `Công trình ${job.nameVi} tại ${player.nameVi} đã chính thức đi vào hoạt động.`,
        category: 'economy',
        countryId: player.id,
      });
    }
  }

  // Advance resource & industrial factory production
  const power = getPowerStats(
    nextFactories,
    nextHydroDams,
    nextThermalPlants,
    nextInfrastructure,
    nextIndustrialFactories,
  );
  const protestProdMult = postRates.protestActive ? 0.5 : 1;
  const nextMaxResources = 2500 + completedResearch.length * 500;
  const nextInventory: ResourceInventory = { ...state.resourceInventory };

  const playerProdBanned = hasActiveBan(state, player.id, 'production_ban');
  const playerResBanned = hasActiveBan(state, player.id, 'research_ban');

  for (const type of RESOURCE_TYPES) {
    const count = nextFactories[type] || 0;
    if (count <= 0) continue;
    const gain = Math.max(
      1,
      Math.round(count * RESOURCE_DEFS[type].dailyOutput * power.efficiency * protestProdMult),
    );
    nextInventory[type] = (nextInventory[type] || 0) + gain;
  }
  for (const indId of INDUSTRIAL_FACTORY_ORDER) {
    if (playerProdBanned && WEAPONS_BAN_FACILITIES.has(indId)) continue;
    const count = nextIndustrialFactories[indId] || 0;
    if (count <= 0) continue;
    const gain = Math.max(
      1,
      Math.round(count * INDUSTRIAL_FACTORY_DEFS[indId].dailyOutput * power.efficiency * protestProdMult),
    );
    nextIndustrialStock[indId] = (nextIndustrialStock[indId] || 0) + gain;
  }

  // Daily thermal plant coal consumption (20 coal per plant/day)
  const thermalCoalNeed =
    nextThermalPlants * (POWER_PLANT_DEFS.thermal.dailyCoalConsumption ?? 20);
  if (thermalCoalNeed > 0) {
    nextInventory.coal = Number(
      Math.max(0, (nextInventory.coal || 0) - thermalCoalNeed).toFixed(4),
    );
  }

  // Daily population consumption of food (crops) & rice: 0.00002 per 1M population each
  const dailyFoodAndRiceConsume = Number((player.populationM * 0.00002).toFixed(6));
  if (dailyFoodAndRiceConsume > 0) {
    nextInventory.rice = Number(
      Math.max(0, (nextInventory.rice || 0) - dailyFoodAndRiceConsume).toFixed(5),
    );
    nextInventory.crops = Number(
      Math.max(0, (nextInventory.crops || 0) - dailyFoodAndRiceConsume).toFixed(5),
    );
  }

  let totalStock = sumInventory(nextInventory);

  // Advance 5-month (150-day) troop training queue
  const playerMilBanned = hasActiveBan(state, player.id, 'military_ban');
  const nextTrainingQueue: TrainingJob[] = [];
  for (const tJob of state.trainingQueue || []) {
    if (playerMilBanned) {
      nextTrainingQueue.push(tJob);
      continue;
    }
    const rem = tJob.remainingDays - 1;
    if (rem > 0) {
      nextTrainingQueue.push({ ...tJob, remainingDays: rem });
    } else {
      nextMilitary = {
        ...nextMilitary,
        infantry: (nextMilitary.infantry || 0) + tJob.quantity,
      };
      generatedNews.push({
        id: `train-done-${tJob.id}-${nextTotalDays}`,
        dateStr,
        headline: `Hoàn tất huấn luyện +${tJob.quantity.toLocaleString('vi-VN')} ${tJob.nameVi}!`,
        summary: `Đợt tuyển quân của ${player.nameVi} đã mãn khóa sau ${tJob.totalDays} ngày (5 tháng) và chính thức gia nhập quân đội.`,
        category: 'military',
        countryId: player.id,
      });
    }
  }

  // Advance timed production queue (supports stacked per-unit rollout & pauses weapons on production_ban)
  const nextProductionQueue: ProductionJob[] = [];
  for (const pJob of state.productionQueue || []) {
    if (playerProdBanned && WEAPONS_BAN_PRODUCTION_ITEMS.has(pJob.itemId)) {
      nextProductionQueue.push(pJob);
      continue;
    }
    const rem = pJob.remainingDays - 1;
    if (pJob.unitDays && pJob.unitDays > 0) {
      const elapsedDays = Math.max(0, pJob.totalDays - Math.max(0, rem));
      const alreadyDelivered = pJob.deliveredQuantity || 0;
      const shouldDelivered =
        rem <= 0
          ? pJob.quantity
          : Math.min(pJob.quantity, Math.floor(elapsedDays / pJob.unitDays));
      const delta = Math.max(0, shouldDelivered - alreadyDelivered);
      if (delta > 0) {
        if (pJob.itemId === 'fighter_jet') {
          nextMilitary = {
            ...nextMilitary,
            fighter_jet: (nextMilitary.fighter_jet || 0) + delta,
          };
        } else if (pJob.itemId === 'apc') {
          nextMilitary = { ...nextMilitary, apc: (nextMilitary.apc || 0) + delta };
          nextFleet = { ...nextFleet, apc: (nextFleet.apc || 0) + delta };
        } else if (pJob.itemId === 'tank') {
          nextMilitary = { ...nextMilitary, tank: (nextMilitary.tank || 0) + delta };
        } else if (pJob.itemId === 'artillery') {
          nextMilitary = { ...nextMilitary, artillery: (nextMilitary.artillery || 0) + delta };
        } else if (pJob.itemId === 'spg') {
          nextMilitary = { ...nextMilitary, spg: (nextMilitary.spg || 0) + delta };
        } else if (pJob.itemId === 'air_defense') {
          nextMilitary = {
            ...nextMilitary,
            air_defense: (nextMilitary.air_defense || 0) + delta,
          };
        }
      }
      if (rem > 0) {
        nextProductionQueue.push({
          ...pJob,
          remainingDays: rem,
          deliveredQuantity: shouldDelivered,
        });
      } else {
        generatedNews.push({
          id: `prod-done-${pJob.id}-${nextTotalDays}`,
          dateStr,
          headline: `Hoàn tất dây chuyền ${pJob.quantity} ${pJob.nameVi} vào biên chế!`,
          summary: `Toàn bộ đơn hàng ${pJob.quantity} ${pJob.nameVi} (${pJob.unitDays} ngày/đơn vị · tổng ${pJob.totalDays} ngày) của ${player.nameVi} đã xuất xưởng.`,
          category: 'military',
          countryId: player.id,
        });
      }
      continue;
    }

    if (rem > 0) {
      nextProductionQueue.push({ ...pJob, remainingDays: rem });
    } else {
      if (pJob.itemId === 'ship') {
        nextFleet = { ...nextFleet, ship: (nextFleet.ship || 0) + pJob.quantity };
      } else if (pJob.itemId === 'plane') {
        nextFleet = { ...nextFleet, plane: (nextFleet.plane || 0) + pJob.quantity };
      } else if (pJob.itemId === 'fighter_jet') {
        nextMilitary = {
          ...nextMilitary,
          fighter_jet: (nextMilitary.fighter_jet || 0) + pJob.quantity,
        };
      } else if (pJob.itemId === 'missile') {
        nextMilitary = {
          ...nextMilitary,
          missile: (nextMilitary.missile || 0) + pJob.quantity,
        };
      } else if (pJob.itemId === 'apc') {
        nextMilitary = { ...nextMilitary, apc: (nextMilitary.apc || 0) + pJob.quantity };
        nextFleet = { ...nextFleet, apc: (nextFleet.apc || 0) + pJob.quantity };
      } else if (pJob.itemId === 'tank') {
        nextMilitary = { ...nextMilitary, tank: (nextMilitary.tank || 0) + pJob.quantity };
      } else if (pJob.itemId === 'car') {
        nextIndustrialStock.car = (nextIndustrialStock.car || 0) + pJob.quantity;
      } else if (pJob.itemId === 'spacecraft') {
        nextIndustrialStock.spacecraft = (nextIndustrialStock.spacecraft || 0) + pJob.quantity;
      }
      generatedNews.push({
        id: `prod-done-${pJob.id}-${nextTotalDays}`,
        dateStr,
        headline: `Xuất xưởng +${pJob.quantity} ${pJob.nameVi} đưa vào thị trường & biên chế!`,
        summary: `Dây chuyền ${pJob.nameVi} của ${player.nameVi} đã hoàn tất sau ${pJob.totalDays} ngày chế tạo.`,
        category: 'economy',
        countryId: player.id,
      });
    }
  }

  // Advance research (paused if research_ban is active)
  let nextResearch = state.research;
  let nextActiveResearchId = state.activeResearchId;
  let nextResearchQueue = [...(state.researchQueue || [])];

  if (state.activeResearchId && !playerResBanned) {
    const speedBonus = state.playerIdeology === 'technocracy' ? 1.25 : 1;
    let finishedActive = false;
    nextResearch = state.research.map((proj) => {
      if (proj.id !== state.activeResearchId || proj.level >= proj.maxLevel) return proj;
      const nextDays = proj.progressDays + speedBonus;
      const leveledUp = nextDays >= proj.durationDays;
      if (leveledUp) {
        const nextLevel = proj.level + 1;
        finishedActive = true;
        generatedNews.push({
          id: `res-${proj.id}-${nextLevel}-${nextTotalDays}`,
          dateStr,
          headline: `Hoàn tất nghiên cứu "${proj.name}" (Cấp ${nextLevel}/${proj.maxLevel})`,
          summary: `${player.nameVi} đạt bước tiến công nghệ mới (${proj.bonusLabel}).`,
          category: 'research',
          countryId: player.id,
        });
        return {
          ...proj,
          progressDays: 0,
          level: nextLevel,
          completed: true,
        };
      }
      return {
        ...proj,
        progressDays: nextDays,
      };
    });
    if (finishedActive) {
      if (nextResearchQueue.length > 0) {
        nextActiveResearchId = nextResearchQueue[0];
        nextResearchQueue = nextResearchQueue.slice(1);
      } else {
        nextActiveResearchId = null;
      }
    }
  } else if (!state.activeResearchId && nextResearchQueue.length > 0 && !playerResBanned) {
    nextActiveResearchId = nextResearchQueue[0];
    nextResearchQueue = nextResearchQueue.slice(1);
  }

  // Grow player population from dailyBirths & sync factories/power to player runtime country
  const nextPlayerPopM = Number((player.populationM + demographics.dailyBirths / 1_000_000).toFixed(5));
  nextCountries = {
    ...nextCountries,
    [player.id]: {
      ...nextCountries[player.id],
      populationM: nextPlayerPopM,
      factories: nextFactories,
      hydroDams: nextHydroDams,
      thermalPlants: nextThermalPlants,
      gdpB: postRates.protestActive
        ? Math.max(0.1, Number((nextCountries[player.id].gdpB * 0.998).toFixed(2)))
        : nextCountries[player.id].gdpB,
      growthRate: postRates.protestActive ? postRates.gdpGrowthRate : nextCountries[player.id].growthRate,
    },
  };

  // Every 70 days: all non-player country relations decay by 1
  if (nextTotalDays > 0 && nextTotalDays % RELATION_DECAY_DAYS === 0) {
    if (nextCountries === state.countries) nextCountries = { ...state.countries };
    for (const [id, c] of Object.entries(nextCountries)) {
      if (id === player.id) continue;
      const decayed = Math.max(0, c.relation - 1);
      nextCountries[id] = {
        ...c,
        relation: decayed,
        status: relationToStatus(decayed),
      };
    }
    generatedNews.push({
      id: `decay-${nextTotalDays}`,
      dateStr,
      headline: `Chu kỳ 70 ngày: Quan hệ quốc tế suy giảm nhẹ (-1)`,
      summary: 'Thiếu tiếp xúc ngoại giao định kỳ khiến thiện cảm giữa các quốc gia giảm 1 điểm.',
      category: 'diplomacy',
    });
  }

  // Advance active military expeditions & aid shipments (using seconds, default 7s/day in headless mode)
  const advanceMovementSec = options?.advanceMovementSeconds ?? MS_PER_DAY_X1 / 1000;
  const moveRes = resolveInTransitMovements(
    state,
    nextCountries,
    nextMilitary,
    nextOccupied,
    nextResearch,
    state.expeditions || [],
    state.aidShipments || [],
    advanceMovementSec,
    dateStr,
    nextTotalDays,
    rng,
  );
  nextCountries = moveRes.nextCountries;
  nextMilitary = moveRes.nextMilitary;
  nextOccupied = moveRes.nextOccupied;
  let nextExpeditions = moveRes.nextExpeditions;
  let prunedAid = moveRes.nextAidShipments;
  if (moveRes.generatedNews.length > 0) {
    generatedNews.push(...moveRes.generatedNews);
  }

  // Occupied province loyalty drift & 0% rebellion check
  if (nextOccupied.length > 0 && nextTotalDays % 5 === 0) {
    nextOccupied = nextOccupied.map((op) => {
      if (op.integrated) return op;
      const unmetSum = op.foodNeed + op.resourceNeed + op.moneyNeed;
      const drift = unmetSum > 20 ? -5 : unmetSum > 0 ? -2 : 2;
      let nextLoyalty = Math.max(0, Math.min(100, op.loyalty + drift));
      let integrated = false;
      let rebellionCount = op.rebellionCount;

      if (nextLoyalty === 0) {
        rebellionCount += 1;
        // Heavy troop casualties on rebellion!
        nextMilitary = {
          ...nextMilitary,
          infantry: Math.max(1, Math.floor(nextMilitary.infantry * 0.72)),
          artillery: Math.max(0, Math.floor(nextMilitary.artillery * 0.85)),
          tank: Math.max(0, Math.floor((nextMilitary.tank || 0) * 0.88)),
        };
        nextLoyalty = 15; // Restored minimally after costly suppression
        generatedNews.push({
          id: `rebel-${op.provinceId}-${nextTotalDays}`,
          dateStr,
          headline: `BẠO LOẠN tại vùng chiếm đóng ${op.name}!`,
          summary: `Lòng dân xuống 0% gây nổi dậy dữ dội! Quân đội bị thương nặng (-28% bộ binh). Hãy cấp lương thực, tài nguyên và tiền để đưa lòng dân lên 100%.`,
          category: 'protest',
        });
      } else if (nextLoyalty >= 100) {
        nextLoyalty = 100;
        integrated = true;
        generatedNews.push({
          id: `integ-${op.provinceId}-${nextTotalDays}`,
          dateStr,
          headline: `${op.name} chính thức quy thuận 100%!`,
          summary: `Người dân ${op.name} hoàn toàn ủng hộ ${player.nameVi}. Vùng đất này sẽ không bao giờ xảy ra bạo loạn nữa.`,
          category: 'global',
        });
      }

      return {
        ...op,
        loyalty: nextLoyalty,
        integrated,
        rebellionCount,
        foodNeed: integrated ? 0 : Math.min(40, op.foodNeed + 2),
        resourceNeed: integrated ? 0 : Math.min(35, op.resourceNeed + 1),
        moneyNeed: integrated ? 0 : Math.min(30, op.moneyNeed + 1),
      };
    });
  }

  // Spawn scheduled International Organizations over time
  for (const tpl of SCHEDULED_ORGANIZATIONS) {
    const alreadyExists = nextOrganizations.some((o) => o.id === tpl.id);
    if (!alreadyExists && nextTotalDays >= tpl.triggerDay) {
      const members = tpl.candidateMembers.filter(
        (id) => id !== player.id && Boolean(nextCountries[id]),
      );
      if (members.length < 3) {
        const extras = Object.keys(nextCountries).filter(
          (id) => id !== player.id && !members.includes(id),
        );
        while (members.length < 4 && extras.length > 0) {
          members.push(extras.shift()!);
        }
      }

      const newOrg: InternationalOrg = {
        id: tpl.id,
        acronym: tpl.acronym,
        name: tpl.name,
        focus: tpl.focus,
        foundedDateStr: dateStr,
        foundedDay: nextTotalDays,
        memberIds: members,
        joined: false,
        influence: 35,
        membershipCostUsd: tpl.membershipCostUsd,
        benefitLabel: tpl.benefitLabel,
        lastElection: null,
      };
      nextOrganizations = [...nextOrganizations, newOrg];
      generatedNews.push({
        id: `org-founded-${tpl.id}`,
        dateStr,
        headline: `Thành lập ${tpl.name} (${tpl.acronym})`,
        summary: `${members.length} quốc gia sáng lập tổ chức mới. ${player.nameVi} có thể nộp đơn xin gia nhập để bỏ phiếu kết nạp.`,
        category: 'organization',
      });
    }
  }

  // Tick down active bans & expire completed ones
  let nextActiveBans: ActiveCountryBan[] = [];
  const expiredBanCountryIds = new Set<string>();
  for (const ban of state.activeBans || []) {
    const rem = ban.remainingDays - 1;
    if (rem > 0) {
      nextActiveBans.push({ ...ban, remainingDays: rem });
    } else {
      expiredBanCountryIds.add(ban.targetCountryId);
      const tc = nextCountries[ban.targetCountryId];
      generatedNews.push({
        id: `ban-exp-${ban.id}-${nextTotalDays}`,
        dateStr,
        headline: `Hết hiệu lực ${COUNCIL_BAN_DEFS[ban.banType].nameVi} đối với ${tc?.nameVi ?? 'quốc gia'}`,
        summary: `Thời hạn trừng phạt ${formatCouncilDuration(ban.totalDays ?? COUNCIL_BAN_DEFS[ban.banType].durationDays)} của Hội đồng Quốc tế đã kết thúc.`,
        category: 'diplomacy',
        countryId: ban.targetCountryId,
      });
    }
  }
  for (const cid of expiredBanCountryIds) {
    const stillSanctioned = nextActiveBans.some(
      (b) => b.targetCountryId === cid && (b.banType === 'embargo' || b.banType === 'economic_ban'),
    );
    if (!stillSanctioned && nextCountries[cid] && nextCountries[cid].sanctioned) {
      if (nextCountries === state.countries) nextCountries = { ...nextCountries };
      nextCountries[cid] = { ...nextCountries[cid], sanctioned: false };
    }
  }

  // Tick down Non-Permanent invasion authorizations
  const nextAuthorizedInvasions: AuthorizedInvasion[] = [];
  for (const auth of state.authorizedInvasions || []) {
    const rem = auth.remainingDays - 1;
    if (rem > 0) {
      nextAuthorizedInvasions.push({ ...auth, remainingDays: rem });
    } else {
      const tc = nextCountries[auth.targetCountryId];
      generatedNews.push({
        id: `auth-exp-${auth.id}-${nextTotalDays}`,
        dateStr,
        headline: `Hết hạn ủy quyền xâm chiếm đối với ${tc?.nameVi ?? auth.targetCountryId}`,
        summary: `Giấy phép hành động quân sự do Hội đồng Không thường trực cấp đã hết hiệu lực.`,
        category: 'diplomacy',
        countryId: auth.targetCountryId,
      });
    }
  }

  // Tick down active Peace Treaties & ceasefires
  const nextPeaceTreaties: PeaceTreaty[] = [];
  for (const pt of state.peaceTreaties || []) {
    const rem = pt.remainingDays - 1;
    if (rem > 0) {
      nextPeaceTreaties.push({ ...pt, remainingDays: rem });
    } else {
      generatedNews.push({
        id: `peace-exp-${pt.id}-${nextTotalDays}`,
        dateStr,
        headline: `Hết hạn Hiệp ước Hòa bình với ${pt.targetNameVi}`,
        summary: `Thỏa thuận ngưng bắn ${pt.durationLabel} giữa ${player.nameVi} và ${pt.targetNameVi} đã đáo hạn.`,
        category: 'diplomacy',
        countryId: pt.countryId,
      });
    }
  }

  // Relation 0 -> 70% AI invasion check
  const zeroCheck = maybeTriggerZeroRelationInvasion(
    nextCountries,
    player,
    nextExpeditions,
    nextDate,
    nextTotalDays,
    rng,
    nextActiveBans,
    nextPeaceTreaties,
  );
  nextCountries = zeroCheck.nextCountries;
  if (zeroCheck.newExpeditions.length > 0) {
    nextExpeditions = [...nextExpeditions, ...zeroCheck.newExpeditions];
  }
  if (zeroCheck.newNews.length > 0) {
    generatedNews.push(...zeroCheck.newNews);
  }

  // Multi-wave counter-invasions from nations currently at war with the player
  const counterCheck = maybeSpawnWarCounterInvasions(
    nextCountries,
    player,
    nextOccupied,
    nextExpeditions,
    nextDate,
    nextTotalDays,
    rng,
    nextActiveBans,
    nextPeaceTreaties,
  );
  nextCountries = counterCheck.nextCountries;
  if (counterCheck.newExpeditions.length > 0) {
    nextExpeditions = [...nextExpeditions, ...counterCheck.newExpeditions];
  }
  if (counterCheck.newNews.length > 0) {
    generatedNews.push(...counterCheck.newNews);
  }

  // Periodic ~30% world conflict check
  let nextConflicts = state.conflicts || [];
  const conflictCheck = maybeSpawnConflict(state, nextCountries, nextDate, nextTotalDays, rng);
  if (conflictCheck.newConflict) {
    nextConflicts = [conflictCheck.newConflict, ...nextConflicts].slice(0, 24);
  }
  if (conflictCheck.newNews) {
    generatedNews.push(conflictCheck.newNews);
  }

  // Monthly economic & diplomatic updates on day 1 of each month
  if (nextDate.day === 1) {
    const effectivePlayerGrowth = hasActiveBan({ activeBans: nextActiveBans }, player.id, 'economic_ban')
      ? Math.min(-1.2, postRates.gdpGrowthRate - 3)
      : postRates.gdpGrowthRate;
    const monthlyGrowthFactor = 1 + effectivePlayerGrowth / 100 / 12;
    const researchDipBonus = completedResearch.reduce((s, r) => s + r.diplomacyBonus, 0);
    const ideoDip = IDEOLOGY_DEFS[state.playerIdeology]?.diplomacyBonus ?? 0;
    nextDiplomaticPoints = Math.min(180, state.diplomaticPoints + 8 + Math.max(0, ideoDip) + Math.round(researchDipBonus * 0.4));

    if (nextCountries === state.countries) {
      nextCountries = { ...state.countries };
    }
    for (const [id, c] of Object.entries(nextCountries)) {
      const cGrowth =
        id === player.id
          ? effectivePlayerGrowth
          : hasActiveBan({ activeBans: nextActiveBans }, id, 'economic_ban')
            ? Math.min(-1.2, c.growthRate - 3)
            : c.growthRate;
      const factor = id === player.id ? monthlyGrowthFactor : 1 + cGrowth / 100 / 12;
      nextCountries[id] = {
        ...c,
        gdpB: Math.max(0.1, Number((c.gdpB * factor).toFixed(1))),
      };
    }

    const notables = ['840', '156', '392', '276', '250', '826', '356', '410', '702', '036'];
    const pickId = notables[(nextDate.month + nextDate.year) % notables.length];
    const picked = nextCountries[pickId];
    if (picked) {
      generatedNews.push({
        id: `m-${nextDate.year}-${nextDate.month}`,
        dateStr,
        headline: `${picked.nameVi} đẩy mạnh giao thương tại ${picked.capital}`,
        summary: `Tốc độ tăng trưởng kinh tế đạt ${picked.growthRate}% trong tháng ${nextDate.month}/${nextDate.year}.`,
        category: 'global',
        countryId: picked.id,
      });
    }
  }

  // Aid shipments already advanced via resolveInTransitMovements above

  // Ambient trade/aid convoys continuously; sporadic AI-vs-AI wars only periodically after day 18
  if (Object.keys(nextCountries).length >= 20) {
    const allowAmbientWars = nextTotalDays >= 18 && nextTotalDays % 14 === 0;
    const aiWorld = spawnAiWorldMovements(
      { playerCountryId: state.playerCountryId, conflicts: nextConflicts, date: nextDate, activeBans: nextActiveBans },
      nextCountries,
      nextExpeditions,
      prunedAid,
      nextTotalDays,
      rng,
      allowAmbientWars,
    );
    if (aiWorld.newExpeditions.length > 0) {
      nextExpeditions = [...nextExpeditions, ...aiWorld.newExpeditions];
    }
    if (aiWorld.newAid.length > 0) {
      prunedAid = [...prunedAid, ...aiWorld.newAid];
    }
    if (aiWorld.newNews.length > 0) {
      generatedNews.push(...aiWorld.newNews);
    }
  }

  // Probabilistic Natural Disasters (Typhoon, Flood, Earthquake, Drought)
  const disasterRes = maybeTriggerNaturalDisaster(
    {
      playerCountryId: state.playerCountryId,
      date: nextDate,
      totalDays: nextTotalDays,
      treasury: nextTreasury,
      approval: nextApproval,
    },
    nextCountries,
    nextInventory,
    rng,
  );
  nextCountries = disasterRes.nextCountries;
  nextTreasury = disasterRes.nextTreasury;
  nextApproval = disasterRes.nextApproval;
  totalStock = sumInventory(nextInventory);
  if (disasterRes.newsItem) {
    generatedNews.push(disasterRes.newsItem);
  }

  // Autonomous World AI: domestic development, diplomatic requests, & AI-initiated Security Council votes
  const autoAi = stepAutonomousAiWorld(
    {
      ...state,
      date: nextDate,
      totalDays: nextTotalDays,
      countries: nextCountries,
      bilateralRelations: state.bilateralRelations || {},
      activeBans: nextActiveBans,
      authorizedInvasions: nextAuthorizedInvasions,
      occupiedProvinces: nextOccupied,
      expeditions: nextExpeditions,
      conflicts: nextConflicts,
    },
    nextCountries,
    nextActiveBans,
    nextAuthorizedInvasions,
    state.councilProposals || [],
    state.aiRequests || [],
    state.securityResolutions || [],
    nextTotalDays,
    nextDate,
    rng,
  );
  nextCountries = autoAi.nextCountries;
  nextActiveBans = autoAi.nextActiveBans;
  const finalAuthorizedInvasions = autoAi.nextAuthorizedInvasions;
  if (getActiveGlobalWarBan({ activeBans: nextActiveBans })) {
    const halted = haltOngoingWarsForWarBan(
      nextCountries,
      nextExpeditions,
      nextMilitary,
      player.id,
    );
    nextCountries = halted.nextCountries;
    nextExpeditions = halted.nextExpeditions;
    nextMilitary = halted.nextMilitary;
  }
  if (autoAi.newNews.length > 0) {
    generatedNews.push(...autoAi.newNews);
  }

  const allNews =
    generatedNews.length > 0 ? [...generatedNews, ...state.news].slice(0, 60) : state.news;

  const syncedPlayerPower = getPlayerMilitaryPower({
    ...state,
    military: nextMilitary,
    research: nextResearch,
    countries: nextCountries,
    activeBans: nextActiveBans,
  }).totalPower;
  if (nextCountries[player.id]) {
    nextCountries = {
      ...nextCountries,
      [player.id]: {
        ...nextCountries[player.id],
        militaryPower: syncedPlayerPower,
      },
    };
  }

  return {
    ...state,
    date: nextDate,
    totalDays: nextTotalDays,
    treasury: nextTreasury,
    resources: totalStock,
    maxResources: nextMaxResources,
    resourceInventory: nextInventory,
    factories: nextFactories,
    hydroDams: nextHydroDams,
    thermalPlants: nextThermalPlants,
    infrastructure: nextInfrastructure,
    industrialFactories: nextIndustrialFactories,
    industrialStock: nextIndustrialStock,
    constructionQueue: nextConstructionQueue,
    productionQueue: nextProductionQueue,
    trainingQueue: nextTrainingQueue,
    taxRate: postRates.taxRate,
    taxTolerance: demographics.taxTolerance,
    dailyBirths: demographics.dailyBirths,
    approval: nextApproval,
    protestActive: nextApproval <= PROTEST_APPROVAL_THRESHOLD || postRates.protestActive,
    gdpGrowthRate: postRates.gdpGrowthRate,
    inflationRate: postRates.inflationRate,
    diplomaticPoints: nextDiplomaticPoints,
    military: nextMilitary,
    fleet: nextFleet,
    expeditions: nextExpeditions,
    aidShipments: prunedAid,
    occupiedProvinces: nextOccupied,
    conflicts: nextConflicts,
    peaceTreaties: nextPeaceTreaties,
    securityResolutions: autoAi.nextSecurityResolutions,
    activeBans: nextActiveBans,
    authorizedInvasions: finalAuthorizedInvasions,
    councilProposals: autoAi.nextCouncilProposals,
    aiRequests: autoAi.nextAiRequests,
    countries: nextCountries,
    bilateralRelations: autoAi.nextBilateralRelations,
    research: nextResearch,
    activeResearchId: nextActiveResearchId,
    researchQueue: nextResearchQueue,
    organizations: nextOrganizations,
    news: allNews,
    unreadNewsCount: state.unreadNewsCount + generatedNews.length,
  };
}

export function advanceSimYears(state: GameState, years: number): GameState {
  const targetYear = state.date.year + Math.max(1, years);
  const nextDate: SimDate = { ...state.date, year: targetYear };
  const dateStr = formatSimDate(nextDate);
  const player = state.countries[state.playerCountryId];
  const newsItem: NewsItem = {
    id: `timeskip-${targetYear}-${Date.now()}`,
    dateStr,
    headline: `Bước chuyển kỷ nguyên: Thế giới bước vào năm ${targetYear}`,
    summary: `Các quốc gia tiếp tục hiện đại hóa công nghệ & khí tài tùy theo tiềm lực kinh tế (${player?.nameVi ?? ''}).`,
    category: 'global',
    countryId: player?.id,
  };
  return {
    ...state,
    date: nextDate,
    totalDays: state.totalDays + years * 365,
    treasury: Number((state.treasury + getDailyNetIncomeUsd(state) * 30 * years).toFixed(2)),
    diplomaticPoints: Math.min(180, state.diplomaticPoints + years * 12),
    news: [newsItem, ...state.news].slice(0, 60),
    unreadNewsCount: state.unreadNewsCount + 1,
  };
}

export function selectPlayerIdeology(
  state: GameState,
  ideology: IdeologyId,
  doctrine?: string,
): { nextState: GameState; message: string } {
  const player = state.countries[state.playerCountryId];
  const def = IDEOLOGY_DEFS[ideology];
  const nextDoctrine = doctrine || state.playerDoctrine;
  const completedResearch = state.research.filter((r) => r.completed);
  const tradePactCount = Object.values(state.countries).filter((c) => c.hasTradePact).length;
  const joinedOrgs = state.organizations.filter((o) => o.joined).length;
  const rates = calculateEconomicRates(
    state.taxes,
    state.publicSpending,
    completedResearch,
    tradePactCount,
    joinedOrgs,
    state.approval,
    ideology,
  );

  const nextCountries = player
    ? {
        ...state.countries,
        [player.id]: {
          ...player,
          ideology,
          doctrine: nextDoctrine,
        },
      }
    : state.countries;

  const newsItem: NewsItem = {
    id: `ideo-${ideology}-${Date.now()}`,
    dateStr: formatSimDate(state.date),
    headline: `${player?.nameVi ?? 'Quốc gia'} xác lập đường lối: ${def.nameVi}`,
    summary: `${def.tagline}. Chiến lược: ${nextDoctrine}.`,
    category: 'diplomacy',
    countryId: player?.id,
  };

  const nextState: GameState = {
    ...state,
    playerIdeology: ideology,
    playerDoctrine: nextDoctrine,
    gdpGrowthRate: rates.gdpGrowthRate,
    countries: nextCountries,
    news: [newsItem, ...state.news].slice(0, 60),
    unreadNewsCount: state.unreadNewsCount + 1,
  };
  if (player && nextState.countries[player.id]) {
    nextState.countries = {
      ...nextState.countries,
      [player.id]: {
        ...nextState.countries[player.id],
        militaryPower: getPlayerMilitaryPower(nextState).totalPower,
      },
    };
  }

  return {
    message: `Đã chọn chủ nghĩa: ${def.nameVi}`,
    nextState,
  };
}

export function recruitMilitaryUnit(
  state: GameState,
  unitId: MilitaryUnitId,
  quantity = 1,
): { nextState: GameState; ok: boolean; message: string } {
  if (hasActiveBan(state, state.playerCountryId, 'military_ban')) {
    return {
      nextState: state,
      ok: false,
      message: 'Quốc gia đang chịu lệnh CẤM QUÂN SỰ của Hội đồng Quốc tế!',
    };
  }
  if (hasActiveBan(state, state.playerCountryId, 'production_ban') && WEAPONS_BAN_MILITARY_UNITS.has(unitId)) {
    return {
      nextState: state,
      ok: false,
      message: 'Đang chịu lệnh CẤM SẢN XUẤT VŨ KHÍ — không thể chế tạo hoặc biên chế khí tài hạng nặng!',
    };
  }
  if (unitId !== 'infantry') {
    return startProductionOrder(state, unitId as ProductionItemId, quantity);
  }

  const qty = Math.max(1, Math.floor(quantity));
  const check = isMilitaryUnitUnlocked(state, 'infantry');
  const def = MILITARY_UNIT_DEFS.infantry;
  if (!check.unlocked) {
    return { nextState: state, ok: false, message: check.reason || `${def.nameVi} chưa mở khóa.` };
  }
  const discount = state.gameMode === 'conquest' ? 0.8 : 1;
  const totalUsd = Math.max(1, Math.round(def.costUsd * qty * discount));
  if (state.treasury < totalUsd) {
    return {
      nextState: state,
      ok: false,
      message: `Cần $${totalUsd.toLocaleString('vi-VN')} USD để tuyển ${qty.toLocaleString('vi-VN')} ${def.nameVi}.`,
    };
  }
  const nextInv: ResourceInventory = { ...state.resourceInventory };
  for (const [rKey, amt] of Object.entries(def.resourceCost)) {
    const k = rKey as ResourceType;
    const needed = amt && amt > 0 ? Math.max(1, Math.round(amt * qty)) : 0;
    if ((nextInv[k] || 0) < needed) {
      return {
        nextState: state,
        ok: false,
        message: `Thiếu ${RESOURCE_DEFS[k].nameVi} (cần ${needed.toLocaleString('vi-VN')}, hiện có ${(nextInv[k] || 0).toLocaleString('vi-VN')}).`,
      };
    }
  }
  for (const [rKey, amt] of Object.entries(def.resourceCost)) {
    const k = rKey as ResourceType;
    const needed = amt && amt > 0 ? Math.max(1, Math.round(amt * qty)) : 0;
    nextInv[k] -= needed;
  }

  const dateStr = formatSimDate(state.date);
  const existingQueue = [...(state.trainingQueue || [])];
  const sameDayIdx = existingQueue.findIndex(
    (j) => j.unitId === 'infantry' && j.remainingDays === TROOP_TRAINING_DAYS && j.startedDateStr === dateStr,
  );
  if (sameDayIdx >= 0) {
    existingQueue[sameDayIdx] = {
      ...existingQueue[sameDayIdx],
      quantity: existingQueue[sameDayIdx].quantity + qty,
    };
  } else {
    existingQueue.push({
      id: `train-inf-${Date.now()}-${Math.round(Math.random() * 999)}`,
      unitId: 'infantry',
      nameVi: def.nameVi,
      quantity: qty,
      totalDays: TROOP_TRAINING_DAYS,
      remainingDays: TROOP_TRAINING_DAYS,
      startedDateStr: dateStr,
    });
  }

  const newsItem: NewsItem = {
    id: `train-start-${Date.now()}-${Math.round(Math.random() * 999)}`,
    dateStr,
    headline: `Khởi động huấn luyện +${qty.toLocaleString('vi-VN')} ${def.nameVi} (5 tháng = ${TROOP_TRAINING_DAYS} ngày)`,
    summary: `Tân binh cần ${TROOP_TRAINING_DAYS} ngày huấn luyện tập trung trước khi chính thức gia nhập biên chế.`,
    category: 'military',
    countryId: state.playerCountryId,
  };

  return {
    ok: true,
    message: `Đã đưa +${qty.toLocaleString('vi-VN')} ${def.nameVi} vào doanh trại huấn luyện (5 tháng = ${TROOP_TRAINING_DAYS} ngày)`,
    nextState: {
      ...state,
      treasury: Number((state.treasury - totalUsd).toFixed(2)),
      resourceInventory: nextInv,
      resources: sumInventory(nextInv),
      trainingQueue: existingQueue,
      news: [newsItem, ...state.news].slice(0, 60),
      unreadNewsCount: state.unreadNewsCount + 1,
    },
  };
}

export function buildTransportVehicle(
  state: GameState,
  transportType: TransportType,
  quantity = 1,
): { nextState: GameState; ok: boolean; message: string } {
  if (transportType === 'ship' || transportType === 'plane') {
    return startProductionOrder(state, transportType, quantity);
  }
  const qty = Math.max(1, Math.floor(quantity));
  const check = isTransportUnlocked(state, transportType);
  const def = TRANSPORT_DEFS[transportType];
  if (!check.unlocked) {
    return { nextState: state, ok: false, message: check.reason || `${def.nameVi} chưa mở khóa.` };
  }
  const totalUsd = def.costUsd * qty;
  if (state.treasury < totalUsd) {
    return {
      nextState: state,
      ok: false,
      message: `Cần $${totalUsd} USD để đóng/mua ${qty} ${def.nameVi}.`,
    };
  }
  const nextInv: ResourceInventory = { ...state.resourceInventory };
  for (const [rKey, amt] of Object.entries(def.resourceCost)) {
    const k = rKey as ResourceType;
    const needed = (amt || 0) * qty;
    if ((nextInv[k] || 0) < needed) {
      return {
        nextState: state,
        ok: false,
        message: `Thiếu ${RESOURCE_DEFS[k].nameVi} (cần ${needed}, hiện có ${nextInv[k] || 0}).`,
      };
    }
  }
  for (const [rKey, amt] of Object.entries(def.resourceCost)) {
    const k = rKey as ResourceType;
    nextInv[k] -= (amt || 0) * qty;
  }
  const nextFleet: TransportFleet = {
    ...state.fleet,
    [transportType]: (state.fleet[transportType] || 0) + qty,
  };
  return {
    ok: true,
    message: `Đã bổ sung +${qty} ${def.nameVi} vào đội vận tải`,
    nextState: {
      ...state,
      treasury: Number((state.treasury - totalUsd).toFixed(2)),
      resourceInventory: nextInv,
      resources: sumInventory(nextInv),
      fleet: nextFleet,
      selectedTransport: transportType,
    },
  };
}

export function launchProvinceInvasion(
  state: GameState,
  targetCountryId: string,
  province: ProvinceInfo,
  transportType: TransportType,
  units: Partial<MilitaryInventory>,
  targetProvinceCount?: number,
): { nextState: GameState; ok: boolean; message: string } {
  if (hasActiveBan(state, state.playerCountryId, 'war_ban')) {
    return {
      nextState: state,
      ok: false,
      message: 'Đang chịu lệnh CẤM CHIẾN TRANH của Hội đồng Quốc tế — không thể xuất quân xâm chiếm!',
    };
  }
  if (targetCountryId === state.playerCountryId) {
    return { nextState: state, ok: false, message: 'Không thể tấn công lãnh thổ của chính mình.' };
  }
  const target = state.countries[targetCountryId];
  const player = state.countries[state.playerCountryId];
  if (!target || !player) {
    return { nextState: state, ok: false, message: 'Không tìm thấy quốc gia mục tiêu.' };
  }
  if (target.mergedIntoCountryId) {
    return {
      nextState: state,
      ok: false,
      message: `${target.nameVi} đã sáp nhập thành một phần lãnh thổ quốc gia thống nhất.`,
    };
  }
  const activePeace = hasActivePeaceTreaty(state, targetCountryId);
  if (activePeace) {
    return {
      nextState: state,
      ok: false,
      message: `Đang trong Hiệp ước Hòa bình & Ngưng bắn với ${target.nameVi} (còn ${activePeace.remainingDays} ngày).`,
    };
  }
  if ((state.occupiedProvinces || []).some((op) => op.provinceId === province.id)) {
    return { nextState: state, ok: false, message: `Tỉnh ${province.name} đã thuộc quyền kiểm soát của bạn.` };
  }
  const isLand = isLandRouteBetween(player, target, province.lon, province.lat);
  if (isLand && transportType !== 'foot') {
    return {
      nextState: state,
      ok: false,
      message: 'Đường bộ trên đất liền chỉ hỗ trợ hành quân đi bộ — không dùng tàu hay phương tiện khác.',
    };
  }
  if ((transportType === 'foot' || transportType === 'apc') && !isLand) {
    return {
      nextState: state,
      ok: false,
      message: 'Mục tiêu ở xa hoặc cách biển — hãy dùng Tàu gỗ, Tàu hoặc Máy bay để đổ bộ.',
    };
  }
  const tCheck = isTransportUnlocked(state, transportType);
  if (!tCheck.unlocked) {
    return { nextState: state, ok: false, message: tCheck.reason || 'Phương tiện vận chuyển chưa mở khóa.' };
  }
  if (transportType !== 'foot' && (state.fleet[transportType] || 0) <= 0) {
    return {
      nextState: state,
      ok: false,
      message: `Bạn cần ít nhất 1 ${TRANSPORT_DEFS[transportType].nameVi} trong Khu quân đội để xuất quân.`,
    };
  }

  let totalSent = 0;
  const nextMil: MilitaryInventory = { ...state.military };

  for (const uid of MILITARY_UNIT_ORDER) {
    const req = Math.max(0, Math.floor(units[uid] || 0));
    if (req <= 0) continue;
    if ((nextMil[uid] || 0) < req) {
      return {
        nextState: state,
        ok: false,
        message: `Không đủ ${MILITARY_UNIT_DEFS[uid].nameVi} (cần ${req}, có ${nextMil[uid] || 0}).`,
      };
    }
    nextMil[uid] -= req;
    totalSent += req;
  }

  if (totalSent <= 0) {
    return { nextState: state, ok: false, message: 'Hãy chọn ít nhất 1 đơn vị quân để xuất kích.' };
  }

  const attackPower = computeExpeditionAttackPower(state, units);
  const defenderGarrisonPower = computeProvinceGarrisonPower(
    target,
    state.date.year,
    Boolean(province.isCapitalProvince),
    targetProvinceCount,
  );

  const playerCap = getCountryCapitalCoords(player);
  const distKm = haversineDistanceKm(
    playerCap.lon,
    playerCap.lat,
    province.lon,
    province.lat,
  );
  const travelSeconds = computeTransportTravelSeconds(distKm, transportType, state.research, isLand);
  const dateStr = formatSimDate(state.date);

  const expedition: MilitaryExpedition = {
    id: `exp-pl-${province.id}-${Date.now()}`,
    attackerCountryId: player.id,
    defenderCountryId: targetCountryId,
    targetProvinceId: province.id,
    targetProvinceName: province.name,
    targetIso2: province.iso2,
    lon: province.lon,
    lat: province.lat,
    transportType,
    distanceKm: distKm,
    totalTravelSeconds: travelSeconds,
    remainingSeconds: travelSeconds,
    units,
    attackPower,
    defenderGarrisonPower,
    status: 'in_transit',
  };

  const isAuthorizedByNonPermanent = hasAuthorizedInvasion(state, targetCountryId);
  const nextCountries: Record<string, CountryRuntimeState> = { ...state.countries };
  if (!isAuthorizedByNonPermanent) {
    // Unauthorized invasion: -20 relation across international nations + war drop on target
    for (const [cid, c] of Object.entries(nextCountries)) {
      if (cid === player.id) continue;
      if (cid === targetCountryId) {
        const relAfter = Math.max(0, c.relation - 25 - UNAUTHORIZED_INVASION_RELATION_PENALTY);
        nextCountries[cid] = {
          ...c,
          relation: relAfter,
          status: relationToStatus(relAfter),
          atWarWithPlayer: true,
        };
      } else {
        const relAfter = Math.max(0, c.relation - UNAUTHORIZED_INVASION_RELATION_PENALTY);
        nextCountries[cid] = {
          ...c,
          relation: relAfter,
          status: relationToStatus(relAfter),
        };
      }
    }
  } else {
    const nextRel = Math.max(0, target.relation - 25);
    nextCountries[targetCountryId] = {
      ...target,
      relation: nextRel,
      status: relationToStatus(nextRel),
      atWarWithPlayer: true,
    };
  }

  const newsItem: NewsItem = {
    id: `inv-launch-${province.id}-${Date.now()}`,
    dateStr,
    headline: isAuthorizedByNonPermanent
      ? `${player.nameVi} xuất quân hợp pháp tiến đánh ${province.name} (${target.nameVi})`
      : `${player.nameVi} xâm chiếm ${province.name} (${target.nameVi}) không qua Hội đồng (-20 quan hệ)`,
    summary: isAuthorizedByNonPermanent
      ? `Được Hội đồng Không thường trực thông qua. Vận chuyển bằng ${TRANSPORT_DEFS[transportType].nameVi} (${TRANSPORT_DEFS[transportType].speedKmh} km/h) vượt ${distKm.toLocaleString('en-US')} km (${travelSeconds} giây).`
      : `Hành động quân sự đơn phương chưa được Hội đồng Không thường trực phê chuẩn khiến cộng đồng quốc tế đồng loạt giảm ${UNAUTHORIZED_INVASION_RELATION_PENALTY} điểm quan hệ.`,
    category: 'military',
    countryId: targetCountryId,
  };

  return {
    ok: true,
    message: isAuthorizedByNonPermanent
      ? `Xuất quân tới ${province.name} (${travelSeconds} giây · Được Hội đồng cho phép)`
      : `Xuất quân tới ${province.name} (${travelSeconds} giây) · ⚠️ Chưa qua Hội đồng: -${UNAUTHORIZED_INVASION_RELATION_PENALTY} quan hệ quốc tế!`,
    nextState: {
      ...state,
      military: nextMil,
      expeditions: [expedition, ...(state.expeditions || [])],
      countries: nextCountries,
      news: [newsItem, ...state.news].slice(0, 60),
      unreadNewsCount: state.unreadNewsCount + 1,
    },
  };
}

export function resolveConflict(
  state: GameState,
  conflictId: string,
  resolution: 'agreement' | 'war',
): { nextState: GameState; ok: boolean; message: string } {
  const cf = (state.conflicts || []).find((c) => c.id === conflictId);
  if (!cf || cf.resolved) {
    return { nextState: state, ok: false, message: 'Xung đột này đã được giải quyết.' };
  }

  const playerId = state.playerCountryId;
  const otherId =
    cf.countryAId === playerId ? cf.countryBId : cf.countryBId === playerId ? cf.countryAId : cf.countryBId;
  const other = state.countries[otherId];
  const dateStr = formatSimDate(state.date);

  if (resolution === 'agreement') {
    const dipCost = cf.severity === 'high' ? 18 : cf.severity === 'medium' ? 12 : 8;
    const usdCost = cf.severity === 'high' ? 30 : cf.severity === 'medium' ? 20 : 10;
    if (state.diplomaticPoints < dipCost) {
      return { nextState: state, ok: false, message: `Cần ${dipCost} điểm ngoại giao để ký thỏa thuận.` };
    }
    if (state.treasury < usdCost) {
      return { nextState: state, ok: false, message: `Cần $${usdCost} USD chi phí hòa giải.` };
    }

    const nextCountries = other
      ? {
          ...state.countries,
          [other.id]: {
            ...other,
            relation: Math.min(100, other.relation + 15),
            status: relationToStatus(Math.min(100, other.relation + 15)),
            atWarWithPlayer: false,
          },
        }
      : state.countries;

    const newsItem: NewsItem = {
      id: `conf-agree-${cf.id}`,
      dateStr,
      headline: `Thỏa thuận hòa bình giải quyết: ${cf.title}`,
      summary: `Đàm phán thành công giúp hạ nhiệt căng thẳng và tăng +15 điểm quan hệ.`,
      category: 'diplomacy',
      countryId: otherId,
    };

    return {
      ok: true,
      message: 'Đã ký thỏa thuận giải quyết xung đột (+15 quan hệ)',
      nextState: {
        ...state,
        treasury: Number((state.treasury - usdCost).toFixed(2)),
        diplomaticPoints: state.diplomaticPoints - dipCost,
        countries: nextCountries,
        conflicts: state.conflicts.map((c) =>
          c.id === conflictId ? { ...c, resolved: true, resolution: 'agreement' } : c,
        ),
        news: [newsItem, ...state.news].slice(0, 60),
        unreadNewsCount: state.unreadNewsCount + 1,
      },
    };
  }

  // War escalation
  const involvesPlayer = cf.countryAId === playerId || cf.countryBId === playerId;
  if (involvesPlayer) {
    const activePeace = hasActivePeaceTreaty(state, otherId);
    if (activePeace) {
      return {
        nextState: state,
        ok: false,
        message: `Đang có Hiệp ước Hòa bình & Ngưng bắn với ${other?.nameVi ?? 'đối phương'} (còn ${activePeace.remainingDays} ngày).`,
      };
    }
  }
  if (hasActiveBan(state, playerId, 'war_ban')) {
    return {
      nextState: state,
      ok: false,
      message: 'Lệnh CẤM CHIẾN TRANH toàn cầu đang có hiệu lực — tất cả các nước bị cấm phát động chiến tranh!',
    };
  }
  const nextCountries =
    involvesPlayer && other
      ? {
          ...state.countries,
          [other.id]: {
            ...other,
            relation: 0,
            status: relationToStatus(0),
            atWarWithPlayer: true,
          },
        }
      : state.countries;

  let nextExpeditions = state.expeditions || [];
  if (!involvesPlayer) {
    const att = state.countries[cf.countryAId];
    const def = state.countries[cf.countryBId];
    if (att && def && !hasActiveBan(state, att.id, 'war_ban')) {
      const fromCap = getCountryCapitalCoords(att);
      const toCap = getCountryCapitalCoords(def);
      const isLand = isLandRouteBetween(att, def, toCap.lon, toCap.lat);
      const aiTransport = getAiCountryTransport(att, state.date.year, isLand);
      const distKm = haversineDistanceKm(fromCap.lon, fromCap.lat, toCap.lon, toCap.lat);
      const travelSeconds = computeTransportTravelSeconds(distKm, aiTransport, [], isLand);
      const eraMult = getAiCountryEraMultiplier(att, state.date.year);
      const aiInit = getInitialMilitaryForCountry(att.wealthTier, att.populationM, att.gdpB);
      const exp: MilitaryExpedition = {
        id: `exp-cf-war-${cf.id}-${Date.now()}`,
        attackerCountryId: att.id,
        defenderCountryId: def.id,
        targetProvinceId: `cap-${def.id}`,
        targetProvinceName: toCap.name || def.capital,
        targetIso2: def.iso2,
        lon: toCap.lon,
        lat: toCap.lat,
        transportType: aiTransport,
        distanceKm: distKm,
        totalTravelSeconds: travelSeconds,
        remainingSeconds: travelSeconds,
        units: {
          infantry: Math.max(1000, Math.round(aiInit.infantry * 0.35 * eraMult)),
          artillery: Math.max(10, Math.round(aiInit.artillery * 0.35 * eraMult)),
        },
        attackPower: Math.max(1000, Math.round(att.militaryPower * 0.22 * eraMult)),
        defenderGarrisonPower: computeProvinceGarrisonPower(def, state.date.year, true),
        status: 'in_transit',
      };
      nextExpeditions = [...nextExpeditions, exp];
    }
  }

  const newsItem: NewsItem = {
    id: `conf-war-${cf.id}`,
    dateStr,
    headline: `Tuyên chiến! ${cf.title} leo thang thành chiến tranh`,
    summary: involvesPlayer
      ? `Quan hệ ngoại giao sụp đổ về 0. Lực lượng vũ trang sẵn sàng chiến dịch xâm chiếm từng tỉnh.`
      : `Hai quốc gia chính thức xuất quân giao tranh trực tiếp trên bản đồ thế giới.`,
    category: 'military',
    countryId: otherId,
  };

  return {
    ok: true,
    message: `Đã tuyên chiến với ${other?.nameVi ?? 'đối phương'}!`,
    nextState: {
      ...state,
      countries: nextCountries,
      expeditions: nextExpeditions,
      conflicts: state.conflicts.map((c) =>
        c.id === conflictId ? { ...c, resolved: true, resolution: 'war' } : c,
      ),
      news: [newsItem, ...state.news].slice(0, 60),
      unreadNewsCount: state.unreadNewsCount + 1,
    },
  };
}

export function hasActivePeaceTreaty(
  state: Pick<GameState, 'peaceTreaties'>,
  countryId: string,
): PeaceTreaty | undefined {
  return (state.peaceTreaties || []).find(
    (p) => p.countryId === countryId && p.remainingDays > 0,
  );
}

export function proposePeaceTreaty(
  state: GameState,
  targetCountryId: string,
  durationDays: PeaceDurationDays,
  rng: () => number = Math.random,
): { nextState: GameState; ok: boolean; accepted: boolean; message: string } {
  if (targetCountryId === state.playerCountryId) {
    return { nextState: state, ok: false, accepted: false, message: 'Không thể gửi đơn hòa bình cho chính mình.' };
  }
  const player = state.countries[state.playerCountryId];
  const target = state.countries[targetCountryId];
  if (!player || !target) {
    return { nextState: state, ok: false, accepted: false, message: 'Không tìm thấy quốc gia mục tiêu.' };
  }

  const hasTransitWar = (state.expeditions || []).some(
    (ex) =>
      ex.status === 'in_transit' &&
      ((ex.attackerCountryId === player.id && ex.defenderCountryId === targetCountryId) ||
        (ex.attackerCountryId === targetCountryId && ex.defenderCountryId === player.id)),
  );
  const hasBilateralConflict = (state.conflicts || []).some(
    (cf) =>
      !cf.resolved &&
      ((cf.countryAId === player.id && cf.countryBId === targetCountryId) ||
        (cf.countryAId === targetCountryId && cf.countryBId === player.id)),
  );

  if (!target.atWarWithPlayer && !hasTransitWar && !hasBilateralConflict) {
    return {
      nextState: state,
      ok: false,
      accepted: false,
      message: `Hiện không có chiến tranh hoặc xung đột vũ trang với ${target.nameVi}.`,
    };
  }

  const opt =
    PEACE_DURATION_OPTIONS.find((o) => o.days === durationDays) ?? PEACE_DURATION_OPTIONS[1];
  const dateStr = formatSimDate(state.date);

  const accepted = rng() < 0.7;
  if (!accepted) {
    const rejectNews: NewsItem = {
      id: `peace-rej-${targetCountryId}-${Date.now()}`,
      dateStr,
      headline: `${target.nameVi} từ chối ký Hòa bình với ${player.nameVi}!`,
      summary: `Đề nghị ngưng bắn ${opt.label} không được chấp nhận (70% đồng ý / 30% từ chối). Giao tranh giữa hai nước vẫn tiếp diễn.`,
      category: 'diplomacy',
      countryId: targetCountryId,
    };
    return {
      ok: true,
      accepted: false,
      message: `${target.nameVi} từ chối đề nghị Hòa bình (tỉ lệ đồng ý 70% / từ chối 30%) — chiến tranh vẫn tiếp diễn!`,
      nextState: {
        ...state,
        news: [rejectNews, ...state.news].slice(0, 60),
        unreadNewsCount: state.unreadNewsCount + 1,
      },
    };
  }

  const nextMilitary: MilitaryInventory = { ...state.military };
  const remainingExpeditions: MilitaryExpedition[] = [];
  for (const ex of state.expeditions || []) {
    const isBilateralTransit =
      ex.status === 'in_transit' &&
      ((ex.attackerCountryId === player.id && ex.defenderCountryId === targetCountryId) ||
        (ex.attackerCountryId === targetCountryId && ex.defenderCountryId === player.id));
    if (isBilateralTransit) {
      if (ex.attackerCountryId === player.id) {
        for (const uid of MILITARY_UNIT_ORDER) {
          const amt = ex.units[uid] || 0;
          if (amt > 0) {
            nextMilitary[uid] = (nextMilitary[uid] || 0) + amt;
          }
        }
      }
      continue;
    }
    remainingExpeditions.push(ex);
  }

  const nextRel = Math.max(25, Math.min(100, target.relation + 18));
  const nextCountries: Record<string, CountryRuntimeState> = {
    ...state.countries,
    [targetCountryId]: {
      ...target,
      atWarWithPlayer: false,
      zeroRelationAttackRolled: false,
      relation: nextRel,
      status: relationToStatus(nextRel),
    },
  };

  const treaty: PeaceTreaty = {
    id: `peace-${targetCountryId}-${Date.now()}`,
    countryId: targetCountryId,
    targetNameVi: target.nameVi,
    durationDays: opt.days,
    durationLabel: opt.label,
    remainingDays: opt.days,
    dateStr,
  };
  const nextPeaceTreaties = [
    treaty,
    ...(state.peaceTreaties || []).filter((p) => p.countryId !== targetCountryId),
  ];

  const nextConflicts = (state.conflicts || []).map((cf) =>
    !cf.resolved &&
    ((cf.countryAId === player.id && cf.countryBId === targetCountryId) ||
      (cf.countryAId === targetCountryId && cf.countryBId === player.id))
      ? { ...cf, resolved: true, resolution: 'agreement' as const }
      : cf,
  );

  const newsItem: NewsItem = {
    id: treaty.id,
    dateStr,
    headline: `Hiệp ước Hòa bình & Ngưng bắn ${player.nameVi} – ${target.nameVi} (${opt.label})`,
    summary: `Hai quốc gia đồng ý ngưng bắn trong ${opt.label} (${opt.days} ngày), rút toàn bộ lực lượng đang tiến công và khôi phục đối thoại ngoại giao.`,
    category: 'diplomacy',
    countryId: targetCountryId,
  };

  return {
    ok: true,
    accepted: true,
    message: `Đã ký Hòa bình & Ngưng bắn với ${target.nameVi} trong ${opt.label}!`,
    nextState: {
      ...state,
      military: nextMilitary,
      expeditions: remainingExpeditions,
      countries: nextCountries,
      conflicts: nextConflicts,
      peaceTreaties: nextPeaceTreaties,
      news: [newsItem, ...state.news].slice(0, 60),
      unreadNewsCount: state.unreadNewsCount + 1,
    },
  };
}

export function supplyOccupiedProvince(
  state: GameState,
  provinceId: string,
  supplyType: 'food' | 'resource' | 'money',
): { nextState: GameState; ok: boolean; message: string } {
  const op = (state.occupiedProvinces || []).find((p) => p.provinceId === provinceId);
  if (!op) {
    return { nextState: state, ok: false, message: 'Không tìm thấy tỉnh chiếm đóng.' };
  }
  if (op.integrated) {
    return { nextState: state, ok: false, message: `${op.name} đã trung thành 100%, không cần chu cấp thêm.` };
  }

  const nextInv: ResourceInventory = { ...state.resourceInventory };
  let nextTreasury = state.treasury;
  let loyaltyGain = 18;
  let nextFood = op.foodNeed;
  let nextRes = op.resourceNeed;
  let nextMoney = op.moneyNeed;

  if (supplyType === 'food') {
    const foodAvail = (nextInv.rice || 0) + (nextInv.crops || 0);
    if (foodAvail < 20) {
      return { nextState: state, ok: false, message: 'Cần tổng cộng 20 Lúa hoặc Cây lương thực để tiếp tế.' };
    }
    const takeRice = Math.min(nextInv.rice || 0, 20);
    nextInv.rice -= takeRice;
    const rem = 20 - takeRice;
    if (rem > 0) nextInv.crops -= rem;
    nextFood = Math.max(0, nextFood - 20);
    loyaltyGain = 20;
  } else if (supplyType === 'resource') {
    const resAvail = (nextInv.wood || 0) + (nextInv.stone || 0) + (nextInv.iron || 0);
    if (resAvail < 20) {
      return { nextState: state, ok: false, message: 'Cần tổng cộng 20 Gỗ, Đá hoặc Sắt để tái thiết.' };
    }
    let left = 20;
    for (const k of ['wood', 'stone', 'iron'] as const) {
      const take = Math.min(nextInv[k] || 0, left);
      nextInv[k] -= take;
      left -= take;
    }
    nextRes = Math.max(0, nextRes - 20);
    loyaltyGain = 20;
  } else {
    if (nextTreasury < 20) {
      return { nextState: state, ok: false, message: 'Cần $20 USD để trợ cấp cho người dân.' };
    }
    nextTreasury = Number((nextTreasury - 20).toFixed(2));
    nextMoney = Math.max(0, nextMoney - 20);
    loyaltyGain = 22;
  }

  const nextLoyalty = Math.min(100, op.loyalty + loyaltyGain);
  const integrated = nextLoyalty >= 100;
  const dateStr = formatSimDate(state.date);
  const nextOccupied = state.occupiedProvinces.map((p) =>
    p.provinceId === provinceId
      ? {
          ...p,
          loyalty: nextLoyalty,
          integrated,
          foodNeed: integrated ? 0 : nextFood,
          resourceNeed: integrated ? 0 : nextRes,
          moneyNeed: integrated ? 0 : nextMoney,
        }
      : p,
  );

  const newsItems: NewsItem[] = integrated
    ? [
        {
          id: `integ-sup-${provinceId}-${Date.now()}`,
          dateStr,
          headline: `${op.name} đạt 100% lòng dân và sáp nhập hoàn toàn!`,
          summary: `Vùng đất ${op.name} đã trung thành tuyệt đối và sẽ không còn bạo loạn.`,
          category: 'global' as const,
        },
        ...state.news,
      ].slice(0, 60)
    : state.news;

  return {
    ok: true,
    message: integrated
      ? `${op.name} đạt 100% lòng dân — đã quy thuận vĩnh viễn!`
      : `Đã chu cấp cho ${op.name} (Lòng dân: ${nextLoyalty}%)`,
    nextState: {
      ...state,
      treasury: nextTreasury,
      resourceInventory: nextInv,
      resources: sumInventory(nextInv),
      occupiedProvinces: nextOccupied,
      news: newsItems,
      unreadNewsCount: state.unreadNewsCount + (integrated ? 1 : 0),
    },
  };
}

export function cedeOccupiedProvince(
  state: GameState,
  provinceId: string,
  recipientCountryId: string,
): { nextState: GameState; ok: boolean; message: string } {
  if (recipientCountryId === state.playerCountryId) {
    return { nextState: state, ok: false, message: 'Không thể tặng đất cho chính quốc gia của mình.' };
  }
  const op = (state.occupiedProvinces || []).find((p) => p.provinceId === provinceId);
  const recipient = state.countries[recipientCountryId];
  if (!op || !recipient) {
    return { nextState: state, ok: false, message: 'Không tìm thấy tỉnh chiếm đóng hoặc quốc gia nhận.' };
  }

  const nextRel = Math.min(100, recipient.relation + 50);
  const dateStr = formatSimDate(state.date);
  const newsItem: NewsItem = {
    id: `cede-${provinceId}-${recipientCountryId}-${Date.now()}`,
    dateStr,
    headline: `Chuyển nhượng vùng đất ${op.name} cho ${recipient.nameVi} (+50 quan hệ)`,
    summary: `Nước nhận ${recipient.nameVi} vô cùng cảm kích, quan hệ song phương tăng vọt lên ${nextRel}/100.`,
    category: 'diplomacy',
    countryId: recipientCountryId,
  };

  return {
    ok: true,
    message: `Đã trao ${op.name} cho ${recipient.nameVi} (+50 quan hệ!)`,
    nextState: {
      ...state,
      occupiedProvinces: state.occupiedProvinces.filter((p) => p.provinceId !== provinceId),
      countries: {
        ...state.countries,
        [recipientCountryId]: {
          ...recipient,
          relation: nextRel,
          status: relationToStatus(nextRel),
          zeroRelationAttackRolled: false,
        },
      },
      news: [newsItem, ...state.news].slice(0, 60),
      unreadNewsCount: state.unreadNewsCount + 1,
    },
  };
}

function getQueuedPowerCost(queue: ConstructionJob[]): number {
  return queue.reduce((s, q) => {
    if (q.target === 'hydro' || q.target === 'thermal') return s;
    if (q.target in INFRASTRUCTURE_DEFS) {
      return s + INFRASTRUCTURE_DEFS[q.target as InfrastructureId].powerCost;
    }
    if (q.target in INDUSTRIAL_FACTORY_DEFS) {
      return s + INDUSTRIAL_FACTORY_DEFS[q.target as IndustrialFactoryId].powerCost;
    }
    return s + RESOURCE_DEFS[q.target as ResourceType].powerCost;
  }, 0);
}

export function buildFacility(
  state: GameState,
  target: ResourceType | 'hydro' | 'thermal' | InfrastructureId | IndustrialFactoryId,
): { nextState: GameState; ok: boolean; message: string } {
  const player = state.countries[state.playerCountryId];
  if (!player) {
    return { nextState: state, ok: false, message: 'Không tìm thấy quốc gia điều hành.' };
  }
  if (hasActiveBan(state, player.id, 'production_ban') && WEAPONS_BAN_FACILITIES.has(target)) {
    return {
      nextState: state,
      ok: false,
      message: 'Đang chịu lệnh CẤM SẢN XUẤT VŨ KHÍ — không thể xây mới xưởng vũ khí hoặc cơ sở quốc phòng.',
    };
  }

  const nextInv: ResourceInventory = { ...state.resourceInventory };
  const dateStr = formatSimDate(state.date);
  const queue = state.constructionQueue || [];
  const modeBuildReduce = state.gameMode === 'economic' ? 1 : 0;

  if (target === 'hydro' || target === 'thermal') {
    const def = POWER_PLANT_DEFS[target];
    if (state.treasury < def.buildMoneyCost) {
      return {
        nextState: state,
        ok: false,
        message: `Cần $${def.buildMoneyCost} để xây ${def.nameVi}.`,
      };
    }
    for (const [rKey, amt] of Object.entries(def.buildResourceCost)) {
      const k = rKey as ResourceType;
      if ((nextInv[k] || 0) < (amt || 0)) {
        return {
          nextState: state,
          ok: false,
          message: `Thiếu ${RESOURCE_DEFS[k].nameVi} (cần ${amt}, hiện có ${nextInv[k] || 0}).`,
        };
      }
    }
    const nextIndStock: IndustrialStock = {
      ...getInitialIndustrialStock(),
      ...(state.industrialStock || {}),
    };
    if (def.buildIndustrialCost) {
      for (const [iKey, amt] of Object.entries(def.buildIndustrialCost)) {
        const k = iKey as keyof IndustrialStock;
        const have = nextIndStock[k] || 0;
        if (have < (amt || 0)) {
          const indLabel =
            k in INDUSTRIAL_FACTORY_DEFS
              ? INDUSTRIAL_FACTORY_DEFS[k as IndustrialFactoryId].productNameVi
              : k;
          return {
            nextState: state,
            ok: false,
            message: `Thiếu ${indLabel} (cần ${amt}, hiện có ${have}).`,
          };
        }
      }
      for (const [iKey, amt] of Object.entries(def.buildIndustrialCost)) {
        const k = iKey as keyof IndustrialStock;
        nextIndStock[k] = (nextIndStock[k] || 0) - (amt || 0);
      }
    }
    for (const [rKey, amt] of Object.entries(def.buildResourceCost)) {
      const k = rKey as ResourceType;
      nextInv[k] -= amt || 0;
    }

    const buildDays = Math.min(6, Math.max(1, def.buildDays - modeBuildReduce));
    const job: ConstructionJob = {
      id: `job-${target}-${Date.now()}-${Math.round(Math.random() * 999)}`,
      target,
      nameVi: def.nameVi,
      totalDays: buildDays,
      remainingDays: buildDays,
      startedDateStr: dateStr,
    };

    const headline = `Khởi công ${def.nameVi} (hoàn thành sau ${buildDays} ngày)`;
    const newsItem: NewsItem = {
      id: `build-start-${job.id}`,
      dateStr,
      headline,
      summary: `${player.nameVi} đầu tư $${def.buildMoneyCost} và vật liệu xây dựng. Công trình sẽ vận hành sau ${buildDays} ngày.`,
      category: 'economy',
      countryId: player.id,
    };

    return {
      ok: true,
      message: headline,
      nextState: {
        ...state,
        treasury: Number((state.treasury - def.buildMoneyCost).toFixed(2)),
        resourceInventory: nextInv,
        resources: sumInventory(nextInv),
        industrialStock: nextIndStock,
        constructionQueue: [...queue, job],
        news: [newsItem, ...state.news].slice(0, 60),
        unreadNewsCount: state.unreadNewsCount + 1,
      },
    };
  }

  // Special Infrastructure (shipyard 5m, aircraft_factory 5m, airport 1y, missile_factory 2y)
  if (target in INFRASTRUCTURE_DEFS) {
    const infraId = target as InfrastructureId;
    const def = INFRASTRUCTURE_DEFS[infraId];
    const check = isInfrastructureUnlocked(state, infraId);
    if (!check.unlocked) {
      return { nextState: state, ok: false, message: check.reason || `${def.nameVi} chưa mở khóa.` };
    }
    const queuedFactoryPower = getQueuedPowerCost(queue);
    const power = getPowerStats(
      state.factories,
      state.hydroDams,
      state.thermalPlants,
      state.infrastructure,
      state.industrialFactories,
    );
    if (power.surplus - queuedFactoryPower < def.powerCost) {
      return {
        nextState: state,
        ok: false,
        message: `Không đủ điện (cần ${def.powerCost} điểm điện, còn dư ${power.surplus - queuedFactoryPower}).`,
      };
    }
    if (state.treasury < def.buildMoneyCost) {
      return {
        nextState: state,
        ok: false,
        message: `Cần $${def.buildMoneyCost} USD để xây ${def.nameVi}.`,
      };
    }
    for (const [rKey, amt] of Object.entries(def.buildResourceCost)) {
      const k = rKey as ResourceType;
      if ((nextInv[k] || 0) < (amt || 0)) {
        return {
          nextState: state,
          ok: false,
          message: `Thiếu ${RESOURCE_DEFS[k].nameVi} (cần ${amt}, hiện có ${nextInv[k] || 0}).`,
        };
      }
    }
    for (const [rKey, amt] of Object.entries(def.buildResourceCost)) {
      const k = rKey as ResourceType;
      nextInv[k] -= amt || 0;
    }

    const buildDays = def.buildDays;
    const job: ConstructionJob = {
      id: `job-${infraId}-${Date.now()}-${Math.round(Math.random() * 999)}`,
      target: infraId,
      nameVi: def.nameVi,
      totalDays: buildDays,
      remainingDays: buildDays,
      startedDateStr: dateStr,
    };
    const headline = `Khởi công ${def.nameVi} (${def.buildDurationLabel} = ${buildDays} ngày)`;
    const newsItem: NewsItem = {
      id: `build-infra-${job.id}`,
      dateStr,
      headline,
      summary: `${player.nameVi} đầu tư $${def.buildMoneyCost} USD xây ${def.nameVi} (${def.capacityLabel}).`,
      category: 'economy',
      countryId: player.id,
    };

    return {
      ok: true,
      message: headline,
      nextState: {
        ...state,
        treasury: Number((state.treasury - def.buildMoneyCost).toFixed(2)),
        resourceInventory: nextInv,
        resources: sumInventory(nextInv),
        constructionQueue: [...queue, job],
        news: [newsItem, ...state.news].slice(0, 60),
        unreadNewsCount: state.unreadNewsCount + 1,
      },
    };
  }

  // Tech-gated Industrial Component/Electronics Factories
  if (target in INDUSTRIAL_FACTORY_DEFS) {
    const indId = target as IndustrialFactoryId;
    const def = INDUSTRIAL_FACTORY_DEFS[indId];
    const check = isIndustrialFactoryUnlocked(state, indId);
    if (!check.unlocked) {
      return { nextState: state, ok: false, message: check.reason || `${def.nameVi} chưa mở khóa.` };
    }
    const queuedFactoryPower = getQueuedPowerCost(queue);
    const power = getPowerStats(
      state.factories,
      state.hydroDams,
      state.thermalPlants,
      state.infrastructure,
      state.industrialFactories,
    );
    if (power.surplus - queuedFactoryPower < def.powerCost) {
      return {
        nextState: state,
        ok: false,
        message: `Không đủ điện (cần ${def.powerCost} điểm điện, còn dư ${power.surplus - queuedFactoryPower}).`,
      };
    }
    if (state.treasury < def.buildMoneyCost) {
      return {
        nextState: state,
        ok: false,
        message: `Cần $${def.buildMoneyCost} USD để xây ${def.nameVi}.`,
      };
    }
    for (const [rKey, amt] of Object.entries(def.buildResourceCost)) {
      const k = rKey as ResourceType;
      if ((nextInv[k] || 0) < (amt || 0)) {
        return {
          nextState: state,
          ok: false,
          message: `Thiếu ${RESOURCE_DEFS[k].nameVi} (cần ${amt}, hiện có ${nextInv[k] || 0}).`,
        };
      }
    }
    for (const [rKey, amt] of Object.entries(def.buildResourceCost)) {
      const k = rKey as ResourceType;
      nextInv[k] -= amt || 0;
    }

    const buildDays = Math.max(4, def.buildDays - modeBuildReduce);
    const job: ConstructionJob = {
      id: `job-${indId}-${Date.now()}-${Math.round(Math.random() * 999)}`,
      target: indId,
      nameVi: def.nameVi,
      totalDays: buildDays,
      remainingDays: buildDays,
      startedDateStr: dateStr,
    };
    const headline = `Khởi công ${def.nameVi} (hoàn thành sau ${buildDays} ngày)`;
    const newsItem: NewsItem = {
      id: `build-ind-${job.id}`,
      dateStr,
      headline,
      summary: `${player.nameVi} mở rộng dây chuyền ${def.productNameVi} (+$${def.dailyRevenueUsd}/ngày).`,
      category: 'economy',
      countryId: player.id,
    };

    return {
      ok: true,
      message: headline,
      nextState: {
        ...state,
        treasury: Number((state.treasury - def.buildMoneyCost).toFixed(2)),
        resourceInventory: nextInv,
        resources: sumInventory(nextInv),
        constructionQueue: [...queue, job],
        news: [newsItem, ...state.news].slice(0, 60),
        unreadNewsCount: state.unreadNewsCount + 1,
      },
    };
  }

  // Resource extraction factories (base + tech-gated gold/aluminum/copper/steel)
  const rTarget = target as ResourceType;
  const def = RESOURCE_DEFS[rTarget];
  const techCheck = isResourceExtractionUnlocked(state, rTarget);
  if (!techCheck.unlocked) {
    return {
      nextState: state,
      ok: false,
      message: `Cần nghiên cứu cấp 1 "${techCheck.requiredTechName}" trước khi xây ${def.factoryNameVi}.`,
    };
  }

  const available = getCountryAvailableResourceSet(
    player.id,
    player.centroidLon,
    player.centroidLat,
    player.region,
    player.wealthTier,
  );

  if (!available.has(rTarget)) {
    return {
      nextState: state,
      ok: false,
      message: `${player.nameVi} không có mỏ ${def.nameVi}, không thể xây nhà máy này.`,
    };
  }
  if (rTarget === 'oil' && !canCountryExtractOil(player.id)) {
    return {
      nextState: state,
      ok: false,
      message: 'Chỉ Hoa Kỳ và Nga được phép vận hành nhà máy khai thác dầu mỏ.',
    };
  }

  const queuedFactoryPower = getQueuedPowerCost(queue);
  const power = getPowerStats(
    state.factories,
    state.hydroDams,
    state.thermalPlants,
    state.infrastructure,
    state.industrialFactories,
  );
  if (power.surplus - queuedFactoryPower < def.powerCost) {
    return {
      nextState: state,
      ok: false,
      message: `Không đủ điện (cần ${def.powerCost} điểm điện, còn dư ${power.surplus - queuedFactoryPower}). Hãy xây thêm Thủy điện hoặc Nhiệt điện.`,
    };
  }

  if (state.treasury < def.buildMoneyCost) {
    return {
      nextState: state,
      ok: false,
      message: `Cần $${def.buildMoneyCost} để xây ${def.factoryNameVi}.`,
    };
  }

  for (const [rKey, amt] of Object.entries(def.buildResourceCost)) {
    const k = rKey as ResourceType;
    if ((nextInv[k] || 0) < (amt || 0)) {
      return {
        nextState: state,
        ok: false,
        message: `Thiếu ${RESOURCE_DEFS[k].nameVi} (cần ${amt}, hiện có ${nextInv[k] || 0}).`,
      };
    }
  }
  for (const [rKey, amt] of Object.entries(def.buildResourceCost)) {
    const k = rKey as ResourceType;
    nextInv[k] -= amt || 0;
  }

  const buildDays = Math.min(6, Math.max(1, def.buildDays - modeBuildReduce));
  const job: ConstructionJob = {
    id: `job-${rTarget}-${Date.now()}-${Math.round(Math.random() * 999)}`,
    target: rTarget,
    nameVi: def.factoryNameVi,
    totalDays: buildDays,
    remainingDays: buildDays,
    startedDateStr: dateStr,
  };

  const headline = `Khởi công ${def.factoryNameVi} (hoàn thành sau ${buildDays} ngày)`;
  const newsItem: NewsItem = {
    id: `build-fac-${job.id}`,
    dateStr,
    headline,
    summary: `Chi phí $${def.buildMoneyCost} và ${def.powerCost} điểm điện. Nhà máy sẽ hoàn tất xây dựng sau ${buildDays} ngày.`,
    category: 'economy',
    countryId: player.id,
  };

  return {
    ok: true,
    message: headline,
    nextState: {
      ...state,
      treasury: Number((state.treasury - def.buildMoneyCost).toFixed(2)),
      resourceInventory: nextInv,
      resources: sumInventory(nextInv),
      constructionQueue: [...queue, job],
      news: [newsItem, ...state.news].slice(0, 60),
      unreadNewsCount: state.unreadNewsCount + 1,
    },
  };
}

export function startProductionOrder(
  state: GameState,
  itemId: ProductionItemId,
  quantity = 1,
): { nextState: GameState; ok: boolean; message: string } {
  const player = state.countries[state.playerCountryId];
  if (!player) {
    return { nextState: state, ok: false, message: 'Không tìm thấy quốc gia điều hành.' };
  }
  if (hasActiveBan(state, player.id, 'production_ban') && WEAPONS_BAN_PRODUCTION_ITEMS.has(itemId)) {
    return {
      nextState: state,
      ok: false,
      message: 'Đang chịu lệnh CẤM SẢN XUẤT VŨ KHÍ của Hội đồng Quốc tế!',
    };
  }
  const qty = Math.max(1, Math.floor(quantity));
  const def = PRODUCTION_ITEM_DEFS[itemId];
  const unlockCheck = isProductionItemUnlocked(state, itemId);
  if (!unlockCheck.unlocked) {
    return { nextState: state, ok: false, message: unlockCheck.reason || `${def.nameVi} chưa mở khóa.` };
  }

  const caps = getFactoryCapacityStats(state);
  if (def.requiresAirport && !caps.hasAirport) {
    return {
      nextState: state,
      ok: false,
      message: 'Cần xây Sân bay (1 năm) mới được đưa máy bay ra thị trường.',
    };
  }
  if (def.requiresInfra === 'shipyard' && caps.usedShips + qty > caps.maxShips) {
    return {
      nextState: state,
      ok: false,
      message: `Thiếu sức chứa Xưởng đóng tàu (${caps.usedShips}/${caps.maxShips} tàu, mỗi xưởng chứa 2 tàu).`,
    };
  }
  if (def.requiresInfra === 'aircraft_factory' && caps.usedAircraft + qty > caps.maxAircraft) {
    return {
      nextState: state,
      ok: false,
      message: `Thiếu sức chứa Xưởng máy bay (${caps.usedAircraft}/${caps.maxAircraft} máy bay, mỗi xưởng chứa 5 máy bay).`,
    };
  }
  if (def.requiresInfra === 'missile_factory' && caps.usedMissiles + qty > caps.maxMissiles) {
    return {
      nextState: state,
      ok: false,
      message: `Thiếu sức chứa Xưởng tên lửa (${caps.usedMissiles}/${caps.maxMissiles} tên lửa, mỗi xưởng chứa 1 tên lửa).`,
    };
  }

  const totalUsd = def.costUsd * qty;
  if (state.treasury < totalUsd) {
    return {
      nextState: state,
      ok: false,
      message: `Cần $${totalUsd} USD để đặt sản xuất ${qty} ${def.nameVi}.`,
    };
  }

  const nextInv: ResourceInventory = { ...state.resourceInventory };
  for (const [rKey, amt] of Object.entries(def.resourceCost)) {
    const k = rKey as ResourceType;
    const needed = (amt || 0) * qty;
    if ((nextInv[k] || 0) < needed) {
      return {
        nextState: state,
        ok: false,
        message: `Thiếu ${RESOURCE_DEFS[k].nameVi} (cần ${needed}, hiện có ${nextInv[k] || 0}).`,
      };
    }
  }
  for (const [rKey, amt] of Object.entries(def.resourceCost)) {
    const k = rKey as ResourceType;
    nextInv[k] -= (amt || 0) * qty;
  }

  const unitDays = ARMAMENT_UNIT_DAYS[itemId];
  const dateStr = formatSimDate(state.date);
  const existingQueue = [...(state.productionQueue || [])];
  let totalDurationDays = unlockCheck.durationDays;

  if (unitDays && unitDays > 0) {
    const addedDays = unitDays * qty;
    const stackIdx = existingQueue.findIndex((q) => q.itemId === itemId && q.unitDays);
    if (stackIdx >= 0) {
      const prevJob = existingQueue[stackIdx];
      existingQueue[stackIdx] = {
        ...prevJob,
        quantity: prevJob.quantity + qty,
        totalDays: prevJob.totalDays + addedDays,
        remainingDays: prevJob.remainingDays + addedDays,
      };
      totalDurationDays = existingQueue[stackIdx].remainingDays;
    } else {
      const job: ProductionJob = {
        id: `prod-${itemId}-${Date.now()}-${Math.round(Math.random() * 999)}`,
        itemId,
        nameVi: def.nameVi,
        quantity: qty,
        unitDays,
        deliveredQuantity: 0,
        totalDays: addedDays,
        remainingDays: addedDays,
        startedDateStr: dateStr,
      };
      existingQueue.push(job);
      totalDurationDays = addedDays;
    }
  } else {
    const durationDays = unlockCheck.durationDays;
    const job: ProductionJob = {
      id: `prod-${itemId}-${Date.now()}-${Math.round(Math.random() * 999)}`,
      itemId,
      nameVi: def.nameVi,
      quantity: qty,
      totalDays: durationDays,
      remainingDays: durationDays,
      startedDateStr: dateStr,
    };
    existingQueue.push(job);
    totalDurationDays = durationDays;
  }

  const headline = unitDays
    ? `Lên dây chuyền +${qty} ${def.nameVi} (${unitDays} ngày/đơn vị · tổng cộng ${totalDurationDays} ngày)`
    : `Lên dây chuyền +${qty} ${def.nameVi} (Cấp ${unlockCheck.techLevel}/5 · ${Math.round(totalDurationDays / 30)} tháng = ${totalDurationDays} ngày)`;
  const newsItem: NewsItem = {
    id: `prod-start-${itemId}-${Date.now()}-${Math.round(Math.random() * 999)}`,
    dateStr,
    headline,
    summary: unitDays
      ? `${player.nameVi} đặt chế tạo ${qty} ${def.nameVi} (${unitDays} ngày/chiếc). Các đơn cùng loại sẽ tích dồn thời gian và xuất xưởng từng chiếc.`
      : `${player.nameVi} đặt chế tạo ${qty} ${def.nameVi}. Công nghệ cấp ${unlockCheck.techLevel} giúp rút ngắn thời gian sản xuất còn ${Math.round(totalDurationDays / 30)} tháng.`,
    category: 'economy',
    countryId: player.id,
  };

  return {
    ok: true,
    message: headline,
    nextState: {
      ...state,
      treasury: Number((state.treasury - totalUsd).toFixed(2)),
      resourceInventory: nextInv,
      resources: sumInventory(nextInv),
      productionQueue: existingQueue,
      news: [newsItem, ...state.news].slice(0, 60),
      unreadNewsCount: state.unreadNewsCount + 1,
    },
  };
}

export type AidKind = 'money' | 'resource' | 'industrial' | 'military' | 'diplomatic';
export type AidExtraType = keyof IndustrialStock | MilitaryUnitId;

export function sendAidToCountry(
  state: GameState,
  targetCountryId: string,
  aidKind: AidKind,
  amount: number,
  resourceType: ResourceType = 'rice',
  extraType?: AidExtraType,
): { nextState: GameState; ok: boolean; message: string; relationGain: number; travelSeconds: number; travelDays: number; transportType: TransportType } {
  const player = state.countries[state.playerCountryId];
  const target = state.countries[targetCountryId];
  const isLand = Boolean(player && target && isLandRouteBetween(player, target, target.centroidLon, target.centroidLat));
  const bestTransport = getBestUnlockedTransport(state, isLand);
  if (targetCountryId === state.playerCountryId) {
    return {
      nextState: state,
      ok: false,
      message: 'Không thể viện trợ cho chính quốc gia của bạn.',
      relationGain: 0,
      travelSeconds: 0,
      travelDays: 0,
      transportType: bestTransport,
    };
  }
  if (!target || !player) {
    return {
      nextState: state,
      ok: false,
      message: 'Không tìm thấy quốc gia mục tiêu.',
      relationGain: 0,
      travelSeconds: 0,
      travelDays: 0,
      transportType: bestTransport,
    };
  }
  if (hasActiveBan(state, player.id, 'embargo') || hasActiveBan(state, targetCountryId, 'embargo')) {
    return {
      nextState: state,
      ok: false,
      message: 'Bị phong tỏa bởi lệnh CẤM VẬN — không thể chuyển hàng hóa hoặc viện trợ.',
      relationGain: 0,
      travelSeconds: 0,
      travelDays: 0,
      transportType: bestTransport,
    };
  }
  const cleanAmt = Math.max(1, Math.floor(amount));
  const dateStr = formatSimDate(state.date);
  const fromCap = getCountryCapitalCoords(player);
  const toCap = getCountryCapitalCoords(target);
  const distKm = haversineDistanceKm(fromCap.lon, fromCap.lat, toCap.lon, toCap.lat);
  const travelSeconds = computeTransportTravelSeconds(distKm, bestTransport, state.research, isLand);
  const transportName = TRANSPORT_DEFS[bestTransport].nameVi;
  const speedKmh = TRANSPORT_DEFS[bestTransport].speedKmh;

  if (aidKind === 'money') {
    if (state.treasury < cleanAmt) {
      return {
        nextState: state,
        ok: false,
        message: `Ngân khố không đủ $${cleanAmt} USD để viện trợ.`,
        relationGain: 0,
        travelSeconds,
        travelDays: travelSeconds,
        transportType: bestTransport,
      };
    }
    const relationGain = Math.max(1, Math.min(30, Math.round(cleanAmt / 10)));
    const nextRel = Math.min(100, target.relation + relationGain);
    const shipment: AidShipment = {
      id: `aid-usd-${targetCountryId}-${Date.now()}`,
      fromCountryId: player.id,
      toCountryId: targetCountryId,
      aidKind: 'money',
      amount: cleanAmt,
      transportType: bestTransport,
      distanceKm: distKm,
      totalTravelSeconds: travelSeconds,
      remainingSeconds: travelSeconds,
      status: 'in_transit',
    };
    const headline = `${player.nameVi} viện trợ $${cleanAmt} USD cho ${target.nameVi} (+${relationGain} quan hệ)`;
    const newsItem: NewsItem = {
      id: shipment.id,
      dateStr,
      headline,
      summary: `Vận chuyển qua ${transportName} (${speedKmh} km/h · ${travelSeconds} giây · ${distKm} km) giúp quan hệ song phương tăng lên ${nextRel}/100 (${getRelationTierLabel(nextRel)}).`,
      category: 'diplomacy',
      countryId: targetCountryId,
    };
    return {
      ok: true,
      relationGain,
      travelSeconds,
      travelDays: travelSeconds,
      transportType: bestTransport,
      message: `${headline} · ${transportName} (${travelSeconds} giây)`,
      nextState: {
        ...state,
        treasury: Number((state.treasury - cleanAmt).toFixed(2)),
        aidShipments: [shipment, ...(state.aidShipments || [])],
        countries: {
          ...state.countries,
          [targetCountryId]: {
            ...target,
            relation: nextRel,
            status: relationToStatus(nextRel),
          },
        },
        news: [newsItem, ...state.news].slice(0, 60),
        unreadNewsCount: state.unreadNewsCount + 1,
      },
    };
  }

  if (aidKind === 'industrial') {
    const indKey: keyof IndustrialStock =
      extraType && extraType in (state.industrialStock || {})
        ? (extraType as keyof IndustrialStock)
        : 'plastic';
    const currentInd = state.industrialStock?.[indKey] || 0;
    const indLabel =
      indKey === 'car'
        ? 'Ô tô thành phẩm'
        : indKey === 'spacecraft'
          ? 'Tàu vũ trụ'
          : INDUSTRIAL_FACTORY_DEFS[indKey as IndustrialFactoryId]?.productNameVi || indKey;

    if (currentInd < cleanAmt) {
      return {
        nextState: state,
        ok: false,
        message: `Kho công nghiệp không đủ ${cleanAmt} ${indLabel} (hiện có ${currentInd}).`,
        relationGain: 0,
        travelSeconds,
        travelDays: travelSeconds,
        transportType: bestTransport,
      };
    }

    const nextIndStock: IndustrialStock = {
      ...state.industrialStock,
      [indKey]: currentInd - cleanAmt,
    };
    const relationGain = Math.max(2, Math.min(30, Math.round(cleanAmt * 1.4)));
    const nextRel = Math.min(100, target.relation + relationGain);
    const nextGrowth = Math.min(9.5, Number((target.growthRate + 0.1).toFixed(1)));
    const nextGdp = Number((target.gdpB + cleanAmt * 0.05).toFixed(1));
    const shipment: AidShipment = {
      id: `aid-ind-${targetCountryId}-${Date.now()}`,
      fromCountryId: player.id,
      toCountryId: targetCountryId,
      aidKind: 'industrial',
      amount: cleanAmt,
      industrialType: indKey,
      transportType: bestTransport,
      distanceKm: distKm,
      totalTravelSeconds: travelSeconds,
      remainingSeconds: travelSeconds,
      status: 'in_transit',
    };
    const headline = `${player.nameVi} viện trợ ${cleanAmt} ${indLabel} cho ${target.nameVi} (+${relationGain} quan hệ)`;
    const newsItem: NewsItem = {
      id: shipment.id,
      dateStr,
      headline,
      summary: `Lô thiết bị công nghiệp qua ${transportName} (${speedKmh} km/h · ${travelSeconds} giây) giúp ${target.nameVi} tăng tốc sản xuất (+0.1% tăng trưởng, quan hệ ${nextRel}/100).`,
      category: 'diplomacy',
      countryId: targetCountryId,
    };
    return {
      ok: true,
      relationGain,
      travelSeconds,
      travelDays: travelSeconds,
      transportType: bestTransport,
      message: `${headline} · ${transportName} (${travelSeconds} giây)`,
      nextState: {
        ...state,
        industrialStock: nextIndStock,
        aidShipments: [shipment, ...(state.aidShipments || [])],
        countries: {
          ...state.countries,
          [targetCountryId]: {
            ...target,
            relation: nextRel,
            status: relationToStatus(nextRel),
            growthRate: nextGrowth,
            gdpB: nextGdp,
          },
        },
        news: [newsItem, ...state.news].slice(0, 60),
        unreadNewsCount: state.unreadNewsCount + 1,
      },
    };
  }

  if (aidKind === 'military') {
    const unitKey: MilitaryUnitId =
      extraType && extraType in MILITARY_UNIT_DEFS
        ? (extraType as MilitaryUnitId)
        : 'infantry';
    const unitDef = MILITARY_UNIT_DEFS[unitKey];
    const currentUnits = state.military?.[unitKey] || 0;
    if (currentUnits < cleanAmt) {
      return {
        nextState: state,
        ok: false,
        message: `Kho quân sự không đủ ${cleanAmt.toLocaleString('vi-VN')} ${unitDef.nameVi} (hiện có ${currentUnits.toLocaleString('vi-VN')}).`,
        relationGain: 0,
        travelSeconds,
        travelDays: travelSeconds,
        transportType: bestTransport,
      };
    }

    const nextMil: MilitaryInventory = {
      ...state.military,
      [unitKey]: currentUnits - cleanAmt,
    };
    const transferredPower = Math.max(200, Math.round(cleanAmt * Math.max(1, unitDef.attack) * 0.8));
    const relationGain = Math.max(3, Math.min(30, Math.round(Math.log10(Math.max(100, transferredPower)) * 4)));
    const nextRel = Math.min(100, target.relation + relationGain);
    const shipment: AidShipment = {
      id: `aid-mil-${targetCountryId}-${Date.now()}`,
      fromCountryId: player.id,
      toCountryId: targetCountryId,
      aidKind: 'military',
      amount: cleanAmt,
      militaryUnitType: unitKey,
      transportType: bestTransport,
      distanceKm: distKm,
      totalTravelSeconds: travelSeconds,
      remainingSeconds: travelSeconds,
      status: 'in_transit',
    };
    const headline = `${player.nameVi} chi viện ${cleanAmt.toLocaleString('vi-VN')} ${unitDef.nameVi} cho ${target.nameVi} (+${relationGain} quan hệ)`;
    const newsItem: NewsItem = {
      id: shipment.id,
      dateStr,
      headline,
      summary: `Chuyến khí tài qua ${transportName} (${speedKmh} km/h · ${travelSeconds} giây) tăng cường +${formatMilitaryPower(transferredPower)} sức mạnh cho ${target.nameVi}.`,
      category: 'diplomacy',
      countryId: targetCountryId,
    };
    const nextState: GameState = {
      ...state,
      military: nextMil,
      aidShipments: [shipment, ...(state.aidShipments || [])],
      countries: {
        ...state.countries,
        [targetCountryId]: {
          ...target,
          relation: nextRel,
          status: relationToStatus(nextRel),
          militaryPower: target.militaryPower + transferredPower,
        },
      },
      news: [newsItem, ...state.news].slice(0, 60),
      unreadNewsCount: state.unreadNewsCount + 1,
    };
    nextState.countries[player.id] = {
      ...nextState.countries[player.id],
      militaryPower: getPlayerMilitaryPower(nextState).totalPower,
    };
    return {
      ok: true,
      relationGain,
      travelSeconds,
      travelDays: travelSeconds,
      transportType: bestTransport,
      message: `${headline} · ${transportName} (${travelSeconds} giây)`,
      nextState,
    };
  }

  if (aidKind === 'diplomatic') {
    if (state.diplomaticPoints < cleanAmt) {
      return {
        nextState: state,
        ok: false,
        message: `Cần ${cleanAmt} điểm ngoại giao để cử phái đoàn cố vấn kỹ thuật.`,
        relationGain: 0,
        travelSeconds,
        travelDays: travelSeconds,
        transportType: bestTransport,
      };
    }
    const relationGain = Math.max(4, Math.min(30, Math.round(cleanAmt * 1.4)));
    const nextRel = Math.min(100, target.relation + relationGain);
    const nextGrowth = Math.min(9.5, Number((target.growthRate + 0.1).toFixed(1)));
    const dipSeconds = Math.max(2, travelSeconds);
    const shipment: AidShipment = {
      id: `aid-dip-${targetCountryId}-${Date.now()}`,
      fromCountryId: player.id,
      toCountryId: targetCountryId,
      aidKind: 'diplomatic',
      amount: cleanAmt,
      transportType: bestTransport,
      distanceKm: distKm,
      totalTravelSeconds: dipSeconds,
      remainingSeconds: dipSeconds,
      status: 'in_transit',
    };
    const headline = `${player.nameVi} hỗ trợ kỹ thuật & cố vấn (${cleanAmt} ĐNG) cho ${target.nameVi} (+${relationGain} quan hệ)`;
    const newsItem: NewsItem = {
      id: shipment.id,
      dateStr,
      headline,
      summary: `Phái đoàn chuyên gia từ ${player.nameVi} hỗ trợ cải cách cho ${target.nameVi}, nâng quan hệ lên ${nextRel}/100 (${getRelationTierLabel(nextRel)}).`,
      category: 'diplomacy',
      countryId: targetCountryId,
    };
    return {
      ok: true,
      relationGain,
      travelSeconds: shipment.totalTravelSeconds,
      travelDays: shipment.totalTravelSeconds,
      transportType: bestTransport,
      message: `${headline} (${shipment.totalTravelSeconds} giây)`,
      nextState: {
        ...state,
        diplomaticPoints: state.diplomaticPoints - cleanAmt,
        aidShipments: [shipment, ...(state.aidShipments || [])],
        countries: {
          ...state.countries,
          [targetCountryId]: {
            ...target,
            relation: nextRel,
            status: relationToStatus(nextRel),
            growthRate: nextGrowth,
          },
        },
        news: [newsItem, ...state.news].slice(0, 60),
        unreadNewsCount: state.unreadNewsCount + 1,
      },
    };
  }

  const currentStock = state.resourceInventory[resourceType] || 0;
  if (currentStock < cleanAmt) {
    return {
      nextState: state,
      ok: false,
      message: `Kho không đủ ${cleanAmt} ${RESOURCE_DEFS[resourceType].nameVi} (hiện có ${currentStock}).`,
      relationGain: 0,
      travelSeconds,
      travelDays: travelSeconds,
      transportType: bestTransport,
    };
  }

  const nextInv: ResourceInventory = {
    ...state.resourceInventory,
    [resourceType]: currentStock - cleanAmt,
  };
  const relationGain = Math.max(1, Math.min(30, Math.round(cleanAmt / 5)));
  const nextRel = Math.min(100, target.relation + relationGain);
  const shipment: AidShipment = {
    id: `aid-res-${targetCountryId}-${Date.now()}`,
    fromCountryId: player.id,
    toCountryId: targetCountryId,
    aidKind: 'resource',
    amount: cleanAmt,
    resourceType,
    transportType: bestTransport,
    distanceKm: distKm,
    totalTravelSeconds: travelSeconds,
    remainingSeconds: travelSeconds,
    status: 'in_transit',
  };
  const headline = `${player.nameVi} viện trợ ${cleanAmt} ${RESOURCE_DEFS[resourceType].nameVi} cho ${target.nameVi} (+${relationGain} quan hệ)`;
  const newsItem: NewsItem = {
    id: shipment.id,
    dateStr,
    headline,
    summary: `Chuyến hàng ${transportName} (${speedKmh} km/h · ${travelSeconds} giây · ${distKm} km) tiếp sức cho ${target.nameVi}, nâng quan hệ lên ${nextRel}/100 (${getRelationTierLabel(nextRel)}).`,
    category: 'diplomacy',
    countryId: targetCountryId,
  };

  return {
    ok: true,
    relationGain,
    travelSeconds,
    travelDays: travelSeconds,
    transportType: bestTransport,
    message: `${headline} · ${transportName} (${travelSeconds} giây)`,
    nextState: {
      ...state,
      resourceInventory: nextInv,
      resources: sumInventory(nextInv),
      aidShipments: [shipment, ...(state.aidShipments || [])],
      countries: {
        ...state.countries,
        [targetCountryId]: {
          ...target,
          relation: nextRel,
          status: relationToStatus(nextRel),
        },
      },
      news: [newsItem, ...state.news].slice(0, 60),
      unreadNewsCount: state.unreadNewsCount + 1,
    },
  };
}

export type PlayerAidRequestKind = 'food' | 'money' | 'military';

export interface AidRequestPreview {
  chancePct: number;
  cooldownRemainingDays: number;
  eligible: boolean;
  reason?: string;
  estimatedSummary: string;
  foodRice: number;
  foodCrops: number;
  moneyUsd: number;
  militaryInfantry: number;
  militaryArtillery: number;
}

export function evaluateAidRequestPreview(
  state: Pick<GameState, 'playerCountryId' | 'countries' | 'totalDays' | 'aidRequestCooldownDays' | 'activeBans'>,
  targetCountryId: string,
  reqKind: PlayerAidRequestKind,
): AidRequestPreview {
  const target = state.countries[targetCountryId];
  const empty: AidRequestPreview = {
    chancePct: 0,
    cooldownRemainingDays: 0,
    eligible: false,
    estimatedSummary: '',
    foodRice: 0,
    foodCrops: 0,
    moneyUsd: 0,
    militaryInfantry: 0,
    militaryArtillery: 0,
  };
  if (!target || target.id === state.playerCountryId || target.mergedIntoCountryId) {
    return { ...empty, reason: 'Quốc gia không hợp lệ để yêu cầu viện trợ.' };
  }
  const cooldownUntil = state.aidRequestCooldownDays?.[targetCountryId] ?? 0;
  const cooldownRemainingDays = Math.max(0, cooldownUntil - state.totalDays);

  if (target.atWarWithPlayer) {
    return { ...empty, cooldownRemainingDays, reason: 'Đang trong tình trạng chiến tranh.' };
  }
  if (hasActiveBan(state, state.playerCountryId, 'embargo') || hasActiveBan(state, targetCountryId, 'embargo')) {
    return { ...empty, cooldownRemainingDays, reason: 'Bị phong tỏa bởi lệnh CẤM VẬN.' };
  }

  const rel = target.relation;
  let chancePct = 0;
  if (rel < 35) {
    chancePct = 0;
  } else if (rel < 50) {
    chancePct = 15 + (rel - 35) * 1.6;
  } else if (rel < 75) {
    chancePct = 42 + (rel - 50) * 1.45;
  } else {
    chancePct = 80 + (rel - 75) * 0.65;
  }
  if (target.hasAlliance) chancePct += 8;
  if (target.hasTradePact) chancePct += 4;
  if (target.hasEmbassy) chancePct += 4;
  if (target.sanctioned) chancePct -= 25;
  chancePct = rel < 35 ? 0 : Math.max(5, Math.min(96, Math.round(chancePct)));

  const tierMult = target.wealthTier === 'rich' ? 1.5 : target.wealthTier === 'medium' ? 1.0 : 0.65;
  const relScale = 0.6 + Math.max(0, rel - 30) / 70;
  const foodRice = Math.max(15, Math.round(28 * tierMult * relScale));
  const foodCrops = Math.max(15, Math.round(26 * tierMult * relScale));
  const moneyUsd = Math.max(15, Math.round(45 * tierMult * relScale));
  const militaryInfantry = Math.max(2500, Math.round(7500 * tierMult * relScale));
  const militaryArtillery = rel >= 60 && target.wealthTier !== 'poor' ? Math.max(10, Math.round(20 * tierMult)) : 0;

  const estimatedSummary =
    reqKind === 'food'
      ? `+${foodRice} Lúa & +${foodCrops} Cây lương thực`
      : reqKind === 'money'
        ? `+$${moneyUsd} USD ngân sách`
        : `+${militaryInfantry.toLocaleString('vi-VN')} Bộ binh${militaryArtillery > 0 ? ` & +${militaryArtillery} Pháo` : ''}`;

  const eligible = rel >= 35 && cooldownRemainingDays === 0;
  const reason =
    cooldownRemainingDays > 0
      ? `Chờ ${cooldownRemainingDays} ngày trước khi yêu cầu lại.`
      : rel < 35
        ? 'Cần quan hệ tối thiểu ≥ 35 để đề nghị viện trợ.'
        : undefined;

  return {
    chancePct,
    cooldownRemainingDays,
    eligible,
    reason,
    estimatedSummary,
    foodRice,
    foodCrops,
    moneyUsd,
    militaryInfantry,
    militaryArtillery,
  };
}

export function requestAidFromCountry(
  state: GameState,
  targetCountryId: string,
  reqKind: PlayerAidRequestKind,
  rng: () => number = Math.random,
): {
  nextState: GameState;
  ok: boolean;
  accepted: boolean;
  message: string;
} {
  const player = state.countries[state.playerCountryId];
  const target = state.countries[targetCountryId];
  if (!player || !target) {
    return { nextState: state, ok: false, accepted: false, message: 'Không tìm thấy quốc gia mục tiêu.' };
  }

  const preview = evaluateAidRequestPreview(state, targetCountryId, reqKind);
  if (preview.cooldownRemainingDays > 0) {
    return {
      nextState: state,
      ok: false,
      accepted: false,
      message: `${target.nameVi} cần ${preview.cooldownRemainingDays} ngày nữa mới có thể tiếp nhận đề nghị viện trợ mới.`,
    };
  }
  if (target.atWarWithPlayer || hasActiveBan(state, player.id, 'embargo') || hasActiveBan(state, targetCountryId, 'embargo')) {
    return {
      nextState: state,
      ok: false,
      accepted: false,
      message: preview.reason || 'Không thể yêu cầu viện trợ do chiến tranh hoặc lệnh cấm vận.',
    };
  }
  if (reqKind === 'military' && hasActiveBan(state, player.id, 'military_ban')) {
    return {
      nextState: state,
      ok: false,
      accepted: false,
      message: 'Đang chịu lệnh CẤM QUÂN SỰ — không thể tiếp nhận viện trợ quân sự.',
    };
  }

  const dateStr = formatSimDate(state.date);
  const nextCooldowns = {
    ...(state.aidRequestCooldownDays || {}),
    [targetCountryId]: state.totalDays + 15,
  };

  if (target.relation < 35) {
    const nextRel = Math.max(0, target.relation - 2);
    return {
      nextState: {
        ...state,
        aidRequestCooldownDays: nextCooldowns,
        countries: {
          ...state.countries,
          [targetCountryId]: {
            ...target,
            relation: nextRel,
            status: relationToStatus(nextRel),
          },
        },
      },
      ok: false,
      accepted: false,
      message: `${target.nameVi} từ chối thẳng thừng vì quan hệ quá thấp (${target.relation}/100 < 35).`,
    };
  }

  const roll = rng() * 100;
  const accepted = roll < preview.chancePct;

  if (!accepted) {
    const nextRel = Math.max(0, target.relation - 2);
    const newsItem: NewsItem = {
      id: `req-aid-no-${targetCountryId}-${state.totalDays}-${Date.now()}`,
      dateStr,
      headline: `${target.nameVi} từ chối đề nghị viện trợ của ${player.nameVi}`,
      summary: `Với quan hệ ${target.relation}/100 (tỉ lệ đồng ý ${preview.chancePct}%), ${target.nameVi} chưa thể giải ngân gói hỗ trợ lần này.`,
      category: 'diplomacy',
      countryId: targetCountryId,
    };
    return {
      nextState: {
        ...state,
        aidRequestCooldownDays: nextCooldowns,
        countries: {
          ...state.countries,
          [targetCountryId]: {
            ...target,
            relation: nextRel,
            status: relationToStatus(nextRel),
          },
        },
        news: [newsItem, ...state.news].slice(0, 60),
        unreadNewsCount: state.unreadNewsCount + 1,
      },
      ok: false,
      accepted: false,
      message: `${target.nameVi} từ chối yêu cầu viện trợ (tỉ lệ theo quan hệ ${target.relation}/100 là ${preview.chancePct}%).`,
    };
  }

  const fromCap = getCountryCapitalCoords(target);
  const toCap = getCountryCapitalCoords(player);
  const isLand = isLandRouteBetween(target, player, toCap.lon, toCap.lat);
  const aiTransport = getAiCountryTransport(target, state.date.year, isLand);
  const distKm = haversineDistanceKm(fromCap.lon, fromCap.lat, toCap.lon, toCap.lat);
  const travelSeconds = computeTransportTravelSeconds(distKm, aiTransport, [], isLand);

  const nextInv: ResourceInventory = { ...state.resourceInventory };
  let nextTreasury = state.treasury;
  let nextMil: MilitaryInventory = { ...state.military };
  let aidKindShipment: AidShipment['aidKind'] = 'money';
  let shipAmt = preview.moneyUsd;

  if (reqKind === 'food') {
    aidKindShipment = 'resource';
    nextInv.rice = (nextInv.rice || 0) + preview.foodRice;
    nextInv.crops = (nextInv.crops || 0) + preview.foodCrops;
    shipAmt = preview.foodRice + preview.foodCrops;
  } else if (reqKind === 'money') {
    aidKindShipment = 'money';
    nextTreasury = Number((state.treasury + preview.moneyUsd).toFixed(2));
    shipAmt = preview.moneyUsd;
  } else {
    aidKindShipment = 'military';
    nextMil = {
      ...state.military,
      infantry: (state.military.infantry || 0) + preview.militaryInfantry,
      artillery: (state.military.artillery || 0) + preview.militaryArtillery,
    };
    shipAmt = preview.militaryInfantry + preview.militaryArtillery;
  }

  const shipment: AidShipment = {
    id: `req-aid-${reqKind}-${targetCountryId}-${Date.now()}`,
    fromCountryId: targetCountryId,
    toCountryId: player.id,
    aidKind: aidKindShipment,
    amount: shipAmt,
    resourceType: reqKind === 'food' ? 'rice' : undefined,
    militaryUnitType: reqKind === 'military' ? 'infantry' : undefined,
    transportType: aiTransport,
    distanceKm: distKm,
    totalTravelSeconds: travelSeconds,
    remainingSeconds: travelSeconds,
    status: 'in_transit',
  };

  const nextRel = Math.max(0, target.relation - 1);
  const nextCountries: Record<string, CountryRuntimeState> = {
    ...state.countries,
    [targetCountryId]: {
      ...target,
      relation: nextRel,
      status: relationToStatus(nextRel),
    },
  };

  const newsItem: NewsItem = {
    id: shipment.id,
    dateStr,
    headline: `${target.nameVi} chấp thuận viện trợ ${preview.estimatedSummary} cho ${player.nameVi}!`,
    summary: `Dựa trên quan hệ ${target.relation}/100, đoàn vận tải ${TRANSPORT_DEFS[aiTransport].nameVi} (${TRANSPORT_DEFS[aiTransport].speedKmh} km/h · ${travelSeconds} giây) đã lên đường chi viện.`,
    category: 'diplomacy',
    countryId: targetCountryId,
  };

  const nextState: GameState = {
    ...state,
    treasury: nextTreasury,
    resourceInventory: nextInv,
    resources: sumInventory(nextInv),
    military: nextMil,
    aidRequestCooldownDays: nextCooldowns,
    aidShipments: [shipment, ...(state.aidShipments || [])],
    countries: nextCountries,
    news: [newsItem, ...state.news].slice(0, 60),
    unreadNewsCount: state.unreadNewsCount + 1,
  };

  if (reqKind === 'military' && nextState.countries[player.id]) {
    nextState.countries[player.id] = {
      ...nextState.countries[player.id],
      militaryPower: getPlayerMilitaryPower(nextState).totalPower,
    };
  }

  return {
    nextState,
    ok: true,
    accepted: true,
    message: `${target.nameVi} đồng ý viện trợ ${preview.estimatedSummary} (${travelSeconds} giây)!`,
  };
}

export function maybeTriggerNaturalDisaster(
  state: Pick<GameState, 'playerCountryId' | 'date' | 'totalDays' | 'treasury' | 'approval'>,
  countries: Record<string, CountryRuntimeState>,
  inventory: ResourceInventory,
  rng: () => number = Math.random,
): {
  nextCountries: Record<string, CountryRuntimeState>;
  nextTreasury: number;
  nextApproval: number;
  newsItem: NewsItem | null;
} {
  if (state.totalDays < 4 || rng() >= 0.04) {
    return {
      nextCountries: countries,
      nextTreasury: state.treasury,
      nextApproval: state.approval,
      newsItem: null,
    };
  }

  const allActive = Object.values(countries).filter((c) => !c.mergedIntoCountryId);
  const foreignPool = allActive.filter((c) => c.id !== state.playerCountryId);
  const player = countries[state.playerCountryId];
  const hitPlayer =
    Boolean(player) &&
    state.totalDays >= 12 &&
    state.treasury >= 40 &&
    rng() < 0.22;

  const target = hitPlayer
    ? player
    : foreignPool.length > 0
      ? foreignPool[Math.floor(rng() * foreignPool.length)]
      : player;

  if (!target) {
    return {
      nextCountries: countries,
      nextTreasury: state.treasury,
      nextApproval: state.approval,
      newsItem: null,
    };
  }

  const templates = [
    {
      name: 'Siêu bão nhiệt đới',
      desc: 'giật mạnh gây ngập úng ven biển và hư hại hạ tầng sản xuất',
      usdCost: 18,
      resLoss: { wood: 14, rice: 10 } as Partial<Record<ResourceType, number>>,
      approvalHit: 1.5,
    },
    {
      name: 'Lũ lụt nghiêm trọng',
      desc: 'làm ngập diện rộng vùng đồng bằng, ảnh hưởng mùa màng và giao thông',
      usdCost: 15,
      resLoss: { rice: 14, crops: 12 } as Partial<Record<ResourceType, number>>,
      approvalHit: 1.4,
    },
    {
      name: 'Động đất mạnh',
      desc: 'làm rung chuyển đô thị, hư hại công trình dân sinh và khai khoáng',
      usdCost: 26,
      resLoss: { stone: 18, iron: 8, wood: 10 } as Partial<Record<ResourceType, number>>,
      approvalHit: 2.0,
    },
    {
      name: 'Hạn hán kéo dài',
      desc: 'làm cạn kiệt nguồn nước tưới tiêu và sụt giảm sản lượng nông nghiệp',
      usdCost: 12,
      resLoss: { crops: 16, rice: 12 } as Partial<Record<ResourceType, number>>,
      approvalHit: 1.2,
    },
  ];
  const tpl = templates[Math.floor(rng() * templates.length)];
  const dateStr = formatSimDate(state.date);

  if (target.id === state.playerCountryId) {
    const actualUsdCost = Math.min(state.treasury, tpl.usdCost);
    const nextTreasury = Math.max(0, Number((state.treasury - actualUsdCost).toFixed(2)));
    const nextApproval = Math.max(10, Number((state.approval - tpl.approvalHit).toFixed(1)));
    const lossParts: string[] = [`-$${actualUsdCost} USD cứu trợ`];
    for (const [rk, amt] of Object.entries(tpl.resLoss)) {
      const k = rk as ResourceType;
      const take = Math.min(inventory[k] || 0, amt || 0);
      if (take > 0) {
        inventory[k] = Number(((inventory[k] || 0) - take).toFixed(2));
        lossParts.push(`-${take} ${RESOURCE_DEFS[k].nameVi}`);
      }
    }
    const newsItem: NewsItem = {
      id: `disaster-${target.id}-${state.totalDays}`,
      dateStr,
      headline: `Thiên tai: ${tpl.name} đổ bộ vào ${target.nameVi}!`,
      summary: `Trận ${tpl.name.toLowerCase()} ${tpl.desc}. Thiệt hại: ${lossParts.join(', ')} và -${tpl.approvalHit}% hài lòng dân.`,
      category: 'disaster',
      countryId: target.id,
    };
    return {
      nextCountries: countries,
      nextTreasury,
      nextApproval,
      newsItem,
    };
  }

  const nextCountries: Record<string, CountryRuntimeState> = {
    ...countries,
    [target.id]: {
      ...target,
      gdpB: Math.max(0.1, Number((target.gdpB * 0.992).toFixed(1))),
    },
  };
  const newsItem: NewsItem = {
    id: `disaster-${target.id}-${state.totalDays}`,
    dateStr,
    headline: `Thiên tai quốc tế: ${tpl.name} tàn phá ${target.nameVi}`,
    summary: `${tpl.name} ${tpl.desc}, khiến GDP của ${target.nameVi} sụt giảm nhẹ.`,
    category: 'disaster',
    countryId: target.id,
  };
  return {
    nextCountries,
    nextTreasury: state.treasury,
    nextApproval: state.approval,
    newsItem,
  };
}

export function passSecurityResolution(
  state: GameState,
  resolutionType: 'peacekeeping' | 'ceasefire' | 'sanction' | 'humanitarian',
  targetCountryId?: string,
  conflictId?: string,
): { nextState: GameState; ok: boolean; message: string } {
  const dateStr = formatSimDate(state.date);
  const player = state.countries[state.playerCountryId];
  const permanentMembers = ['840', '826', '250', '643', '156'];
  const yesVotes = permanentMembers.filter((id) => {
    if (id === state.playerCountryId) return true;
    const c = state.countries[id];
    return !c || c.relation >= 35;
  }).length;
  const noVotes = permanentMembers.length - yesVotes;

  if (resolutionType === 'ceasefire') {
    const cf = (state.conflicts || []).find((c) => c.id === conflictId && !c.resolved);
    if (!cf) {
      return { nextState: state, ok: false, message: 'Không tìm thấy xung đột đang diễn ra để áp dụng lệnh ngừng bắn.' };
    }
    if (state.diplomaticPoints < 12 || state.treasury < 15) {
      return { nextState: state, ok: false, message: 'Cần 12 điểm ngoại giao và $15 USD để trình nghị quyết ngừng bắn.' };
    }
    const resRecord: SecurityResolution = {
      id: `unsc-${Date.now()}`,
      title: `Nghị quyết Ngừng bắn HĐBA: ${cf.title}`,
      type: 'ceasefire',
      conflictId: cf.id,
      dateStr,
      passed: true,
      yesVotes: Math.max(3, yesVotes),
      noVotes: Math.min(2, noVotes),
    };
    const otherId = cf.countryAId === state.playerCountryId ? cf.countryBId : cf.countryAId;
    const other = state.countries[otherId];
    const nextCountries = other
      ? {
          ...state.countries,
          [other.id]: {
            ...other,
            relation: Math.min(100, other.relation + 12),
            status: relationToStatus(Math.min(100, other.relation + 12)),
            atWarWithPlayer: false,
          },
        }
      : state.countries;

    const newsItem: NewsItem = {
      id: resRecord.id,
      dateStr,
      headline: `HĐBA LHQ thông qua Lệnh ngừng bắn (${resRecord.yesVotes}/5 phiếu)`,
      summary: `Xung đột "${cf.title}" chính thức hạ nhiệt theo nghị quyết của Hội đồng Bảo an Liên Hợp Quốc.`,
      category: 'organization',
    };

    return {
      ok: true,
      message: 'HĐBA đã thông qua nghị quyết ngừng bắn!',
      nextState: {
        ...state,
        treasury: Number((state.treasury - 15).toFixed(2)),
        diplomaticPoints: state.diplomaticPoints - 12,
        conflicts: state.conflicts.map((c) =>
          c.id === cf.id ? { ...c, resolved: true, resolution: 'agreement' } : c,
        ),
        countries: nextCountries,
        securityResolutions: [resRecord, ...(state.securityResolutions || [])].slice(0, 20),
        news: [newsItem, ...state.news].slice(0, 60),
        unreadNewsCount: state.unreadNewsCount + 1,
      },
    };
  }

  if (resolutionType === 'peacekeeping') {
    if (state.diplomaticPoints < 15 || state.treasury < 20) {
      return { nextState: state, ok: false, message: 'Cần 15 điểm ngoại giao và $20 USD để triển khai Mũ nồi xanh.' };
    }
    const nextOccupied = (state.occupiedProvinces || []).map((op) => {
      if (op.integrated) return op;
      const nextL = Math.min(100, op.loyalty + 16);
      return { ...op, loyalty: nextL, integrated: nextL >= 100 };
    });
    const resRecord: SecurityResolution = {
      id: `unsc-pk-${Date.now()}`,
      title: 'Phái bộ Gìn giữ Hòa bình LHQ (Mũ nồi xanh)',
      type: 'peacekeeping',
      dateStr,
      passed: true,
      yesVotes: Math.max(4, yesVotes),
      noVotes: Math.min(1, noVotes),
    };
    const newsItem: NewsItem = {
      id: resRecord.id,
      dateStr,
      headline: 'HĐBA triển khai lực lượng Gìn giữ Hòa bình (+16% ổn định lãnh thổ)',
      summary: `${player?.nameVi ?? 'Quốc gia'} phối hợp cùng LHQ ổn định dân cư tại các khu vực mới tiếp quản.`,
      category: 'organization',
    };
    return {
      ok: true,
      message: 'Đã triển khai lực lượng Mũ nồi xanh ổn định dân cư (+16% lòng dân)!',
      nextState: {
        ...state,
        treasury: Number((state.treasury - 20).toFixed(2)),
        diplomaticPoints: state.diplomaticPoints - 15,
        occupiedProvinces: nextOccupied,
        securityResolutions: [resRecord, ...(state.securityResolutions || [])].slice(0, 20),
        news: [newsItem, ...state.news].slice(0, 60),
        unreadNewsCount: state.unreadNewsCount + 1,
      },
    };
  }

  if (resolutionType === 'sanction') {
    const target = targetCountryId ? state.countries[targetCountryId] : undefined;
    if (!target || target.id === state.playerCountryId) {
      return { nextState: state, ok: false, message: 'Hãy chọn quốc gia mục tiêu hợp lệ.' };
    }
    if (state.diplomaticPoints < 14) {
      return { nextState: state, ok: false, message: 'Cần 14 điểm ngoại giao để thông qua lệnh cấm vận HĐBA.' };
    }
    const nextRel = Math.max(0, target.relation - 20);
    const resRecord: SecurityResolution = {
      id: `unsc-san-${Date.now()}`,
      title: `Nghị quyết Cấm vận Quốc tế đối với ${target.nameVi}`,
      type: 'sanction',
      targetCountryId: target.id,
      dateStr,
      passed: true,
      yesVotes: Math.max(3, yesVotes),
      noVotes: Math.min(2, noVotes),
    };
    const newsItem: NewsItem = {
      id: resRecord.id,
      dateStr,
      headline: `HĐBA thông qua Cấm vận đối với ${target.nameVi}`,
      summary: `Sức mạnh quân sự triển khai của ${target.nameVi} bị hạn chế bởi nghị quyết trừng phạt quốc tế.`,
      category: 'diplomacy',
      countryId: target.id,
    };
    return {
      ok: true,
      message: `HĐBA đã ban hành lệnh cấm vận với ${target.nameVi}!`,
      nextState: {
        ...state,
        diplomaticPoints: state.diplomaticPoints - 14,
        countries: {
          ...state.countries,
          [target.id]: {
            ...target,
            sanctioned: true,
            relation: nextRel,
            status: relationToStatus(nextRel),
            militaryPower: Math.max(1000, Math.round(target.militaryPower * 0.85)),
          },
        },
        securityResolutions: [resRecord, ...(state.securityResolutions || [])].slice(0, 20),
        news: [newsItem, ...state.news].slice(0, 60),
        unreadNewsCount: state.unreadNewsCount + 1,
      },
    };
  }

  // Humanitarian relief
  if (state.treasury < 25) {
    return { nextState: state, ok: false, message: 'Cần $25 USD đóng góp Quỹ Nhân đạo Liên Hợp Quốc.' };
  }
  const nextApproval = Math.min(98, Number((state.approval + 6).toFixed(1)));
  const resRecord: SecurityResolution = {
    id: `unsc-hum-${Date.now()}`,
    title: 'Chương trình Cứu trợ Nhân đạo & Y tế Toàn cầu',
    type: 'humanitarian',
    dateStr,
    passed: true,
    yesVotes: 5,
    noVotes: 0,
  };
  const newsItem: NewsItem = {
    id: resRecord.id,
    dateStr,
    headline: 'Quỹ Nhân đạo LHQ thúc đẩy an sinh (+6% Hài lòng dân)',
    summary: `Hợp tác nhân đạo giúp củng cố niềm tin xã hội và nâng uy tín quốc tế.`,
    category: 'organization',
  };
  return {
    ok: true,
    message: 'Thông qua Gói Nhân đạo LHQ (+6% Hài lòng dân, +5 Điểm ngoại giao)!',
    nextState: {
      ...state,
      treasury: Number((state.treasury - 25).toFixed(2)),
      approval: nextApproval,
      diplomaticPoints: Math.min(180, state.diplomaticPoints + 5),
      securityResolutions: [resRecord, ...(state.securityResolutions || [])].slice(0, 20),
      news: [newsItem, ...state.news].slice(0, 60),
      unreadNewsCount: state.unreadNewsCount + 1,
    },
  };
}

export function applyToOrganization(
  state: GameState,
  orgId: string,
): { nextState: GameState; result: OrgElectionResult | null; message: string } {
  const org = state.organizations.find((o) => o.id === orgId);
  const player = state.countries[state.playerCountryId];
  if (!org || !player) {
    return { nextState: state, result: null, message: 'Không tìm thấy tổ chức quốc tế.' };
  }
  if (org.joined) {
    return { nextState: state, result: org.lastElection, message: 'Quốc gia của bạn đã là thành viên.' };
  }

  const dateStr = formatSimDate(state.date);
  const ballots: OrgVoteRecord[] = org.memberIds.map((mId) => {
    const member = state.countries[mId];
    const rel = member?.relation ?? INITIAL_RELATION;
    const votedYes = rel >= 55 || (rel >= 48 && Boolean(member?.hasTradePact));
    const reason = votedYes
      ? rel >= 60
        ? 'Quan hệ thân thiện'
        : 'Có hiệp định thương mại'
      : rel < 25
        ? 'Quan hệ căng thẳng/thù địch'
        : 'Quan hệ chưa đủ tin cậy (cần ≥ 55)';
    return {
      countryId: mId,
      relation: rel,
      votedYes,
      reason,
    };
  });

  const yesVotes = ballots.filter((b) => b.votedYes).length;
  const noVotes = ballots.length - yesVotes;
  const admitted = yesVotes > ballots.length / 2;

  const electionResult: OrgElectionResult = {
    admitted,
    yesVotes,
    noVotes,
    totalVotes: ballots.length,
    ballots,
    dateStr,
  };

  const nextOrgs = state.organizations.map((o) =>
    o.id === orgId
      ? {
          ...o,
          joined: admitted,
          memberIds:
            admitted && !o.memberIds.includes(player.id)
              ? [...o.memberIds, player.id]
              : o.memberIds,
          lastElection: electionResult,
        }
      : o,
  );

  const tradeCount = Object.values(state.countries).filter((c) => c.hasTradePact).length;
  const joinedCount = nextOrgs.filter((o) => o.joined).length;
  const rates = calculateEconomicRates(
    state.taxes,
    state.publicSpending,
    state.research.filter((r) => r.completed),
    tradeCount,
    joinedCount,
    state.approval,
    state.playerIdeology,
  );

  const newsItem: NewsItem = {
    id: `org-vote-${org.id}-${Date.now()}`,
    dateStr,
    headline: admitted
      ? `${player.nameVi} trúng cử gia nhập ${org.acronym} (${yesVotes}/${ballots.length} phiếu thuận)`
      : `${player.nameVi} chưa đủ phiếu gia nhập ${org.acronym} (${yesVotes}/${ballots.length} phiếu thuận)`,
    summary: admitted
      ? `Cuộc bỏ phiếu của ${org.name} đã thông qua tư cách thành viên cho ${player.nameVi}.`
      : `Cần cải thiện quan hệ (≥ 55) với đa số các nước thành viên để vượt qua bỏ phiếu.`,
    category: 'organization',
    countryId: player.id,
  };

  return {
    result: electionResult,
    message: newsItem.headline,
    nextState: {
      ...state,
      organizations: nextOrgs,
      gdpGrowthRate: rates.gdpGrowthRate,
      news: [newsItem, ...state.news].slice(0, 60),
      unreadNewsCount: state.unreadNewsCount + 1,
    },
  };
}

export function performDiplomaticAction(
  state: GameState,
  targetCountryId: string,
  action: 'improve' | 'trade' | 'alliance' | 'sanction',
): { nextState: GameState; message: string; ok: boolean } {
  if (targetCountryId === state.playerCountryId) {
    return { nextState: state, message: 'Không thể ngoại giao với chính quốc gia của bạn.', ok: false };
  }
  const target = state.countries[targetCountryId];
  const player = state.countries[state.playerCountryId];
  if (!target || !player) {
    return { nextState: state, message: 'Không tìm thấy quốc gia mục tiêu.', ok: false };
  }

  const dateStr = formatSimDate(state.date);
  let costDip = 0;
  let relDelta = 0;
  let hasTradePact = target.hasTradePact;
  let hasAlliance = target.hasAlliance;
  let sanctioned = target.sanctioned;
  let goodwillSent = target.goodwillSent;
  let headline = '';
  let summary = '';

  if (action === 'improve') {
    if (target.goodwillSent) {
      return {
        nextState: state,
        message: `Đã cử phái đoàn thiện chí tới ${target.nameVi} (chỉ được 1 lần mỗi quốc gia).`,
        ok: false,
      };
    }
    costDip = 0;
    goodwillSent = true;
    relDelta = 12;
    headline = `${player.nameVi} cử phái đoàn thiện chí tới ${target.nameVi}`;
    summary = `Chuyến thăm ngoại giao (miễn phí điểm, 1 lần duy nhất) nâng quan hệ lên ${Math.min(100, target.relation + relDelta)}.`;
  } else if (action === 'trade') {
    if (hasActiveBan(state, player.id, 'embargo') || hasActiveBan(state, targetCountryId, 'embargo')) {
      return {
        nextState: state,
        message: 'Lệnh CẤM VẬN đang có hiệu lực — không thể ký kết Hiệp định Thương mại!',
        ok: false,
      };
    }
    costDip = 15;
    if (hasTradePact) {
      return { nextState: state, message: 'Đã ký hiệp định thương mại với quốc gia này.', ok: false };
    }
    if (state.diplomaticPoints < costDip) {
      return { nextState: state, message: 'Cần 15 điểm ngoại giao.', ok: false };
    }
    if (target.relation < 55) {
      return { nextState: state, message: 'Quan hệ cần đạt tối thiểu 55 để ký hiệp định thương mại.', ok: false };
    }
    hasTradePact = true;
    sanctioned = false;
    relDelta = 10;
    headline = `Ký kết Hiệp định Thương mại ${player.nameVi} – ${target.nameVi}`;
    summary = `Hiệp định mở cửa thị trường mới giúp thúc đẩy tăng trưởng GDP cho cả hai nước.`;
  } else if (action === 'alliance') {
    if (hasActiveBan(state, player.id, 'embargo') || hasActiveBan(state, targetCountryId, 'embargo')) {
      return {
        nextState: state,
        message: 'Lệnh CẤM VẬN đang có hiệu lực — không thể thiết lập Liên minh!',
        ok: false,
      };
    }
    costDip = 25;
    if (hasAlliance) {
      return { nextState: state, message: 'Hai nước đã là đồng minh chiến lược.', ok: false };
    }
    if (state.diplomaticPoints < costDip) {
      return { nextState: state, message: 'Cần 25 điểm ngoại giao.', ok: false };
    }
    if (target.relation < 75) {
      return { nextState: state, message: 'Quan hệ cần đạt tối thiểu 75 để lập liên minh.', ok: false };
    }
    hasAlliance = true;
    hasTradePact = true;
    sanctioned = false;
    relDelta = 15;
    headline = `Liên minh Chiến lược giữa ${player.nameVi} và ${target.nameVi}`;
    summary = `Hai quốc gia chính thức trở thành Đồng minh toàn diện.`;
  } else {
    costDip = 10;
    if (state.diplomaticPoints < costDip) {
      return { nextState: state, message: 'Cần 10 điểm ngoại giao.', ok: false };
    }
    sanctioned = !target.sanctioned;
    if (sanctioned) {
      hasTradePact = false;
      hasAlliance = false;
      relDelta = -35;
      headline = `${player.nameVi} áp đặt trừng phạt kinh tế với ${target.nameVi}`;
      summary = `Căng thẳng leo thang khi giao thương song phương bị đình chỉ.`;
    } else {
      relDelta = 10;
      headline = `${player.nameVi} dỡ bỏ trừng phạt đối với ${target.nameVi}`;
      summary = `Động thái hạ nhiệt căng thẳng mở ra cơ hội đàm phán trở lại.`;
    }
  }

  const nextRelation = Math.max(0, Math.min(100, target.relation + relDelta));
  const nextCountries: Record<string, CountryRuntimeState> = {
    ...state.countries,
    [targetCountryId]: {
      ...target,
      relation: nextRelation,
      status: relationToStatus(nextRelation),
      hasTradePact,
      hasAlliance,
      sanctioned,
      goodwillSent,
      zeroRelationAttackRolled: nextRelation > 0 ? false : target.zeroRelationAttackRolled,
    },
  };

  const tradeCount = Object.values(nextCountries).filter((c) => c.hasTradePact).length;
  const joinedOrgs = state.organizations.filter((o) => o.joined).length;
  const rates = calculateEconomicRates(
    state.taxes,
    state.publicSpending,
    state.research.filter((r) => r.completed),
    tradeCount,
    joinedOrgs,
    state.approval,
    state.playerIdeology,
  );

  const newsItem: NewsItem = {
    id: `dip-${action}-${targetCountryId}-${Date.now()}`,
    dateStr,
    headline,
    summary,
    category: 'diplomacy',
    countryId: targetCountryId,
  };

  return {
    ok: true,
    message: headline,
    nextState: {
      ...state,
      diplomaticPoints: state.diplomaticPoints - costDip,
      gdpGrowthRate: rates.gdpGrowthRate,
      countries: nextCountries,
      news: [newsItem, ...state.news].slice(0, 60),
      unreadNewsCount: state.unreadNewsCount + 1,
    },
  };
}

export function promoteProvinceToCity(
  state: GameState,
  province: ProvinceInfo,
  wealthTier: WealthTier,
  isExistingCity = false,
): { nextState: GameState; ok: boolean; message: string } {
  const player = state.countries[state.playerCountryId];
  if (!player) {
    return { nextState: state, ok: false, message: 'Không tìm thấy quốc gia điều hành.' };
  }

  if (isExistingCity) {
    return {
      nextState: state,
      ok: false,
      message: `${province.name} hiện đã là Thành phố sẵn có.`,
    };
  }

  const isOwnProvince = province.iso2 === player.iso2;
  const occRecord = (state.occupiedProvinces || []).find((op) => op.provinceId === province.id);
  const isIntegratedOccupied = Boolean(occRecord && occRecord.integrated);

  if (!isOwnProvince && !isIntegratedOccupied) {
    if (occRecord && !occRecord.integrated) {
      return {
        nextState: state,
        ok: false,
        message: `${province.name} cần đạt 100% lòng dân để sáp nhập trước khi đưa lên Thành phố.`,
      };
    }
    return {
      nextState: state,
      ok: false,
      message: 'Chỉ có thể nâng cấp tỉnh thuộc lãnh thổ của quốc gia bạn.',
    };
  }

  if (wealthTier !== 'rich') {
    return {
      nextState: state,
      ok: false,
      message: `Tỉnh ${province.name} chưa đạt nhóm Giàu — chỉ tỉnh loại Giàu mới được đưa lên Thành phố để tăng tiền phát triển.`,
    };
  }

  const existing = (state.promotedCities || []).some((pc) => pc.provinceId === province.id);
  if (existing) {
    return {
      nextState: state,
      ok: false,
      message: `${province.name} đã là Thành phố phát triển (+$${PROMOTE_CITY_DAILY_BONUS_USD}/ngày).`,
    };
  }

  if (state.treasury < PROMOTE_CITY_COST_USD) {
    return {
      nextState: state,
      ok: false,
      message: `Cần $${PROMOTE_CITY_COST_USD} USD để quy hoạch ${province.name} lên Thành phố.`,
    };
  }

  const dateStr = formatSimDate(state.date);
  const newCity: PromotedCity = {
    provinceId: province.id,
    countryId: player.id,
    iso2: province.iso2,
    name: province.name,
    lon: province.lon,
    lat: province.lat,
    dailyBonusUsd: PROMOTE_CITY_DAILY_BONUS_USD,
    upgradedDateStr: dateStr,
  };

  const nextGdpB = Number((player.gdpB * 1.015 + 0.5).toFixed(1));
  const nextApproval = Math.min(98, Number((state.approval + 1.5).toFixed(1)));
  const headline = `Đưa tỉnh ${province.name} lên Thành phố (+$${PROMOTE_CITY_DAILY_BONUS_USD}/ngày)`;
  const newsItem: NewsItem = {
    id: `promote-city-${province.id}-${Date.now()}`,
    dateStr,
    headline,
    summary: `${player.nameVi} đầu tư $${PROMOTE_CITY_COST_USD} USD phát triển hạ tầng đô thị cho tỉnh giàu ${province.name}, giúp tăng thu nhập phát triển +$${PROMOTE_CITY_DAILY_BONUS_USD}/ngày và quy mô GDP lên $${nextGdpB.toLocaleString('en-US')} tỷ.`,
    category: 'economy',
    countryId: player.id,
  };

  return {
    ok: true,
    message: headline,
    nextState: {
      ...state,
      treasury: Number((state.treasury - PROMOTE_CITY_COST_USD).toFixed(2)),
      approval: nextApproval,
      protestActive: nextApproval <= PROTEST_APPROVAL_THRESHOLD,
      promotedCities: [...(state.promotedCities || []), newCity],
      countries: {
        ...state.countries,
        [player.id]: {
          ...player,
          gdpB: nextGdpB,
        },
      },
      news: [newsItem, ...state.news].slice(0, 60),
      unreadNewsCount: state.unreadNewsCount + 1,
    },
  };
}

export interface CouncilBallot {
  countryId: string;
  nameVi: string;
  iso2: string;
  relation: number;
  status: DiplomaticStatus;
  votedYes: boolean;
  reason: string;
}

export interface CouncilVoteEvaluation {
  chamber: CouncilChamber;
  yesVotes: number;
  noVotes: number;
  totalVotes: number;
  passed: boolean;
  thresholdLabel: string;
  ballots: CouncilBallot[];
}

export function getBilateralRelation(
  state: Pick<GameState, 'playerCountryId' | 'countries'> &
    Partial<Pick<GameState, 'conflicts' | 'activeBans' | 'organizations' | 'bilateralRelations'>>,
  countryAId: string,
  countryBId: string,
): number {
  if (!countryAId || !countryBId) return INITIAL_RELATION;
  if (countryAId === countryBId) return 100;
  if (countryAId === state.playerCountryId) {
    return state.countries[countryBId]?.relation ?? INITIAL_RELATION;
  }
  if (countryBId === state.playerCountryId) {
    return state.countries[countryAId]?.relation ?? INITIAL_RELATION;
  }

  const a = state.countries[countryAId];
  const b = state.countries[countryBId];
  if (!a || !b) return INITIAL_RELATION;

  const [minId, maxId] = countryAId < countryBId ? [countryAId, countryBId] : [countryBId, countryAId];
  let score = 50;

  // Ideology alignment
  if (a.ideology === b.ideology) {
    score += 18;
  } else {
    const pair = new Set([a.ideology, b.ideology]);
    if (
      (pair.has('republic') && (pair.has('capitalist') || pair.has('monarchy') || pair.has('technocracy'))) ||
      (pair.has('capitalist') && pair.has('technocracy')) ||
      (pair.has('socialist') && pair.has('nationalist'))
    ) {
      score += 10;
    } else if (
      (pair.has('socialist') && (pair.has('capitalist') || pair.has('monarchy'))) ||
      (pair.has('nationalist') && pair.has('republic'))
    ) {
      score -= 12;
    }
  }

  // Regional proximity
  if (a.region && b.region && a.region === b.region) {
    score += 8;
  }

  // Geopolitical bloc affinity among major P5 powers
  const westernP5 = new Set(['840', '826', '250']);
  const easternP5 = new Set(['643', '156']);
  if (westernP5.has(countryAId) && westernP5.has(countryBId)) {
    score += 18;
  } else if (easternP5.has(countryAId) && easternP5.has(countryBId)) {
    score += 16;
  } else if (
    (westernP5.has(countryAId) && easternP5.has(countryBId)) ||
    (easternP5.has(countryAId) && westernP5.has(countryBId))
  ) {
    score -= 16;
  }

  // Bilateral conflicts
  let hasActiveConflict = false;
  for (const cf of state.conflicts || []) {
    const matchesPair =
      (cf.countryAId === countryAId && cf.countryBId === countryBId) ||
      (cf.countryAId === countryBId && cf.countryBId === countryAId);
    if (matchesPair) {
      if (!cf.resolved) hasActiveConflict = true;
      score += cf.resolved ? 8 : -32;
    }
  }

  // Active council bans between the two countries
  let hasPairBan = false;
  for (const ban of state.activeBans || []) {
    if (
      ban.remainingDays > 0 &&
      ban.banType !== 'war_ban' &&
      ((ban.proposerCountryId === countryAId && ban.targetCountryId === countryBId) ||
        (ban.proposerCountryId === countryBId && ban.targetCountryId === countryAId))
    ) {
      hasPairBan = true;
      score -= 25;
    }
  }

  // Shared international organizations
  let orgBonus = 0;
  for (const org of state.organizations || []) {
    if (org.memberIds.includes(countryAId) && org.memberIds.includes(countryBId)) {
      orgBonus += 6;
    }
  }
  score += Math.min(18, orgBonus);

  // Autonomous AI diplomatic outreach & bilateral pair improvements
  if (!hasActiveConflict && !hasPairBan) {
    const pairKey = `${minId}:${maxId}`;
    const pairBoost = state.bilateralRelations?.[pairKey] ?? 0;
    const outreachBoost = Math.round(((a.aiDiplomacyBonus ?? 0) + (b.aiDiplomacyBonus ?? 0)) * 0.5);
    score += pairBoost + outreachBoost;
  }

  // Deterministic pair variation (-10 to +14)
  score += (hashSeed(`${minId}-${maxId}-rel`) % 25) - 10;

  return Math.max(0, Math.min(100, Math.round(score)));
}

export function evaluateCouncilVotes(
  state: Pick<GameState, 'playerCountryId' | 'countries'> &
    Partial<Pick<GameState, 'conflicts' | 'activeBans' | 'organizations' | 'bilateralRelations'>>,
  chamber: CouncilChamber,
  proposerId: string,
  targetId: string,
  playerVoteOverride?: 'yes' | 'no' | null,
): CouncilVoteEvaluation {
  const memberList: CountryRuntimeState[] =
    chamber === 'permanent'
      ? P5_MEMBER_IDS.map(
          (pid) =>
            state.countries[pid] ?? {
              id: pid,
              iso2: pid === '840' ? 'US' : pid === '826' ? 'GB' : pid === '250' ? 'FR' : pid === '643' ? 'RU' : 'CN',
              nameVi: pid === '840' ? 'Hoa Kỳ' : pid === '826' ? 'Anh' : pid === '250' ? 'Pháp' : pid === '643' ? 'Nga' : 'Trung Quốc',
              nameEn: pid,
              capital: '',
              region: '',
              populationM: 60,
              gdpB: 2500,
              wealthTier: 'rich',
              leaderTitle: '',
              leaderName: '',
              colorHex: '#64748b',
              centroidLon: 0,
              centroidLat: 0,
              relation: INITIAL_RELATION,
              status: 'neutral',
              hasTradePact: false,
              hasAlliance: false,
              sanctioned: false,
              goodwillSent: false,
              growthRate: 2.5,
              factories: {
                stone: 1,
                wood: 1,
                iron: 1,
                coal: 1,
                rice: 1,
                crops: 1,
                oil: 0,
                gold: 0,
                aluminum: 0,
                copper: 0,
                steel: 0,
              },
              hydroDams: 1,
              thermalPlants: 1,
              ideology: 'republic',
              doctrine: '',
              militaryPower: 1_000_000,
              atWarWithPlayer: false,
              zeroRelationAttackRolled: false,
            },
        )
      : Object.values(state.countries);

  const ballots: CouncilBallot[] = memberList.map((c) => {
    let votedYes = false;
    let reason = '';
    const relWithProposer = getBilateralRelation(state, proposerId, c.id);
    const displayedRelation = relWithProposer;

    if (chamber === 'permanent') {
      // Only the 5 permanent members decide, strictly based on relation between proposer (nước yêu cầu) and each P5 member.
      // Player has NO yes/no vote override in the Permanent chamber.
      if (c.id === targetId) {
        votedYes = false;
        reason = 'Quốc gia bị xem xét trừng phạt';
      } else if (c.id === proposerId) {
        votedYes = true;
        reason = 'Nước yêu cầu nghị quyết';
      } else {
        votedYes = relWithProposer > 70;
        reason = votedYes
          ? `Quan hệ với nước yêu cầu > 70 (${relWithProposer}/100) · Đồng ý`
          : `Quan hệ với nước yêu cầu ≤ 70 (${relWithProposer}/100) · Không đồng ý`;
      }
    } else if (c.id === targetId) {
      votedYes = false;
      reason = 'Quốc gia bị xem xét nghị quyết';
    } else if (c.id === state.playerCountryId) {
      const choice = playerVoteOverride ?? (proposerId === state.playerCountryId ? 'yes' : 'no');
      votedYes = choice === 'yes';
      reason = votedYes ? 'Phiếu thuận của quốc gia bạn' : 'Phiếu phản đối của quốc gia bạn';
    } else if (c.id === proposerId) {
      votedYes = true;
      reason = 'Nước yêu cầu nghị quyết';
    } else {
      // All countries evaluate their bilateral relation with the requesting country (nước yêu cầu)
      votedYes = relWithProposer > 70;
      reason = votedYes
        ? `Quan hệ với nước yêu cầu > 70 (${relWithProposer}/100) · Đồng ý`
        : `Quan hệ với nước yêu cầu ≤ 70 (${relWithProposer}/100) · Không đồng ý`;
    }

    return {
      countryId: c.id,
      nameVi: c.nameVi,
      iso2: c.iso2,
      relation: displayedRelation,
      status: relationToStatus(displayedRelation),
      votedYes,
      reason,
    };
  });

  const yesVotes = ballots.filter((b) => b.votedYes).length;
  const noVotes = ballots.length - yesVotes;
  const passed = chamber === 'permanent' ? yesVotes >= 3 : yesVotes > noVotes;

  return {
    chamber,
    yesVotes,
    noVotes,
    totalVotes: ballots.length,
    passed,
    thresholdLabel:
      chamber === 'permanent'
        ? 'Thường trực: Chỉ 5 Ủy viên xét theo quan hệ với nước yêu cầu (> 70 Đồng ý · Cần ≥ 3/5)'
        : 'Không thường trực: Mọi nước xét theo quan hệ với nước yêu cầu (> 70 Đồng ý · Cần Đồng ý > Không đồng ý)',
    ballots,
  };
}

function applyBanToStateCollections(
  countries: Record<string, CountryRuntimeState>,
  activeBans: ActiveCountryBan[],
  banType: CouncilBanType,
  chamber: CouncilChamber,
  proposerId: string,
  targetId: string,
  dateStr: string,
  durationDays?: number,
): {
  nextCountries: Record<string, CountryRuntimeState>;
  nextActiveBans: ActiveCountryBan[];
  banRecord: ActiveCountryBan;
} {
  const def = COUNCIL_BAN_DEFS[banType];
  const resolvedDays = durationDays && durationDays > 0 ? durationDays : def.durationDays;
  const target = countries[targetId];
  const chamberLabel =
    chamber === 'permanent' ? '5 Ủy viên Thường trực' : 'Hội đồng Không thường trực (Cả nước)';
  const banRecord: ActiveCountryBan = {
    id: `ban-${banType}-${chamber}-${targetId}-${Date.now()}-${Math.round(Math.random() * 999)}`,
    targetCountryId: targetId,
    banType,
    chamber,
    remainingDays: resolvedDays,
    totalDays: resolvedDays,
    proposerCountryId: proposerId,
    title:
      banType === 'war_ban'
        ? `${def.nameVi} TOÀN CẦU (${chamberLabel} · ${formatCouncilDuration(resolvedDays)})`
        : `${def.nameVi} đối với ${target?.nameVi ?? targetId} (${chamberLabel} · ${formatCouncilDuration(resolvedDays)})`,
    dateStr,
  };

  // Replace existing ban of same type/chamber/target so durations refresh cleanly
  const filteredBans = activeBans.filter((b) =>
    banType === 'war_ban'
      ? !(b.banType === 'war_ban' && b.chamber === chamber)
      : !(b.targetCountryId === targetId && b.banType === banType),
  );
  const nextActiveBans = [banRecord, ...filteredBans];

  let nextCountries = countries;
  if (banType === 'war_ban') {
    for (const [cid, c] of Object.entries(countries)) {
      if (c.atWarWithPlayer) {
        if (nextCountries === countries) nextCountries = { ...countries };
        nextCountries[cid] = { ...c, atWarWithPlayer: false };
      }
    }
  } else if (target) {
    const nextRel = Math.max(0, target.relation - 20);
    const nextPower =
      banType === 'military_ban'
        ? Math.max(1000, Math.round(target.militaryPower * 0.82))
        : target.militaryPower;
    nextCountries = {
      ...countries,
      [targetId]: {
        ...target,
        sanctioned:
          target.sanctioned || banType === 'embargo' || banType === 'economic_ban',
        relation: proposerId === targetId ? target.relation : nextRel,
        status: relationToStatus(proposerId === targetId ? target.relation : nextRel),
        militaryPower: nextPower,
      },
    };
  }

  return { nextCountries, nextActiveBans, banRecord };
}

export function proposeCouncilResolution(
  state: GameState,
  chamber: CouncilChamber,
  banType: CouncilBanType,
  targetCountryId: string,
  durationDays: CouncilDurationDays | number = 450,
): {
  nextState: GameState;
  ok: boolean;
  passed: boolean;
  message: string;
  evaluation: CouncilVoteEvaluation | null;
} {
  const player = state.countries[state.playerCountryId];
  const target = state.countries[targetCountryId];
  if (!player || !target || targetCountryId === state.playerCountryId) {
    return {
      nextState: state,
      ok: false,
      passed: false,
      message: 'Hãy chọn quốc gia khác để trình nghị quyết xử phạt.',
      evaluation: null,
    };
  }

  if (!isBanAllowedInChamber(chamber, banType)) {
    return {
      nextState: state,
      ok: false,
      passed: false,
      message:
        chamber === 'permanent'
          ? 'Lệnh cấm này thuộc thẩm quyền Đại hội đồng Không thường trực.'
          : 'Lệnh cấm này thuộc thẩm quyền 5 Đại biểu Thường trực.',
      evaluation: null,
    };
  }

  const def = COUNCIL_BAN_DEFS[banType];
  const validDays = durationDays > 0 ? durationDays : def.durationDays;
  const durLabel = formatCouncilDuration(validDays);

  if (state.diplomaticPoints < def.costDip) {
    return {
      nextState: state,
      ok: false,
      passed: false,
      message: `Cần ${def.costDip} điểm ngoại giao để trình ${def.nameVi}.`,
      evaluation: null,
    };
  }
  if (state.treasury < def.costUsd) {
    return {
      nextState: state,
      ok: false,
      passed: false,
      message: `Cần ${formatUsd(def.costUsd)} để trình nghị quyết ${def.nameVi}.`,
      evaluation: null,
    };
  }

  const dateStr = formatSimDate(state.date);
  const evaluation = evaluateCouncilVotes(
    state,
    chamber,
    state.playerCountryId,
    targetCountryId,
    'yes',
  );

  // Permanent Council (5 P5 members): deliberation takes 20 days before yielding the final outcome
  if (chamber === 'permanent') {
    const proposal: CouncilProposal = {
      id: `prop-p5-${banType}-${targetCountryId}-${Date.now()}`,
      title: `${def.nameVi}: ${target.nameVi} (${durLabel})`,
      description: `${player.nameVi} đệ trình 5 Ủy viên Thường trực xem xét ${def.nameVi} thời hạn ${durLabel} (mất ${PERMANENT_DELIBERATION_DAYS} ngày ra kết quả).`,
      chamber: 'permanent',
      banType,
      kind: 'ban',
      proposerCountryId: state.playerCountryId,
      targetCountryId,
      createdDateStr: dateStr,
      playerVote: null,
      deadlineDays: PERMANENT_DELIBERATION_DAYS,
      totalDeliberationDays: PERMANENT_DELIBERATION_DAYS,
      durationDays: validDays,
      resolved: false,
    };
    const msg = `Đã trình ${def.nameVi} đối với ${target.nameVi} lên 5 Ủy viên Thường trực — đang xét thuận/chống (${PERMANENT_DELIBERATION_DAYS} ngày).`;
    const newsItem: NewsItem = {
      id: `news-${proposal.id}`,
      dateStr,
      headline: `5 Ủy viên Thường trực thụ lý ${def.nameVi} đối với ${target.nameVi} (20 ngày)`,
      summary: msg,
      category: 'organization',
      countryId: targetCountryId,
    };
    return {
      ok: true,
      passed: false,
      message: msg,
      evaluation,
      nextState: {
        ...state,
        diplomaticPoints: state.diplomaticPoints - def.costDip,
        treasury: Number((state.treasury - def.costUsd).toFixed(2)),
        councilProposals: [proposal, ...(state.councilProposals || [])].slice(0, 16),
        news: [newsItem, ...state.news].slice(0, 60),
        unreadNewsCount: state.unreadNewsCount + 1,
      },
    };
  }

  const resRecord: SecurityResolution = {
    id: `unsc-${banType}-${Date.now()}`,
    title: `${def.nameVi}: ${target.nameVi} · ${durLabel} (Không thường trực)`,
    type: 'sanction',
    chamber,
    banType,
    proposerCountryId: state.playerCountryId,
    durationDays: validDays,
    targetCountryId,
    dateStr,
    passed: evaluation.passed,
    yesVotes: evaluation.yesVotes,
    noVotes: evaluation.noVotes,
  };

  if (!evaluation.passed) {
    const failMsg = `Không thông qua ${def.nameVi} (${evaluation.yesVotes} thuận / ${evaluation.noVotes} chống — cần thuận > chống).`;
    const newsItem: NewsItem = {
      id: resRecord.id,
      dateStr,
      headline: `Bác bỏ nghị quyết ${def.nameVi} nhắm vào ${target.nameVi}`,
      summary: failMsg,
      category: 'organization',
      countryId: targetCountryId,
    };
    return {
      ok: true,
      passed: false,
      message: failMsg,
      evaluation,
      nextState: {
        ...state,
        diplomaticPoints: state.diplomaticPoints - Math.ceil(def.costDip / 2),
        treasury: Number((state.treasury - Math.ceil(def.costUsd / 2)).toFixed(2)),
        securityResolutions: [resRecord, ...(state.securityResolutions || [])].slice(0, 25),
        news: [newsItem, ...state.news].slice(0, 60),
        unreadNewsCount: state.unreadNewsCount + 1,
      },
    };
  }

  const applied = applyBanToStateCollections(
    state.countries,
    state.activeBans || [],
    banType,
    chamber,
    state.playerCountryId,
    targetCountryId,
    dateStr,
    validDays,
  );
  const halted =
    banType === 'war_ban'
      ? haltOngoingWarsForWarBan(
          applied.nextCountries,
          state.expeditions || [],
          state.military,
          state.playerCountryId,
        )
      : null;

  const passMsg =
    banType === 'war_ban'
      ? `Thông qua CẤM CHIẾN TRANH TOÀN CẦU (${durLabel}) tại Không thường trực — tất cả các nước bị cấm chiến tranh cho đến khi hết hạn (${evaluation.yesVotes}/${evaluation.totalVotes} phiếu thuận)!`
      : `Thông qua ${def.nameVi} với ${target.nameVi} trong ${durLabel} (${evaluation.yesVotes}/${evaluation.totalVotes} phiếu thuận)!`;
  const newsItem: NewsItem = {
    id: resRecord.id,
    dateStr,
    headline:
      banType === 'war_ban'
        ? `Hội đồng Không thường trực ban hành CẤM CHIẾN TRANH TOÀN CẦU (${durLabel})`
        : `Hội đồng Quốc tế thông qua ${def.nameVi} (${durLabel}) với ${target.nameVi}`,
    summary: `${def.effectSummary} Thời hạn ${durLabel} (${evaluation.yesVotes} thuận, ${evaluation.noVotes} chống).`,
    category: 'organization',
    countryId: targetCountryId,
  };

  return {
    ok: true,
    passed: true,
    message: passMsg,
    evaluation,
    nextState: {
      ...state,
      diplomaticPoints: state.diplomaticPoints - def.costDip,
      treasury: Number((state.treasury - def.costUsd).toFixed(2)),
      countries: halted ? halted.nextCountries : applied.nextCountries,
      expeditions: halted ? halted.nextExpeditions : state.expeditions,
      military: halted ? halted.nextMilitary : state.military,
      activeBans: applied.nextActiveBans,
      securityResolutions: [resRecord, ...(state.securityResolutions || [])].slice(0, 25),
      news: [newsItem, ...state.news].slice(0, 60),
      unreadNewsCount: state.unreadNewsCount + 1,
    },
  };
}

export function proposeInvasionAuthorization(
  state: GameState,
  targetCountryId: string,
  durationDays: CouncilDurationDays | number = 1800,
  proposerCountryId: string = state.playerCountryId,
): {
  nextState: GameState;
  ok: boolean;
  passed: boolean;
  message: string;
} {
  if (getActiveGlobalWarBan(state)) {
    return {
      nextState: state,
      ok: false,
      passed: false,
      message:
        'Lệnh CẤM CHIẾN TRANH toàn cầu đang có hiệu lực — không quốc gia nào được phép xin xâm chiếm cho đến khi hết hạn!',
    };
  }
  const proposer = state.countries[proposerCountryId];
  const target = state.countries[targetCountryId];
  if (!proposer || !target || targetCountryId === proposerCountryId) {
    return {
      nextState: state,
      ok: false,
      passed: false,
      message: 'Hãy chọn quốc gia khác để xin phép xâm chiếm.',
    };
  }
  const isPlayerProposer = proposerCountryId === state.playerCountryId;
  if (
    isPlayerProposer &&
    (state.diplomaticPoints < INVASION_AUTH_COST_DIP || state.treasury < INVASION_AUTH_COST_USD)
  ) {
    return {
      nextState: state,
      ok: false,
      passed: false,
      message: `Cần ${INVASION_AUTH_COST_DIP} ĐNG và ${formatUsd(INVASION_AUTH_COST_USD)} để trình yêu cầu lên Không thường trực.`,
    };
  }

  const evaluation = evaluateCouncilVotes(
    state,
    'non_permanent',
    proposerCountryId,
    targetCountryId,
    isPlayerProposer ? 'yes' : 'no',
  );
  const validDays = durationDays > 0 ? durationDays : 1800;
  const durLabel = formatCouncilDuration(validDays);
  const dateStr = formatSimDate(state.date);

  const resRecord: SecurityResolution = {
    id: `auth-inv-${proposerCountryId}-${targetCountryId}-${Date.now()}`,
    title: `${proposer.nameVi} xin phép xâm chiếm ${target.nameVi} (${durLabel} · Không thường trực)`,
    type: 'invasion_auth',
    chamber: 'non_permanent',
    proposerCountryId,
    durationDays: validDays,
    targetCountryId,
    dateStr,
    passed: evaluation.passed,
    yesVotes: evaluation.yesVotes,
    noVotes: evaluation.noVotes,
  };

  if (!evaluation.passed) {
    const failMsg = `Không thường trực từ chối yêu cầu xâm chiếm ${target.nameVi} của ${proposer.nameVi} (${evaluation.yesVotes} thuận / ${evaluation.noVotes} chống — cần quan hệ với nước yêu cầu > 70).`;
    return {
      ok: true,
      passed: false,
      message: failMsg,
      nextState: {
        ...state,
        diplomaticPoints: isPlayerProposer
          ? state.diplomaticPoints - Math.ceil(INVASION_AUTH_COST_DIP / 2)
          : state.diplomaticPoints,
        treasury: isPlayerProposer
          ? Number((state.treasury - Math.ceil(INVASION_AUTH_COST_USD / 2)).toFixed(2))
          : state.treasury,
        securityResolutions: [resRecord, ...(state.securityResolutions || [])].slice(0, 25),
        news: [
          {
            id: resRecord.id,
            dateStr,
            headline: `Bác bỏ yêu cầu xâm chiếm ${target.nameVi} từ ${proposer.nameVi}`,
            summary: failMsg,
            category: 'organization' as const,
            countryId: targetCountryId,
          },
          ...state.news,
        ].slice(0, 60),
        unreadNewsCount: state.unreadNewsCount + 1,
      },
    };
  }

  const authRecord: AuthorizedInvasion = {
    id: resRecord.id,
    targetCountryId,
    remainingDays: validDays,
    totalDays: validDays,
    title: `Ủy quyền quân sự đối với ${target.nameVi} (${durLabel})`,
    dateStr,
  };
  const nextAuthorized = [
    authRecord,
    ...(state.authorizedInvasions || []).filter((a) => a.targetCountryId !== targetCountryId),
  ];

  const passMsg = `Không thường trực đã cho phép ${proposer.nameVi} xâm chiếm ${target.nameVi} trong ${durLabel} (${evaluation.yesVotes}/${evaluation.totalVotes} phiếu — không bị -20 quan hệ toàn cầu)!`;
  return {
    ok: true,
    passed: true,
    message: passMsg,
    nextState: {
      ...state,
      diplomaticPoints: isPlayerProposer
        ? state.diplomaticPoints - INVASION_AUTH_COST_DIP
        : state.diplomaticPoints,
      treasury: isPlayerProposer
        ? Number((state.treasury - INVASION_AUTH_COST_USD).toFixed(2))
        : state.treasury,
      authorizedInvasions: nextAuthorized,
      securityResolutions: [resRecord, ...(state.securityResolutions || [])].slice(0, 25),
      news: [
        {
          id: resRecord.id,
          dateStr,
          headline: `Không thường trực thông qua cho phép ${proposer.nameVi} xâm chiếm ${target.nameVi} (${durLabel})`,
          summary: passMsg,
          category: 'organization' as const,
          countryId: targetCountryId,
        },
        ...state.news,
      ].slice(0, 60),
      unreadNewsCount: state.unreadNewsCount + 1,
    },
  };
}

export interface MergerReadiness {
  score: number;
  threshold: number;
  eligible: boolean;
  powerRatio: number;
  gdpRatio: number;
  reasons: string[];
}

export function evaluateMergerReadiness(
  state: GameState,
  targetCountryId: string,
): MergerReadiness {
  const player = state.countries[state.playerCountryId];
  const target = state.countries[targetCountryId];
  if (!player || !target || targetCountryId === state.playerCountryId) {
    return {
      score: 0,
      threshold: 70,
      eligible: false,
      powerRatio: 0,
      gdpRatio: 0,
      reasons: ['Không hợp lệ'],
    };
  }

  const playerPower = getPlayerMilitaryPower(state).totalPower;
  const powerRatio = playerPower / Math.max(1, target.militaryPower);
  const gdpRatio = player.gdpB / Math.max(1, target.gdpB);
  const reasons: string[] = [];
  let score = Math.round(target.relation * 0.5);
  reasons.push(`Quan hệ ${target.relation}/100 (+${Math.round(target.relation * 0.5)}đ)`);

  if (powerRatio >= 3) {
    score += 25;
    reasons.push(`Quân lực vượt trội ${powerRatio.toFixed(1)}x (+25đ)`);
  } else if (powerRatio >= 1.5) {
    score += 18;
    reasons.push(`Quân lực mạnh hơn ${powerRatio.toFixed(1)}x (+18đ)`);
  } else if (powerRatio >= 1.0) {
    score += 10;
    reasons.push(`Quân lực tương đương (+10đ)`);
  } else {
    score -= 10;
    reasons.push(`Quân lực yếu hơn đối phương (-10đ)`);
  }

  if (gdpRatio >= 2.0) {
    score += 12;
    reasons.push(`Kinh tế GDP áp đảo (+12đ)`);
  } else if (gdpRatio >= 1.0) {
    score += 6;
    reasons.push(`GDP lớn hơn (+6đ)`);
  } else if (gdpRatio < 0.5) {
    score -= 6;
    reasons.push(`GDP nhỏ hơn nhiều (-6đ)`);
  }

  if (target.hasAlliance) {
    score += 15;
    reasons.push('Liên minh chiến lược (+15đ)');
  }
  if (target.hasEmbassy) {
    score += 8;
    reasons.push('Có Đại sứ quán (+8đ)');
  }
  if (target.hasTradePact) {
    score += 5;
    reasons.push('Hiệp định thương mại (+5đ)');
  }

  let blocked = false;
  if (target.mergedIntoCountryId) {
    blocked = true;
    reasons.push('Đã sáp nhập từ trước');
  }
  if (target.atWarWithPlayer) {
    blocked = true;
    reasons.push('Đang có chiến tranh');
  }
  if (target.relation < 70) {
    blocked = true;
    reasons.push('Cần quan hệ ≥ 70 để đàm phán sáp nhập');
  }
  if (hasActiveBan(state, player.id, 'embargo') || hasActiveBan(state, player.id, 'war_ban')) {
    blocked = true;
    reasons.push('Đang chịu lệnh trừng phạt quốc tế');
  }

  return {
    score: Math.max(0, score),
    threshold: 70,
    eligible: !blocked && score >= 70,
    powerRatio,
    gdpRatio,
    reasons,
  };
}

export function proposeCountryMerger(
  state: GameState,
  targetCountryId: string,
  targetProvinces: ProvinceInfo[] = [],
): { nextState: GameState; ok: boolean; merged: boolean; message: string } {
  const player = state.countries[state.playerCountryId];
  const target = state.countries[targetCountryId];
  if (!player || !target || targetCountryId === state.playerCountryId) {
    return {
      nextState: state,
      ok: false,
      merged: false,
      message: 'Hãy chọn quốc gia khác để đề nghị sáp nhập.',
    };
  }
  if (target.mergedIntoCountryId) {
    return {
      nextState: state,
      ok: false,
      merged: false,
      message: `${target.nameVi} đã hợp nhất vào ${player.nameVi}.`,
    };
  }
  if (state.treasury < MERGER_COST_USD || state.diplomaticPoints < MERGER_COST_DIP) {
    return {
      nextState: state,
      ok: false,
      merged: false,
      message: `Cần ${formatUsd(MERGER_COST_USD)} và ${MERGER_COST_DIP} ĐNG để gửi hiệp ước sáp nhập.`,
    };
  }

  const readiness = evaluateMergerReadiness(state, targetCountryId);
  const dateStr = formatSimDate(state.date);
  if (!readiness.eligible) {
    const nextRel = Math.max(0, target.relation - 3);
    const failMsg = `${target.nameVi} từ chối sáp nhập (${readiness.score}/${readiness.threshold}đ: ${readiness.reasons.slice(-2).join(', ')}).`;
    return {
      ok: true,
      merged: false,
      message: failMsg,
      nextState: {
        ...state,
        diplomaticPoints: state.diplomaticPoints - 5,
        countries: {
          ...state.countries,
          [targetCountryId]: {
            ...target,
            relation: nextRel,
            status: relationToStatus(nextRel),
          },
        },
        news: [
          {
            id: `merge-fail-${targetCountryId}-${Date.now()}`,
            dateStr,
            headline: `${target.nameVi} từ chối đề nghị sáp nhập từ ${player.nameVi}`,
            summary: failMsg,
            category: 'diplomacy' as const,
            countryId: targetCountryId,
          },
          ...state.news,
        ].slice(0, 60),
        unreadNewsCount: state.unreadNewsCount + 1,
      },
    };
  }

  // Merge all provinces of target as 100% integrated territory
  const provList: ProvinceInfo[] =
    targetProvinces.length > 0
      ? targetProvinces
      : [
          {
            id: `cap-${target.id}`,
            iso2: target.iso2,
            name: target.capital || target.nameVi,
            lon: target.centroidLon,
            lat: target.centroidLat,
            areaDeg2: 1.5,
            showAtDist: 10,
            isCapitalProvince: true,
          },
        ];

  const existingOccIds = new Set((state.occupiedProvinces || []).map((o) => o.provinceId));
  const dailyPerProv = Math.max(
    1,
    Math.round(getBaseDailyIncomeByTier(target.wealthTier) / Math.max(1, provList.length)),
  );
  const mergedOccupied: OccupiedProvince[] = [...(state.occupiedProvinces || [])];
  for (const p of provList) {
    if (existingOccIds.has(p.id)) continue;
    mergedOccupied.push({
      provinceId: p.id,
      originalCountryId: target.id,
      originalIso2: target.iso2,
      name: p.name,
      lon: p.lon,
      lat: p.lat,
      wealthTier: target.wealthTier,
      dailyIncomeUsd: dailyPerProv,
      loyalty: 100,
      integrated: true,
      foodNeed: 0,
      resourceNeed: 0,
      moneyNeed: 0,
      rebellionCount: 0,
      capturedDateStr: dateStr,
    });
  }

  // Unify economy, population, factories & troops into player country
  const nextFactories: FactoryCounts = { ...state.factories };
  for (const rt of RESOURCE_TYPES) {
    const gain = Math.floor((target.factories[rt] || 0) * 0.5);
    if (gain > 0) nextFactories[rt] = (nextFactories[rt] || 0) + gain;
  }
  const absorbedInfantry = Math.max(
    10_000,
    Math.min(500_000, Math.round(target.militaryPower / 80)),
  );
  const nextMil: MilitaryInventory = {
    ...state.military,
    infantry: (state.military.infantry || 0) + absorbedInfantry,
  };

  const mergedPlayer: CountryRuntimeState = {
    ...player,
    gdpB: Number((player.gdpB + target.gdpB).toFixed(1)),
    populationM: Number((player.populationM + target.populationM).toFixed(2)),
    factories: nextFactories,
  };

  const nextCountries: Record<string, CountryRuntimeState> = {
    ...state.countries,
    [player.id]: mergedPlayer,
    [targetCountryId]: {
      ...target,
      mergedIntoCountryId: player.id,
      hasAlliance: true,
      hasTradePact: true,
      relation: 100,
      status: 'ally',
      atWarWithPlayer: false,
    },
  };

  const syncedState: GameState = {
    ...state,
    treasury: Number((state.treasury - MERGER_COST_USD).toFixed(2)),
    diplomaticPoints: state.diplomaticPoints - MERGER_COST_DIP,
    factories: nextFactories,
    hydroDams: state.hydroDams + Math.max(0, Math.floor(target.hydroDams * 0.5)),
    thermalPlants: state.thermalPlants + Math.max(0, Math.floor(target.thermalPlants * 0.5)),
    military: nextMil,
    occupiedProvinces: mergedOccupied,
    mergedCountryIds: [...new Set([...(state.mergedCountryIds || []), targetCountryId])],
    countries: nextCountries,
  };
  syncedState.countries[player.id] = {
    ...mergedPlayer,
    militaryPower: getPlayerMilitaryPower(syncedState).totalPower,
  };

  const headline = `${target.nameVi} đồng ý SÁP NHẬP cùng ${player.nameVi} thành 1 quốc gia thống nhất!`;
  syncedState.news = [
    {
      id: `merge-ok-${targetCountryId}-${Date.now()}`,
      dateStr,
      headline,
      summary: `Hiệp ước hợp nhất có hiệu lực (${readiness.score}/${readiness.threshold}đ). +${formatGdpUsd(target.gdpB)} GDP, +${target.populationM.toFixed(1)}M dân & +${absorbedInfantry.toLocaleString('vi-VN')} bộ binh.`,
      category: 'diplomacy' as const,
      countryId: targetCountryId,
    },
    ...state.news,
  ].slice(0, 60);
  syncedState.unreadNewsCount = state.unreadNewsCount + 1;

  return {
    ok: true,
    merged: true,
    message: headline,
    nextState: syncedState,
  };
}

export function voteOnCouncilProposal(
  state: GameState,
  proposalId: string,
  vote: 'yes' | 'no',
): {
  nextState: GameState;
  ok: boolean;
  passed: boolean;
  message: string;
} {
  const prop = (state.councilProposals || []).find((p) => p.id === proposalId && !p.resolved);
  if (!prop) {
    return {
      nextState: state,
      ok: false,
      passed: false,
      message: 'Đề xuất này đã kết thúc biểu quyết.',
    };
  }

  if (prop.chamber === 'permanent') {
    return {
      nextState: state,
      ok: false,
      passed: false,
      message:
        'Hội đồng Thường trực chỉ do 5 đại biểu thường trực xét theo quan hệ với nước yêu cầu — bạn chỉ được duyệt ở Không thường trực.',
    };
  }

  const dateStr = formatSimDate(state.date);
  const evaluation = evaluateCouncilVotes(
    state,
    prop.chamber,
    prop.proposerCountryId,
    prop.targetCountryId,
    vote,
  );
  const def = COUNCIL_BAN_DEFS[prop.banType];
  const target = state.countries[prop.targetCountryId];

  let nextCountries = state.countries;
  let nextActiveBans = state.activeBans || [];
  let nextAuthorizedInvasions = state.authorizedInvasions || [];
  let nextExpeditions = state.expeditions || [];
  let nextMilitary = state.military;

  if (prop.kind === 'invasion_auth') {
    if (evaluation.passed && !getActiveGlobalWarBan(state)) {
      const validDays = prop.durationDays ?? 1800;
      const authRecord: AuthorizedInvasion = {
        id: `auth-${prop.id}`,
        targetCountryId: prop.targetCountryId,
        remainingDays: validDays,
        totalDays: validDays,
        title: `Ủy quyền quân sự đối với ${target?.nameVi ?? prop.targetCountryId} (${formatCouncilDuration(validDays)})`,
        dateStr,
      };
      nextAuthorizedInvasions = [
        authRecord,
        ...nextAuthorizedInvasions.filter((a) => a.targetCountryId !== prop.targetCountryId),
      ];
    }
  } else if (evaluation.passed) {
    const applied = applyBanToStateCollections(
      nextCountries,
      nextActiveBans,
      prop.banType,
      prop.chamber,
      prop.proposerCountryId,
      prop.targetCountryId,
      dateStr,
      prop.durationDays ?? def.durationDays,
    );
    nextCountries = applied.nextCountries;
    nextActiveBans = applied.nextActiveBans;
    if (prop.banType === 'war_ban') {
      const halted = haltOngoingWarsForWarBan(
        nextCountries,
        nextExpeditions,
        nextMilitary,
        state.playerCountryId,
      );
      nextCountries = halted.nextCountries;
      nextExpeditions = halted.nextExpeditions;
      nextMilitary = halted.nextMilitary;
    }
  }

  const resRecord: SecurityResolution = {
    id: `res-${prop.id}`,
    title: prop.title,
    type: prop.kind === 'invasion_auth' ? 'invasion_auth' : 'sanction',
    chamber: prop.chamber,
    banType: prop.banType,
    proposerCountryId: prop.proposerCountryId,
    durationDays: prop.durationDays ?? def.durationDays,
    targetCountryId: prop.targetCountryId,
    dateStr,
    passed: evaluation.passed,
    yesVotes: evaluation.yesVotes,
    noVotes: evaluation.noVotes,
  };

  const headline =
    prop.kind === 'invasion_auth'
      ? evaluation.passed
        ? `Không thường trực cho phép ${state.countries[prop.proposerCountryId]?.nameVi ?? prop.proposerCountryId} tiến công ${target?.nameVi ?? prop.targetCountryId} (${evaluation.yesVotes}/${evaluation.totalVotes})`
        : `Không thường trực bác bỏ yêu cầu xâm chiếm ${target?.nameVi ?? prop.targetCountryId} (${evaluation.yesVotes}/${evaluation.totalVotes})`
      : evaluation.passed
        ? prop.banType === 'war_ban'
          ? `Không thường trực ban hành CẤM CHIẾN TRANH TOÀN CẦU (${evaluation.yesVotes}/${evaluation.totalVotes})`
          : `Hội đồng thông qua ${def.nameVi} nhắm vào ${target?.nameVi ?? prop.targetCountryId} (${evaluation.yesVotes}/${evaluation.totalVotes})`
        : `Hội đồng bác bỏ ${def.nameVi} nhắm vào ${target?.nameVi ?? prop.targetCountryId} (${evaluation.yesVotes}/${evaluation.totalVotes})`;

  const newsItem: NewsItem = {
    id: `vote-${prop.id}`,
    dateStr,
    headline,
    summary: evaluation.passed
      ? `${prop.kind === 'invasion_auth' ? 'Ủy quyền quân sự đã được thông qua.' : def.effectSummary} Bạn đã bỏ phiếu ${vote === 'yes' ? 'Đồng ý' : 'Phản đối'}.`
      : `Không đủ đa số thông qua theo quy định Hội đồng.`,
    category: 'organization',
    countryId: prop.targetCountryId,
  };

  return {
    ok: true,
    passed: evaluation.passed,
    message: headline,
    nextState: {
      ...state,
      countries: nextCountries,
      activeBans: nextActiveBans,
      authorizedInvasions: nextAuthorizedInvasions,
      expeditions: nextExpeditions,
      military: nextMilitary,
      councilProposals: (state.councilProposals || []).map((p) =>
        p.id === proposalId
          ? {
              ...p,
              playerVote: vote,
              resolved: true,
              passed: evaluation.passed,
              yesVotes: evaluation.yesVotes,
              noVotes: evaluation.noVotes,
            }
          : p,
      ),
      securityResolutions: [resRecord, ...(state.securityResolutions || [])].slice(0, 25),
      news: [newsItem, ...state.news].slice(0, 60),
      unreadNewsCount: state.unreadNewsCount + 1,
    },
  };
}

export function finalizePermanentCouncilProposal(
  state: GameState,
  proposalId: string,
): {
  nextState: GameState;
  ok: boolean;
  passed: boolean;
  message: string;
} {
  const prop = (state.councilProposals || []).find((p) => p.id === proposalId && !p.resolved);
  if (!prop) {
    return {
      nextState: state,
      ok: false,
      passed: false,
      message: 'Đề xuất này đã kết thúc xét duyệt.',
    };
  }
  if (prop.chamber !== 'permanent') {
    return {
      nextState: state,
      ok: false,
      passed: false,
      message: 'Phiên Không thường trực cần bạn bỏ phiếu Đồng ý hoặc Không đồng ý.',
    };
  }

  if (prop.deadlineDays > 0) {
    const total = prop.totalDeliberationDays ?? PERMANENT_DELIBERATION_DAYS;
    return {
      nextState: state,
      ok: false,
      passed: false,
      message: `5 Ủy viên Thường trực đang xét thuận/chống (còn ${prop.deadlineDays}/${total} ngày).`,
    };
  }

  const dateStr = formatSimDate(state.date);
  const evaluation = evaluateCouncilVotes(
    state,
    'permanent',
    prop.proposerCountryId,
    prop.kind === 'appeal' ? '' : prop.targetCountryId,
  );
  const def = COUNCIL_BAN_DEFS[prop.banType];
  const target = state.countries[prop.targetCountryId];

  let nextCountries = state.countries;
  let nextActiveBans = state.activeBans || [];
  let nextExpeditions = state.expeditions || [];
  let nextMilitary = state.military;

  if (prop.kind === 'appeal') {
    if (evaluation.passed && prop.appealBanId) {
      nextActiveBans = nextActiveBans.filter((b) => b.id !== prop.appealBanId);
      const stillSanctioned = nextActiveBans.some(
        (b) =>
          b.targetCountryId === prop.targetCountryId &&
          (b.banType === 'embargo' || b.banType === 'economic_ban'),
      );
      if (target && !stillSanctioned) {
        nextCountries = {
          ...nextCountries,
          [target.id]: { ...target, sanctioned: false },
        };
      }
    }
  } else if (evaluation.passed) {
    const applied = applyBanToStateCollections(
      nextCountries,
      nextActiveBans,
      prop.banType,
      'permanent',
      prop.proposerCountryId,
      prop.targetCountryId,
      dateStr,
      prop.durationDays ?? def.durationDays,
    );
    nextCountries = applied.nextCountries;
    nextActiveBans = applied.nextActiveBans;
    if (prop.banType === 'war_ban') {
      const halted = haltOngoingWarsForWarBan(
        nextCountries,
        nextExpeditions,
        nextMilitary,
        state.playerCountryId,
      );
      nextCountries = halted.nextCountries;
      nextExpeditions = halted.nextExpeditions;
      nextMilitary = halted.nextMilitary;
    }
  }

  const resRecord: SecurityResolution = {
    id: `res-${prop.id}`,
    title: prop.title,
    type: 'sanction',
    chamber: 'permanent',
    banType: prop.banType,
    proposerCountryId: prop.proposerCountryId,
    durationDays: prop.durationDays ?? def.durationDays,
    targetCountryId: prop.targetCountryId,
    dateStr,
    passed: evaluation.passed,
    yesVotes: evaluation.yesVotes,
    noVotes: evaluation.noVotes,
  };

  const headline =
    prop.kind === 'appeal'
      ? evaluation.passed
        ? `5 Ủy viên Thường trực chấp thuận dỡ ${def.nameVi} cho ${target?.nameVi ?? prop.targetCountryId} (${evaluation.yesVotes}/5)`
        : `5 Ủy viên Thường trực bác bỏ đơn kháng nghị ${def.nameVi} (${evaluation.yesVotes}/5)`
      : evaluation.passed
        ? prop.banType === 'war_ban'
          ? `5 Ủy viên Thường trực ban hành CẤM CHIẾN TRANH TOÀN CẦU (${evaluation.yesVotes}/5)`
          : `5 Ủy viên Thường trực thông qua ${def.nameVi} nhắm vào ${target?.nameVi ?? prop.targetCountryId} (${evaluation.yesVotes}/5)`
        : `5 Ủy viên Thường trực bác bỏ ${def.nameVi} nhắm vào ${target?.nameVi ?? prop.targetCountryId} (${evaluation.yesVotes}/5)`;

  const newsItem: NewsItem = {
    id: `p5-${prop.id}`,
    dateStr,
    headline,
    summary: evaluation.passed
      ? `Sau 20 ngày xem xét, ${evaluation.yesVotes}/5 Ủy viên Thường trực có quan hệ > 70 với nước yêu cầu đã bỏ phiếu thuận.`
      : `Sau 20 ngày xem xét, không đạt ngưỡng ≥ 3/5 đại biểu thường trực có quan hệ > 70 với nước yêu cầu.`,
    category: 'organization',
    countryId: prop.targetCountryId,
  };

  return {
    ok: true,
    passed: evaluation.passed,
    message: headline,
    nextState: {
      ...state,
      countries: nextCountries,
      activeBans: nextActiveBans,
      expeditions: nextExpeditions,
      military: nextMilitary,
      councilProposals: (state.councilProposals || []).map((p) =>
        p.id === proposalId
          ? {
              ...p,
              playerVote: null,
              resolved: true,
              passed: evaluation.passed,
              yesVotes: evaluation.yesVotes,
              noVotes: evaluation.noVotes,
            }
          : p,
      ),
      securityResolutions: [resRecord, ...(state.securityResolutions || [])].slice(0, 25),
      news: [newsItem, ...state.news].slice(0, 60),
      unreadNewsCount: state.unreadNewsCount + 1,
    },
  };
}

export function appealCouncilBan(
  state: GameState,
  banId: string,
  chamberOverride?: CouncilChamber,
): { nextState: GameState; ok: boolean; lifted: boolean; message: string } {
  const ban = (state.activeBans || []).find((b) => b.id === banId);
  if (!ban) {
    return {
      nextState: state,
      ok: false,
      lifted: false,
      message: 'Không tìm thấy lệnh cấm đang hiệu lực để phản hồi.',
    };
  }
  const costDip = 10;
  const costUsd = 20;
  if (state.diplomaticPoints < costDip || state.treasury < costUsd) {
    return {
      nextState: state,
      ok: false,
      lifted: false,
      message: `Cần ${costDip} điểm ngoại giao và ${formatUsd(costUsd)} để gửi đơn phản hồi.`,
    };
  }

  const chamber = chamberOverride ?? ban.chamber;
  const dateStr = formatSimDate(state.date);
  const target = state.countries[ban.targetCountryId];

  // Permanent Chamber appeals also undergo 20-day P5 deliberation
  if (chamber === 'permanent') {
    const player = state.countries[state.playerCountryId];
    const proposal: CouncilProposal = {
      id: `appeal-p5-${banId}-${Date.now()}`,
      title: `Kháng nghị dỡ ${COUNCIL_BAN_DEFS[ban.banType].nameVi}: ${target?.nameVi ?? ban.targetCountryId}`,
      description: `${player?.nameVi ?? 'Quốc gia'} đề nghị 5 Ủy viên Thường trực xem xét dỡ bỏ lệnh cấm (mất ${PERMANENT_DELIBERATION_DAYS} ngày ra kết quả).`,
      chamber: 'permanent',
      banType: ban.banType,
      kind: 'appeal',
      appealBanId: banId,
      proposerCountryId: state.playerCountryId,
      targetCountryId: ban.targetCountryId,
      createdDateStr: dateStr,
      playerVote: null,
      deadlineDays: PERMANENT_DELIBERATION_DAYS,
      totalDeliberationDays: PERMANENT_DELIBERATION_DAYS,
      resolved: false,
    };
    const msg = `Đã gửi đơn phản hồi lên 5 Ủy viên Thường trực — sẽ có kết quả sau ${PERMANENT_DELIBERATION_DAYS} ngày.`;
    return {
      ok: true,
      lifted: false,
      message: msg,
      nextState: {
        ...state,
        diplomaticPoints: state.diplomaticPoints - costDip,
        treasury: Number((state.treasury - costUsd).toFixed(2)),
        councilProposals: [proposal, ...(state.councilProposals || [])].slice(0, 16),
        news: [
          {
            id: `news-${proposal.id}`,
            dateStr,
            headline: `5 Ủy viên Thường trực thụ lý kháng nghị dỡ ${COUNCIL_BAN_DEFS[ban.banType].nameVi} (20 ngày)`,
            summary: msg,
            category: 'organization' as const,
            countryId: ban.targetCountryId,
          },
          ...state.news,
        ].slice(0, 60),
        unreadNewsCount: state.unreadNewsCount + 1,
      },
    };
  }

  const evaluation = evaluateCouncilVotes(
    state,
    chamber,
    state.playerCountryId,
    '',
    'yes',
  );

  if (!evaluation.passed) {
    const msg = `Phản hồi dỡ bỏ ${COUNCIL_BAN_DEFS[ban.banType].nameVi} chưa được thông qua (${evaluation.yesVotes}/${evaluation.totalVotes} phiếu).`;
    return {
      ok: true,
      lifted: false,
      message: msg,
      nextState: {
        ...state,
        diplomaticPoints: state.diplomaticPoints - 5,
        treasury: Number((state.treasury - 10).toFixed(2)),
      },
    };
  }

  const nextActiveBans = (state.activeBans || []).filter((b) => b.id !== banId);
  const stillSanctioned = nextActiveBans.some(
    (b) =>
      b.targetCountryId === ban.targetCountryId &&
      (b.banType === 'embargo' || b.banType === 'economic_ban'),
  );
  const nextCountries =
    target && !stillSanctioned
      ? {
          ...state.countries,
          [target.id]: {
            ...target,
            sanctioned: false,
          },
        }
      : state.countries;

  const msg = `Phản hồi thành công! Đã dỡ bỏ ${COUNCIL_BAN_DEFS[ban.banType].nameVi} với ${target?.nameVi ?? ''}.`;
  const newsItem: NewsItem = {
    id: `appeal-${banId}-${Date.now()}`,
    dateStr,
    headline: `Hội đồng chấp thuận phản hồi, dỡ bỏ ${COUNCIL_BAN_DEFS[ban.banType].nameVi}`,
    summary: msg,
    category: 'organization',
    countryId: ban.targetCountryId,
  };

  return {
    ok: true,
    lifted: true,
    message: msg,
    nextState: {
      ...state,
      diplomaticPoints: state.diplomaticPoints - costDip,
      treasury: Number((state.treasury - costUsd).toFixed(2)),
      activeBans: nextActiveBans,
      countries: nextCountries,
      news: [newsItem, ...state.news].slice(0, 60),
      unreadNewsCount: state.unreadNewsCount + 1,
    },
  };
}

export function buildEmbassy(
  state: GameState,
  targetCountryId: string,
): { nextState: GameState; ok: boolean; message: string } {
  if (targetCountryId === state.playerCountryId) {
    return {
      nextState: state,
      ok: false,
      message: 'Không thể xây đại sứ quán tại chính quốc gia của mình.',
    };
  }
  const player = state.countries[state.playerCountryId];
  const target = state.countries[targetCountryId];
  if (!player || !target) {
    return { nextState: state, ok: false, message: 'Không tìm thấy quốc gia đối tác.' };
  }
  if (target.hasEmbassy) {
    return {
      nextState: state,
      ok: false,
      message: `Đã thiết lập Đại sứ quán thường trú tại ${target.nameVi}.`,
    };
  }
  if (
    hasActiveBan(state, player.id, 'embargo') ||
    hasActiveBan(state, targetCountryId, 'embargo')
  ) {
    return {
      nextState: state,
      ok: false,
      message: 'Đang chịu lệnh CẤM VẬN — không thể mở Đại sứ quán mới.',
    };
  }
  if (state.treasury < EMBASSY_COST_USD) {
    return {
      nextState: state,
      ok: false,
      message: `Cần ${formatUsd(EMBASSY_COST_USD)} để xây dựng Đại sứ quán.`,
    };
  }
  if (state.diplomaticPoints < EMBASSY_COST_DIP) {
    return {
      nextState: state,
      ok: false,
      message: `Cần ${EMBASSY_COST_DIP} điểm ngoại giao để thiết lập Đại sứ quán.`,
    };
  }

  const nextRel = Math.min(100, target.relation + 12);
  const dateStr = formatSimDate(state.date);
  const headline = `Khánh thành Đại sứ quán ${player.nameVi} tại ${target.capital || target.nameVi} (+12 quan hệ)`;
  const newsItem: NewsItem = {
    id: `embassy-${targetCountryId}-${Date.now()}`,
    dateStr,
    headline,
    summary: `Cơ quan đại diện ngoại giao thường trú giúp nâng quan hệ song phương lên ${nextRel}/100 và mở rộng hợp tác.`,
    category: 'diplomacy',
    countryId: targetCountryId,
  };

  return {
    ok: true,
    message: headline,
    nextState: {
      ...state,
      treasury: Number((state.treasury - EMBASSY_COST_USD).toFixed(2)),
      diplomaticPoints: state.diplomaticPoints - EMBASSY_COST_DIP,
      countries: {
        ...state.countries,
        [targetCountryId]: {
          ...target,
          hasEmbassy: true,
          relation: nextRel,
          status: relationToStatus(nextRel),
          growthRate: Number((target.growthRate + 0.15).toFixed(1)),
          zeroRelationAttackRolled: false,
        },
      },
      news: [newsItem, ...state.news].slice(0, 60),
      unreadNewsCount: state.unreadNewsCount + 1,
    },
  };
}

export const TRADEABLE_ARMS_UNITS: MilitaryUnitId[] = [
  'artillery',
  'apc',
  'tank',
  'spg',
  'air_defense',
  'fighter_jet',
];

export interface CountryArmsOffer {
  unitId: MilitaryUnitId;
  nameVi: string;
  unitPriceUsd: number;
  stock: number;
  reason: string;
}

export function getCountryArmsOffers(
  state: GameState,
  sellerCountryId: string,
): { canTrade: boolean; reason: string | null; offers: CountryArmsOffer[] } {
  const seller = state.countries[sellerCountryId];
  const player = state.countries[state.playerCountryId];
  if (!seller || !player || seller.id === player.id || seller.mergedIntoCountryId) {
    return { canTrade: false, reason: 'Không tìm thấy đối tác bán vũ khí hợp lệ.', offers: [] };
  }
  if (seller.atWarWithPlayer) {
    return { canTrade: false, reason: 'Đang có chiến tranh — không thể mua vũ khí từ quốc gia này.', offers: [] };
  }
  if (
    hasActiveBan(state, player.id, 'embargo') ||
    hasActiveBan(state, seller.id, 'embargo') ||
    hasActiveBan(state, player.id, 'military_ban')
  ) {
    return { canTrade: false, reason: 'Đang chịu lệnh Cấm vận hoặc Cấm quân sự.', offers: [] };
  }

  const unlockedSet = new Set(getAiCountryUnlockedUnits(seller, state.date.year));
  const aiMil = seller.aiMilitary || {};
  const tierStockBase = seller.wealthTier === 'rich' ? 14 : seller.wealthTier === 'medium' ? 8 : 4;
  const relFactor =
    seller.relation >= 75 ? 0.9 : seller.relation >= 50 ? 1.05 : seller.relation >= 30 ? 1.2 : 1.38;
  const warMarkup = seller.wealthTier === 'rich' ? 1.12 : 1.0;

  const offers: CountryArmsOffer[] = [];
  for (const uid of TRADEABLE_ARMS_UNITS) {
    if (!unlockedSet.has(uid) && uid !== 'artillery') continue;
    const def = MILITARY_UNIT_DEFS[uid];
    const stock = Math.max(
      uid === 'artillery' ? 6 : 2,
      Math.min(40, Math.round((aiMil[uid] ?? tierStockBase) * 0.6) + (uid === 'artillery' ? 6 : 2)),
    );
    const unitPriceUsd = Math.max(12, Math.round(def.costUsd * relFactor * warMarkup));
    offers.push({
      unitId: uid,
      nameVi: def.nameVi,
      unitPriceUsd,
      stock,
      reason: `Giá chào bán của ${seller.nameVi} (quan hệ ${seller.relation}/100)`,
    });
  }

  return { canTrade: true, reason: null, offers };
}

export function buyArmsFromCountry(
  state: GameState,
  sellerCountryId: string,
  unitId: MilitaryUnitId,
  quantity = 1,
): { nextState: GameState; ok: boolean; message: string } {
  const player = state.countries[state.playerCountryId];
  const seller = state.countries[sellerCountryId];
  if (!player || !seller || seller.id === player.id) {
    return { nextState: state, ok: false, message: 'Không tìm thấy quốc gia bán vũ khí.' };
  }
  const tradeInfo = getCountryArmsOffers(state, sellerCountryId);
  if (!tradeInfo.canTrade) {
    return { nextState: state, ok: false, message: tradeInfo.reason || 'Không thể giao dịch vũ khí.' };
  }
  const offer = tradeInfo.offers.find((o) => o.unitId === unitId);
  if (!offer) {
    return {
      nextState: state,
      ok: false,
      message: `${seller.nameVi} hiện chưa mở bán ${MILITARY_UNIT_DEFS[unitId]?.nameVi ?? unitId}.`,
    };
  }
  const qty = Math.max(1, Math.floor(quantity));
  if (qty > offer.stock) {
    return {
      nextState: state,
      ok: false,
      message: `${seller.nameVi} chỉ còn ${offer.stock} ${offer.nameVi} để bán.`,
    };
  }
  const totalCostUsd = offer.unitPriceUsd * qty;
  if (state.treasury < totalCostUsd) {
    return {
      nextState: state,
      ok: false,
      message: `Cần ${formatUsd(totalCostUsd)} để mua ${qty} ${offer.nameVi} từ ${seller.nameVi}.`,
    };
  }

  const fromCap = getCountryCapitalCoords(seller);
  const toCap = getCountryCapitalCoords(player);
  const isLand = isLandRouteBetween(seller, player, toCap.lon, toCap.lat);
  const transport = getAiCountryTransport(seller, state.date.year, isLand);
  const distKm = haversineDistanceKm(fromCap.lon, fromCap.lat, toCap.lon, toCap.lat);
  const travelSeconds = computeTransportTravelSeconds(distKm, transport, [], isLand);
  const dateStr = formatSimDate(state.date);

  const shipment: AidShipment = {
    id: `arms-buy-${seller.id}-${unitId}-${Date.now()}-${Math.round(Math.random() * 999)}`,
    fromCountryId: seller.id,
    toCountryId: player.id,
    aidKind: 'arms_purchase',
    amount: qty,
    militaryUnitType: unitId,
    transportType: transport,
    distanceKm: distKm,
    totalTravelSeconds: travelSeconds,
    remainingSeconds: travelSeconds,
    status: 'in_transit',
  };

  const nextRel = Math.min(100, seller.relation + 2);
  const nextSellerAiMil = { ...(seller.aiMilitary || {}) };
  if (typeof nextSellerAiMil[unitId] === 'number') {
    nextSellerAiMil[unitId] = Math.max(0, (nextSellerAiMil[unitId] || 0) - qty);
  }
  const nextCountries: Record<string, CountryRuntimeState> = {
    ...state.countries,
    [seller.id]: {
      ...seller,
      relation: nextRel,
      status: relationToStatus(nextRel),
      aiTreasury: Number(((seller.aiTreasury ?? getInitialMoneyByTier(seller.wealthTier)) + totalCostUsd).toFixed(1)),
      aiMilitary: nextSellerAiMil,
    },
  };

  const newsItem: NewsItem = {
    id: shipment.id,
    dateStr,
    headline: `Mua ${qty} ${offer.nameVi} từ ${seller.nameVi} (${formatUsd(totalCostUsd)})`,
    summary: `Lô vũ khí đang vận chuyển bằng ${TRANSPORT_DEFS[transport].nameVi} (${travelSeconds} giây) về ${player.capital}.`,
    category: 'military',
    countryId: seller.id,
  };

  return {
    ok: true,
    message: `Đã đặt mua ${qty} ${offer.nameVi} từ ${seller.nameVi} (${formatUsd(totalCostUsd)} · ${travelSeconds} giây tới nơi)`,
    nextState: {
      ...state,
      treasury: Number((state.treasury - totalCostUsd).toFixed(2)),
      aidShipments: [shipment, ...(state.aidShipments || [])],
      countries: nextCountries,
      news: [newsItem, ...state.news].slice(0, 60),
      unreadNewsCount: state.unreadNewsCount + 1,
    },
  };
}

export function respondToAiRequest(
  state: GameState,
  requestId: string,
  accept: boolean,
  customPriceUsd?: number,
  rng: () => number = Math.random,
): { nextState: GameState; ok: boolean; accepted?: boolean; message: string } {
  const req = (state.aiRequests || []).find((r) => r.id === requestId && !r.resolved);
  if (!req) {
    return { nextState: state, ok: false, message: 'Yêu cầu ngoại giao này đã được xử lý.' };
  }
  const fromCountry = state.countries[req.fromCountryId];
  const player = state.countries[state.playerCountryId];
  if (!fromCountry || !player) {
    return { nextState: state, ok: false, message: 'Không tìm thấy quốc gia gửi yêu cầu.' };
  }

  const dateStr = formatSimDate(state.date);
  let nextTreasury = state.treasury;
  let nextMilitary: MilitaryInventory = { ...state.military };
  let nextRel = fromCountry.relation;
  let hasTradePact = fromCountry.hasTradePact;
  let hasAlliance = fromCountry.hasAlliance;
  let nextAidShipments = state.aidShipments || [];
  let nextAiTreasury = fromCountry.aiTreasury ?? getInitialMoneyByTier(fromCountry.wealthTier);
  let nextAiMilPower = fromCountry.militaryPower;
  let nextAiMilitary = fromCountry.aiMilitary ? { ...fromCountry.aiMilitary } : undefined;
  let finalAccepted = accept;
  let headline = '';

  if (accept) {
    if (req.kind === 'arms_buy' && req.requestedUnitId) {
      const unitId = req.requestedUnitId;
      const qty = Math.max(1, req.requestedQuantity || 1);
      const def = MILITARY_UNIT_DEFS[unitId];
      const owned = nextMilitary[unitId] || 0;
      if (owned < qty) {
        return {
          nextState: state,
          ok: false,
          accepted: false,
          message: `Kho quân sự không đủ ${qty} ${def.nameVi} (hiện có ${owned}) để bán cho ${fromCountry.nameVi}.`,
        };
      }
      const fairPrice = Math.max(10, req.fairTotalPriceUsd ?? def.costUsd * qty);
      const askPrice = Math.max(1, Math.round(customPriceUsd ?? fairPrice));
      const econCapBase =
        req.buyerMaxBudgetUsd ??
        Math.round(
          fairPrice * (fromCountry.wealthTier === 'rich' ? 1.5 : fromCountry.wealthTier === 'medium' ? 1.25 : 1.08),
        );
      const aiMaxCap = Math.max(
        econCapBase,
        Math.round(nextAiTreasury * (fromCountry.wealthTier === 'rich' ? 1.2 : 0.95) + fromCountry.gdpB * 0.04),
      );

      let buyerAccepts = false;
      if (askPrice <= fairPrice * 1.1) {
        buyerAccepts = askPrice <= aiMaxCap || fromCountry.wealthTier === 'rich';
      } else if (askPrice <= aiMaxCap) {
        const ratio = (askPrice - fairPrice) / Math.max(1, aiMaxCap - fairPrice);
        const acceptProb = Math.max(0.2, 0.92 - ratio * 0.65);
        buyerAccepts = rng() < acceptProb;
      } else {
        buyerAccepts = false;
      }

      if (!buyerAccepts) {
        finalAccepted = false;
        nextRel = Math.max(0, fromCountry.relation - 2);
        headline = `${fromCountry.nameVi} từ chối mua ${qty} ${def.nameVi} với giá ${formatUsd(askPrice)} (vượt ngân sách kinh tế)`;
        const rejNews: NewsItem = {
          id: `ai-arms-rej-${req.id}`,
          dateStr,
          headline,
          summary: `Mức giá chào bán ${formatUsd(askPrice)} vượt khả năng chi trả của nền kinh tế ${fromCountry.nameVi} (~${formatUsd(aiMaxCap)}).`,
          category: 'diplomacy',
          countryId: fromCountry.id,
        };
        return {
          ok: true,
          accepted: false,
          message: headline,
          nextState: {
            ...state,
            countries: {
              ...state.countries,
              [fromCountry.id]: {
                ...fromCountry,
                relation: nextRel,
                status: relationToStatus(nextRel),
              },
            },
            aiRequests: (state.aiRequests || []).map((r) =>
              r.id === requestId
                ? { ...r, resolved: true, accepted: false, negotiatedPriceUsd: askPrice }
                : r,
            ),
            news: [rejNews, ...state.news].slice(0, 60),
            unreadNewsCount: state.unreadNewsCount + 1,
          },
        };
      }

      nextMilitary = {
        ...nextMilitary,
        [unitId]: owned - qty,
      };
      nextTreasury = Number((state.treasury + askPrice).toFixed(2));
      nextAiTreasury = Number(Math.max(10, nextAiTreasury - Math.min(nextAiTreasury * 0.75, askPrice)).toFixed(1));
      nextAiMilPower = Math.round(nextAiMilPower + Math.max(5000, qty * def.attack * 0.85));
      nextAiMilitary = {
        ...(nextAiMilitary || {}),
        [unitId]: ((nextAiMilitary?.[unitId] as number) || 0) + qty,
      };
      nextRel = Math.min(100, fromCountry.relation + 5);
      headline = `Bán thành công ${qty} ${def.nameVi} cho ${fromCountry.nameVi} thu về ${formatUsd(askPrice)}!`;
    } else if (req.kind === 'trade') {
      if (
        hasActiveBan(state, player.id, 'embargo') ||
        hasActiveBan(state, fromCountry.id, 'embargo')
      ) {
        return {
          nextState: state,
          ok: false,
          message: 'Lệnh CẤM VẬN đang có hiệu lực — không thể chấp nhận hiệp định thương mại.',
        };
      }
      hasTradePact = true;
      nextRel = Math.min(100, fromCountry.relation + 8);
      headline = `Đồng ý đề nghị Thương mại từ ${fromCountry.nameVi} (+8 quan hệ)`;
    } else if (req.kind === 'alliance') {
      if (
        hasActiveBan(state, player.id, 'embargo') ||
        hasActiveBan(state, fromCountry.id, 'embargo')
      ) {
        return {
          nextState: state,
          ok: false,
          message: 'Lệnh CẤM VẬN đang có hiệu lực — không thể lập liên minh.',
        };
      }
      hasAlliance = true;
      hasTradePact = true;
      nextRel = Math.min(100, fromCountry.relation + 12);
      headline = `Ký kết Liên minh theo đề nghị của ${fromCountry.nameVi} (+12 quan hệ)`;
    } else if (req.kind === 'aid_request') {
      const amt = Math.max(10, req.amount || 30);
      if (state.treasury < amt) {
        return {
          nextState: state,
          ok: false,
          message: `Ngân khố không đủ ${formatUsd(amt)} để viện trợ theo yêu cầu của ${fromCountry.nameVi}.`,
        };
      }
      nextTreasury = Number((state.treasury - amt).toFixed(2));
      nextRel = Math.min(100, fromCountry.relation + 12);
      const fromCap = getCountryCapitalCoords(player);
      const toCap = getCountryCapitalCoords(fromCountry);
      const isLand = isLandRouteBetween(player, fromCountry, toCap.lon, toCap.lat);
      const bestTransport = getBestUnlockedTransport(state, isLand);
      const distKm = haversineDistanceKm(fromCap.lon, fromCap.lat, toCap.lon, toCap.lat);
      const travelSeconds = computeTransportTravelSeconds(distKm, bestTransport, state.research, isLand);
      nextAidShipments = [
        {
          id: `aid-req-${req.id}`,
          fromCountryId: player.id,
          toCountryId: fromCountry.id,
          aidKind: 'money',
          amount: amt,
          transportType: bestTransport,
          distanceKm: distKm,
          totalTravelSeconds: travelSeconds,
          remainingSeconds: travelSeconds,
          status: 'in_transit',
        },
        ...nextAidShipments,
      ];
      headline = `Viện trợ ${formatUsd(amt)} đáp ứng đề nghị của ${fromCountry.nameVi} (+12 quan hệ)`;
    } else {
      const amt = Math.max(10, req.amount || 25);
      if (state.treasury < amt) {
        return {
          nextState: state,
          ok: false,
          message: `Cần ${formatUsd(amt)} để nhượng bộ theo cảnh báo của ${fromCountry.nameVi}.`,
        };
      }
      nextTreasury = Number((state.treasury - amt).toFixed(2));
      nextRel = Math.min(100, fromCountry.relation + 10);
      headline = `Chấp nhận nhượng bộ ngoại giao ${formatUsd(amt)} với ${fromCountry.nameVi} (+10 quan hệ)`;
    }
  } else {
    const drop = req.kind === 'warning' ? 14 : req.kind === 'arms_buy' ? 2 : 6;
    nextRel = Math.max(0, fromCountry.relation - drop);
    headline = `Từ chối yêu cầu "${req.title}" từ ${fromCountry.nameVi} (-${drop} quan hệ)`;
  }

  const nextCountries = {
    ...state.countries,
    [fromCountry.id]: {
      ...fromCountry,
      relation: nextRel,
      status: relationToStatus(nextRel),
      hasTradePact,
      hasAlliance,
      aiTreasury: nextAiTreasury,
      militaryPower: nextAiMilPower,
      ...(nextAiMilitary ? { aiMilitary: nextAiMilitary } : {}),
      zeroRelationAttackRolled: nextRel > 0 ? false : fromCountry.zeroRelationAttackRolled,
    },
  };

  const tradeCount = Object.values(nextCountries).filter((c) => c.hasTradePact).length;
  const rates = calculateEconomicRates(
    state.taxes,
    state.publicSpending,
    state.research.filter((r) => r.completed),
    tradeCount,
    state.organizations.filter((o) => o.joined).length,
    state.approval,
    state.playerIdeology,
    state.gameMode,
  );

  const newsItem: NewsItem = {
    id: `ai-resp-${req.id}`,
    dateStr,
    headline,
    summary: `Quan hệ giữa ${player.nameVi} và ${fromCountry.nameVi} hiện đạt ${nextRel}/100 (${getRelationTierLabel(nextRel)}).`,
    category: 'diplomacy',
    countryId: fromCountry.id,
  };

  const nextStateDraft: GameState = {
    ...state,
    treasury: nextTreasury,
    military: nextMilitary,
    aidShipments: nextAidShipments,
    gdpGrowthRate: rates.gdpGrowthRate,
    countries: nextCountries,
    aiRequests: (state.aiRequests || []).map((r) =>
      r.id === requestId
        ? {
            ...r,
            resolved: true,
            accepted: finalAccepted,
            ...(customPriceUsd !== undefined ? { negotiatedPriceUsd: Math.round(customPriceUsd) } : {}),
          }
        : r,
    ),
    news: [newsItem, ...state.news].slice(0, 60),
    unreadNewsCount: state.unreadNewsCount + 1,
  };
  if (nextStateDraft.countries[player.id]) {
    nextStateDraft.countries = {
      ...nextStateDraft.countries,
      [player.id]: {
        ...nextStateDraft.countries[player.id],
        militaryPower: getPlayerMilitaryPower(nextStateDraft).totalPower,
      },
    };
  }

  return {
    ok: true,
    accepted: finalAccepted,
    message: headline,
    nextState: nextStateDraft,
  };
}

function stepAutonomousAiWorld(
  state: GameState,
  countries: Record<string, CountryRuntimeState>,
  activeBans: ActiveCountryBan[],
  existingAuthorizedInvasions: AuthorizedInvasion[],
  existingProposals: CouncilProposal[],
  existingRequests: AiDiplomaticRequest[],
  existingResolutions: SecurityResolution[],
  totalDays: number,
  date: SimDate,
  rng: () => number,
): {
  nextCountries: Record<string, CountryRuntimeState>;
  nextBilateralRelations: Record<string, number>;
  nextActiveBans: ActiveCountryBan[];
  nextAuthorizedInvasions: AuthorizedInvasion[];
  nextCouncilProposals: CouncilProposal[];
  nextAiRequests: AiDiplomaticRequest[];
  nextSecurityResolutions: SecurityResolution[];
  newNews: NewsItem[];
} {
  let nextCountries = countries;
  const nextBilateralRelations: Record<string, number> = {
    ...(state.bilateralRelations || {}),
  };
  let nextActiveBans = activeBans;
  let nextAuthorizedInvasions = existingAuthorizedInvasions;
  let nextSecurityResolutions = existingResolutions;
  const newNews: NewsItem[] = [];
  const dateStr = formatSimDate(date);
  const playerId = state.playerCountryId;
  const player = nextCountries[playerId];

  // 1. Autonomous Domestic Economy, Tech Research, Construction, Military & Bilateral Diplomacy for AI countries
  const nonPlayerIds = Object.keys(nextCountries).filter(
    (id) => id !== playerId && !nextCountries[id]?.mergedIntoCountryId,
  );
  const isFullWorld = nonPlayerIds.length >= 20;
  if (nonPlayerIds.length > 0) {
    let mutatedCountries = false;
    let techNewsEmitted = 0;

    for (const id of nonPlayerIds) {
      const c = nextCountries[id];
      const baseDaily = getBaseDailyIncomeByTier(c.wealthTier);
      const econBanned = hasActiveBan({ activeBans: nextActiveBans }, id, 'economic_ban');
      const prodBanned = hasActiveBan({ activeBans: nextActiveBans }, id, 'production_ban');
      const milBanned = hasActiveBan({ activeBans: nextActiveBans }, id, 'military_ban');
      const resBanned = hasActiveBan({ activeBans: nextActiveBans }, id, 'research_ban');
      const embBanned = hasActiveBan({ activeBans: nextActiveBans }, id, 'embargo');

      const curMoney = c.aiTreasury ?? getInitialMoneyByTier(c.wealthTier);
      const completedTechIds = c.aiCompletedTechIds ? [...c.aiCompletedTechIds] : [];
      const completedSet = new Set(completedTechIds);
      const aiIndFactories = c.aiIndustrialFactories ? { ...c.aiIndustrialFactories } : {};
      const aiInfra = c.aiInfrastructure ? { ...c.aiInfrastructure } : {};

      const indBonusUsd = INDUSTRIAL_FACTORY_ORDER.reduce(
        (acc, fid) => acc + (aiIndFactories[fid] || 0) * INDUSTRIAL_FACTORY_DEFS[fid].dailyRevenueUsd * 0.35,
        0,
      );
      const dailyGain = econBanned
        ? baseDaily * 0.35
        : (baseDaily + indBonusUsd) * (1 + c.growthRate * 0.02);

      let nextAiTreasury = Number((curMoney + dailyGain).toFixed(1));
      let nextFactories = c.factories;
      let nextHydro = c.hydroDams;
      let nextThermal = c.thermalPlants;
      let nextMilPower = c.militaryPower;
      let nextGrowth = c.growthRate;
      let nextGdpB = c.gdpB;
      let nextActiveTechId = c.aiActiveTechId ?? null;
      let nextTechProgress = c.aiTechProgressDays ?? 0;
      let nextBuildSummary = c.aiLastBuildSummary;
      let nextDiplomacyBonus = c.aiDiplomacyBonus ?? 0;
      let nextPlayerRel = c.relation;
      const baseAiInit = getInitialMilitaryForCountry(c.wealthTier, c.populationM, nextGdpB);
      const nextAiMilitary: Partial<MilitaryInventory> = {
        infantry: c.aiMilitary?.infantry ?? baseAiInit.infantry,
        artillery: c.aiMilitary?.artillery ?? baseAiInit.artillery,
        apc: c.aiMilitary?.apc ?? 0,
        tank: c.aiMilitary?.tank ?? 0,
        spg: c.aiMilitary?.spg ?? 0,
        air_defense: c.aiMilitary?.air_defense ?? 0,
        fighter_jet: c.aiMilitary?.fighter_jet ?? 0,
        missile: c.aiMilitary?.missile ?? 0,
      };
      let changed = nextAiTreasury !== c.aiTreasury || !c.aiMilitary;

      // 1a. AI Autonomous Research (unless blocked by research_ban)
      if (!resBanned) {
        if (!nextActiveTechId) {
          const candidate = AI_TECH_CATALOG.find(
            (t) =>
              !completedSet.has(t.id) &&
              t.minYear <= date.year &&
              (t.prereqIds || []).every((pre) => completedSet.has(pre)) &&
              nextAiTreasury >= Math.min(45, t.costUsd),
          );
          if (candidate) {
            nextActiveTechId = candidate.id;
            nextTechProgress = 1;
            nextAiTreasury = Number(Math.max(0, nextAiTreasury - Math.round(candidate.costUsd * 0.35)).toFixed(1));
            changed = true;
          }
        } else {
          const activeDef = AI_TECH_CATALOG.find((t) => t.id === nextActiveTechId);
          if (activeDef) {
            const techSpeed = c.wealthTier === 'rich' || c.ideology === 'technocracy' ? 2 : 1;
            nextTechProgress += techSpeed;
            changed = true;
            if (nextTechProgress >= activeDef.durationDays) {
              completedTechIds.push(activeDef.id);
              completedSet.add(activeDef.id);
              nextActiveTechId = null;
              nextTechProgress = 0;
              nextGrowth = Math.min(9.5, Number((nextGrowth + 0.1).toFixed(1)));
              const techMilMult =
                activeDef.techGroup === 'military' || activeDef.techGroup === 'transport'
                  ? 1.035
                  : 1.012;
              nextMilPower = Math.round(nextMilPower * techMilMult);
              nextGdpB = Number((nextGdpB * 1.012).toFixed(1));
              if (techNewsEmitted < 1 && (c.wealthTier === 'rich' || c.relation >= 70)) {
                techNewsEmitted += 1;
                newNews.push({
                  id: `ai-tech-${id}-${activeDef.id}-${totalDays}`,
                  dateStr,
                  headline: `${c.nameVi} hoàn tất nghiên cứu ${activeDef.name}`,
                  summary: `Quốc gia ${c.nameVi} đã tự động hoàn thành công nghệ ${activeDef.name}, nâng tổng cộng ${completedTechIds.length} công nghệ.`,
                  category: 'research',
                  countryId: id,
                });
              }
            }
          } else {
            nextActiveTechId = null;
            nextTechProgress = 0;
            changed = true;
          }
        }
      }

      // 1b. AI Autonomous Construction: Power Plants, Resource Mines, Unlocked Infrastructure & Industrial Factories
      if (!prodBanned && (totalDays + hashSeed(id)) % 7 === 0 && nextAiTreasury >= 120) {
        const powerSurplus =
          nextHydro * 60 +
          nextThermal * 20 -
          Object.values(nextFactories).reduce((a, b) => a + (b || 0), 0);

        const unlockedInd = INDUSTRIAL_FACTORY_ORDER.find(
          (fid) =>
            completedSet.has(INDUSTRIAL_FACTORY_DEFS[fid].requiredTechId) &&
            (aiIndFactories[fid] || 0) < 3 &&
            nextAiTreasury >= INDUSTRIAL_FACTORY_DEFS[fid].buildMoneyCost + 25,
        );
        const unlockedInfra = (['shipyard', 'aircraft_factory', 'airport', 'missile_factory'] as InfrastructureId[]).find(
          (infId) => {
            const def = INFRASTRUCTURE_DEFS[infId];
            return (
              def.requiredTechIds.some((req) => completedSet.has(req)) &&
              (aiInfra[infId] || 0) < (infId === 'airport' ? 1 : 2) &&
              nextAiTreasury >= def.buildMoneyCost + 30
            );
          },
        );

        if (powerSurplus < 6 && nextAiTreasury >= 90) {
          if (nextAiTreasury >= 140 && (totalDays + hashSeed(id)) % 2 === 0) {
            nextHydro += 1;
            nextAiTreasury -= 95;
            nextBuildSummary = 'Xây Thủy điện (+60⚡)';
          } else {
            nextThermal += 1;
            nextAiTreasury -= 65;
            nextBuildSummary = 'Xây Nhiệt điện (+20⚡)';
          }
          changed = true;
        } else if (unlockedInfra) {
          const def = INFRASTRUCTURE_DEFS[unlockedInfra];
          aiInfra[unlockedInfra] = (aiInfra[unlockedInfra] || 0) + 1;
          nextAiTreasury -= def.buildMoneyCost;
          nextMilPower = Math.round(nextMilPower * 1.028);
          nextBuildSummary = `Xây ${def.nameVi}`;
          changed = true;
        } else if (unlockedInd) {
          const def = INDUSTRIAL_FACTORY_DEFS[unlockedInd];
          aiIndFactories[unlockedInd] = (aiIndFactories[unlockedInd] || 0) + 1;
          nextAiTreasury -= def.buildMoneyCost;
          nextGdpB = Number((nextGdpB * 1.015).toFixed(1));
          nextBuildSummary = `Xây ${def.nameVi}`;
          changed = true;
        } else {
          const rPick: ResourceType = (['iron', 'coal', 'rice', 'wood', 'stone'] as const)[
            (totalDays + hashSeed(id)) % 5
          ];
          nextFactories = {
            ...c.factories,
            [rPick]: (c.factories[rPick] || 0) + 1,
          };
          nextAiTreasury -= 55;
          nextGdpB = Number((nextGdpB * 1.006).toFixed(1));
          nextBuildSummary = `Mở rộng mỏ ${RESOURCE_DEFS[rPick].nameVi}`;
          changed = true;
        }
      }

      // 1b-2. AI Auto-Recovery of Troops & Armaments after invasion losses + Fast AI Arms Purchasing
      const aiMilBaseline = getCountryBaseMilitaryPower(id, nextGdpB, c.populationM);
      if (!milBanned && nextMilPower < aiMilBaseline * 0.92) {
        const deficit = aiMilBaseline - nextMilPower;
        const recoveryRatio = nextMilPower < aiMilBaseline * 0.35 ? 0.16 : 0.06;
        const recovered = Math.max(4000, Math.round(deficit * recoveryRatio));
        nextMilPower = Math.min(aiMilBaseline, nextMilPower + recovered);
        nextAiMilitary.infantry = Math.min(
          baseAiInit.infantry,
          Math.round((nextAiMilitary.infantry || 0) + Math.max(2000, (baseAiInit.infantry - (nextAiMilitary.infantry || 0)) * 0.15)),
        );
        nextAiMilitary.artillery = Math.min(
          baseAiInit.artillery,
          Math.round((nextAiMilitary.artillery || 0) + Math.max(5, (baseAiInit.artillery - (nextAiMilitary.artillery || 0)) * 0.15)),
        );
        changed = true;
      }

      if (!milBanned && !embBanned && (c.atWarWithPlayer || nextMilPower < aiMilBaseline * 0.85) && nextAiTreasury >= 60) {
        const fastBoost = Math.max(6000, Math.round(nextMilPower * 0.07));
        nextMilPower = Math.round(nextMilPower + fastBoost);
        nextAiTreasury = Number((nextAiTreasury - 40).toFixed(1));
        nextAiMilitary.artillery = (nextAiMilitary.artillery || 0) + 2;
        if (date.year >= 1300 + getAiTierYearOffset(c.wealthTier)) {
          nextAiMilitary.tank = (nextAiMilitary.tank || 0) + 1;
        }
        changed = true;
      } else if (!milBanned && (totalDays + hashSeed(id)) % 14 === 0 && nextAiTreasury >= 150) {
        const milBoost = c.wealthTier === 'rich' ? 1.018 : c.wealthTier === 'medium' ? 1.012 : 1.008;
        nextMilPower = Math.round(nextMilPower * milBoost);
        nextAiTreasury -= 45;
        changed = true;
      }

      // 1c. AI Autonomous Diplomatic Outreach: improve relations with ALL countries
      if (!embBanned && (totalDays + hashSeed(id)) % 5 === 0 && nextDiplomacyBonus < 30) {
        nextDiplomacyBonus = Math.min(30, nextDiplomacyBonus + 1);
        changed = true;
      }
      if (
        isFullWorld &&
        !embBanned &&
        !c.atWarWithPlayer &&
        (totalDays + hashSeed(id)) % 8 === 0 &&
        nextPlayerRel < 92
      ) {
        nextPlayerRel = Math.min(92, nextPlayerRel + 1);
        changed = true;
      }

      if (changed) {
        if (!mutatedCountries) {
          nextCountries = { ...nextCountries };
          mutatedCountries = true;
        }
        nextCountries[id] = {
          ...c,
          relation: nextPlayerRel,
          status: relationToStatus(nextPlayerRel),
          aiTreasury: Number(nextAiTreasury.toFixed(1)),
          factories: nextFactories,
          hydroDams: nextHydro,
          thermalPlants: nextThermal,
          militaryPower: nextMilPower,
          aiMilitary: nextAiMilitary,
          growthRate: nextGrowth,
          gdpB: nextGdpB,
          aiCompletedTechIds: completedTechIds,
          aiActiveTechId: nextActiveTechId,
          aiTechProgressDays: nextTechProgress,
          aiIndustrialFactories: aiIndFactories,
          aiInfrastructure: aiInfra,
          aiLastBuildSummary: nextBuildSummary,
          aiDiplomacyBonus: nextDiplomacyBonus,
        };
      }
    }

    // Also advance specific AI-to-AI bilateral pair goodwill every tick
    if (nonPlayerIds.length >= 2) {
      const pairsPerTick = Math.min(6, Math.max(2, Math.floor(nonPlayerIds.length / 4)));
      let improvedSample: [CountryRuntimeState, CountryRuntimeState] | null = null;
      for (let k = 0; k < pairsPerTick; k++) {
        const idxA = (totalDays * 3 + k * 7) % nonPlayerIds.length;
        const idxB = (totalDays * 5 + k * 11 + 1) % nonPlayerIds.length;
        const idA = nonPlayerIds[idxA];
        const idB = nonPlayerIds[idxB];
        if (!idA || !idB || idA === idB) continue;
        const hasConflict = (state.conflicts || []).some(
          (cf) =>
            !cf.resolved &&
            ((cf.countryAId === idA && cf.countryBId === idB) ||
              (cf.countryAId === idB && cf.countryBId === idA)),
        );
        if (hasConflict) continue;
        const [minId, maxId] = idA < idB ? [idA, idB] : [idB, idA];
        const pairKey = `${minId}:${maxId}`;
        nextBilateralRelations[pairKey] = Math.min(35, (nextBilateralRelations[pairKey] ?? 0) + 2);
        if (!improvedSample && nextCountries[idA] && nextCountries[idB]) {
          improvedSample = [nextCountries[idA], nextCountries[idB]];
        }
      }
      if (improvedSample && totalDays > 2 && totalDays % 15 === 6) {
        newNews.push({
          id: `ai-goodwill-pair-${totalDays}`,
          dateStr,
          headline: `${improvedSample[0].nameVi} và ${improvedSample[1].nameVi} thúc đẩy cải thiện quan hệ song phương`,
          summary: `Các quốc gia đang tích cực cử phái đoàn hữu nghị, nâng cao mức độ tin cậy và quan hệ hợp tác với tất cả các nước.`,
          category: 'diplomacy',
          countryId: improvedSample[0].id,
        });
      }
    }
  }

  // 2. Countdown & auto-resolve expiring Council proposals (20-day P5 deliberation / 10-day Non-Permanent)
  const nextCouncilProposals: CouncilProposal[] = [];
  for (const prop of existingProposals) {
    if (prop.resolved) {
      nextCouncilProposals.push(prop);
      continue;
    }
    const rem = prop.deadlineDays - 1;
    if (rem > 0) {
      nextCouncilProposals.push({ ...prop, deadlineDays: rem });
    } else {
      const evaluation = evaluateCouncilVotes(
        {
          playerCountryId: playerId,
          countries: nextCountries,
          bilateralRelations: nextBilateralRelations,
          conflicts: state.conflicts,
          activeBans: nextActiveBans,
          organizations: state.organizations,
        },
        prop.chamber,
        prop.proposerCountryId,
        prop.kind === 'appeal' ? '' : prop.targetCountryId,
        prop.chamber === 'non_permanent' ? (prop.playerVote ?? 'no') : undefined,
      );
      const def = COUNCIL_BAN_DEFS[prop.banType];
      const target = nextCountries[prop.targetCountryId];

      if (prop.kind === 'appeal') {
        if (evaluation.passed && prop.appealBanId) {
          nextActiveBans = nextActiveBans.filter((b) => b.id !== prop.appealBanId);
          const stillSanctioned = nextActiveBans.some(
            (b) =>
              b.targetCountryId === prop.targetCountryId &&
              (b.banType === 'embargo' || b.banType === 'economic_ban'),
          );
          if (target && !stillSanctioned) {
            nextCountries = {
              ...nextCountries,
              [target.id]: { ...target, sanctioned: false },
            };
          }
        }
      } else if (prop.kind === 'invasion_auth') {
        if (evaluation.passed && !getActiveGlobalWarBan({ activeBans: nextActiveBans })) {
          const validDays = prop.durationDays ?? 1800;
          const authRecord: AuthorizedInvasion = {
            id: `auto-auth-${prop.id}`,
            targetCountryId: prop.targetCountryId,
            remainingDays: validDays,
            totalDays: validDays,
            title: `Ủy quyền quân sự đối với ${target?.nameVi ?? prop.targetCountryId} (${formatCouncilDuration(validDays)})`,
            dateStr,
          };
          nextAuthorizedInvasions = [
            authRecord,
            ...nextAuthorizedInvasions.filter((a) => a.targetCountryId !== prop.targetCountryId),
          ];
        }
      } else if (evaluation.passed) {
        const applied = applyBanToStateCollections(
          nextCountries,
          nextActiveBans,
          prop.banType,
          prop.chamber,
          prop.proposerCountryId,
          prop.targetCountryId,
          dateStr,
          prop.durationDays ?? def.durationDays,
        );
        nextCountries = applied.nextCountries;
        nextActiveBans = applied.nextActiveBans;
      }

      const resRec: SecurityResolution = {
        id: `auto-res-${prop.id}`,
        title: prop.title,
        type: prop.kind === 'invasion_auth' ? 'invasion_auth' : 'sanction',
        chamber: prop.chamber,
        banType: prop.banType,
        proposerCountryId: prop.proposerCountryId,
        durationDays: prop.durationDays ?? def.durationDays,
        targetCountryId: prop.targetCountryId,
        dateStr,
        passed: evaluation.passed,
        yesVotes: evaluation.yesVotes,
        noVotes: evaluation.noVotes,
      };
      nextSecurityResolutions = [resRec, ...nextSecurityResolutions].slice(0, 25);
      newNews.push({
        id: `auto-prop-${prop.id}-${totalDays}`,
        dateStr,
        headline:
          prop.kind === 'appeal'
            ? evaluation.passed
              ? `5 Ủy viên Thường trực chấp thuận dỡ ${def.nameVi} cho ${target?.nameVi ?? prop.targetCountryId}`
              : `5 Ủy viên Thường trực bác bỏ kháng nghị dỡ ${def.nameVi}`
            : prop.kind === 'invasion_auth'
              ? evaluation.passed
                ? `HĐQT chấp thuận cho phép ${nextCountries[prop.proposerCountryId]?.nameVi ?? prop.proposerCountryId} tiến công ${target?.nameVi ?? prop.targetCountryId}`
                : `HĐQT bác bỏ yêu cầu xâm chiếm ${target?.nameVi ?? prop.targetCountryId}`
              : evaluation.passed
                ? prop.banType === 'war_ban'
                  ? `HĐQT thông qua CẤM CHIẾN TRANH TOÀN CẦU (${prop.chamber === 'permanent' ? '5 Ủy viên Thường trực' : 'Không thường trực'})`
                  : `HĐQT thông qua ${def.nameVi} đối với ${target?.nameVi ?? prop.targetCountryId}`
                : `HĐQT bác bỏ đề xuất ${def.nameVi} đối với ${target?.nameVi ?? prop.targetCountryId}`,
        summary: `Kết quả sau ${prop.totalDeliberationDays ?? (prop.chamber === 'permanent' ? PERMANENT_DELIBERATION_DAYS : 10)} ngày xét duyệt: ${evaluation.yesVotes} thuận / ${evaluation.noVotes} chống.`,
        category: 'organization',
        countryId: prop.targetCountryId,
      });
      nextCouncilProposals.push({
        ...prop,
        deadlineDays: 0,
        resolved: true,
        passed: evaluation.passed,
        yesVotes: evaluation.yesVotes,
        noVotes: evaluation.noVotes,
      });
    }
  }

  // 3. Autonomous AI diplomatic requests to Player (including AI arms purchase bids)
  let nextAiRequests = [...existingRequests];
  const pendingReqCount = nextAiRequests.filter((r) => !r.resolved).length;
  if (player && nonPlayerIds.length > 0 && pendingReqCount < 3 && totalDays > 2 && totalDays % 9 === 4) {
    const others = nonPlayerIds.map((id) => nextCountries[id]).filter((c) => c && !c.mergedIntoCountryId);
    const allianceCandidate = others.find((c) => c.relation >= 76 && !c.hasAlliance && !hasActiveBan({ activeBans: nextActiveBans }, c.id, 'embargo'));
    const tradeCandidate = others.find((c) => c.relation >= 56 && !c.hasTradePact && !hasActiveBan({ activeBans: nextActiveBans }, c.id, 'embargo'));
    const warningCandidate = others.find((c) => c.relation <= 32 && !c.atWarWithPlayer);
    const aidCandidate = others.find((c) => c.wealthTier === 'poor' && c.relation >= 42);
    const sellableUnits = TRADEABLE_ARMS_UNITS.filter((uid) => (state.military?.[uid] || 0) >= 2);
    const armsBuyer = others.find(
      (c) =>
        !c.atWarWithPlayer &&
        c.relation >= 35 &&
        !hasActiveBan({ activeBans: nextActiveBans }, c.id, 'embargo') &&
        !hasActiveBan({ activeBans: nextActiveBans }, c.id, 'military_ban') &&
        (c.aiTreasury ?? getInitialMoneyByTier(c.wealthTier)) >= 50,
    );

    let newReq: AiDiplomaticRequest | null = null;
    const roll = rng();
    if (armsBuyer && sellableUnits.length > 0 && roll < 0.28) {
      const unitId = sellableUnits[Math.floor(rng() * sellableUnits.length)];
      const maxStock = Math.max(1, state.military?.[unitId] || 1);
      const qty = Math.max(1, Math.min(4, Math.floor(maxStock * 0.4)));
      const unitDef = MILITARY_UNIT_DEFS[unitId];
      const fairPrice = Math.max(20, Math.round(unitDef.costUsd * qty * 1.15));
      const buyerMaxBudget = Math.max(
        fairPrice,
        Math.round(
          fairPrice * (armsBuyer.wealthTier === 'rich' ? 1.55 : armsBuyer.wealthTier === 'medium' ? 1.3 : 1.12),
        ),
      );
      newReq = {
        id: `req-arms-${armsBuyer.id}-${unitId}-${totalDays}`,
        fromCountryId: armsBuyer.id,
        kind: 'arms_buy',
        title: `${armsBuyer.nameVi} hỏi mua ${qty} ${unitDef.nameVi}`,
        description: `${armsBuyer.nameVi} đang cần tăng cường vũ trang và muốn mua ${qty} ${unitDef.nameVi} từ kho của bạn. Bạn có thể tự ra giá bán (AI xét duyệt theo nền kinh tế).`,
        amount: fairPrice,
        requestedUnitId: unitId,
        requestedQuantity: qty,
        fairTotalPriceUsd: fairPrice,
        buyerMaxBudgetUsd: buyerMaxBudget,
        dateStr,
        resolved: false,
      };
    } else if (warningCandidate && roll < 0.4) {
      newReq = {
        id: `req-warn-${warningCandidate.id}-${totalDays}`,
        fromCountryId: warningCandidate.id,
        kind: 'warning',
        title: `${warningCandidate.nameVi} gửi tối hậu thư cảnh báo`,
        description: `${warningCandidate.nameVi} bất mãn về xung đột ảnh hưởng và yêu cầu ${formatUsd(25)} bồi thường hòa giải nếu không muốn quan hệ xấu đi (-14).`,
        amount: 25,
        dateStr,
        resolved: false,
      };
    } else if (allianceCandidate && roll < 0.65) {
      newReq = {
        id: `req-ally-${allianceCandidate.id}-${totalDays}`,
        fromCountryId: allianceCandidate.id,
        kind: 'alliance',
        title: `${allianceCandidate.nameVi} mời ký Liên minh Chiến lược`,
        description: `Nhờ quan hệ tin cậy (${allianceCandidate.relation}/100), ${allianceCandidate.nameVi} đề nghị thiết lập liên minh quân sự & kinh tế song phương.`,
        dateStr,
        resolved: false,
      };
    } else if (tradeCandidate && roll < 0.85) {
      newReq = {
        id: `req-trade-${tradeCandidate.id}-${totalDays}`,
        fromCountryId: tradeCandidate.id,
        kind: 'trade',
        title: `${tradeCandidate.nameVi} đề nghị Hiệp định Thương mại`,
        description: `${tradeCandidate.nameVi} muốn mở cửa giao thương ưu đãi với ${player.nameVi} để thúc đẩy GDP (+8 quan hệ).`,
        dateStr,
        resolved: false,
      };
    } else if (aidCandidate) {
      newReq = {
        id: `req-aid-${aidCandidate.id}-${totalDays}`,
        fromCountryId: aidCandidate.id,
        kind: 'aid_request',
        title: `${aidCandidate.nameVi} đề nghị viện trợ ${formatUsd(30)}`,
        description: `${aidCandidate.nameVi} kêu gọi ${player.nameVi} hỗ trợ tài chính khẩn cấp (+12 quan hệ nếu chấp thuận).`,
        amount: 30,
        dateStr,
        resolved: false,
      };
    }

    if (newReq && !nextAiRequests.some((r) => !r.resolved && r.fromCountryId === newReq!.fromCountryId)) {
      nextAiRequests = [newReq, ...nextAiRequests].slice(0, 16);
      newNews.push({
        id: `news-${newReq.id}`,
        dateStr,
        headline: newReq.title,
        summary: newReq.description,
        category: 'diplomacy',
        countryId: newReq.fromCountryId,
      });
    }
  }

  // 4. Autonomous AI Security Council ban & invasion-auth proposals
  // Friendly countries (relation >= 55, allied, or peace treaty) NEVER propose bans/invasions against player or global war_ban;
  // and if the player maintains good standing across most countries, even third-party nations refrain from proposing bans against the player.
  const pendingPropCount = nextCouncilProposals.filter((p) => !p.resolved).length;
  if (player && nonPlayerIds.length >= 3 && pendingPropCount < 2 && totalDays > 4 && totalDays % 14 === 7) {
    const activeOthers = nonPlayerIds
      .map((id) => nextCountries[id])
      .filter((c): c is CountryRuntimeState => Boolean(c) && !c.mergedIntoCountryId);
    const friendlyToPlayerCount = activeOthers.filter(
      (c) => c.relation >= 55 || c.hasAlliance || Boolean(hasActivePeaceTreaty(state, c.id)),
    ).length;
    const playerHasBroadGoodRelations =
      activeOthers.length > 0 && friendlyToPlayerCount / activeOthers.length >= 0.5;

    const p5Available = P5_MEMBER_IDS.filter(
      (id) => id !== playerId && Boolean(nextCountries[id]) && !nextCountries[id].mergedIntoCountryId,
    );
    const proposerPool = p5Available.length > 0 ? p5Available : nonPlayerIds;
    const proposerId = proposerPool[Math.floor(rng() * proposerPool.length)];
    const proposer = nextCountries[proposerId];
    const proposerFriendlyToPlayer =
      !proposer ||
      proposer.relation >= 55 ||
      proposer.hasAlliance ||
      Boolean(hasActivePeaceTreaty(state, proposerId));

    const hostileToProposer =
      proposer &&
      !proposerFriendlyToPlayer &&
      proposer.relation < 45 &&
      (proposer.atWarWithPlayer || proposer.relation <= 35);

    const canTargetPlayer = !proposerFriendlyToPlayer && !playerHasBroadGoodRelations && hostileToProposer;
    const targetPlayer = canTargetPlayer && rng() < 0.55;

    let targetId = targetPlayer ? playerId : '';
    if (!targetId) {
      const warAi = (state.expeditions || []).find(
        (e) =>
          e.status === 'in_transit' &&
          e.attackerCountryId !== proposerId &&
          e.attackerCountryId !== playerId &&
          getBilateralRelation(
            {
              playerCountryId: playerId,
              countries: nextCountries,
              bilateralRelations: nextBilateralRelations,
              conflicts: state.conflicts,
              activeBans: nextActiveBans,
              organizations: state.organizations,
            },
            proposerId,
            e.attackerCountryId,
          ) < 55,
      );
      const hostileAiPool = nonPlayerIds.filter(
        (id) =>
          id !== proposerId &&
          !nextCountries[id]?.mergedIntoCountryId &&
          getBilateralRelation(
            {
              playerCountryId: playerId,
              countries: nextCountries,
              bilateralRelations: nextBilateralRelations,
              conflicts: state.conflicts,
              activeBans: nextActiveBans,
              organizations: state.organizations,
            },
            proposerId,
            id,
          ) < 55,
      );
      targetId =
        warAi?.attackerCountryId ??
        (hostileAiPool.length > 0
          ? hostileAiPool[Math.floor(rng() * hostileAiPool.length)]
          : '');
    }

    if (proposer && targetId && targetId !== proposerId) {
      const target = nextCountries[targetId];
      const wantsInvasionAuth =
        !getActiveGlobalWarBan({ activeBans: nextActiveBans }) && rng() < 0.2;
      if (wantsInvasionAuth) {
        const pickedDuration =
          COUNCIL_DURATION_OPTIONS[(totalDays + hashSeed(proposerId)) % COUNCIL_DURATION_OPTIONS.length];
        const prop: CouncilProposal = {
          id: `prop-ai-inv-${proposerId}-${targetId}-${totalDays}`,
          title: `${proposer.nameVi} xin phép xâm chiếm ${target?.nameVi ?? targetId} (${pickedDuration.label})`,
          description: `${proposer.nameVi} đề nghị Hội đồng Không thường trực xem xét cho phép chiến dịch quân sự đối với ${target?.nameVi ?? targetId} dựa trên quan hệ với nước yêu cầu.`,
          chamber: 'non_permanent',
          banType: 'war_ban',
          kind: 'invasion_auth',
          proposerCountryId: proposerId,
          targetCountryId: targetId,
          createdDateStr: dateStr,
          playerVote: null,
          deadlineDays: 10,
          totalDeliberationDays: 10,
          durationDays: pickedDuration.days,
          resolved: false,
        };
        nextCouncilProposals.unshift(prop);
        newNews.push({
          id: `news-${prop.id}`,
          dateStr,
          headline: `HĐQT Không thường trực: ${proposer.nameVi} xin phép xâm chiếm ${target?.nameVi ?? ''}`,
          summary: prop.description,
          category: 'organization',
          countryId: targetId,
        });
      } else {
        const chamber: CouncilChamber = rng() < 0.5 ? 'permanent' : 'non_permanent';
        const rawBans: CouncilBanType[] =
          chamber === 'permanent' ? PERMANENT_BAN_TYPES : NON_PERMANENT_BAN_TYPES;
        // Friendly nations or nations facing a broadly friendly player never push war_ban either
        const allowedBans =
          proposerFriendlyToPlayer || playerHasBroadGoodRelations
            ? rawBans.filter((b) => b !== 'war_ban')
            : rawBans;
        const chamberBans = allowedBans.length > 0 ? allowedBans : rawBans.filter((b) => b !== 'war_ban');
        if (chamberBans.length > 0) {
          const banType = chamberBans[(totalDays + hashSeed(targetId)) % chamberBans.length];
          const pickedDuration =
            COUNCIL_DURATION_OPTIONS[(totalDays + hashSeed(proposerId)) % COUNCIL_DURATION_OPTIONS.length];
          const def = COUNCIL_BAN_DEFS[banType];
          const delibDays = chamber === 'permanent' ? PERMANENT_DELIBERATION_DAYS : 10;
          const prop: CouncilProposal = {
            id: `prop-ai-${proposerId}-${targetId}-${totalDays}`,
            title:
              banType === 'war_ban'
                ? `${proposer.nameVi} đệ trình CẤM CHIẾN TRANH TOÀN CẦU (${pickedDuration.label})`
                : `${proposer.nameVi} đệ trình ${def.nameVi} (${pickedDuration.label}) đối với ${target?.nameVi ?? targetId}`,
            description:
              banType === 'war_ban'
                ? `${proposer.nameVi} đề nghị Hội đồng ${chamber === 'permanent' ? 'Thường trực (5 Ủy viên xét 20 ngày)' : 'Không thường trực (Cả nước)'} cấm tất cả các nước chiến tranh trong ${pickedDuration.label}.`
                : targetId === playerId
                  ? `${proposer.nameVi} đề nghị Hội đồng ${chamber === 'permanent' ? 'Thường trực (xét 20 ngày)' : 'Không thường trực'} áp dụng ${def.nameVi} thời hạn ${pickedDuration.label}.`
                  : `${proposer.nameVi} đề nghị áp dụng ${def.nameVi} (${pickedDuration.label}) nhằm kiềm chế ${target?.nameVi ?? targetId}.`,
            chamber,
            banType,
            kind: 'ban',
            proposerCountryId: proposerId,
            targetCountryId: targetId,
            createdDateStr: dateStr,
            playerVote: null,
            deadlineDays: delibDays,
            totalDeliberationDays: delibDays,
            durationDays: pickedDuration.days,
            resolved: false,
          };
          nextCouncilProposals.unshift(prop);
          newNews.push({
            id: `news-${prop.id}`,
            dateStr,
            headline: `Hội đồng Quốc tế triệu tập xét duyệt: ${def.nameVi} (${banType === 'war_ban' ? 'Toàn cầu' : target?.nameVi ?? ''})`,
            summary: prop.description,
            category: 'organization',
            countryId: targetId,
          });
        }
      }
    }
  }

  return {
    nextCountries,
    nextBilateralRelations,
    nextActiveBans,
    nextAuthorizedInvasions,
    nextCouncilProposals: nextCouncilProposals.slice(0, 16),
    nextAiRequests: nextAiRequests.slice(0, 16),
    nextSecurityResolutions,
    newNews,
  };
}
