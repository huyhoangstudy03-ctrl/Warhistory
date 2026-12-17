export type GameScreenState = 'title' | 'playing' | 'paused';

export type MapMode =
  | 'political'
  | 'economy'
  | 'diplomacy'
  | 'military'
  | 'ideology'
  | 'resources';

export type GameMode = 'standard' | 'conquest' | 'economic' | 'hardcore';

export type WealthTier = 'rich' | 'medium' | 'poor';

export type ResourceType =
  | 'stone'
  | 'wood'
  | 'iron'
  | 'coal'
  | 'rice'
  | 'crops'
  | 'oil'
  | 'gold'
  | 'aluminum'
  | 'copper'
  | 'steel';

export type ResourceInventory = Record<ResourceType, number>;

export type FactoryCounts = Record<ResourceType, number>;

export type InfrastructureId = 'shipyard' | 'aircraft_factory' | 'airport' | 'missile_factory';

export type InfrastructureCounts = Record<InfrastructureId, number>;

export type IndustrialFactoryId =
  | 'plastic'
  | 'propeller'
  | 'airframe'
  | 'jet_engine'
  | 'vehicle_frame'
  | 'rocket_engine'
  | 'heat_shield'
  | 'engine'
  | 'ammo'
  | 'radar'
  | 'telephone'
  | 'computer';

export type IndustrialFactoryCounts = Record<IndustrialFactoryId, number>;

export type IndustrialStock = Record<IndustrialFactoryId | 'car' | 'spacecraft', number>;

export type ProductionItemId =
  | 'ship'
  | 'plane'
  | 'fighter_jet'
  | 'missile'
  | 'car'
  | 'spacecraft'
  | 'artillery'
  | 'apc'
  | 'tank'
  | 'spg'
  | 'air_defense';

export interface ProductionJob {
  id: string;
  itemId: ProductionItemId;
  nameVi: string;
  quantity: number;
  unitDays?: number;
  deliveredQuantity?: number;
  totalDays: number;
  remainingDays: number;
  startedDateStr: string;
}

export interface TrainingJob {
  id: string;
  unitId: 'infantry';
  nameVi: string;
  quantity: number;
  totalDays: number;
  remainingDays: number;
  startedDateStr: string;
}

export interface TaxBreakdown {
  incomeTax: number; // Thuế thu nhập cá nhân (0-100%)
  housingTax: number; // Thuế nhà cửa & đất ở (0-100%)
  propertyTax: number; // Thuế tài sản (0-100%)
  factoryTax: number; // Thuế nhà máy (0-100%)
  businessTax: number; // Thuế doanh nghiệp (0-100%)
  corporateTax: number; // Thuế công ty (0-100%)
}

export interface ConstructionJob {
  id: string;
  target: ResourceType | 'hydro' | 'thermal' | InfrastructureId | IndustrialFactoryId;
  nameVi: string;
  totalDays: number;
  remainingDays: number;
  startedDateStr: string;
}

export interface AidShipment {
  id: string;
  fromCountryId: string;
  toCountryId: string;
  aidKind: 'money' | 'resource' | 'industrial' | 'military' | 'diplomatic' | 'arms_purchase';
  amount: number;
  resourceType?: ResourceType;
  industrialType?: IndustrialFactoryId | 'car' | 'spacecraft';
  militaryUnitType?: MilitaryUnitId;
  transportType: TransportType;
  distanceKm: number;
  totalTravelSeconds: number;
  remainingSeconds: number;
  totalTravelDays?: number;
  remainingDays?: number;
  status: 'in_transit' | 'delivered';
}

export type CouncilChamber = 'permanent' | 'non_permanent';

export type PermanentBanType = 'war_ban' | 'research_ban' | 'military_ban' | 'embargo';
export type NonPermanentBanType = 'war_ban' | 'production_ban' | 'economic_ban';
export type CouncilBanType = PermanentBanType | NonPermanentBanType;

export type CouncilDurationDays = 150 | 450 | 1800 | 3600 | 7200;

export interface AuthorizedInvasion {
  id: string;
  targetCountryId: string;
  remainingDays: number;
  totalDays: number;
  title: string;
  dateStr: string;
}

export interface SecurityResolution {
  id: string;
  title: string;
  type: 'peacekeeping' | 'ceasefire' | 'sanction' | 'humanitarian' | 'invasion_auth';
  chamber?: CouncilChamber;
  banType?: CouncilBanType;
  proposerCountryId?: string;
  durationDays?: number;
  targetCountryId?: string;
  conflictId?: string;
  dateStr: string;
  passed: boolean;
  yesVotes: number;
  noVotes: number;
}

export interface ActiveCountryBan {
  id: string;
  targetCountryId: string;
  banType: CouncilBanType;
  chamber: CouncilChamber;
  remainingDays: number;
  totalDays?: number;
  proposerCountryId: string;
  title: string;
  dateStr: string;
}

export interface CouncilProposal {
  id: string;
  title: string;
  description: string;
  chamber: CouncilChamber;
  banType: CouncilBanType;
  kind?: 'ban' | 'appeal' | 'invasion_auth';
  appealBanId?: string;
  proposerCountryId: string;
  targetCountryId: string;
  createdDateStr: string;
  playerVote: 'yes' | 'no' | null;
  deadlineDays: number;
  totalDeliberationDays?: number;
  durationDays?: number;
  resolved: boolean;
  passed?: boolean;
  yesVotes?: number;
  noVotes?: number;
}

export interface AiDiplomaticRequest {
  id: string;
  fromCountryId: string;
  kind: 'trade' | 'alliance' | 'aid_request' | 'warning' | 'arms_buy';
  title: string;
  description: string;
  amount?: number;
  requestedUnitId?: MilitaryUnitId;
  requestedQuantity?: number;
  fairTotalPriceUsd?: number;
  buyerMaxBudgetUsd?: number;
  negotiatedPriceUsd?: number;
  dateStr: string;
  resolved: boolean;
  accepted?: boolean;
}

export interface ResourceDeposit {
  id: string;
  countryId: string;
  type: ResourceType;
  locationName: string;
  lon: number;
  lat: number;
}

export interface PowerFacility {
  id: string;
  countryId: string;
  kind: 'hydro' | 'thermal';
  name: string;
  locationName: string;
  lon: number;
  lat: number;
}

export type HudPanelId =
  | 'leader'
  | 'settings'
  | 'research'
  | 'cooperation'
  | 'tax'
  | 'gdp'
  | 'military_power'
  | 'news'
  | 'organizations'
  | 'negotiation'
  | 'security_council'
  | 'resources'
  | null;

export type CapitalBuildingId =
  | 'ideology'      // 1. Đại hội đường (Chọn chủ nghĩa)
  | 'military'      // 2. Khu quân đội (Tuyển quân · lực lượng)
  | 'strategy'      // 3. Khu chiến lược (Tác chiến · xung đột · xâm chiếm)
  | 'mil_economy'   // 4. Kinh tế quân sự (Ngân sách · hậu cần · lọc dầu)
  | 'embassy'       // 5. Đầu tư & Đại sứ quán (Đồng minh · quan hệ · trao đất)
  | 'mil_tech'      // 6. Công nghệ quân sự (Nghiên cứu vũ khí & công nghệ)
  | 'occupied_land'; // 7. Quản lí đất chiếm được (Lòng dân · bạo loạn · sáp nhập)

export type IdeologyId =
  | 'republic'
  | 'socialist'
  | 'monarchy'
  | 'capitalist'
  | 'nationalist'
  | 'technocracy';

export type MilitaryUnitId =
  | 'infantry'
  | 'artillery'
  | 'apc'
  | 'tank'
  | 'spg'
  | 'air_defense'
  | 'fighter_jet'
  | 'missile';

export type TransportType = 'foot' | 'apc' | 'wooden_ship' | 'ship' | 'plane';

export type MilitaryInventory = Record<MilitaryUnitId, number>;

export type TransportFleet = Record<TransportType, number>;

export type ConflictType = 'ideology' | 'thought' | 'border' | 'organization';

export type ConflictSeverity = 'low' | 'medium' | 'high';

export interface WorldConflict {
  id: string;
  type: ConflictType;
  countryAId: string;
  countryBId: string;
  title: string;
  description: string;
  severity: ConflictSeverity;
  createdDateStr: string;
  orgId?: string;
  resolved: boolean;
  resolution?: 'agreement' | 'war';
}

export type PeaceDurationDays = 150 | 360 | 1800 | 3600;

export interface PeaceTreaty {
  id: string;
  countryId: string;
  targetNameVi: string;
  durationDays: PeaceDurationDays;
  durationLabel: string;
  remainingDays: number;
  dateStr: string;
}

export interface MilitaryExpedition {
  id: string;
  attackerCountryId: string;
  defenderCountryId: string;
  targetProvinceId: string;
  targetProvinceName: string;
  targetIso2: string;
  lon: number;
  lat: number;
  transportType: TransportType;
  distanceKm: number;
  totalTravelSeconds: number;
  remainingSeconds: number;
  totalTravelDays?: number;
  remainingDays?: number;
  units: Partial<MilitaryInventory>;
  attackPower: number;
  defenderGarrisonPower: number;
  status: 'in_transit' | 'won' | 'repelled';
  casualtyTier?: 'low' | 'medium' | 'high';
  unitsLost?: Partial<MilitaryInventory>;
  powerLost?: number;
}

export interface OccupiedProvince {
  provinceId: string;
  originalCountryId: string;
  originalIso2: string;
  name: string;
  lon: number;
  lat: number;
  wealthTier: WealthTier;
  dailyIncomeUsd: number;
  loyalty: number; // 0 to 100
  integrated: boolean; // true once loyalty hits 100 -> permanent, no more rebellions
  foodNeed: number;
  resourceNeed: number;
  moneyNeed: number;
  rebellionCount: number;
  capturedDateStr: string;
}

export type DiplomaticStatus =
  | 'enemy'
  | 'tense'
  | 'cool'
  | 'neutral'
  | 'friendly'
  | 'ally';

export interface CityInfo {
  id: string;
  countryId: string;
  name: string;
  isCapital: boolean;
  lon: number;
  lat: number;
  populationM: number;
}

export interface CountryBaseData {
  id: string;
  iso2: string;
  nameVi: string;
  nameEn: string;
  capital: string;
  region: string;
  populationM: number;
  gdpB: number;
  wealthTier: WealthTier;
  leaderTitle: string;
  leaderName: string;
  colorHex: string;
}

export interface CountryRuntimeState extends CountryBaseData {
  centroidLon: number;
  centroidLat: number;
  relation: number; // 0 to 100 (starts at 50, -1 every 70 days)
  status: DiplomaticStatus;
  hasTradePact: boolean;
  hasAlliance: boolean;
  sanctioned: boolean;
  goodwillSent: boolean; // Only 1 goodwill delegation allowed per country
  growthRate: number; // % per year
  factories: FactoryCounts;
  hydroDams: number; // 1 dam = +60 power
  thermalPlants: number; // 1 plant = +20 power
  ideology: IdeologyId;
  doctrine: string;
  militaryPower: number;
  atWarWithPlayer: boolean;
  zeroRelationAttackRolled: boolean;
  hasEmbassy?: boolean;
  aiTreasury?: number;
  mergedIntoCountryId?: string;
  aiCompletedTechIds?: string[];
  aiActiveTechId?: string | null;
  aiTechProgressDays?: number;
  aiIndustrialFactories?: Partial<IndustrialFactoryCounts>;
  aiInfrastructure?: Partial<InfrastructureCounts>;
  aiLastBuildSummary?: string;
  aiDiplomacyBonus?: number;
  aiMilitary?: Partial<MilitaryInventory>;
  lastCounterWaveDay?: number;
}

export type ResearchCategory = 'materials' | 'industry' | 'transport' | 'military' | 'electronics';

export interface ResearchProject {
  id: string;
  name: string;
  category: 'economy' | 'tech' | 'green' | 'defense' | 'society';
  techGroup: ResearchCategory;
  description: string;
  costUsd: number;
  durationDays: number;
  progressDays: number;
  completed: boolean;
  level: number;
  maxLevel: number;
  minYear: number;
  prereqIds: string[];
  bonusLabel: string;
  gdpBonus: number;
  approvalBonus: number;
  diplomacyBonus: number;
  iconKey: string;
  imageUrl?: string;
}

export interface NewsItem {
  id: string;
  dateStr: string;
  headline: string;
  summary: string;
  category:
    | 'economy'
    | 'diplomacy'
    | 'global'
    | 'research'
    | 'organization'
    | 'protest'
    | 'conflict'
    | 'military'
    | 'disaster';
  countryId?: string;
}

export interface OrgVoteRecord {
  countryId: string;
  relation: number;
  votedYes: boolean;
  reason: string;
}

export interface OrgElectionResult {
  admitted: boolean;
  yesVotes: number;
  noVotes: number;
  totalVotes: number;
  ballots: OrgVoteRecord[];
  dateStr: string;
}

export interface InternationalOrg {
  id: string;
  acronym: string;
  name: string;
  focus: string;
  foundedDateStr: string;
  foundedDay: number;
  memberIds: string[];
  joined: boolean;
  influence: number; // 0-100
  membershipCostUsd: number;
  benefitLabel: string;
  lastElection: OrgElectionResult | null;
}

export interface SimDate {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
}

export type SimSpeed = 0 | 1 | 2 | 5;

export interface ProvinceInfo {
  id: string;
  iso2: string;
  name: string;
  lon: number;
  lat: number;
  areaDeg2: number;
  showAtDist: number;
  isCapitalProvince?: boolean;
}

export interface PromotedCity {
  provinceId: string;
  countryId: string;
  iso2: string;
  name: string;
  lon: number;
  lat: number;
  dailyBonusUsd: number;
  upgradedDateStr: string;
}

export interface GameState {
  playerCountryId: string;
  playerLeaderName: string;
  playerIdeology: IdeologyId;
  playerDoctrine: string;
  gameMode: GameMode;
  date: SimDate;
  totalDays: number;
  speed: SimSpeed;
  treasury: number; // Exact USD (1000 rich, 500 medium, 200 poor)
  resources: number; // Sum of resourceInventory
  maxResources: number; // Internal storage ref (UI shows quantity only)
  resourceInventory: ResourceInventory;
  factories: FactoryCounts;
  hydroDams: number; // Produces 60 power each
  thermalPlants: number; // Produces 20 power each
  infrastructure: InfrastructureCounts;
  industrialFactories: IndustrialFactoryCounts;
  industrialStock: IndustrialStock;
  constructionQueue: ConstructionJob[];
  productionQueue: ProductionJob[];
  trainingQueue?: TrainingJob[];
  taxes: TaxBreakdown;
  taxRate: number; // Average effective tax %
  taxTolerance: number; // 0 to 100 (%) Mức độ chịu đựng người dân
  dailyBirths: number; // Số người được sinh ra trong 1 ngày
  publicSpending: number; // 10 to 40 (%)
  militaryBudgetPct: number; // 5 to 35 (%)
  oilRefineryLevel: number;
  approval: number; // 0 to 100 (%) - <= 20 triggers protests
  protestActive: boolean;
  gdpGrowthRate: number; // % annual
  inflationRate: number; // % annual
  diplomaticPoints: number;
  military: MilitaryInventory;
  fleet: TransportFleet;
  selectedTransport: TransportType;
  expeditions: MilitaryExpedition[];
  aidShipments: AidShipment[];
  occupiedProvinces: OccupiedProvince[];
  promotedCities: PromotedCity[];
  conflicts: WorldConflict[];
  peaceTreaties?: PeaceTreaty[];
  securityResolutions: SecurityResolution[];
  activeBans: ActiveCountryBan[];
  councilProposals: CouncilProposal[];
  authorizedInvasions: AuthorizedInvasion[];
  mergedCountryIds: string[];
  aiRequests: AiDiplomaticRequest[];
  aidRequestCooldownDays?: Record<string, number>;
  countries: Record<string, CountryRuntimeState>;
  bilateralRelations?: Record<string, number>;
  research: ResearchProject[];
  activeResearchId: string | null;
  researchQueue: string[]; // Up to 2 queued IDs behind activeResearchId (total 3 consecutive)
  organizations: InternationalOrg[];
  news: NewsItem[];
  unreadNewsCount: number;
}
