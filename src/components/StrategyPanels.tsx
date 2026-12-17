import { User } from 'firebase/auth';
import {
  AlertTriangle,
  Baby,
  Building2,
  CheckCircle2,
  Clock,
  Cloud,
  DollarSign,
  Download,
  Factory,
  Gift,
  Globe2,
  Heart,
  LogIn,
  LogOut,
  MapPin,
  Moon,
  Package,
  RefreshCw,
  Save,
  Shield,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  Users,
  Vote,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { getWealthTierLabel } from '../data/countryMetadata';
import {
  canCountryExtractOil,
  getCountryAvailableResourceSet,
  getCountryDeposits,
  getCountryPowerLocations,
  POWER_PLANT_DEFS,
  RESOURCE_DEFS,
  RESOURCE_TYPES,
} from '../data/countryResources';
import {
  GAME_MODE_LIST,
  INDUSTRIAL_FACTORY_DEFS,
  INDUSTRIAL_FACTORY_ORDER,
  INFRASTRUCTURE_DEFS,
  INFRASTRUCTURE_ORDER,
  MILITARY_UNIT_DEFS,
  MILITARY_UNIT_ORDER,
  PRODUCTION_ITEM_DEFS,
  PRODUCTION_ITEM_ORDER,
} from '../data/techAndMilitary';
import { ProvinceEconomicInfo } from '../game/provinceEconomy';
import {
  AidExtraType,
  AidKind,
  ARMAMENT_UNIT_DAYS,
  evaluateAidRequestPreview,
  evaluateMergerReadiness,
  formatGdpUsd,
  getCountryArmsOffers,
  getDailyNetIncomeUsd,
  getFactoryCapacityStats,
  getPowerStats,
  getRelationTierLabel,
  getSatisfactionLabel,
  isIndustrialFactoryUnlocked,
  isInfrastructureUnlocked,
  isProductionItemUnlocked,
  isResourceExtractionUnlocked,
  MERGER_COST_DIP,
  MERGER_COST_USD,
  PEACE_DURATION_OPTIONS,
  PlayerAidRequestKind,
  PROMOTE_CITY_COST_USD,
  PROMOTE_CITY_DAILY_BONUS_USD,
  RELATION_DECAY_DAYS,
  STIMULUS_COST_USD,
  TROOP_TRAINING_DAYS,
  hasActivePeaceTreaty,
} from '../game/simulation';
import { CloudBackupRecord } from '../services/cloudBackup';
import {
  CouncilBanType,
  CouncilChamber,
  CouncilDurationDays,
  CountryRuntimeState,
  GameMode,
  GameState,
  HudPanelId,
  IdeologyId,
  IndustrialFactoryId,
  InfrastructureId,
  MapMode,
  MilitaryUnitId,
  PeaceDurationDays,
  ProductionItemId,
  ProvinceInfo,
  ResourceType,
  TaxBreakdown,
  WealthTier,
} from '../types/game';
import { CooperationModal } from './CooperationModal';
import { CountryFlag } from './CountryFlag';
import { formatDailyUsd, formatPopulation, formatUsd } from './GameHud';
import { MilitaryPowerModal } from './MilitaryPowerModal';
import { ResearchModal } from './ResearchModal';
import { SecurityCouncilModal } from './SecurityCouncilModal';

interface StrategyPanelsProps {
  activePanel: HudPanelId;
  gameState: GameState;
  mapMode: MapMode;
  isNight: boolean;
  dayNightCycleEnabled?: boolean;
  muted: boolean;
  negotiationTargetId: string | null;
  onClose: () => void;
  onUpdateLeaderName: (name: string) => void;
  onSwitchCountry: (countryId: string) => void;
  onStartResearch: (projectId: string) => void;
  onCancelQueuedResearch?: (projectId: string) => void;
  onSetTaxesAndSpending: (taxes: TaxBreakdown, publicSpending: number) => void;
  onStimulusBoost: () => void;
  onBuildFacility: (target: ResourceType | 'hydro' | 'thermal' | InfrastructureId | IndustrialFactoryId) => void;
  onStartProduction?: (itemId: ProductionItemId, quantity?: number) => void;
  onApplyToOrganization: (orgId: string) => void;
  onDiplomaticAction: (
    targetId: string,
    action: 'improve' | 'trade' | 'alliance' | 'sanction',
  ) => void;
  onSendAid: (
    targetId: string,
    aidKind: AidKind,
    amount: number,
    resourceType: ResourceType,
    extraType?: AidExtraType,
  ) => void;
  onRequestAid?: (targetId: string, reqKind: PlayerAidRequestKind) => void;
  onSelectNegotiationTarget: (countryId: string) => void;
  onFocusCountry: (country: CountryRuntimeState) => void;
  onFocusPoint: (lon: number, lat: number, dist?: number) => void;
  onChangeMapMode: (mode: MapMode) => void;
  onToggleNight: () => void;
  onToggleDayNightCycle?: () => void;
  onToggleMute: () => void;
  onResetGame: () => void;
  onReturnToTitle: () => void;
  onAdvanceYears?: (years: number) => void;
  onSecurityResolution: (
    type: 'peacekeeping' | 'ceasefire' | 'sanction' | 'humanitarian',
    targetCountryId?: string,
    conflictId?: string,
  ) => void;
  onChangeGameMode: (mode: GameMode) => void;
  onOpenInvasionMap?: () => void;
  onSelectIdeology?: (ideology: IdeologyId, doctrine?: string) => void;
  onRecruitUnit?: (unitId: MilitaryUnitId, quantity?: number) => void;
  onSetMilitaryBudget?: (pct: number) => void;
  provincesByIso2?: Record<string, ProvinceInfo[]>;
  playerCountryEconomyMap?: Record<string, ProvinceEconomicInfo>;
  onPromoteProvinceToCity?: (province: ProvinceInfo, wealthTier: WealthTier) => void;
  onBuildEmbassy?: (countryId: string) => void;
  onProposeBan?: (
    chamber: CouncilChamber,
    banType: CouncilBanType,
    targetCountryId: string,
    durationDays: CouncilDurationDays,
  ) => void;
  onAuthorizeInvasion?: (targetCountryId: string, durationDays: CouncilDurationDays) => void;
  onVoteCouncilProposal?: (proposalId: string, vote: 'yes' | 'no') => void;
  onFinalizePermanentCouncilProposal?: (proposalId: string) => void;
  onAppealCouncilBan?: (banId: string, chamber: CouncilChamber) => void;
  onRespondAiRequest?: (requestId: string, accept: boolean, customPriceUsd?: number) => void;
  onBuyArms?: (sellerCountryId: string, unitId: MilitaryUnitId, quantity: number) => void;
  onRequestMerger?: (countryId: string) => void;
  onProposePeace?: (countryId: string, durationDays: PeaceDurationDays) => void;
  user?: User | null;
  authLoading?: boolean;
  cloudBackups?: CloudBackupRecord[];
  cloudBusy?: boolean;
  onGoogleLogin?: () => void;
  onLogout?: () => void;
  onSaveCloudBackup?: (slotName: string) => void;
  onLoadCloudBackup?: (backup: CloudBackupRecord) => void;
  onDeleteCloudBackup?: (slotId: string) => void;
  onExportLocalBackup?: () => void;
  onImportLocalBackup?: (rawText: string) => void;
}

const PANEL_TITLES: Record<Exclude<HudPanelId, null>, string> = {
  leader: 'Hồ sơ Lãnh đạo & Quốc gia',
  settings: 'Cài đặt Hệ thống',
  research: 'Nghiên cứu & Phát triển',
  cooperation: 'Hợp tác & Liên minh Song phương',
  tax: 'Chính sách 6 Loại Thuế & Ngân sách',
  gdp: 'Tăng trưởng GDP & Kinh tế Vĩ mô',
  military_power: 'Sức mạnh Quân sự & Xếp hạng Quốc gia',
  news: 'Thời sự & Báo chí Quốc tế',
  organizations: 'Tổ chức Quốc tế & Bầu cử Gia nhập',
  negotiation: 'Đàm phán Ngoại giao & Viện trợ',
  resources: 'Tài nguyên, Nhà máy & Lưới điện',
  security_council: 'Hội đồng Quyết nghị Quốc tế',
};

const TAX_ITEMS: Array<{ key: keyof TaxBreakdown; label: string; hint: string }> = [
  { key: 'incomeTax', label: 'Thuế thu nhập cá nhân', hint: 'Ảnh hưởng mạnh đến mức hài lòng dân' },
  { key: 'housingTax', label: 'Thuế nhà cửa & đất ở', hint: 'Đời sống đô thị và dân cư' },
  { key: 'propertyTax', label: 'Thuế tài sản', hint: 'Sở hữu tài sản và bất động sản' },
  { key: 'factoryTax', label: 'Thuế nhà máy', hint: 'Sản xuất công nghiệp & khai khoáng' },
  { key: 'businessTax', label: 'Thuế doanh nghiệp', hint: 'Hoạt động thương mại & dịch vụ' },
  { key: 'corporateTax', label: 'Thuế công ty', hint: 'Tập đoàn & đầu tư mở rộng' },
];

export const StrategyPanels: React.FC<StrategyPanelsProps> = ({
  activePanel,
  gameState,
  mapMode,
  isNight,
  dayNightCycleEnabled = true,
  muted,
  negotiationTargetId,
  onClose,
  onUpdateLeaderName,
  onSwitchCountry,
  onStartResearch,
  onCancelQueuedResearch,
  onSetTaxesAndSpending,
  onStimulusBoost,
  onBuildFacility,
  onStartProduction,
  onApplyToOrganization,
  onDiplomaticAction,
  onSendAid,
  onRequestAid,
  onSelectNegotiationTarget,
  onFocusCountry,
  onFocusPoint,
  onChangeMapMode,
  onToggleNight,
  onToggleDayNightCycle,
  onToggleMute,
  onResetGame,
  onReturnToTitle,
  onAdvanceYears,
  onSecurityResolution,
  onChangeGameMode,
  onOpenInvasionMap,
  onSelectIdeology,
  onRecruitUnit,
  onSetMilitaryBudget,
  provincesByIso2,
  playerCountryEconomyMap,
  onPromoteProvinceToCity,
  onBuildEmbassy,
  onProposeBan,
  onAuthorizeInvasion,
  onVoteCouncilProposal,
  onFinalizePermanentCouncilProposal,
  onAppealCouncilBan,
  onRespondAiRequest,
  onBuyArms,
  onRequestMerger,
  onProposePeace,
  user = null,
  authLoading = false,
  cloudBackups = [],
  cloudBusy = false,
  onGoogleLogin,
  onLogout,
  onSaveCloudBackup,
  onLoadCloudBackup,
  onDeleteCloudBackup,
  onExportLocalBackup,
  onImportLocalBackup,
}) => {
  const [leaderDraft, setLeaderDraft] = useState(gameState.playerLeaderName);
  const [dipFilter, setDipFilter] = useState('');
  const [aidKind, setAidKind] = useState<AidKind>('money');
  const [aidResource, setAidResource] = useState<ResourceType>('rice');
  const [aidIndustrialType, setAidIndustrialType] = useState<keyof typeof gameState.industrialStock>('plastic');
  const [aidMilitaryType, setAidMilitaryType] = useState<MilitaryUnitId>('infantry');
  const [aidAmount, setAidAmount] = useState<number>(50);
  const [reqAidKind, setReqAidKind] = useState<PlayerAidRequestKind>('food');
  const [peaceDuration, setPeaceDuration] = useState<PeaceDurationDays>(360);
  const [armsPriceInputs, setArmsPriceInputs] = useState<Record<string, number>>({});
  const [armsBuyQtyByUnit, setArmsBuyQtyByUnit] = useState<Partial<Record<MilitaryUnitId, number>>>({});
  const [backupSlotName, setBackupSlotName] = useState('');
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const backupFileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setLeaderDraft(gameState.playerLeaderName);
  }, [gameState.playerLeaderName]);

  useEffect(() => {
    if (activePanel !== 'settings') {
      setResetConfirmOpen(false);
    }
  }, [activePanel]);

  const playerCountry = gameState.countries[gameState.playerCountryId];
  const satisfaction = getSatisfactionLabel(gameState.approval);
  const dailyNetUsd = getDailyNetIncomeUsd(gameState);
  const daysToDecay = RELATION_DECAY_DAYS - (gameState.totalDays % RELATION_DECAY_DAYS);
  const powerStats = getPowerStats(
    gameState.factories,
    gameState.hydroDams,
    gameState.thermalPlants,
    gameState.infrastructure,
    gameState.industrialFactories,
  );
  const factoryCaps = getFactoryCapacityStats(gameState);

  const sortedNations = useMemo(() => {
    return Object.values(gameState.countries)
      .filter((c) => c.id !== gameState.playerCountryId && !c.mergedIntoCountryId)
      .sort((a, b) => b.gdpB - a.gdpB);
  }, [gameState.countries, gameState.playerCountryId]);

  const filteredNations = useMemo(() => {
    const q = dipFilter.trim().toLowerCase();
    if (!q) return sortedNations.slice(0, 24);
    return sortedNations
      .filter(
        (c) =>
          c.nameVi.toLowerCase().includes(q) ||
          c.nameEn.toLowerCase().includes(q) ||
          c.region.toLowerCase().includes(q),
      )
      .slice(0, 24);
  }, [sortedNations, dipFilter]);

  if (!activePanel) return null;

  if (activePanel === 'research') {
    return (
      <ResearchModal
        gameState={gameState}
        onClose={onClose}
        onStartResearch={onStartResearch}
        onCancelQueuedResearch={onCancelQueuedResearch}
        onAdvanceYears={onAdvanceYears}
      />
    );
  }

  if (activePanel === 'military_power') {
    return (
      <MilitaryPowerModal
        gameState={gameState}
        onClose={onClose}
        onOpenInvasionMap={() => {
          onClose();
          onOpenInvasionMap?.();
        }}
        onSelectIdeology={(ideo, doc) => onSelectIdeology?.(ideo, doc)}
        onRecruitUnit={(uid, qty) => onRecruitUnit?.(uid, qty)}
        onSetMilitaryBudget={(pct) => onSetMilitaryBudget?.(pct)}
        onFocusCountry={onFocusCountry}
      />
    );
  }

  if (activePanel === 'cooperation') {
    return (
      <CooperationModal
        gameState={gameState}
        initialPartnerId={negotiationTargetId}
        onBuildEmbassy={(cid) => onBuildEmbassy?.(cid)}
        onOpenNegotiation={(cid) => onSelectNegotiationTarget(cid)}
        onRequestMerger={(cid) => onRequestMerger?.(cid)}
        onClose={onClose}
      />
    );
  }

  if (activePanel === 'security_council') {
    return (
      <SecurityCouncilModal
        gameState={gameState}
        initialTargetId={negotiationTargetId}
        onProposeBan={(chamber, banType, targetId, durationDays) =>
          onProposeBan?.(chamber, banType, targetId, durationDays)
        }
        onAuthorizeInvasion={(targetId, durationDays) =>
          onAuthorizeInvasion?.(targetId, durationDays)
        }
        onVoteProposal={(propId, vote) => onVoteCouncilProposal?.(propId, vote)}
        onFinalizePermanentProposal={(propId) => onFinalizePermanentCouncilProposal?.(propId)}
        onAppealBan={(banId, chamber) => onAppealCouncilBan?.(banId, chamber)}
        onPassLegacyResolution={(resType, conflictId) =>
          onSecurityResolution(resType, undefined, conflictId)
        }
        onClose={onClose}
      />
    );
  }

  const targetCountry =
    (negotiationTargetId &&
      gameState.countries[negotiationTargetId] &&
      !gameState.countries[negotiationTargetId].mergedIntoCountryId &&
      gameState.countries[negotiationTargetId]) ||
    sortedNations[0] ||
    null;

  const availableResources = playerCountry
    ? getCountryAvailableResourceSet(
        playerCountry.id,
        playerCountry.centroidLon,
        playerCountry.centroidLat,
        playerCountry.region,
        playerCountry.wealthTier,
      )
    : new Set<ResourceType>();

  const playerDeposits = playerCountry
    ? getCountryDeposits(
        playerCountry.id,
        playerCountry.centroidLon,
        playerCountry.centroidLat,
        playerCountry.region,
        playerCountry.wealthTier,
      )
    : [];

  const playerPowerLocs = playerCountry
    ? getCountryPowerLocations(
        playerCountry.id,
        playerCountry.centroidLon,
        playerCountry.centroidLat,
        playerCountry.region,
        playerCountry.wealthTier,
      )
    : [];

  const previewAidRelation =
    aidKind === 'money'
      ? Math.max(1, Math.min(30, Math.round(Math.max(1, aidAmount) / 10)))
      : aidKind === 'resource'
        ? Math.max(1, Math.min(30, Math.round(Math.max(1, aidAmount) / 5)))
        : aidKind === 'industrial'
          ? Math.max(2, Math.min(35, Math.round(Math.max(1, aidAmount) * 2)))
          : aidKind === 'military'
            ? Math.max(2, Math.min(40, Math.round(Math.max(1, aidAmount) / 50)))
            : Math.max(3, Math.min(35, Math.round(Math.max(1, aidAmount) * 2.5)));

  return (
    <div
      role="dialog"
      aria-label={PANEL_TITLES[activePanel]}
      data-testid={`panel-${activePanel}`}
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/45"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-[min(660px,95vw)] max-h-[86vh] flex flex-col rounded-2xl bg-[#0D1D34] text-slate-100 border-2 border-[#C8A252] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#091526] border-b border-[#C8A252]/40">
          <div className="flex items-center gap-2.5">
            {playerCountry && (
              <CountryFlag iso2={playerCountry.iso2} className="w-6 h-4 rounded-[2px]" />
            )}
            <h2 className="text-sm sm:text-base font-bold text-[#FDE68A]">
              {PANEL_TITLES[activePanel]}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bảng"
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4 text-sm">
          {/* 1. LEADER PROFILE */}
          {activePanel === 'leader' && playerCountry && (
            <div className="space-y-4">
              <div className="flex items-center gap-3 p-3.5 rounded-xl bg-[#142947] border border-[#C8A252]/35">
                <CountryFlag
                  iso2={playerCountry.iso2}
                  className="w-14 h-10 rounded border border-white/25"
                />
                <div className="flex-1">
                  <div className="text-base font-bold text-[#FDE68A]">
                    {playerCountry.nameVi} ({playerCountry.nameEn})
                  </div>
                  <div className="text-xs text-slate-300">
                    Thủ đô: {playerCountry.capital} · Khu vực: {playerCountry.region} · Nhóm:{' '}
                    <strong className="text-amber-300">
                      {getWealthTierLabel(playerCountry.wealthTier)}
                    </strong>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="leader-name-input"
                  className="block text-xs font-semibold text-[#E7C66D]"
                >
                  Tên chủ tịch nước / tổng thống
                </label>
                <div className="flex gap-2">
                  <input
                    id="leader-name-input"
                    type="text"
                    value={leaderDraft}
                    onChange={(e) => setLeaderDraft(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-lg bg-[#142947] border border-[#C8A252]/50 text-sm text-white focus:outline-none focus:border-[#FDE047]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (leaderDraft.trim()) onUpdateLeaderName(leaderDraft.trim());
                    }}
                    className="px-4 py-2 rounded-lg bg-[#C8A252] hover:bg-[#DFB964] text-[#0D1D34] font-bold text-xs cursor-pointer"
                  >
                    Cập nhật
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="p-2.5 rounded-xl bg-[#142947] border border-white/10">
                  <div className="text-[10px] text-slate-400 uppercase">Số tiền</div>
                  <div className="text-sm font-bold text-[#FDE68A] tabular-nums">
                    {formatUsd(gameState.treasury)}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-[#142947] border border-white/10">
                  <div className="text-[10px] text-slate-400 uppercase flex items-center justify-center gap-1">
                    <Heart className="w-3 h-3 text-rose-400" /> Hài lòng dân
                  </div>
                  <div className="text-sm font-bold text-emerald-300 tabular-nums">
                    {Math.round(gameState.approval)}% ({satisfaction.label})
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-[#142947] border border-white/10">
                  <div className="text-[10px] text-slate-400 uppercase">Thu nhập/ngày</div>
                  <div className="text-sm font-bold text-sky-300 tabular-nums">
                    {formatDailyUsd(dailyNetUsd)}
                  </div>
                </div>
              </div>

              <div>
                <label
                  htmlFor="switch-nation-select"
                  className="block text-xs font-semibold text-[#E7C66D] mb-1.5"
                >
                  Đổi quốc gia điều hành
                </label>
                <select
                  id="switch-nation-select"
                  value={gameState.playerCountryId}
                  onChange={(e) => onSwitchCountry(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#142947] border border-[#C8A252]/50 text-xs text-white focus:outline-none"
                >
                  {[playerCountry, ...sortedNations].map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nameVi} ({getWealthTierLabel(c.wealthTier)}) — GDP {formatGdpUsd(c.gdpB)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* 3. SETTINGS */}
          {activePanel === 'settings' && (
            <div className="space-y-4">
              <div>
                <div className="text-xs font-semibold text-[#E7C66D] mb-2">
                  Chế độ hiển thị bản đồ (6 lớp dữ liệu)
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ['political', 'Chính trị'],
                      ['economy', 'Kinh tế (GDP)'],
                      ['diplomacy', 'Ngoại giao'],
                      ['military', 'Quân sự'],
                      ['ideology', 'Chủ nghĩa'],
                      ['resources', 'Tài nguyên'],
                    ] as const
                  ).map(([mode, label]) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => onChangeMapMode(mode)}
                      className={`py-2 px-3 rounded-lg border text-xs font-semibold cursor-pointer ${
                        mapMode === mode
                          ? 'bg-[#C8A252] text-[#0D1D34] border-[#FDE68A]'
                          : 'bg-[#142947] text-slate-200 border-white/15 hover:bg-[#19355C]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-[#E7C66D] mb-2">
                  Chế độ chơi chiến lược
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {GAME_MODE_LIST.map((gm) => (
                    <button
                      key={gm.id}
                      type="button"
                      onClick={() => onChangeGameMode(gm.id)}
                      className={`p-2.5 rounded-lg border text-left cursor-pointer ${
                        gameState.gameMode === gm.id
                          ? 'bg-[#C8A252] text-[#0D1D34] border-[#FDE68A]'
                          : 'bg-[#142947] text-slate-200 border-white/15 hover:bg-[#19355C]'
                      }`}
                    >
                      <div className="text-xs font-bold">{gm.nameVi}</div>
                      <div
                        className={`text-[10px] mt-0.5 ${
                          gameState.gameMode === gm.id ? 'text-[#0D1D34]/85 font-medium' : 'text-slate-400'
                        }`}
                      >
                        {gm.description}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#142947] border border-white/10 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-white">Chu kỳ Ngày & Đêm tự động</div>
                    <div className="text-[11px] text-slate-400">
                      {dayNightCycleEnabled
                        ? 'Đang bật: 30 giây Ngày ⇄ 30 giây Đêm tự động'
                        : 'Đang tắt: bản đồ chỉ hiển thị Ban ngày, không chuyển sang Đêm'}
                    </div>
                  </div>
                  {onToggleDayNightCycle && (
                    <button
                      type="button"
                      onClick={onToggleDayNightCycle}
                      className={`px-3.5 py-1.5 rounded-lg border text-xs font-bold cursor-pointer ${
                        dayNightCycleEnabled
                          ? 'bg-emerald-700/80 border-emerald-400/60 text-white'
                          : 'bg-amber-600/80 border-amber-300/60 text-white'
                      }`}
                    >
                      {dayNightCycleEnabled ? 'Đang BẬT (30s)' : 'Đang TẮT (Chỉ Ngày)'}
                    </button>
                  )}
                </div>
                {dayNightCycleEnabled && (
                  <div className="flex items-center justify-between pt-2 border-t border-white/10">
                    <span className="text-[11px] text-slate-300">Chuyển nhanh sáng / tối ngay:</span>
                    <button
                      type="button"
                      onClick={onToggleNight}
                      className="px-3.5 py-1.5 rounded-lg bg-[#1C3A63] border border-[#C8A252]/60 text-xs font-semibold text-[#FDE68A] flex items-center gap-1.5 cursor-pointer"
                    >
                      {isNight ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
                      <span>{isNight ? 'Buổi tối' : 'Ban ngày'}</span>
                    </button>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-[#142947] border border-white/10">
                <div>
                  <div className="text-xs font-semibold text-white">Âm thanh & Nhạc nền</div>
                  <div className="text-[11px] text-slate-400">
                    Nhạc nền chiến lược và phản hồi thao tác bản đồ
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onToggleMute}
                  className="px-3.5 py-1.5 rounded-lg bg-[#1C3A63] border border-[#C8A252]/60 text-xs font-semibold text-[#FDE68A] cursor-pointer"
                >
                  {muted ? 'Đang tắt' : 'Đang bật'}
                </button>
              </div>

              {/* Account & Cloud / Local Data Backup */}
              <div className="p-3.5 rounded-xl bg-[#142947] border border-[#C8A252]/45 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Cloud className="w-4 h-4 text-[#DFB654]" />
                    <div>
                      <div className="text-xs font-bold text-[#FDE68A]">
                        Tài khoản &amp; Sao lưu Dữ liệu
                      </div>
                      <div className="text-[11px] text-slate-300">
                        {user
                          ? `Đã đăng nhập: ${user.displayName || user.email}`
                          : 'Đăng nhập Google để lưu & đồng bộ ván chơi lên Đám mây'}
                      </div>
                    </div>
                  </div>
                  {user ? (
                    onLogout && (
                      <button
                        type="button"
                        onClick={onLogout}
                        data-testid="settings-logout-btn"
                        className="px-3 py-1.5 rounded-lg bg-[#0D1D34] hover:bg-rose-900/60 border border-white/15 text-xs font-semibold text-slate-200 flex items-center gap-1.5 cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Đăng xuất</span>
                      </button>
                    )
                  ) : (
                    onGoogleLogin && (
                      <button
                        type="button"
                        disabled={authLoading}
                        onClick={onGoogleLogin}
                        data-testid="settings-login-btn"
                        className="px-3 py-1.5 rounded-lg bg-[#C8A252] hover:bg-[#DFB964] text-[#0D1D34] text-xs font-extrabold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                      >
                        <LogIn className="w-3.5 h-3.5" />
                        <span>{authLoading ? 'Đang tải...' : 'Đăng nhập Google'}</span>
                      </button>
                    )
                  )}
                </div>

                {user && onSaveCloudBackup && (
                  <div className="space-y-2 pt-2 border-t border-white/10">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={backupSlotName}
                        onChange={(e) => setBackupSlotName(e.target.value)}
                        placeholder={`Tên bản sao lưu (${playerCountry?.nameVi || 'Lưu mới'})...`}
                        className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#0D1D34] border border-white/15 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-[#DFB654]"
                      />
                      <button
                        type="button"
                        disabled={cloudBusy}
                        data-testid="cloud-save-btn"
                        onClick={() => {
                          onSaveCloudBackup(backupSlotName);
                          setBackupSlotName('');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-60"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>{cloudBusy ? 'Đang lưu...' : 'Sao lưu Cloud'}</span>
                      </button>
                    </div>

                    {cloudBackups.length > 0 && (
                      <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                        {cloudBackups.map((bk) => (
                          <div
                            key={bk.id}
                            className="px-2.5 py-1.5 rounded-lg bg-[#0D1D34] border border-white/10 flex items-center justify-between gap-2 text-[11px]"
                          >
                            <div className="min-w-0">
                              <div className="font-bold text-white truncate">{bk.slotName}</div>
                              <div className="text-[10px] text-slate-400 tabular-nums">
                                {bk.countryName} · {bk.simDateStr} · {formatUsd(bk.treasury)}
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                disabled={cloudBusy}
                                onClick={() => onLoadCloudBackup?.(bk)}
                                className="px-2 py-1 rounded bg-sky-700 hover:bg-sky-600 text-white text-[10px] font-bold cursor-pointer"
                              >
                                Khôi phục
                              </button>
                              <button
                                type="button"
                                disabled={cloudBusy}
                                onClick={() => onDeleteCloudBackup?.(bk.id)}
                                title="Xóa bản lưu"
                                className="p-1 rounded bg-rose-900/60 hover:bg-rose-700 text-rose-200 cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Local JSON Export / Import Backup */}
                <div className="flex flex-wrap gap-2 pt-2 border-t border-white/10">
                  <input
                    ref={backupFileRef}
                    type="file"
                    accept=".json,application/json"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f || !onImportLocalBackup) return;
                      const reader = new FileReader();
                      reader.onload = () => {
                        if (typeof reader.result === 'string') {
                          onImportLocalBackup(reader.result);
                        }
                      };
                      reader.readAsText(f);
                      e.target.value = '';
                    }}
                  />
                  {onExportLocalBackup && (
                    <button
                      type="button"
                      data-testid="export-backup-btn"
                      onClick={onExportLocalBackup}
                      className="flex-1 py-1.5 px-3 rounded-lg bg-[#0D1D34] hover:bg-[#19355C] border border-[#C8A252]/45 text-xs font-semibold text-[#FDE68A] flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Tải file sao lưu (.json)</span>
                    </button>
                  )}
                  {onImportLocalBackup && (
                    <button
                      type="button"
                      data-testid="import-backup-btn"
                      onClick={() => backupFileRef.current?.click()}
                      className="flex-1 py-1.5 px-3 rounded-lg bg-[#0D1D34] hover:bg-[#19355C] border border-white/20 text-xs font-semibold text-slate-200 flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Khôi phục từ file (.json)</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Reset / Play Again & Return to Title */}
              <div className="p-3 rounded-xl bg-rose-950/30 border border-rose-500/35 space-y-2">
                {!resetConfirmOpen ? (
                  <div className="flex gap-2.5">
                    <button
                      type="button"
                      data-testid="settings-reset-btn"
                      onClick={() => setResetConfirmOpen(true)}
                      className="flex-1 py-2.5 px-3 rounded-lg bg-rose-800/85 hover:bg-rose-700 border border-rose-400/50 text-xs font-bold text-white flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Reset · Chơi lại từ đầu</span>
                    </button>
                    <button
                      type="button"
                      onClick={onReturnToTitle}
                      className="flex-1 py-2.5 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/15 text-xs font-semibold text-slate-200 cursor-pointer"
                    >
                      Về màn hình chính
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-rose-200 flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0" />
                      <span>Xác nhận Reset toàn bộ tiến trình hiện tại và chơi lại từ 01/01/1000?</span>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        data-testid="settings-reset-confirm-btn"
                        onClick={() => {
                          setResetConfirmOpen(false);
                          onResetGame();
                        }}
                        className="flex-1 py-2 px-3 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-extrabold text-white cursor-pointer"
                      >
                        Xác nhận Reset ngay
                      </button>
                      <button
                        type="button"
                        onClick={() => setResetConfirmOpen(false)}
                        className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/15 text-xs font-semibold text-slate-200 cursor-pointer"
                      >
                        Hủy
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 4. RESEARCH & 5. COOPERATION handled above by ResearchModal / CooperationModal */}

          {/* 6. TAX (6 GRANULAR TAXES 0-100% + TOLERANCE + DAILY BIRTHS + PROTEST WARNING) */}
          {activePanel === 'tax' && (
            <div className="space-y-3.5">
              {(gameState.protestActive || gameState.approval <= 20) && (
                <div
                  data-testid="tax-protest-banner"
                  className="p-3 rounded-xl bg-red-950/80 border border-red-400/70 flex items-start gap-2.5 text-xs"
                >
                  <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold text-red-200">
                      Cảnh báo Biểu tình! (Hài lòng dân {Math.round(gameState.approval)}% ≤ 20%)
                    </div>
                    <p className="text-red-100/90 mt-0.5">
                      Người dân đang đình công và biểu tình vì thuế cao. Thu nhập hàng ngày giảm 55%, sản lượng tài nguyên giảm 50% và GDP bị kéo giảm. Hãy hạ các loại thuế để xoa dịu dân chúng!
                    </p>
                  </div>
                </div>
              )}

              {/* Tolerance & Daily Births telemetry */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div
                  data-testid="tax-tolerance-card"
                  className="p-3 rounded-xl bg-[#142947] border border-[#C8A252]/35 space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#FDE68A]">
                      Mức độ chịu đựng của người dân
                    </span>
                    <span
                      className={`font-extrabold tabular-nums ${
                        gameState.taxTolerance >= 60
                          ? 'text-emerald-300'
                          : gameState.taxTolerance >= 30
                            ? 'text-amber-300'
                            : 'text-rose-400'
                      }`}
                    >
                      {gameState.taxTolerance}%
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[#091526] overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        gameState.taxTolerance >= 60
                          ? 'bg-emerald-400'
                          : gameState.taxTolerance >= 30
                            ? 'bg-amber-400'
                            : 'bg-rose-500'
                      }`}
                      style={{ width: `${gameState.taxTolerance}%` }}
                    />
                  </div>
                  <div className="text-[10px] text-slate-300">
                    {gameState.taxTolerance >= 65
                      ? 'Dân chúng đồng thuận đóng thuế ổn định'
                      : gameState.taxTolerance >= 35
                        ? 'Áp lực thuế cao, hiệu suất thu thuế bắt đầu giảm dần'
                        : 'Cực kỳ căng thẳng — trốn thuế mạnh và nguy cơ đình công!'}
                  </div>
                </div>

                <div
                  data-testid="daily-births-card"
                  className="p-3 rounded-xl bg-[#142947] border border-[#C8A252]/35 space-y-1"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#FDE68A] flex items-center gap-1.5">
                      <Baby className="w-3.5 h-3.5 text-sky-300" />
                      <span>Số người được sinh ra / ngày</span>
                    </span>
                    <span className="font-extrabold text-emerald-300 tabular-nums">
                      +{gameState.dailyBirths.toLocaleString('en-US')}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-200 tabular-nums">
                    Dân số hiện tại:{' '}
                    <strong className="text-white">
                      {formatPopulation(playerCountry?.populationM ?? 0)}
                    </strong>{' '}
                    ({((playerCountry?.populationM ?? 0) * 1_000_000).toLocaleString('en-US')} người)
                  </div>
                  <div className="text-[10px] text-slate-400">
                    Thuế hợp lý &amp; chi tiêu an sinh cao giúp tăng tỷ lệ sinh và dân số mỗi ngày.
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {TAX_ITEMS.map((item) => {
                  const val = gameState.taxes[item.key];
                  return (
                    <div
                      key={item.key}
                      className="p-3 rounded-xl bg-[#142947] border border-white/10 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor={`tax-slider-${item.key}`}
                          className="text-xs font-semibold text-[#FDE68A]"
                        >
                          {item.label}
                        </label>
                        <span className="text-xs font-bold text-white tabular-nums">{val}%</span>
                      </div>
                      <input
                        id={`tax-slider-${item.key}`}
                        data-testid={`tax-slider-${item.key}`}
                        type="range"
                        min={0}
                        max={100}
                        step={1}
                        value={val}
                        onChange={(e) => {
                          const nextTaxes: TaxBreakdown = {
                            ...gameState.taxes,
                            [item.key]: Number(e.target.value),
                          };
                          onSetTaxesAndSpending(nextTaxes, gameState.publicSpending);
                        }}
                        className="w-full accent-[#C8A252] cursor-pointer"
                      />
                      <div className="text-[10px] text-slate-400">{item.hint}</div>
                    </div>
                  );
                })}
              </div>

              <div className="p-3 rounded-xl bg-[#142947] border border-white/10 space-y-2">
                <div className="flex items-center justify-between">
                  <label htmlFor="spending-slider" className="text-xs font-semibold text-[#FDE68A]">
                    Chi tiêu Công & An sinh Xã hội
                  </label>
                  <span className="text-sm font-bold text-white tabular-nums">
                    {gameState.publicSpending}%
                  </span>
                </div>
                <input
                  id="spending-slider"
                  type="range"
                  min={10}
                  max={40}
                  step={1}
                  value={gameState.publicSpending}
                  onChange={(e) =>
                    onSetTaxesAndSpending(gameState.taxes, Number(e.target.value))
                  }
                  className="w-full accent-[#34D399] cursor-pointer"
                />
              </div>

              <div className="grid grid-cols-4 gap-2 text-center">
                <div className="p-2 rounded-xl bg-[#142947] border border-white/10">
                  <div className="text-[10px] text-slate-400">Thuế TB</div>
                  <div className="text-xs font-bold text-white tabular-nums">
                    {gameState.taxRate}%
                  </div>
                </div>
                <div className="p-2 rounded-xl bg-[#142947] border border-white/10">
                  <div className="text-[10px] text-slate-400">Thu nhập/ngày</div>
                  <div className="text-xs font-bold text-emerald-300 tabular-nums">
                    {formatDailyUsd(dailyNetUsd)}
                  </div>
                </div>
                <div className="p-2 rounded-xl bg-[#142947] border border-white/10">
                  <div className="text-[10px] text-slate-400">GDP</div>
                  <div
                    className={`text-xs font-bold tabular-nums ${
                      gameState.gdpGrowthRate >= 0 ? 'text-emerald-300' : 'text-rose-400'
                    }`}
                  >
                    {gameState.gdpGrowthRate > 0
                      ? `+${gameState.gdpGrowthRate}%`
                      : `${gameState.gdpGrowthRate}%`}
                  </div>
                </div>
                <div className="p-2 rounded-xl bg-[#142947] border border-white/10">
                  <div className="text-[10px] text-slate-400">Hài lòng dân</div>
                  <div
                    className={`text-xs font-bold tabular-nums ${
                      gameState.approval <= 20 ? 'text-rose-400' : 'text-sky-300'
                    }`}
                  >
                    {Math.round(gameState.approval)}% · {satisfaction.label}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 7. GDP GROWTH */}
          {activePanel === 'gdp' && playerCountry && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-[#142947] border border-[#C8A252]/35">
                  <div className="text-[11px] text-slate-400">Quy mô GDP hiện tại</div>
                  <div className="text-xl font-bold text-[#FDE68A] tabular-nums mt-0.5">
                    {formatGdpUsd(playerCountry.gdpB)}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#142947] border border-[#C8A252]/35">
                  <div className="text-[11px] text-slate-400">Tốc độ tăng trưởng năm</div>
                  <div
                    className={`text-xl font-bold tabular-nums mt-0.5 ${
                      gameState.gdpGrowthRate >= 0 ? 'text-emerald-300' : 'text-rose-400'
                    }`}
                  >
                    {gameState.gdpGrowthRate > 0
                      ? `+${gameState.gdpGrowthRate}%`
                      : `${gameState.gdpGrowthRate}%`}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#142947] border border-white/10">
                  <div className="text-[11px] text-slate-400">Thu nhập ròng mỗi ngày</div>
                  <div className="text-base font-bold text-emerald-300 tabular-nums mt-0.5">
                    {formatDailyUsd(dailyNetUsd)}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#142947] border border-white/10">
                  <div className="text-[11px] text-slate-400">Lạm phát dự báo</div>
                  <div className="text-base font-bold text-amber-300 tabular-nums mt-0.5">
                    {gameState.inflationRate}%
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#142947] border border-white/10 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-[#FDE68A]" />
                    <span>Gói kích thích hạ tầng chiến lược</span>
                  </div>
                  <div className="text-[11px] text-slate-300 mt-0.5">
                    Chi ${STIMULUS_COST_USD} USD từ ngân khố để thúc đẩy ngay +3.5% GDP quy mô & +4% Hài lòng dân.
                  </div>
                </div>
                <button
                  type="button"
                  disabled={gameState.treasury < STIMULUS_COST_USD}
                  onClick={onStimulusBoost}
                  className={`shrink-0 px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer ${
                    gameState.treasury >= STIMULUS_COST_USD
                      ? 'bg-[#C8A252] hover:bg-[#DFB964] text-[#0D1D34]'
                      : 'bg-slate-700 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  Triển khai (${STIMULUS_COST_USD})
                </button>
              </div>

              {/* Urbanization: Promote Rich Provinces to Cities */}
              <div className="p-3.5 rounded-xl bg-[#142947] border border-[#C8A252]/40 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-[#FDE68A] flex items-center gap-1.5">
                      <Building2 className="w-4 h-4 text-emerald-300" />
                      <span>Đưa Tỉnh Giàu lên Thành phố (Tăng tiền phát triển)</span>
                    </div>
                    <div className="text-[11px] text-slate-300 mt-0.5">
                      Chọn tỉnh thuộc nhóm <strong className="text-amber-300">Giàu</strong> để quy hoạch lên Thành phố (+${PROMOTE_CITY_DAILY_BONUS_USD}/ngày, +1.5% GDP · Chi phí ${PROMOTE_CITY_COST_USD} USD).
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-[#0D1D34] border border-emerald-500/40 text-[11px] font-bold text-emerald-300 tabular-nums">
                    {(gameState.promotedCities || []).length} TP (+${(gameState.promotedCities || []).reduce((s, c) => s + c.dailyBonusUsd, 0)}/ngày)
                  </span>
                </div>

                {(() => {
                  const ownProvs = provincesByIso2?.[playerCountry.iso2] || [];
                  const econMap = playerCountryEconomyMap || {};
                  const promotedIds = new Set(
                    (gameState.promotedCities || []).map((c) => c.provinceId),
                  );
                  const integratedProvs: Array<{
                    prov: ProvinceInfo;
                    tier: WealthTier;
                    dailyUsd: number;
                    promoted: boolean;
                    isExistingCity: boolean;
                  }> = (gameState.occupiedProvinces || [])
                    .filter((op) => op.integrated)
                    .map((op) => ({
                      prov: {
                        id: op.provinceId,
                        iso2: op.originalIso2,
                        name: op.name,
                        lon: op.lon,
                        lat: op.lat,
                        areaDeg2: 1,
                        showAtDist: 10,
                      },
                      tier: op.wealthTier,
                      dailyUsd: op.dailyIncomeUsd,
                      promoted: promotedIds.has(op.provinceId),
                      isExistingCity: false,
                    }));

                  const combined = [
                    ...ownProvs.map((p) => {
                      const info = econMap[p.id];
                      return {
                        prov: p,
                        tier: info?.wealthTier ?? 'medium',
                        dailyUsd: info?.dailyContributionUsd ?? 0,
                        promoted: promotedIds.has(p.id),
                        isExistingCity: Boolean(info?.isExistingCity),
                      };
                    }),
                    ...integratedProvs,
                  ].sort((a, b) => {
                    const score = (item: typeof a) =>
                      item.promoted ? 3 : item.tier === 'rich' ? 2 : item.tier === 'medium' ? 1 : 0;
                    return score(b) - score(a) || b.dailyUsd - a.dailyUsd;
                  });

                  const richProvs = combined.filter((item) => item.tier === 'rich');
                  if (combined.length === 0) {
                    return (
                      <div className="text-[11px] text-slate-400">
                        Đang tải danh sách tỉnh thành...
                      </div>
                    );
                  }
                  if (richProvs.length === 0) {
                    return (
                      <div className="text-[11px] text-slate-300">
                        Hiện chưa có tỉnh nào đạt nhóm Giàu. Bạn có thể nhấn trực tiếp vào tỉnh trên bản đồ để kiểm tra mức giàu nghèo.
                      </div>
                    );
                  }

                  return (
                    <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                      {richProvs.map(({ prov, tier, dailyUsd, promoted, isExistingCity }) => (
                        <div
                          key={prov.id}
                          className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[#0D1D34] border border-white/10"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-bold text-white truncate">
                                {prov.name}
                              </span>
                              <span className="px-1.5 py-[1px] rounded bg-amber-500/20 border border-amber-400/50 text-[9.5px] font-bold text-[#FDE68A]">
                                {getWealthTierLabel(tier)}
                              </span>
                            </div>
                            <div className="text-[10.5px] text-emerald-300 tabular-nums">
                              Đóng góp: {formatDailyUsd(dailyUsd)}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onFocusPoint(prov.lon, prov.lat, 3.2);
                              }}
                              title="Xem tỉnh trên bản đồ"
                              className="p-1.5 rounded-md bg-[#19355C] hover:bg-[#23487C] text-sky-200 cursor-pointer"
                            >
                              <MapPin className="w-3.5 h-3.5" />
                            </button>
                            {promoted ? (
                              <span className="px-2 py-1 rounded-md bg-emerald-800/80 border border-emerald-400/50 text-[10.5px] font-bold text-emerald-100">
                                Đã là Thành phố
                              </span>
                            ) : isExistingCity ? (
                              <span className="px-2 py-1 rounded-md bg-sky-900/80 border border-sky-400/50 text-[10.5px] font-bold text-sky-100">
                                Thành phố hiện hữu
                              </span>
                            ) : (
                              <button
                                type="button"
                                disabled={gameState.treasury < PROMOTE_CITY_COST_USD}
                                onClick={() => onPromoteProvinceToCity?.(prov, tier)}
                                className={`px-2.5 py-1 rounded-md text-[10.5px] font-bold cursor-pointer ${
                                  gameState.treasury >= PROMOTE_CITY_COST_USD
                                    ? 'bg-[#C8A252] hover:bg-[#DFB964] text-[#0D1D34]'
                                    : 'bg-slate-700 text-slate-400 cursor-not-allowed'
                                }`}
                              >
                                Lên Thành phố (${PROMOTE_CITY_COST_USD})
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>
            </div>
          )}

          {/* 7B. MILITARY POWER handled above by MilitaryPowerModal */}

          {/* 8. NEWS */}
          {activePanel === 'news' && (
            <div className="space-y-2.5">
              {gameState.news.map((item) => (
                <div
                  key={item.id}
                  className={`p-3 rounded-xl border ${
                    item.category === 'protest'
                      ? 'bg-red-950/50 border-red-400/50'
                      : item.category === 'disaster'
                        ? 'bg-amber-950/50 border-amber-400/60'
                        : 'bg-[#142947] border-white/10'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] text-[#E7C66D] font-semibold mb-1">
                    <span className="uppercase">
                      {item.category === 'disaster' ? 'THIÊN TAI' : item.category}
                    </span>
                    <span className="tabular-nums">{item.dateStr}</span>
                  </div>
                  <div className="text-xs font-bold text-white">{item.headline}</div>
                  <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">{item.summary}</p>
                </div>
              ))}
            </div>
          )}

          {/* 9. INTERNATIONAL ORGANIZATIONS */}
          {activePanel === 'organizations' && (
            <div className="space-y-3">
              {gameState.organizations.length === 0 ? (
                <div
                  data-testid="orgs-empty-state"
                  className="p-5 rounded-xl bg-[#142947] border border-[#C8A252]/35 text-center space-y-2"
                >
                  <Users className="w-8 h-8 text-[#FDE68A] mx-auto" />
                  <div className="text-sm font-bold text-[#FDE68A]">
                    Chưa có tổ chức quốc tế nào được thành lập
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Thế giới khởi đầu ngày 01/01/1000 chưa có liên minh đa phương. Các tổ chức sẽ
                    lần lượt hình thành theo dòng thời gian (tổ chức đầu tiên dự kiến thành lập
                    sau ngày thứ 5 — hiện tại là ngày {gameState.totalDays}).
                  </p>
                  <p className="text-[11px] text-sky-300">
                    Mẹo: Hãy tăng điểm quan hệ (≥ 55) bằng thiện chí hoặc viện trợ tiền/tài nguyên để nhận phiếu bầu đồng ý khi xin gia nhập!
                  </p>
                </div>
              ) : (
                gameState.organizations.map((org) => (
                  <div
                    key={org.id}
                    data-testid={`org-card-${org.id}`}
                    className="p-3.5 rounded-xl bg-[#142947] border border-[#C8A252]/30 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="px-2 py-0.5 rounded bg-[#0D1D34] border border-[#C8A252] text-[10px] font-bold text-[#FDE68A]">
                            {org.acronym}
                          </span>
                          <span className="text-xs font-bold text-white">{org.name}</span>
                        </div>
                        <div className="text-[11px] text-slate-300 mt-1">{org.focus}</div>
                        <div className="text-[10px] text-emerald-300 mt-0.5">
                          Thành lập: {org.foundedDateStr} · {org.benefitLabel} · Phí $
                          {org.membershipCostUsd}/năm
                        </div>
                      </div>

                      {org.joined ? (
                        <span className="shrink-0 px-3 py-1.5 rounded-lg bg-emerald-700/80 text-white text-xs font-bold">
                          Thành viên
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onApplyToOrganization(org.id)}
                          data-testid={`apply-org-${org.id}`}
                          className="shrink-0 px-3 py-1.5 rounded-lg bg-[#C8A252] hover:bg-[#DFB964] text-[#0D1D34] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Vote className="w-3.5 h-3.5" />
                          <span>Xin gia nhập (Bỏ phiếu)</span>
                        </button>
                      )}
                    </div>

                    <div className="pt-2 border-t border-white/10">
                      <div className="text-[10px] uppercase tracking-wide text-slate-400 mb-1.5">
                        Quốc gia thành viên ({org.memberIds.length})
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {org.memberIds.map((mId) => {
                          const m = gameState.countries[mId];
                          if (!m) return null;
                          const isPlayer = mId === gameState.playerCountryId;
                          return (
                            <div
                              key={mId}
                              className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-[#0D1D34] border border-white/10 text-[11px]"
                            >
                              <CountryFlag iso2={m.iso2} className="w-4 h-3 rounded-[1px]" />
                              <span className="text-slate-100 font-medium">{m.nameVi}</span>
                              {!isPlayer && (
                                <span
                                  className={`text-[10px] tabular-nums ${
                                    m.relation >= 55 ? 'text-emerald-300' : 'text-amber-300'
                                  }`}
                                >
                                  ({m.relation} · {getRelationTierLabel(m.relation)})
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {org.lastElection && (
                      <div
                        data-testid={`org-election-${org.id}`}
                        className={`p-2.5 rounded-lg border text-xs space-y-1.5 ${
                          org.lastElection.admitted
                            ? 'bg-emerald-950/40 border-emerald-500/40'
                            : 'bg-amber-950/35 border-amber-500/40'
                        }`}
                      >
                        <div className="flex items-center justify-between font-bold">
                          <span
                            className={
                              org.lastElection.admitted ? 'text-emerald-300' : 'text-amber-300'
                            }
                          >
                            Kết quả bầu cử ({org.lastElection.dateStr}):{' '}
                            {org.lastElection.admitted ? 'Thông qua' : 'Bị từ chối'}
                          </span>
                          <span className="text-slate-200 tabular-nums">
                            {org.lastElection.yesVotes}/{org.lastElection.totalVotes} phiếu thuận
                          </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                          {org.lastElection.ballots.map((b) => {
                            const member = gameState.countries[b.countryId];
                            if (!member) return null;
                            return (
                              <div
                                key={b.countryId}
                                className="flex items-center justify-between gap-1.5 px-2 py-1 rounded bg-[#0D1D34]/85 text-[11px]"
                              >
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <CountryFlag
                                    iso2={member.iso2}
                                    className="w-3.5 h-2.5 rounded-[1px]"
                                  />
                                  <span className="truncate text-slate-200">{member.nameVi}</span>
                                </div>
                                <span
                                  className={`shrink-0 flex items-center gap-1 font-semibold ${
                                    b.votedYes ? 'text-emerald-300' : 'text-rose-300'
                                  }`}
                                  title={b.reason}
                                >
                                  {b.votedYes ? (
                                    <CheckCircle2 className="w-3 h-3" />
                                  ) : (
                                    <XCircle className="w-3 h-3" />
                                  )}
                                  <span>
                                    {b.votedYes ? 'Đồng ý' : 'Phản đối'} ({b.relation})
                                  </span>
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {/* 10. NEGOTIATION & FOREIGN AID */}
          {activePanel === 'negotiation' && (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between gap-2 text-xs px-3 py-2 rounded-lg bg-[#142947] border border-white/10">
                <span className="text-slate-300">
                  Điểm ngoại giao: <strong className="text-sky-300 tabular-nums">{gameState.diplomaticPoints} đ</strong>
                </span>
                <span className="text-slate-300">
                  Ngân khố: <strong className="text-[#FDE68A] tabular-nums">{formatUsd(gameState.treasury)}</strong>
                </span>
                <span className="text-[11px] text-amber-300 tabular-nums">
                  -1 quan hệ sau {daysToDecay} ngày
                </span>
              </div>

              {(gameState.aiRequests || []).filter((r) => !r.resolved).length > 0 && (
                <div
                  data-testid="ai-diplomatic-requests-box"
                  className="p-3 rounded-xl bg-[#112746] border border-[#C8A252]/55 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs font-bold text-[#FDE68A]">
                    <span>
                      Đề nghị từ các Quốc gia AI ({(gameState.aiRequests || []).filter((r) => !r.resolved).length})
                    </span>
                    <span className="text-[10.5px] text-sky-300 font-normal">
                      Từ chối hoặc cảnh cáo có thể làm giảm quan hệ
                    </span>
                  </div>
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {(gameState.aiRequests || [])
                      .filter((r) => !r.resolved)
                      .map((req) => {
                        const sender = gameState.countries[req.fromCountryId];
                        const isArmsBuy = req.kind === 'arms_buy' && req.requestedUnitId;
                        const customAskPrice =
                          armsPriceInputs[req.id] ?? req.fairTotalPriceUsd ?? 50;
                        return (
                          <div
                            key={req.id}
                            data-testid={`ai-request-${req.id}`}
                            className={`p-2.5 rounded-lg border flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                              req.kind === 'warning'
                                ? 'bg-red-950/45 border-red-400/50'
                                : isArmsBuy
                                  ? 'bg-[#102644] border-sky-400/45'
                                  : 'bg-[#0D1D34] border-white/15'
                            }`}
                          >
                            <div className="flex items-start gap-2 min-w-0 flex-1">
                              {sender && (
                                <CountryFlag
                                  iso2={sender.iso2}
                                  className="w-6 h-4 rounded-[2px] mt-0.5 shrink-0"
                                />
                              )}
                              <div className="min-w-0 flex-1">
                                <div className="text-xs font-bold text-white truncate">
                                  {req.title}
                                </div>
                                <div className="text-[11px] text-slate-300 leading-snug">
                                  {req.description}
                                </div>
                                <div className="text-[10px] text-slate-400 mt-0.5">
                                  Ngày gửi: {req.dateStr} · Quan hệ:{' '}
                                  <strong className="text-slate-200">{sender?.relation ?? 50}/100</strong>
                                  {isArmsBuy && req.fairTotalPriceUsd !== undefined && (
                                    <span className="text-sky-300">
                                      {' '}· Giá tham khảo: ${req.fairTotalPriceUsd} (Kinh tế chấp nhận ~${req.buyerMaxBudgetUsd ?? req.fairTotalPriceUsd})
                                    </span>
                                  )}
                                </div>
                                {isArmsBuy && (
                                  <div className="mt-1.5 flex items-center gap-2 text-[11px]">
                                    <label
                                      htmlFor={`arms-price-${req.id}`}
                                      className="text-[#FDE68A] font-semibold shrink-0"
                                    >
                                      Ra giá bán ($):
                                    </label>
                                    <input
                                      id={`arms-price-${req.id}`}
                                      data-testid={`arms-price-input-${req.id}`}
                                      type="number"
                                      min={1}
                                      value={customAskPrice}
                                      onChange={(e) =>
                                        setArmsPriceInputs((prev) => ({
                                          ...prev,
                                          [req.id]: Math.max(1, Number(e.target.value) || 1),
                                        }))
                                      }
                                      className="w-24 px-2 py-0.5 rounded bg-[#0D1D34] border border-sky-400/50 text-white font-bold tabular-nums"
                                    />
                                  </div>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() =>
                                  onRespondAiRequest?.(
                                    req.id,
                                    true,
                                    isArmsBuy ? customAskPrice : undefined,
                                  )
                                }
                                className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold cursor-pointer"
                              >
                                {req.kind === 'warning'
                                  ? 'Nhượng bộ'
                                  : isArmsBuy
                                    ? `Chốt giá $${customAskPrice}`
                                    : 'Đồng ý'}
                              </button>
                              <button
                                type="button"
                                onClick={() => onRespondAiRequest?.(req.id, false)}
                                className="px-2.5 py-1 rounded bg-rose-700/80 hover:bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
                              >
                                Từ chối
                              </button>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </div>
              )}

              <div>
                <input
                  type="text"
                  value={dipFilter}
                  onChange={(e) => setDipFilter(e.target.value)}
                  placeholder="Lọc quốc gia để đàm phán hoặc viện trợ..."
                  aria-label="Lọc quốc gia để đàm phán"
                  className="w-full px-3 py-2 rounded-lg bg-[#142947] border border-[#C8A252]/40 text-xs text-white placeholder-slate-400 focus:outline-none"
                />
                <div className="mt-2 flex gap-1.5 overflow-x-auto pb-1">
                  {filteredNations.slice(0, 12).map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => onSelectNegotiationTarget(c.id)}
                      className={`shrink-0 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs cursor-pointer ${
                        targetCountry?.id === c.id
                          ? 'bg-[#C8A252] text-[#0D1D34] border-[#FDE68A] font-bold'
                          : 'bg-[#142947] text-slate-200 border-white/15 hover:bg-[#1C3A63]'
                      }`}
                    >
                      <CountryFlag iso2={c.iso2} className="w-4 h-3 rounded-[1px]" />
                      <span>{c.nameVi}</span>
                    </button>
                  ))}
                </div>
              </div>

              {targetCountry && (
                <div className="p-4 rounded-xl bg-[#142947] border border-[#C8A252]/40 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <CountryFlag
                        iso2={targetCountry.iso2}
                        className="w-9 h-6 rounded border border-white/25"
                      />
                      <div>
                        <div className="text-sm font-bold text-[#FDE68A]">
                          {targetCountry.nameVi}
                        </div>
                        <div className="text-[11px] text-slate-300">
                          {targetCountry.leaderTitle} {targetCountry.leaderName} · Quan hệ:{' '}
                          <strong className="text-white tabular-nums">
                            {targetCountry.relation}/100 ({getRelationTierLabel(targetCountry.relation)})
                          </strong>
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onFocusCountry(targetCountry)}
                      className="px-2.5 py-1 rounded bg-[#0D1D34] border border-[#C8A252]/50 text-[11px] text-[#FDE68A] flex items-center gap-1 cursor-pointer"
                    >
                      <Globe2 className="w-3 h-3" />
                      <span>Định vị</span>
                    </button>
                  </div>

                  {/* Relation scale */}
                  <div className="text-[10px] text-slate-400 flex flex-wrap gap-x-2.5 gap-y-0.5 px-1">
                    <span>0-9: Kẻ thù</span>
                    <span>10-24: Căng thẳng</span>
                    <span>25-39: Lạnh nhạt</span>
                    <span>40-59: Trung lập</span>
                    <span>60-79: Thân thiện</span>
                    <span>80-100: Đồng minh</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={targetCountry.goodwillSent}
                      data-testid="negotiation-goodwill-btn"
                      onClick={() => onDiplomaticAction(targetCountry.id, 'improve')}
                      className={`p-2.5 rounded-lg border text-left ${
                        targetCountry.goodwillSent
                          ? 'bg-slate-800/70 border-slate-600/50 text-slate-400 cursor-not-allowed'
                          : 'bg-[#1B3A66] hover:bg-[#234A80] border-white/15 cursor-pointer'
                      }`}
                    >
                      <div className="text-xs font-bold text-white">
                        {targetCountry.goodwillSent
                          ? 'Đã cử phái đoàn thiện chí (1/1)'
                          : 'Cử phái đoàn thiện chí'}
                      </div>
                      <div className="text-[10px] text-emerald-300">
                        0 điểm (miễn phí) · Chỉ 1 lần · +12 Quan hệ
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => onDiplomaticAction(targetCountry.id, 'trade')}
                      className="p-2.5 rounded-lg bg-[#1B3A66] hover:bg-[#234A80] border border-white/15 text-left cursor-pointer"
                    >
                      <div className="text-xs font-bold text-emerald-300">
                        {targetCountry.hasTradePact ? 'Đã ký Thương mại' : 'Ký Hiệp định Thương mại'}
                      </div>
                      <div className="text-[10px] text-slate-300">15 điểm · Cần quan hệ ≥ 55</div>
                    </button>

                    <button
                      type="button"
                      onClick={() => onDiplomaticAction(targetCountry.id, 'alliance')}
                      className="p-2.5 rounded-lg bg-[#1B3A66] hover:bg-[#234A80] border border-white/15 text-left cursor-pointer"
                    >
                      <div className="text-xs font-bold text-[#FDE68A]">
                        {targetCountry.hasAlliance ? 'Đã là Đồng minh' : 'Lập Liên minh Chiến lược'}
                      </div>
                      <div className="text-[10px] text-slate-300">25 điểm · Cần quan hệ ≥ 75</div>
                    </button>

                    <button
                      type="button"
                      onClick={() => onDiplomaticAction(targetCountry.id, 'sanction')}
                      className="p-2.5 rounded-lg bg-red-950/70 hover:bg-red-900/80 border border-red-500/30 text-left cursor-pointer"
                    >
                      <div className="text-xs font-bold text-red-300">
                        {targetCountry.sanctioned ? 'Dỡ bỏ Trừng phạt' : 'Áp đặt Trừng phạt'}
                      </div>
                      <div className="text-[10px] text-slate-300">10 điểm · -35 / +10 Quan hệ</div>
                    </button>
                  </div>

                  {onProposePeace && targetCountry.atWarWithPlayer && (
                    <div
                      data-testid="negotiation-peace-box"
                      className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-400/60 space-y-2"
                    >
                      <div className="text-xs font-bold text-emerald-200 flex items-center justify-between gap-2">
                        <span>Đang chiến tranh — Gửi đơn Hòa bình & Ngưng bắn</span>
                        <span className="text-[10px] text-emerald-300">70% đồng ý / 30% từ chối</span>
                      </div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {PEACE_DURATION_OPTIONS.map((opt) => (
                          <button
                            key={opt.days}
                            type="button"
                            onClick={() => setPeaceDuration(opt.days)}
                            className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border cursor-pointer ${
                              peaceDuration === opt.days
                                ? 'bg-emerald-500 text-[#0D1D34] border-emerald-300'
                                : 'bg-[#0D1D34] text-slate-200 border-white/15 hover:bg-[#19355C]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        data-testid="negotiation-propose-peace-btn"
                        onClick={() => onProposePeace(targetCountry.id, peaceDuration)}
                        className="w-full py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-extrabold text-white cursor-pointer"
                      >
                        Gửi đơn Hòa bình & Ngưng bắn (
                        {PEACE_DURATION_OPTIONS.find((o) => o.days === peaceDuration)?.label})
                      </button>
                    </div>
                  )}

                  {(() => {
                    const activeTruce = hasActivePeaceTreaty(gameState, targetCountry.id);
                    if (!activeTruce) return null;
                    return (
                      <div className="px-3 py-2 rounded-lg bg-sky-950/70 border border-sky-400/50 text-xs text-sky-200 font-semibold flex items-center justify-between">
                        <span>Đang trong Hiệp ước Hòa bình ({activeTruce.durationLabel})</span>
                        <span className="text-[#FDE68A] tabular-nums">
                          Còn {activeTruce.remainingDays} ngày
                        </span>
                      </div>
                    );
                  })()}

                  {onRequestMerger && (() => {
                    const mReadiness = evaluateMergerReadiness(gameState, targetCountry.id);
                    return (
                      <button
                        type="button"
                        data-testid="negotiation-merge-btn"
                        onClick={() => onRequestMerger(targetCountry.id)}
                        className={`w-full p-2.5 rounded-lg border flex items-center justify-between gap-2 text-left cursor-pointer ${
                          mReadiness.eligible
                            ? 'bg-emerald-950/55 hover:bg-emerald-900/65 border-emerald-400/70 text-emerald-100'
                            : 'bg-[#102340] hover:bg-[#173259] border-[#C8A252]/45 text-amber-100'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#FDE68A]">
                            Yêu cầu Sáp nhập thành 1 Quốc gia ({mReadiness.score}/{mReadiness.threshold}đ)
                          </div>
                          <div className="text-[10px] text-slate-300 truncate">
                            {mReadiness.reasons.slice(0, 3).join(' · ')}
                          </div>
                        </div>
                        <span className="text-[10.5px] font-bold text-white shrink-0">
                          {formatUsd(MERGER_COST_USD)} · {MERGER_COST_DIP} ĐNG
                        </span>
                      </button>
                    );
                  })()}

                  {/* Send Money, Resources, Industrial Goods, Military Units, or Diplomatic Advisors Aid */}
                  <div
                    data-testid="foreign-aid-box"
                    className="p-3 rounded-xl bg-[#0D1D34] border border-[#C8A252]/40 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-xs font-bold text-[#FDE68A] flex items-center gap-1.5">
                        <Gift className="w-3.5 h-3.5" />
                        <span>Viện trợ Quốc tế (Tiền, Tài nguyên, Hàng CN, Quân sự, Ngoại giao)</span>
                      </div>
                      <span className="text-[11px] font-bold text-emerald-300 tabular-nums shrink-0">
                        Dự kiến +{previewAidRelation} Quan hệ
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                      {(
                        [
                          ['money', 'Tiền ($)', 50, <DollarSign key="m" className="w-3.5 h-3.5" />],
                          ['resource', 'Tài nguyên', 25, <Package key="r" className="w-3.5 h-3.5" />],
                          ['industrial', 'Hàng CN', 10, <Factory key="i" className="w-3.5 h-3.5" />],
                          ['military', 'Quân sự', 200, <Shield key="s" className="w-3.5 h-3.5" />],
                          ['diplomatic', 'Cố vấn ĐNG', 5, <Users key="d" className="w-3.5 h-3.5" />],
                        ] as const
                      ).map(([kind, label, defaultAmt, icon]) => (
                        <button
                          key={kind}
                          type="button"
                          onClick={() => {
                            setAidKind(kind);
                            setAidAmount(defaultAmt);
                          }}
                          className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer ${
                            aidKind === kind
                              ? 'bg-[#C8A252] text-[#0D1D34] font-bold'
                              : 'bg-[#142947] text-slate-300 border border-white/10 hover:bg-[#19355C]'
                          }`}
                        >
                          {icon}
                          <span>{label}</span>
                        </button>
                      ))}
                    </div>

                    {aidKind === 'resource' && (
                      <div className="flex items-center gap-2">
                        <label htmlFor="aid-res-select" className="text-[11px] text-slate-300 shrink-0">
                          Tài nguyên:
                        </label>
                        <select
                          id="aid-res-select"
                          value={aidResource}
                          onChange={(e) => setAidResource(e.target.value as ResourceType)}
                          className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#142947] border border-white/15 text-xs text-white"
                        >
                          {RESOURCE_TYPES.map((rt) => (
                            <option key={rt} value={rt}>
                              {RESOURCE_DEFS[rt].nameVi} (Hiện có: {gameState.resourceInventory[rt]})
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {aidKind === 'industrial' && (
                      <div className="flex items-center gap-2">
                        <label htmlFor="aid-ind-select" className="text-[11px] text-slate-300 shrink-0">
                          Hàng công nghiệp:
                        </label>
                        <select
                          id="aid-ind-select"
                          value={aidIndustrialType}
                          onChange={(e) =>
                            setAidIndustrialType(
                              e.target.value as keyof typeof gameState.industrialStock,
                            )
                          }
                          className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#142947] border border-white/15 text-xs text-white"
                        >
                          {INDUSTRIAL_FACTORY_ORDER.map((fid) => (
                            <option key={fid} value={fid}>
                              {INDUSTRIAL_FACTORY_DEFS[fid].productNameVi} (Kho:{' '}
                              {gameState.industrialStock[fid] || 0})
                            </option>
                          ))}
                          <option value="car">
                            Xe ô tô / Xe cơ giới (Kho: {gameState.industrialStock.car || 0})
                          </option>
                          <option value="spacecraft">
                            Tàu vũ trụ / Vệ tinh (Kho: {gameState.industrialStock.spacecraft || 0})
                          </option>
                        </select>
                      </div>
                    )}

                    {aidKind === 'military' && (
                      <div className="flex items-center gap-2">
                        <label htmlFor="aid-mil-select" className="text-[11px] text-slate-300 shrink-0">
                          Đơn vị quân sự:
                        </label>
                        <select
                          id="aid-mil-select"
                          value={aidMilitaryType}
                          onChange={(e) => setAidMilitaryType(e.target.value as MilitaryUnitId)}
                          className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#142947] border border-white/15 text-xs text-white"
                        >
                          {MILITARY_UNIT_ORDER.map((uid) => (
                            <option key={uid} value={uid}>
                              {MILITARY_UNIT_DEFS[uid].nameVi} (Hiện có:{' '}
                              {(gameState.military[uid] || 0).toLocaleString('vi-VN')})
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {aidKind === 'diplomatic' && (
                      <div className="text-[11px] text-sky-200 px-1">
                        Cử phái đoàn cố vấn chuyên môn &amp; ngoại giao giúp nước bạn tăng trưởng GDP (+Điểm Ngoại giao hiện có:{' '}
                        <strong className="text-[#FDE68A] tabular-nums">{gameState.diplomaticPoints}</strong>)
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-1.5">
                      {(aidKind === 'money'
                        ? [20, 50, 100, 200]
                        : aidKind === 'resource'
                          ? [10, 25, 50, 100]
                          : aidKind === 'industrial'
                            ? [5, 10, 25, 50]
                            : aidKind === 'military'
                              ? [50, 200, 500, 1000]
                              : [3, 5, 10, 15]
                      ).map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setAidAmount(preset)}
                          className={`px-2.5 py-1 rounded text-[11px] font-semibold tabular-nums cursor-pointer ${
                            aidAmount === preset
                              ? 'bg-sky-500 text-white'
                              : 'bg-[#142947] text-slate-300 border border-white/10'
                          }`}
                        >
                          {aidKind === 'money'
                            ? `$${preset}`
                            : aidKind === 'diplomatic'
                              ? `${preset} ĐNG`
                              : `${preset} đv`}
                        </button>
                      ))}
                      <input
                        type="number"
                        min={1}
                        max={aidKind === 'money' ? Math.max(1, Math.floor(gameState.treasury)) : 50000}
                        value={aidAmount}
                        onChange={(e) => setAidAmount(Math.max(1, Number(e.target.value) || 1))}
                        aria-label="Số lượng viện trợ"
                        className="w-20 px-2 py-1 rounded bg-[#142947] border border-white/20 text-xs text-white tabular-nums"
                      />
                      <button
                        type="button"
                        data-testid="send-aid-btn"
                        onClick={() =>
                          onSendAid(
                            targetCountry.id,
                            aidKind,
                            aidAmount,
                            aidResource,
                            aidKind === 'industrial'
                              ? aidIndustrialType
                              : aidKind === 'military'
                                ? aidMilitaryType
                                : undefined,
                          )
                        }
                        className="ml-auto px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white cursor-pointer"
                      >
                        Gửi viện trợ (+{previewAidRelation})
                      </button>
                    </div>
                  </div>

                  {/* Request Aid from AI Country (Depends on relation & cooldown) */}
                  {onRequestAid && (() => {
                    const reqPreview = evaluateAidRequestPreview(gameState, targetCountry.id, reqAidKind);
                    return (
                      <div
                        data-testid="request-aid-box"
                        className="p-3 rounded-xl bg-[#0D1D34] border border-sky-400/35 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 text-xs font-bold text-sky-300">
                            <Heart className="w-4 h-4 text-sky-400" />
                            <span>Yêu cầu viện trợ từ {targetCountry.nameVi} (Phụ thuộc quan hệ)</span>
                          </div>
                          <span
                            className={`text-[11px] font-bold tabular-nums shrink-0 ${
                              reqPreview.chancePct >= 60
                                ? 'text-emerald-300'
                                : reqPreview.chancePct > 0
                                  ? 'text-amber-300'
                                  : 'text-rose-300'
                            }`}
                          >
                            Tỉ lệ đồng ý: {reqPreview.chancePct}% (QH {targetCountry.relation}/100)
                          </span>
                        </div>

                        <div className="grid grid-cols-3 gap-1.5">
                          {(
                            [
                              ['food', 'Lương thực (Lúa/Cây)', <Package key="rf" className="w-3.5 h-3.5" />],
                              ['money', 'Ngân sách ($)', <DollarSign key="rm" className="w-3.5 h-3.5" />],
                              ['military', 'Quân sự (Bộ binh)', <Shield key="rs" className="w-3.5 h-3.5" />],
                            ] as const
                          ).map(([kind, label, icon]) => (
                            <button
                              key={kind}
                              type="button"
                              data-testid={`request-aid-kind-${kind}`}
                              onClick={() => setReqAidKind(kind)}
                              className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer ${
                                reqAidKind === kind
                                  ? 'bg-sky-500 text-white font-bold'
                                  : 'bg-[#142947] text-slate-300 border border-white/10 hover:bg-[#19355C]'
                              }`}
                            >
                              {icon}
                              <span>{label}</span>
                            </button>
                          ))}
                        </div>

                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <div className="text-slate-300">
                            {reqPreview.eligible ? (
                              <>
                                Dự kiến nhận: <strong className="text-[#FDE68A]">{reqPreview.estimatedSummary}</strong>
                                <span className="text-slate-400"> · Vận chuyển theo đường {reqAidKind === 'money' ? 'ngân hàng' : 'biển/bộ'}</span>
                              </>
                            ) : (
                              <span className="text-rose-300">{reqPreview.reason}</span>
                            )}
                          </div>
                          <button
                            type="button"
                            data-testid="request-aid-btn"
                            disabled={!reqPreview.eligible}
                            onClick={() => onRequestAid(targetCountry.id, reqAidKind)}
                            className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold ${
                              reqPreview.eligible
                                ? 'bg-sky-600 hover:bg-sky-500 text-white cursor-pointer'
                                : 'bg-slate-700 text-slate-400 cursor-not-allowed'
                            }`}
                          >
                            Gửi yêu cầu viện trợ
                          </button>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Buy Arms Directly from Foreign Country */}
                  {onBuyArms && (() => {
                    const armsInfo = getCountryArmsOffers(gameState, targetCountry.id);
                    return (
                      <div
                        data-testid="foreign-arms-market-box"
                        className="p-3 rounded-xl bg-[#0D1D34] border border-amber-400/40 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 text-xs font-bold text-[#FDE68A]">
                            <Shield className="w-4 h-4 text-amber-400" />
                            <span>Mua vũ khí từ {targetCountry.nameVi} (Chở về kho quân sự)</span>
                          </div>
                          <span className="text-[10.5px] text-slate-300">
                            Giá phụ thuộc quan hệ ({targetCountry.relation}/100)
                          </span>
                        </div>

                        {!armsInfo.canTrade ? (
                          <div className="text-[11px] text-rose-300">{armsInfo.reason}</div>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {armsInfo.offers.map((offer) => {
                              const qty = Math.max(
                                1,
                                Math.min(offer.stock, armsBuyQtyByUnit[offer.unitId] || 1),
                              );
                              const totalUsd = offer.unitPriceUsd * qty;
                              return (
                                <div
                                  key={offer.unitId}
                                  data-testid={`foreign-arms-offer-${offer.unitId}`}
                                  className="p-2 rounded-lg bg-[#142947] border border-white/10 flex items-center justify-between gap-2 text-xs"
                                >
                                  <div className="min-w-0">
                                    <div className="font-bold text-white truncate">{offer.nameVi}</div>
                                    <div className="text-[10px] text-slate-300 tabular-nums">
                                      ${offer.unitPriceUsd}/đv · Có sẵn: {offer.stock}
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-1 shrink-0">
                                    <input
                                      type="number"
                                      min={1}
                                      max={offer.stock}
                                      value={qty}
                                      aria-label={`Số lượng mua ${offer.nameVi}`}
                                      onChange={(e) =>
                                        setArmsBuyQtyByUnit((prev) => ({
                                          ...prev,
                                          [offer.unitId]: Math.max(
                                            1,
                                            Math.min(offer.stock, Number(e.target.value) || 1),
                                          ),
                                        }))
                                      }
                                      className="w-12 px-1 py-0.5 rounded bg-[#0D1D34] border border-white/20 text-[11px] text-white text-center tabular-nums"
                                    />
                                    <button
                                      type="button"
                                      disabled={gameState.treasury < totalUsd}
                                      data-testid={`buy-arms-btn-${offer.unitId}`}
                                      onClick={() => onBuyArms(targetCountry.id, offer.unitId, qty)}
                                      className={`px-2 py-1 rounded text-[10.5px] font-bold ${
                                        gameState.treasury >= totalUsd
                                          ? 'bg-[#C8A252] hover:bg-[#DFB964] text-[#0D1D34] cursor-pointer'
                                          : 'bg-slate-700 text-slate-400 cursor-not-allowed'
                                      }`}
                                    >
                                      Mua (${totalUsd})
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>
          )}

          {/* 11. RESOURCES, FACTORIES & POWER GRID (WITH CONSTRUCTION QUEUE & NO CAPACITY LIMIT) */}
          {activePanel === 'resources' && playerCountry && (
            <div className="space-y-4">
              {/* Construction Queue (Unlimited) */}
              {(gameState.constructionQueue || []).length > 0 && (
                <div
                  data-testid="construction-queue-box"
                  className="p-3 rounded-xl bg-amber-950/35 border border-amber-400/50 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs font-bold text-[#FDE68A]">
                    <span className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-amber-300" />
                      <span>Công trình đang thi công ({gameState.constructionQueue.length} · Không giới hạn)</span>
                    </span>
                    <span className="text-[10px] text-amber-200">Hoàn tất theo ngày mô phỏng</span>
                  </div>
                  <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                    {gameState.constructionQueue.map((job) => {
                      const pct = Math.max(
                        8,
                        Math.round(((job.totalDays - job.remainingDays) / Math.max(1, job.totalDays)) * 100),
                      );
                      return (
                        <div
                          key={job.id}
                          className="p-2 rounded-lg bg-[#0D1D34] border border-white/10 space-y-1"
                        >
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-bold text-white">{job.nameVi}</span>
                            <span className="text-amber-300 font-semibold tabular-nums">
                              Còn {job.remainingDays}/{job.totalDays} ngày
                            </span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                            <div
                              className="h-full bg-amber-400 transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Troop Training Queue (5 Months = 150 Days) */}
              {(gameState.trainingQueue || []).length > 0 && (
                <div
                  data-testid="training-queue-box"
                  className="p-3 rounded-xl bg-emerald-950/45 border border-emerald-400/50 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs font-bold text-emerald-200">
                    <span className="flex items-center gap-1.5">
                      <Shield className="w-3.5 h-3.5 text-emerald-300" />
                      <span>Doanh trại Huấn luyện Bộ binh ({gameState.trainingQueue!.length})</span>
                    </span>
                    <span className="text-[10px] text-emerald-300">
                      Thời gian huấn luyện: 5 tháng ({TROOP_TRAINING_DAYS} ngày)
                    </span>
                  </div>
                  <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                    {gameState.trainingQueue!.map((job) => {
                      const pct = Math.max(
                        5,
                        Math.round(((job.totalDays - job.remainingDays) / Math.max(1, job.totalDays)) * 100),
                      );
                      return (
                        <div
                          key={job.id}
                          className="p-2 rounded-lg bg-[#0D1D34] border border-white/10 space-y-1"
                        >
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-bold text-white">
                              +{job.quantity.toLocaleString('vi-VN')} {job.nameVi}
                            </span>
                            <span className="text-emerald-300 font-semibold tabular-nums">
                              Còn {job.remainingDays}/{job.totalDays} ngày
                            </span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                            <div
                              className="h-full bg-emerald-400 transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Production Queue (Multi-Year Ships / Planes / Missiles / Stacked Armaments) */}
              {(gameState.productionQueue || []).length > 0 && (
                <div
                  data-testid="production-queue-box"
                  className="p-3 rounded-xl bg-sky-950/45 border border-sky-400/50 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs font-bold text-sky-200">
                    <span className="flex items-center gap-1.5">
                      <Factory className="w-3.5 h-3.5 text-sky-300" />
                      <span>Dây chuyền đang sản xuất ({gameState.productionQueue.length})</span>
                    </span>
                    <span className="text-[10px] text-sky-300">Tàu/TL giảm theo cấp · Vũ khí tích dồn theo ngày</span>
                  </div>
                  <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                    {gameState.productionQueue.map((job) => {
                      const pct = Math.max(
                        5,
                        Math.round(((job.totalDays - job.remainingDays) / Math.max(1, job.totalDays)) * 100),
                      );
                      return (
                        <div
                          key={job.id}
                          className="p-2 rounded-lg bg-[#0D1D34] border border-white/10 space-y-1"
                        >
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-bold text-white">
                              +{job.quantity} {job.nameVi}
                              {job.unitDays
                                ? ` (${job.unitDays}n/đv · xong ${job.deliveredQuantity || 0}/${job.quantity})`
                                : ''}
                            </span>
                            <span className="text-sky-300 font-semibold tabular-nums">
                              Còn {job.remainingDays}/{job.totalDays} ngày
                            </span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                            <div
                              className="h-full bg-sky-400 transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Power Grid Summary */}
              <div className="p-3.5 rounded-xl bg-[#142947] border border-[#C8A252]/40 space-y-2.5">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <Zap className="w-4 h-4 text-amber-300" />
                    <span className="text-xs font-bold text-[#FDE68A]">
                      Lưới điện Quốc gia: {powerStats.used} / {powerStats.produced} điểm điện
                    </span>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded text-[11px] font-bold tabular-nums ${
                      powerStats.surplus >= 0
                        ? 'bg-emerald-600/30 text-emerald-300'
                        : 'bg-red-600/35 text-red-300'
                    }`}
                  >
                    {powerStats.surplus >= 0
                      ? `Dư ${powerStats.surplus} điểm điện (Hiệu suất 100%)`
                      : `Thiếu ${Math.abs(powerStats.surplus)} điện (Hiệu suất ${Math.round(powerStats.efficiency * 100)}%)`}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(['hydro', 'thermal'] as const).map((kind) => {
                    const def = POWER_PLANT_DEFS[kind];
                    const count = kind === 'hydro' ? gameState.hydroDams : gameState.thermalPlants;
                    const totalOut = count * def.powerOutput;
                    const canAffordMoney = gameState.treasury >= def.buildMoneyCost;
                    const resEntries = Object.entries(def.buildResourceCost) as Array<
                      [ResourceType, number]
                    >;
                    const indEntries = Object.entries(def.buildIndustrialCost || {}) as Array<
                      [keyof typeof gameState.industrialStock, number]
                    >;
                    const canAffordRes = resEntries.every(
                      ([rk, amt]) => (gameState.resourceInventory[rk] || 0) >= amt,
                    );
                    const canAffordInd = indEntries.every(
                      ([ik, amt]) => (gameState.industrialStock[ik] || 0) >= amt,
                    );
                    const canBuild = canAffordMoney && canAffordRes && canAffordInd;

                    return (
                      <div
                        key={kind}
                        className="p-2.5 rounded-lg bg-[#0D1D34] border border-white/10 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white">
                            {def.nameVi} ({count})
                          </div>
                          <div className="text-[10.5px] text-sky-300 tabular-nums">
                            +{def.powerOutput} điện · Tổng +{totalOut}⚡ · {def.buildDays} ngày xây
                            {def.dailyCoalConsumption ? ` · -${def.dailyCoalConsumption} Than/ngày` : ''}
                          </div>
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            Xây: ${def.buildMoneyCost} +{' '}
                            {resEntries.map(([rk, amt]) => `${amt} ${RESOURCE_DEFS[rk].nameVi}`).join(', ')}
                            {indEntries.length > 0 &&
                              `, ${indEntries
                                .map(([ik, amt]) => `${amt} Động cơ (${gameState.industrialStock[ik] || 0})`)
                                .join(', ')}`}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!canBuild}
                          data-testid={`build-${kind}-btn`}
                          onClick={() => onBuildFacility(kind)}
                          className={`shrink-0 px-2.5 py-1.5 rounded-lg text-[11px] font-bold ${
                            canBuild
                              ? 'bg-[#C8A252] hover:bg-[#DFB964] text-[#0D1D34] cursor-pointer'
                              : 'bg-slate-700 text-slate-400 cursor-not-allowed'
                          }`}
                        >
                          Xây +1 (${def.buildMoneyCost})
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Detailed Resource Stock Breakdown (Sắt, Đồng, Nhôm, Vàng, Thép, ...) */}
              <div
                data-testid="resource-inventory-breakdown"
                className="p-3.5 rounded-xl bg-[#10243E] border border-[#C8A252]/45 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap text-xs font-bold text-[#FDE68A]">
                  <span className="flex items-center gap-1.5">
                    <Package className="w-4 h-4 text-[#E7C66D]" />
                    <span>Tài nguyên hiện có của {playerCountry.nameVi} (Chi tiết số lượng trong kho)</span>
                  </span>
                  <div className="flex items-center gap-3 flex-wrap">
                    <span className="text-[10.5px] font-medium text-emerald-300 tabular-nums">
                      Tiêu thụ dân số: -{(playerCountry.populationM * 0.00002).toFixed(5)} Lúa & Cây lương thực/ngày
                    </span>
                    <span className="text-slate-200 tabular-nums">
                      Tổng kho: {gameState.resources.toLocaleString('vi-VN')} đv
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                  {RESOURCE_TYPES.map((rt) => {
                    const def = RESOURCE_DEFS[rt];
                    const stock = gameState.resourceInventory[rt] || 0;
                    const hasDeposit = availableResources.has(rt);
                    const factoryCount = gameState.factories[rt] || 0;
                    return (
                      <div
                        key={rt}
                        data-testid={`resource-stock-item-${rt}`}
                        className={`px-2.5 py-2 rounded-lg border flex flex-col justify-between gap-1 ${
                          hasDeposit || stock > 0
                            ? 'bg-[#142947] border-[#C8A252]/35'
                            : 'bg-[#0B1729]/75 border-white/10 opacity-65'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: def.colorHex }}
                            />
                            <span className="text-xs font-bold text-white truncate">
                              {def.nameVi}
                            </span>
                          </div>
                          <span className="text-[9.5px] px-1.5 py-[1px] rounded bg-[#091525] text-slate-300 shrink-0">
                            {hasDeposit ? 'Có mỏ' : 'Không mỏ'}
                          </span>
                        </div>
                        <div className="flex items-baseline justify-between gap-1">
                          <span className="text-sm font-extrabold text-[#FDE68A] tabular-nums">
                            {stock.toLocaleString('vi-VN')}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {def.unit} · {factoryCount} NM
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Resource Inventory & Factories (Tech-gated raw resources hidden until Level 1 research) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-[#E7C66D] font-bold">
                  <span className="flex items-center gap-1.5">
                    <Factory className="w-3.5 h-3.5" />
                    <span>Nhà máy khai thác (Xây dựng không giới hạn)</span>
                  </span>
                  <span className="text-slate-200 tabular-nums">
                    Tổng kho: {gameState.resources.toLocaleString('vi-VN')}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {RESOURCE_TYPES.filter(
                    (type) => isResourceExtractionUnlocked(gameState, type).unlocked,
                  ).map((type) => {
                    const def = RESOURCE_DEFS[type];
                    const stock = gameState.resourceInventory[type] || 0;
                    const count = gameState.factories[type] || 0;
                    const hasDeposit = availableResources.has(type);
                    const oilBlocked = type === 'oil' && !canCountryExtractOil(playerCountry.id);
                    const resEntries = Object.entries(def.buildResourceCost) as Array<
                      [ResourceType, number]
                    >;
                    const hasEnoughPower = powerStats.surplus >= def.powerCost;
                    const hasEnoughMoney = gameState.treasury >= def.buildMoneyCost;
                    const hasEnoughRes = resEntries.every(
                      ([rk, amt]) => (gameState.resourceInventory[rk] || 0) >= amt,
                    );
                    const canBuild =
                      hasDeposit && !oilBlocked && hasEnoughPower && hasEnoughMoney && hasEnoughRes;

                    return (
                      <div
                        key={type}
                        data-testid={`resource-card-${type}`}
                        className={`p-2.5 rounded-xl border space-y-1.5 ${
                          hasDeposit && !oilBlocked
                            ? 'bg-[#142947] border-white/15'
                            : 'bg-[#0F1F38] border-white/10 opacity-85'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: def.colorHex }}
                            />
                            <span className="text-xs font-bold text-white truncate">
                              {def.nameVi}
                            </span>
                          </div>
                          <span className="text-xs font-extrabold text-[#FDE68A] tabular-nums">
                            {stock.toLocaleString('en-US')} {def.unit}
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-[10.5px] text-slate-300 tabular-nums">
                          <span>
                            Nhà máy: <strong className="text-white">{count}</strong> (
                            {count * def.powerCost}⚡)
                          </span>
                          <span>
                            +{count * def.dailyOutput}/ngày · {def.buildDays} ngày xây
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-0.5">
                          <span className="text-[10px] text-slate-400 truncate">
                            {!hasDeposit
                              ? 'Không có mỏ'
                              : oilBlocked
                                ? 'Chỉ Mỹ & Nga có nhà máy dầu'
                                : `Xây: $${def.buildMoneyCost} + ${resEntries.map(([rk, amt]) => `${amt} ${RESOURCE_DEFS[rk].nameVi}`).join(', ')}`}
                          </span>
                          {hasDeposit && !oilBlocked ? (
                            <button
                              type="button"
                              disabled={!canBuild}
                              data-testid={`build-factory-${type}`}
                              onClick={() => onBuildFacility(type)}
                              className={`shrink-0 px-2.5 py-1 rounded text-[10.5px] font-bold ${
                                canBuild
                                  ? 'bg-[#C8A252] hover:bg-[#DFB964] text-[#0D1D34] cursor-pointer'
                                  : 'bg-slate-700 text-slate-400 cursor-not-allowed'
                              }`}
                            >
                              Xây +1 (${def.buildMoneyCost})
                            </button>
                          ) : (
                            <span className="shrink-0 px-2 py-0.5 rounded bg-slate-800 text-[10px] text-slate-400">
                              Khóa
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Tech-gated Infrastructure (Shipyard, Aircraft Factory, Airport, Missile Factory) */}
              {(() => {
                const unlockedInfra = INFRASTRUCTURE_ORDER.filter(
                  (id) => isInfrastructureUnlocked(gameState, id).unlocked,
                );
                const unlockedIndustrial = INDUSTRIAL_FACTORY_ORDER.filter(
                  (id) => isIndustrialFactoryUnlocked(gameState, id).unlocked,
                );
                const unlockedProduction = PRODUCTION_ITEM_ORDER.filter(
                  (id) => isProductionItemUnlocked(gameState, id).unlocked,
                );
                return (
                  <>
                    {unlockedInfra.length > 0 && (
                      <div className="space-y-2" data-testid="unlocked-infrastructure-section">
                        <div className="text-xs text-[#E7C66D] font-bold flex items-center justify-between">
                          <span>Xưởng đóng tàu, Máy bay, Sân bay & Tên lửa (Đã mở khóa)</span>
                          <span className="text-[10.5px] text-sky-300 tabular-nums">
                            Tàu {factoryCaps.usedShips}/{factoryCaps.maxShips} · MB {factoryCaps.usedAircraft}/{factoryCaps.maxAircraft} · Tên lửa {factoryCaps.usedMissiles}/{factoryCaps.maxMissiles}
                          </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {unlockedInfra.map((infraId) => {
                            const def = INFRASTRUCTURE_DEFS[infraId];
                            const count = gameState.infrastructure?.[infraId] || 0;
                            const resEntries = Object.entries(def.buildResourceCost) as Array<[ResourceType, number]>;
                            const canBuild =
                              powerStats.surplus >= def.powerCost &&
                              gameState.treasury >= def.buildMoneyCost &&
                              resEntries.every(([rk, amt]) => (gameState.resourceInventory[rk] || 0) >= amt);
                            const buildMonths = Math.round(def.buildDays / 30);
                            return (
                              <div
                                key={infraId}
                                data-testid={`infra-card-${infraId}`}
                                className="p-2.5 rounded-xl bg-[#142947] border border-sky-400/35 space-y-1.5"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-xs font-bold text-white">{def.nameVi}</span>
                                  <span className="text-xs font-extrabold text-[#FDE68A] tabular-nums">
                                    Hiện có: {count}
                                  </span>
                                </div>
                                <div className="text-[10.5px] text-slate-300">{def.description}</div>
                                <div className="flex items-center justify-between text-[10px] text-sky-300 tabular-nums">
                                  <span>Thời gian xây: {buildMonths} tháng ({def.buildDays} ngày) · {def.powerCost}⚡</span>
                                </div>
                                <div className="flex items-center justify-between gap-2 pt-0.5">
                                  <span className="text-[10px] text-slate-400 truncate">
                                    ${def.buildMoneyCost} + {resEntries.map(([rk, amt]) => `${amt} ${RESOURCE_DEFS[rk].nameVi}`).join(', ')}
                                  </span>
                                  <button
                                    type="button"
                                    disabled={!canBuild}
                                    data-testid={`build-infra-${infraId}`}
                                    onClick={() => onBuildFacility(infraId)}
                                    className={`shrink-0 px-2.5 py-1 rounded text-[10.5px] font-bold ${
                                      canBuild
                                        ? 'bg-[#C8A252] hover:bg-[#DFB964] text-[#0D1D34] cursor-pointer'
                                        : 'bg-slate-700 text-slate-400 cursor-not-allowed'
                                    }`}
                                  >
                                    Xây +1
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {unlockedIndustrial.length > 0 && (
                      <div className="space-y-2" data-testid="unlocked-industrial-section">
                        <div className="text-xs text-[#E7C66D] font-bold">
                          Nhà máy Công nghiệp & Linh kiện (Chỉ hiện sau khi nghiên cứu Cấp 1)
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {unlockedIndustrial.map((facId) => {
                            const def = INDUSTRIAL_FACTORY_DEFS[facId];
                            const count = gameState.industrialFactories?.[facId] || 0;
                            const stock = gameState.industrialStock?.[facId] || 0;
                            const resEntries = Object.entries(def.buildResourceCost) as Array<[ResourceType, number]>;
                            const canBuild =
                              powerStats.surplus >= def.powerCost &&
                              gameState.treasury >= def.buildMoneyCost &&
                              resEntries.every(([rk, amt]) => (gameState.resourceInventory[rk] || 0) >= amt);
                            return (
                              <div
                                key={facId}
                                data-testid={`industrial-card-${facId}`}
                                className="p-2.5 rounded-xl bg-[#142947] border border-emerald-400/30 space-y-1.5"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-xs font-bold text-white truncate">{def.nameVi}</span>
                                  <span className="text-xs font-extrabold text-emerald-300 tabular-nums">
                                    Kho: {stock} · {count} NM
                                  </span>
                                </div>
                                <div className="text-[10.5px] text-slate-300 tabular-nums">
                                  +{count * def.dailyOutput}/ngày · {def.powerCost}⚡ · {def.buildDays} ngày xây · +${def.dailyRevenueUsd}/ngày
                                </div>
                                <div className="flex items-center justify-between gap-2 pt-0.5">
                                  <span className="text-[10px] text-slate-400 truncate">
                                    ${def.buildMoneyCost} + {resEntries.map(([rk, amt]) => `${amt} ${RESOURCE_DEFS[rk].nameVi}`).join(', ')}
                                  </span>
                                  <button
                                    type="button"
                                    disabled={!canBuild}
                                    data-testid={`build-industrial-${facId}`}
                                    onClick={() => onBuildFacility(facId)}
                                    className={`shrink-0 px-2.5 py-1 rounded text-[10.5px] font-bold ${
                                      canBuild
                                        ? 'bg-[#C8A252] hover:bg-[#DFB964] text-[#0D1D34] cursor-pointer'
                                        : 'bg-slate-700 text-slate-400 cursor-not-allowed'
                                    }`}
                                  >
                                    Xây +1
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {unlockedProduction.length > 0 && (
                      <div className="space-y-2" data-testid="unlocked-production-section">
                        <div className="text-xs text-[#E7C66D] font-bold">
                          Sản xuất Phương tiện & Vũ khí ra Thị trường (Giảm 2 tháng/cấp, tối đa Cấp 5)
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {unlockedProduction.map((itemId) => {
                            const def = PRODUCTION_ITEM_DEFS[itemId];
                            const info = isProductionItemUnlocked(gameState, itemId);
                            const unitDays = ARMAMENT_UNIT_DAYS[itemId];
                            const months = Math.round(info.durationDays / 30);
                            const resEntries = Object.entries(def.resourceCost) as Array<[ResourceType, number]>;
                            const needsAirportBlock = Boolean(def.requiresAirport && !factoryCaps.hasAirport);
                            const capBlock =
                              (def.requiresInfra === 'shipyard' && factoryCaps.usedShips + 1 > factoryCaps.maxShips) ||
                              (def.requiresInfra === 'aircraft_factory' && factoryCaps.usedAircraft + 1 > factoryCaps.maxAircraft) ||
                              (def.requiresInfra === 'missile_factory' && factoryCaps.usedMissiles + 1 > factoryCaps.maxMissiles);
                            const canAfford =
                              gameState.treasury >= def.costUsd &&
                              resEntries.every(([rk, amt]) => (gameState.resourceInventory[rk] || 0) >= amt);
                            const canProduce = !needsAirportBlock && !capBlock && canAfford;

                            return (
                              <div
                                key={itemId}
                                data-testid={`production-card-${itemId}`}
                                className="p-2.5 rounded-xl bg-[#142947] border border-[#C8A252]/40 space-y-1.5"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-xs font-bold text-[#FDE68A]">{def.nameVi}</span>
                                  <span className="text-[10.5px] font-bold text-sky-300 tabular-nums">
                                    {unitDays
                                      ? `${unitDays} ngày/đơn vị (tích dồn)`
                                      : `Cấp ${info.techLevel}/5 · ${months} tháng (${info.durationDays}n)`}
                                  </span>
                                </div>
                                <div className="text-[10px] text-slate-300">{def.description}</div>
                                {(needsAirportBlock || capBlock) && (
                                  <div className="text-[10px] text-amber-300 font-semibold">
                                    {needsAirportBlock
                                      ? 'Cần xây Sân bay (1 năm) mới được đưa ra thị trường'
                                      : def.requiresInfra === 'shipyard'
                                        ? `Cần thêm Xưởng đóng tàu (${factoryCaps.usedShips}/${factoryCaps.maxShips} tàu)`
                                        : def.requiresInfra === 'aircraft_factory'
                                          ? `Cần thêm Xưởng máy bay (${factoryCaps.usedAircraft}/${factoryCaps.maxAircraft} MB)`
                                          : `Cần thêm Xưởng tên lửa (${factoryCaps.usedMissiles}/${factoryCaps.maxMissiles} TL)`}
                                  </div>
                                )}
                                <div className="flex items-center justify-between gap-2 pt-0.5">
                                  <span className="text-[10px] text-slate-400 truncate">
                                    ${def.costUsd} + {resEntries.map(([rk, amt]) => `${amt} ${RESOURCE_DEFS[rk].nameVi}`).join(', ')}
                                  </span>
                                  <div className="flex items-center gap-1 shrink-0">
                                    <button
                                      type="button"
                                      disabled={!canProduce}
                                      data-testid={`start-production-${itemId}`}
                                      onClick={() => onStartProduction?.(itemId, 1)}
                                      className={`shrink-0 px-2.5 py-1 rounded text-[10.5px] font-bold ${
                                        canProduce
                                          ? 'bg-[#C8A252] hover:bg-[#DFB964] text-[#0D1D34] cursor-pointer'
                                          : 'bg-slate-700 text-slate-400 cursor-not-allowed'
                                      }`}
                                    >
                                      SX +1
                                    </button>
                                    {unitDays && (
                                      <button
                                        type="button"
                                        disabled={
                                          !canProduce ||
                                          gameState.treasury < def.costUsd * 5 ||
                                          !resEntries.every(([rk, amt]) => (gameState.resourceInventory[rk] || 0) >= amt * 5)
                                        }
                                        onClick={() => onStartProduction?.(itemId, 5)}
                                        className={`shrink-0 px-2 py-1 rounded text-[10.5px] font-bold ${
                                          !needsAirportBlock &&
                                          !capBlock &&
                                          gameState.treasury >= def.costUsd * 5 &&
                                          resEntries.every(([rk, amt]) => (gameState.resourceInventory[rk] || 0) >= amt * 5)
                                            ? 'bg-[#1B3B68] hover:bg-[#244E87] border border-[#C8A252]/60 text-[#FDE68A] cursor-pointer'
                                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                                        }`}
                                      >
                                        +5
                                      </button>
                                    )}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {(unlockedInfra.length < INFRASTRUCTURE_ORDER.length ||
                      unlockedIndustrial.length < INDUSTRIAL_FACTORY_ORDER.length) && (
                      <div className="p-2.5 rounded-lg bg-[#0B182C] border border-[#C8A252]/30 text-[11px] text-slate-300">
                        Mẹo: Nghiên cứu Cấp 1 trong bảng <strong>Nghiên cứu</strong> để mở khóa dần mỏ Vàng, Nhôm, Đồng, Thép, Xưởng đóng tàu/máy bay/sân bay/tên lửa và các nhà máy công nghiệp hiện đại.
                      </div>
                    )}
                  </>
                );
              })()}

              {/* Geographic Deposits & Power Plants on Map */}
              <div className="p-3 rounded-xl bg-[#142947] border border-white/10 space-y-2">
                <div className="text-xs font-bold text-[#E7C66D] flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Vị trí mỏ tài nguyên & công trình điện tại {playerCountry.nameVi}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {playerDeposits.map((dep) => (
                    <button
                      key={dep.id}
                      type="button"
                      onClick={() => {
                        onClose();
                        onFocusPoint(dep.lon, dep.lat, 2.6);
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-[#0D1D34] hover:bg-[#19355C] border border-white/10 text-left text-[11px] flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span className="truncate text-slate-200">
                        <strong className="text-[#FDE68A]">{RESOURCE_DEFS[dep.type].nameVi}:</strong>{' '}
                        {dep.locationName}
                      </span>
                      <span className="shrink-0 text-[10px] text-sky-300 font-semibold">
                        Xem bản đồ
                      </span>
                    </button>
                  ))}
                  {playerPowerLocs.map((pl) => (
                    <button
                      key={pl.id}
                      type="button"
                      onClick={() => {
                        onClose();
                        onFocusPoint(pl.lon, pl.lat, 2.6);
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-[#0D1D34] hover:bg-[#19355C] border border-sky-400/25 text-left text-[11px] flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span className="truncate text-slate-200">
                        <strong className="text-sky-300">⚡ {pl.name}:</strong> {pl.locationName}
                      </span>
                      <span className="shrink-0 text-[10px] text-sky-300 font-semibold">
                        Xem bản đồ
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 14. SECURITY COUNCIL handled above by SecurityCouncilModal */}
        </div>
      </div>
    </div>
  );
};
