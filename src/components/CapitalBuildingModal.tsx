import {
  AlertTriangle,
  CheckCircle2,
  Compass,
  DollarSign,
  Flag,
  Gift,
  Handshake,
  Landmark,
  Lock,
  MapPin,
  Package,
  Shield,
  Swords,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { getCountryCapitalCoords } from '../data/cities';
import { RESOURCE_DEFS, RESOURCE_TYPES } from '../data/countryResources';
import {
  IDEOLOGY_DEFS,
  IDEOLOGY_LIST,
  MILITARY_UNIT_DEFS,
  MILITARY_UNIT_ORDER,
  PRODUCTION_ITEM_DEFS,
  STRATEGIC_DOCTRINES,
  TRANSPORT_DEFS,
} from '../data/techAndMilitary';
import {
  ARMAMENT_UNIT_DAYS,
  computeExpeditionAttackPower,
  computeProvinceGarrisonPower,
  computeTransportTravelSeconds,
  formatMilitaryPower,
  formatMilitaryPowerFull,
  getAllowedTransportsForRoute,
  getBestUnlockedTransport,
  getCountryArmsOffers,
  getDailyNetIncomeUsd,
  getFactoryCapacityStats,
  getPlayerMilitaryPower,
  getRelationTierLabel,
  haversineDistanceKm,
  isLandRouteBetween,
  isMilitaryUnitUnlocked,
  isProductionItemUnlocked,
  isTransportUnlocked,
  TROOP_TRAINING_DAYS,
} from '../game/simulation';
import {
  CapitalBuildingId,
  GameState,
  IdeologyId,
  MilitaryInventory,
  MilitaryUnitId,
  ProductionItemId,
  ProvinceInfo,
  ResourceType,
  TransportType,
} from '../types/game';
import { CountryFlag } from './CountryFlag';
import { formatDailyUsd, formatUsd } from './GameHud';
import { TechAndUnitIcon } from './TechAndUnitIcons';

interface CapitalBuildingModalProps {
  buildingId: Exclude<CapitalBuildingId, 'mil_tech'>;
  gameState: GameState;
  provincesByIso2: Record<string, ProvinceInfo[]>;
  initialTargetCountryId?: string | null;
  onClose: () => void;
  onSelectIdeology: (ideology: IdeologyId, doctrine?: string) => void;
  onRecruitUnit: (unitId: MilitaryUnitId, quantity: number) => void;
  onBuildTransport: (transportType: TransportType, quantity: number) => void;
  onStartProduction?: (itemId: ProductionItemId, quantity?: number) => void;
  onBuyArms?: (sellerCountryId: string, unitId: MilitaryUnitId, quantity: number) => void;
  onLaunchInvasion: (
    targetCountryId: string,
    province: ProvinceInfo,
    transportType: TransportType,
    units: Partial<MilitaryInventory>,
    targetProvinceCount?: number,
  ) => void;
  onResolveConflict: (conflictId: string, resolution: 'agreement' | 'war') => void;
  onSupplyOccupied: (provinceId: string, supplyType: 'food' | 'resource' | 'money') => void;
  onCedeOccupied: (provinceId: string, recipientCountryId: string) => void;
  onSetMilitaryBudget: (budgetPct: number) => void;
  onDiplomaticAction: (
    targetId: string,
    action: 'improve' | 'trade' | 'alliance' | 'sanction',
  ) => void;
  onSendAid: (
    targetId: string,
    aidKind: 'money' | 'resource',
    amount: number,
    resourceType: ResourceType,
  ) => void;
  onOpenResearch: () => void;
}

const MODAL_HEADERS: Record<Exclude<CapitalBuildingId, 'mil_tech'>, { title: string; icon: React.ReactNode }> = {
  ideology: { title: '1. Đại hội đường — Chủ nghĩa & Đường lối Quốc gia', icon: <Landmark className="w-5 h-5 text-[#FDE68A]" /> },
  military: { title: '2. Khu quân đội — Tuyển quân & Đội vận tải', icon: <Shield className="w-5 h-5 text-[#FDE68A]" /> },
  strategy: { title: '3. Khu chiến lược — Xâm chiếm tỉnh thành & Giải quyết Xung đột', icon: <Swords className="w-5 h-5 text-[#FDE68A]" /> },
  mil_economy: { title: '4. Kinh tế quân sự — Ngân sách Quốc phòng & Hậu cần', icon: <TrendingUp className="w-5 h-5 text-[#FDE68A]" /> },
  embassy: { title: '5. Đầu tư & Đại sứ quán — Quan hệ & Viện trợ', icon: <Users className="w-5 h-5 text-[#FDE68A]" /> },
  occupied_land: { title: '7. Quản lí đất chiếm được — Lòng dân & Trao nhượng', icon: <Flag className="w-5 h-5 text-[#FDE68A]" /> },
};

export const CapitalBuildingModal: React.FC<CapitalBuildingModalProps> = ({
  buildingId,
  gameState,
  provincesByIso2,
  initialTargetCountryId,
  onClose,
  onSelectIdeology,
  onRecruitUnit,
  onBuildTransport,
  onStartProduction,
  onBuyArms,
  onLaunchInvasion,
  onResolveConflict,
  onSupplyOccupied,
  onCedeOccupied,
  onSetMilitaryBudget,
  onDiplomaticAction,
  onSendAid,
  onOpenResearch,
}) => {
  const player = gameState.countries[gameState.playerCountryId];
  const foreignCountries = useMemo(
    () =>
      Object.values(gameState.countries)
        .filter((c) => c.id !== gameState.playerCountryId)
        .sort((a, b) => b.gdpB - a.gdpB),
    [gameState.countries, gameState.playerCountryId],
  );

  // Strategy tab state
  const [targetCountryId, setTargetCountryId] = useState<string>(() => {
    if (initialTargetCountryId && initialTargetCountryId !== gameState.playerCountryId) {
      return initialTargetCountryId;
    }
    return foreignCountries[0]?.id || '';
  });

  useEffect(() => {
    if (initialTargetCountryId && initialTargetCountryId !== gameState.playerCountryId) {
      setTargetCountryId(initialTargetCountryId);
    }
  }, [initialTargetCountryId, gameState.playerCountryId]);

  const targetCountry = gameState.countries[targetCountryId] || foreignCountries[0] || null;
  const targetProvinces: ProvinceInfo[] = useMemo(() => {
    if (!targetCountry) return [];
    const list = provincesByIso2[targetCountry.iso2] || [];
    if (list.length > 0) return list;
    return [
      {
        id: `cap-${targetCountry.id}`,
        iso2: targetCountry.iso2,
        name: targetCountry.capital || targetCountry.nameVi,
        lon: targetCountry.centroidLon,
        lat: targetCountry.centroidLat,
        areaDeg2: 1,
        showAtDist: 10,
        isCapitalProvince: true,
      },
    ];
  }, [provincesByIso2, targetCountry]);

  const [selectedProvId, setSelectedProvId] = useState<string>('');
  useEffect(() => {
    const occupiedSet = new Set((gameState.occupiedProvinces || []).map((o) => o.provinceId));
    const firstAvailable = targetProvinces.find((p) => !occupiedSet.has(p.id)) || targetProvinces[0];
    setSelectedProvId(firstAvailable?.id || '');
  }, [targetProvinces, gameState.occupiedProvinces]);

  const [invasionTransport, setInvasionTransport] = useState<TransportType>(
    getBestUnlockedTransport(gameState),
  );
  const [sendUnits, setSendUnits] = useState<Partial<MilitaryInventory>>({
    infantry: Math.max(1, Math.floor((gameState.military.infantry || 0) * 0.4)),
    artillery: Math.floor((gameState.military.artillery || 0) * 0.4),
  });

  // Embassy aid state
  const [embassyTargetId, setEmbassyTargetId] = useState<string>(foreignCountries[0]?.id || '');
  const [aidKind, setAidKind] = useState<'money' | 'resource'>('money');
  const [aidAmount, setAidAmount] = useState(50);
  const [aidResource, setAidResource] = useState<ResourceType>('rice');

  // Cede recipient state per province
  const [cedeRecipientByProv, setCedeRecipientByProv] = useState<Record<string, string>>({});

  // Military training/production quantity & foreign arms market state
  const [unitOrderQtyById, setUnitOrderQtyById] = useState<Partial<Record<MilitaryUnitId, number>>>({});
  const [armsSellerId, setArmsSellerId] = useState<string>(foreignCountries[0]?.id || '');
  const [armsBuyQtyByUnit, setArmsBuyQtyByUnit] = useState<Partial<Record<MilitaryUnitId, number>>>({});

  const selectedProvince = targetProvinces.find((p) => p.id === selectedProvId) || targetProvinces[0] || null;
  const playerPower = getPlayerMilitaryPower(gameState);
  const factoryCaps = getFactoryCapacityStats(gameState);

  const isLandInvasionRoute = Boolean(
    player &&
      targetCountry &&
      isLandRouteBetween(player, targetCountry, selectedProvince?.lon, selectedProvince?.lat),
  );
  const allowedInvasionTransports = getAllowedTransportsForRoute(isLandInvasionRoute);

  useEffect(() => {
    if (!allowedInvasionTransports.includes(invasionTransport)) {
      setInvasionTransport(getBestUnlockedTransport(gameState, isLandInvasionRoute));
    }
  }, [allowedInvasionTransports, gameState, invasionTransport, isLandInvasionRoute]);

  const previewDistKm = useMemo(() => {
    if (!player || !selectedProvince) return 600;
    const playerCap = getCountryCapitalCoords(player);
    return haversineDistanceKm(playerCap.lon, playerCap.lat, selectedProvince.lon, selectedProvince.lat);
  }, [player, selectedProvince]);
  const previewTravelSeconds = computeTransportTravelSeconds(
    previewDistKm,
    invasionTransport,
    gameState.research,
    isLandInvasionRoute,
  );
  const previewAttackPower = useMemo(
    () => computeExpeditionAttackPower(gameState, sendUnits),
    [gameState, sendUnits],
  );

  const previewDefenderGarrison = useMemo(() => {
    if (!targetCountry || !selectedProvince) return 0;
    return computeProvinceGarrisonPower(
      targetCountry,
      gameState.date.year,
      selectedProvince.isCapitalProvince,
      targetProvinces.length,
    );
  }, [targetCountry, selectedProvince, gameState.date.year, targetProvinces.length]);

  const occupiedIds = new Set((gameState.occupiedProvinces || []).map((o) => o.provinceId));
  const activeConflicts = (gameState.conflicts || []).filter((c) => !c.resolved);
  const resolvedConflicts = (gameState.conflicts || []).filter((c) => c.resolved);
  const embassyTarget = gameState.countries[embassyTargetId] || foreignCountries[0] || null;
  const aidIsLand = Boolean(player && embassyTarget && isLandRouteBetween(player, embassyTarget));
  const bestAidTransport = getBestUnlockedTransport(gameState, aidIsLand);
  const aidDistKm = (() => {
    if (!player || !embassyTarget) return 500;
    const pCap = getCountryCapitalCoords(player);
    const eCap = getCountryCapitalCoords(embassyTarget);
    return haversineDistanceKm(pCap.lon, pCap.lat, eCap.lon, eCap.lat);
  })();
  const aidTravelSeconds = computeTransportTravelSeconds(aidDistKm, bestAidTransport, gameState.research, aidIsLand);

  const headerInfo = MODAL_HEADERS[buildingId];

  return (
    <div
      role="dialog"
      aria-label={headerInfo.title}
      data-testid={`building-modal-${buildingId}`}
      className="fixed inset-0 z-40 flex items-center justify-center p-2 sm:p-4 bg-slate-950/60"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-[min(860px,96vw)] max-h-[88vh] flex flex-col rounded-2xl bg-[#0D1D34] text-slate-100 border-2 border-[#C8A252] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#091526] border-b border-[#C8A252]/45">
          <div className="flex items-center gap-2.5">
            {headerInfo.icon}
            <h2 className="text-sm sm:text-base font-bold text-[#FDE68A]">{headerInfo.title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng khu chức năng"
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 text-sm">
          {/* 1. ĐẠI HỘI ĐƯỜNG: IDEOLOGY */}
          {buildingId === 'ideology' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-[#142947] border border-[#C8A252]/40 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs text-slate-300">Chủ nghĩa đang theo đuổi</div>
                  <div className="text-base font-extrabold text-[#FDE68A]">
                    {IDEOLOGY_DEFS[gameState.playerIdeology].nameVi}
                  </div>
                  <div className="text-[11px] text-sky-300 mt-0.5">
                    Học thuyết: {gameState.playerDoctrine}
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-[#0D1D34] border border-[#C8A252]/50 text-xs font-semibold text-emerald-300">
                  +{IDEOLOGY_DEFS[gameState.playerIdeology].militaryBonusPct}% Sức mạnh quân sự
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {IDEOLOGY_LIST.map((ideo) => {
                  const selected = gameState.playerIdeology === ideo.id;
                  return (
                    <button
                      key={ideo.id}
                      type="button"
                      data-testid={`select-ideology-${ideo.id}`}
                      onClick={() => onSelectIdeology(ideo.id)}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        selected
                          ? 'bg-[#193863] border-[#FDE047] shadow-md'
                          : 'bg-[#132642] border-white/10 hover:border-[#C8A252]/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-[#FDE68A]">{ideo.nameVi}</span>
                        {selected && (
                          <span className="px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-bold">
                            Đang chọn
                          </span>
                        )}
                      </div>
                      <div className="text-[10.5px] text-sky-300 font-semibold mt-0.5">{ideo.tagline}</div>
                      <p className="text-[11px] text-slate-300 mt-1 leading-snug">{ideo.description}</p>
                      <div className="mt-2 flex flex-wrap gap-1.5 text-[10px] font-bold">
                        <span className="px-1.5 py-0.5 rounded bg-[#0D1D34] text-emerald-300">
                          +{ideo.gdpBonus}% GDP
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-[#0D1D34] text-rose-300">
                          +{ideo.approvalBonus}% Hài lòng
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-[#0D1D34] text-amber-300">
                          +{ideo.militaryBonusPct}% Quân sự
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="p-3 rounded-xl bg-[#142947] border border-white/10 space-y-2">
                <div className="text-xs font-bold text-[#E7C66D]">Đường lối tác chiến chiến lược</div>
                <div className="flex flex-wrap gap-1.5">
                  {STRATEGIC_DOCTRINES.map((doc) => (
                    <button
                      key={doc}
                      type="button"
                      onClick={() => onSelectIdeology(gameState.playerIdeology, doc)}
                      className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                        gameState.playerDoctrine === doc
                          ? 'bg-[#C8A252] text-[#0D1D34] border-[#FEF08A]'
                          : 'bg-[#0D1D34] text-slate-200 border-white/15 hover:bg-[#19355C]'
                      }`}
                    >
                      {doc}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 2. KHU QUÂN ĐỘI: UNITS & TRANSPORTS */}
          {buildingId === 'military' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[#142947] border border-[#C8A252]/40 text-xs">
                <div>
                  Ngân khố: <strong className="text-[#FDE68A] tabular-nums">{formatUsd(gameState.treasury)}</strong>
                </div>
                <div title={formatMilitaryPowerFull(playerPower.totalPower)}>
                  Tổng quân lực:{' '}
                  <strong className="text-[#FDE68A] tabular-nums">
                    ★ {formatMilitaryPower(playerPower.totalPower)}
                  </strong>{' '}
                  <span className="text-emerald-300 tabular-nums">
                    ({formatMilitaryPower(playerPower.attack)} Công / {formatMilitaryPower(playerPower.defense)} Thủ)
                  </span>
                </div>
                <div>
                  Năm hiện tại: <strong className="text-sky-300 tabular-nums">{gameState.date.year}</strong>
                </div>
              </div>

              {/* Factory Capacity & Active Multi-year Production Queue */}
              <div className="p-3 rounded-xl bg-[#10243E] border border-[#C8A252]/35 space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-[#E7C66D]">Sức chứa Xưởng & Sân bay</span>
                  <div className="flex flex-wrap gap-2 text-[11px] tabular-nums">
                    <span className="px-2 py-0.5 rounded bg-[#142947] border border-white/10 text-sky-200">
                      Xưởng tàu ({factoryCaps.shipyards}): {factoryCaps.usedShips}/{factoryCaps.maxShips}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#142947] border border-white/10 text-emerald-200">
                      Xưởng MB ({factoryCaps.aircraftFactories}): {factoryCaps.usedAircraft}/{factoryCaps.maxAircraft}
                    </span>
                    <span className={`px-2 py-0.5 rounded border ${factoryCaps.hasAirport ? 'bg-emerald-950/60 border-emerald-400/50 text-emerald-200' : 'bg-amber-950/60 border-amber-400/50 text-amber-200'}`}>
                      Sân bay: {factoryCaps.airports} {factoryCaps.hasAirport ? '(Sẵn sàng)' : '(Chưa có)'}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#142947] border border-white/10 text-rose-200">
                      Xưởng TL ({factoryCaps.missileFactories}): {factoryCaps.usedMissiles}/{factoryCaps.maxMissiles}
                    </span>
                  </div>
                </div>
                {(gameState.trainingQueue || []).length > 0 && (
                  <div className="space-y-1 pt-1 border-t border-white/10" data-testid="modal-training-queue">
                    <div className="text-[11px] font-bold text-emerald-300">
                      Đang huấn luyện Bộ binh ({TROOP_TRAINING_DAYS} ngày = 5 tháng):
                    </div>
                    {(gameState.trainingQueue || []).map((job) => (
                      <div key={job.id} className="flex items-center justify-between text-[11px] text-slate-200 tabular-nums">
                        <span>+{job.quantity.toLocaleString('vi-VN')} {job.nameVi}</span>
                        <span className="text-emerald-300 font-bold">
                          Còn {job.remainingDays}/{job.totalDays} ngày
                        </span>
                      </div>
                    ))}
                  </div>
                )}
                {(gameState.productionQueue || []).length > 0 && (
                  <div className="space-y-1 pt-1 border-t border-white/10" data-testid="modal-production-queue">
                    <div className="text-[11px] font-bold text-sky-300">
                      Đang sản xuất ({gameState.productionQueue.length}):
                    </div>
                    {gameState.productionQueue.map((job) => (
                      <div key={job.id} className="flex items-center justify-between text-[11px] text-slate-200 tabular-nums">
                        <span>
                          +{job.quantity} {job.nameVi}
                          {job.unitDays
                            ? ` (${job.unitDays}n/đv · đã xong ${job.deliveredQuantity || 0}/${job.quantity})`
                            : ''}
                        </span>
                        <span className="text-sky-300 font-bold">Còn {job.remainingDays}/{job.totalDays} ngày</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Transport Fleet Section (Tech-gated vehicles hidden until Level 1 research) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-[#E7C66D]">
                    Phương tiện vận tải & Hậu cần (Tàu & Máy bay 2 năm · Giảm 2 tháng/cấp)
                  </h3>
                  <button
                    type="button"
                    onClick={onOpenResearch}
                    className="text-[11px] font-semibold text-sky-300 hover:underline cursor-pointer"
                  >
                    Mở Nghiên cứu công nghệ →
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {(['apc', 'wooden_ship', 'ship', 'plane'] as TransportType[])
                    .filter((tt) => tt === 'wooden_ship' || isTransportUnlocked(gameState, tt).unlocked)
                    .map((tt) => {
                      const def = TRANSPORT_DEFS[tt];
                      const check = isTransportUnlocked(gameState, tt);
                      const count = gameState.fleet[tt] || 0;
                      const prodInfo =
                        tt === 'ship' || tt === 'plane'
                          ? isProductionItemUnlocked(gameState, tt)
                          : null;
                      const capReason =
                        tt === 'ship' && factoryCaps.usedShips + 1 > factoryCaps.maxShips
                          ? `Cần xây Xưởng đóng tàu (${factoryCaps.usedShips}/${factoryCaps.maxShips} tàu)`
                          : tt === 'plane' && !factoryCaps.hasAirport
                            ? 'Cần xây Sân bay (1 năm) mới được đưa máy bay ra thị trường'
                            : tt === 'plane' && factoryCaps.usedAircraft + 1 > factoryCaps.maxAircraft
                              ? `Cần thêm Xưởng máy bay (${factoryCaps.usedAircraft}/${factoryCaps.maxAircraft} MB)`
                              : null;
                      const costStr = Object.entries(def.resourceCost)
                        .map(([k, v]) => `${v} ${RESOURCE_DEFS[k as ResourceType].nameVi}`)
                        .join(', ');
                      const prodDef =
                        tt === 'ship' || tt === 'plane' ? PRODUCTION_ITEM_DEFS[tt] : null;
                      return (
                        <div
                          key={tt}
                          data-testid={`transport-card-${tt}`}
                          className={`rounded-xl border p-2.5 flex flex-col justify-between gap-2 ${
                            check.unlocked && !capReason
                              ? 'bg-[#132946] border-[#C8A252]/55'
                              : 'bg-[#0B1729] border-white/10 opacity-90'
                          }`}
                        >
                          <div className="flex gap-2.5">
                            <div className="w-20 h-14 rounded-lg border border-[#C8A252]/60 overflow-hidden shrink-0 bg-[#091525]">
                              <TechAndUnitIcon iconKey={tt} alt={def.nameVi} className="w-full h-full object-cover" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-[#FDE68A] truncate">{def.nameVi}</div>
                              <div className="text-[10.5px] text-emerald-300 font-semibold tabular-nums">
                                Hiện có: {count} chiếc · {def.speedKmh} km/h
                                {prodInfo ? ` · SX ${Math.round(prodInfo.durationDays / 30)} tháng (Cấp ${prodInfo.techLevel})` : ''}
                              </div>
                              <div className="text-[10px] text-slate-300 leading-snug mt-0.5 line-clamp-2">
                                {prodDef ? prodDef.description : def.description}
                              </div>
                            </div>
                          </div>

                          {capReason ? (
                            <div className="px-2 py-1 rounded bg-amber-950/60 border border-amber-500/40 text-[10px] text-amber-300 flex items-center gap-1">
                              <Lock className="w-3 h-3 shrink-0" />
                              <span>{capReason}</span>
                            </div>
                          ) : (
                            <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/10">
                              <span className="text-[10px] text-slate-300">
                                ${prodDef ? prodDef.costUsd : def.costUsd} + {costStr}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  prodDef && onStartProduction
                                    ? onStartProduction(tt as ProductionItemId, 1)
                                    : onBuildTransport(tt, 1)
                                }
                                className="px-2.5 py-1 rounded bg-[#C8A252] hover:bg-[#DFB964] text-[#0D1D34] text-[11px] font-bold cursor-pointer shrink-0"
                              >
                                {prodDef ? 'Sản xuất +1' : 'Đóng +1'}
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                </div>
              </div>

              {/* Combat Units Grid (Tech-gated advanced units hidden until Level 1 research) */}
              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wide text-[#E7C66D]">
                  Binh chủng tác chiến (Bộ binh 5 tháng · Xe tăng/Pháo 10 ngày · Tiêm kích 20 ngày)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {MILITARY_UNIT_ORDER.filter(
                    (uid) =>
                      uid === 'infantry' ||
                      uid === 'artillery' ||
                      isMilitaryUnitUnlocked(gameState, uid).unlocked,
                  ).map((uid) => {
                    const def = MILITARY_UNIT_DEFS[uid];
                    const check = isMilitaryUnitUnlocked(gameState, uid);
                    const count = gameState.military[uid] || 0;
                    const batch = def.recruitBatch || 1;
                    const isInfantry = uid === 'infantry';
                    const prodDef = !isInfantry ? PRODUCTION_ITEM_DEFS[uid] : undefined;
                    const unitDays = !isInfantry ? ARMAMENT_UNIT_DAYS[uid] : undefined;
                    const prodInfo = !isInfantry
                      ? isProductionItemUnlocked(gameState, uid)
                      : null;
                    const orderQty = isInfantry
                      ? batch
                      : Math.max(1, Math.min(50, unitOrderQtyById[uid] || 1));
                    const unitUsd = prodDef ? prodDef.costUsd : def.costUsd;
                    const totalUsd = isInfantry
                      ? Math.max(1, Math.round(def.costUsd * batch))
                      : Math.max(1, Math.round(unitUsd * orderQty));
                    const unitResCost = prodDef ? prodDef.resourceCost : def.resourceCost;
                    const capReason =
                      uid === 'fighter_jet' && !factoryCaps.hasAirport
                        ? 'Cần xây Sân bay (1 năm) để đưa máy bay vào thị trường'
                        : uid === 'fighter_jet' && factoryCaps.usedAircraft + orderQty > factoryCaps.maxAircraft
                          ? `Cần thêm Xưởng máy bay (${factoryCaps.usedAircraft}/${factoryCaps.maxAircraft})`
                          : uid === 'missile' && factoryCaps.usedMissiles + 1 > factoryCaps.maxMissiles
                            ? `Cần xây Xưởng tên lửa (2 năm · ${factoryCaps.usedMissiles}/${factoryCaps.maxMissiles})`
                            : null;
                    const costStr = Object.entries(unitResCost)
                      .map(([k, v]) => {
                        const amt = v && v > 0 ? Math.max(1, Math.round(v * (isInfantry ? batch : orderQty))) : 0;
                        return `${amt.toLocaleString('vi-VN')} ${RESOURCE_DEFS[k as ResourceType].nameVi}`;
                      })
                      .join(', ');
                    const timingStr = isInfantry
                      ? `Huấn luyện ${TROOP_TRAINING_DAYS} ngày (5 tháng)`
                      : unitDays
                        ? `SX ${unitDays} ngày/chiếc (tổng ${unitDays * orderQty} ngày)`
                        : prodInfo
                          ? `SX ${Math.round(prodInfo.durationDays / 30)} tháng`
                          : '';
                    return (
                      <div
                        key={uid}
                        data-testid={`unit-card-${uid}`}
                        className={`rounded-xl border p-2.5 flex gap-3 ${
                          check.unlocked && !capReason
                            ? 'bg-[#142947] border-white/15'
                            : 'bg-[#0B1729] border-white/10 opacity-85'
                        }`}
                      >
                        <div className="relative w-24 h-16 rounded-lg border border-[#C8A252]/65 overflow-hidden shrink-0 bg-[#091525]">
                          <TechAndUnitIcon
                            iconKey={uid}
                            alt={def.nameVi}
                            className="w-full h-full object-cover"
                          />
                        </div>

                        <div className="flex-1 min-w-0 flex flex-col justify-between">
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-white truncate">{def.nameVi}</span>
                              <span className="text-xs font-extrabold text-[#FDE68A] tabular-nums">
                                x{count.toLocaleString('vi-VN')}
                              </span>
                            </div>
                            <div className="text-[10px] text-slate-300 mt-0.5 line-clamp-1">{def.role}</div>
                            <div className="text-[10px] text-sky-300 font-semibold mt-0.5 tabular-nums">
                              Công {formatMilitaryPower(def.attack)} · Thủ {formatMilitaryPower(def.defense)}
                              {timingStr ? ` · ${timingStr}` : ''}
                            </div>
                          </div>

                          {capReason ? (
                            <div className="mt-1 text-[10px] text-amber-300 font-semibold flex items-center gap-1">
                              <Lock className="w-3 h-3 shrink-0" />
                              <span className="truncate">{capReason}</span>
                            </div>
                          ) : (
                            <div className="mt-1.5 flex items-center justify-between gap-2">
                              <span className="text-[10px] text-slate-400 truncate">
                                ${totalUsd} + {costStr}
                              </span>
                              <div className="flex items-center gap-1 shrink-0">
                                {isInfantry ? (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => onRecruitUnit(uid, batch)}
                                      className="px-2 py-0.5 rounded bg-[#C8A252] hover:bg-[#DFB964] text-[#0D1D34] text-[10.5px] font-bold cursor-pointer"
                                    >
                                      +10K (5T)
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => onRecruitUnit(uid, batch * 5)}
                                      className="px-2 py-0.5 rounded bg-[#1B3B68] hover:bg-[#244E87] border border-[#C8A252]/60 text-[#FDE68A] text-[10.5px] font-bold cursor-pointer"
                                    >
                                      +50K (5T)
                                    </button>
                                  </>
                                ) : unitDays ? (
                                  <>
                                    <input
                                      type="number"
                                      min={1}
                                      max={50}
                                      value={orderQty}
                                      aria-label={`Số lượng ${def.nameVi}`}
                                      onChange={(e) =>
                                        setUnitOrderQtyById((prev) => ({
                                          ...prev,
                                          [uid]: Math.max(1, Math.min(50, Number(e.target.value) || 1)),
                                        }))
                                      }
                                      className="w-12 px-1 py-0.5 rounded bg-[#0D1D34] border border-white/20 text-[10.5px] text-white text-center tabular-nums"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => onRecruitUnit(uid, orderQty)}
                                      className="px-2 py-0.5 rounded bg-[#C8A252] hover:bg-[#DFB964] text-[#0D1D34] text-[10.5px] font-bold cursor-pointer"
                                    >
                                      SX +{orderQty}
                                    </button>
                                  </>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => onRecruitUnit(uid, 1)}
                                    className="px-2 py-0.5 rounded bg-[#C8A252] hover:bg-[#DFB964] text-[#0D1D34] text-[10.5px] font-bold cursor-pointer"
                                  >
                                    Sản xuất +1
                                  </button>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Foreign Arms Market */}
              {onBuyArms && (() => {
                const seller = gameState.countries[armsSellerId] || foreignCountries[0];
                const tradeInfo = seller ? getCountryArmsOffers(gameState, seller.id) : null;
                return (
                  <div
                    data-testid="modal-foreign-arms-market"
                    className="p-3 rounded-xl bg-[#10243E] border border-sky-400/40 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-sky-300">
                        Mua vũ khí từ nước ngoài (Giao vận đường biển/bộ về Thủ đô)
                      </span>
                      <select
                        value={seller?.id || ''}
                        onChange={(e) => setArmsSellerId(e.target.value)}
                        className="px-2.5 py-1 rounded bg-[#0D1D34] border border-white/20 text-xs text-white"
                      >
                        {foreignCountries.slice(0, 40).map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.nameVi} (QH {c.relation}/100)
                          </option>
                        ))}
                      </select>
                    </div>
                    {tradeInfo && !tradeInfo.canTrade ? (
                      <div className="text-[11px] text-rose-300">{tradeInfo.reason}</div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {(tradeInfo?.offers || []).map((offer) => {
                          const qty = Math.max(
                            1,
                            Math.min(offer.stock, armsBuyQtyByUnit[offer.unitId] || 1),
                          );
                          return (
                            <div
                              key={offer.unitId}
                              className="p-2 rounded-lg bg-[#0D1D34] border border-white/10 flex items-center justify-between gap-2 text-xs"
                            >
                              <div className="min-w-0">
                                <div className="font-bold text-white truncate">{offer.nameVi}</div>
                                <div className="text-[10px] text-slate-300 tabular-nums">
                                  Giá: <strong className="text-[#FDE68A]">${offer.unitPriceUsd}</strong>/đv · Kho bán: {offer.stock}
                                </div>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <input
                                  type="number"
                                  min={1}
                                  max={offer.stock}
                                  value={qty}
                                  onChange={(e) =>
                                    setArmsBuyQtyByUnit((prev) => ({
                                      ...prev,
                                      [offer.unitId]: Math.max(
                                        1,
                                        Math.min(offer.stock, Number(e.target.value) || 1),
                                      ),
                                    }))
                                  }
                                  className="w-12 px-1 py-0.5 rounded bg-[#142947] border border-white/20 text-[11px] text-white text-center tabular-nums"
                                />
                                <button
                                  type="button"
                                  disabled={!seller || gameState.treasury < offer.unitPriceUsd * qty}
                                  onClick={() => seller && onBuyArms(seller.id, offer.unitId, qty)}
                                  className={`px-2 py-1 rounded text-[10.5px] font-bold ${
                                    seller && gameState.treasury >= offer.unitPriceUsd * qty
                                      ? 'bg-sky-600 hover:bg-sky-500 text-white cursor-pointer'
                                      : 'bg-slate-700 text-slate-400 cursor-not-allowed'
                                  }`}
                                >
                                  Mua (${offer.unitPriceUsd * qty})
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

          {/* 3. KHU CHIẾN LƯỢC: PROVINCE INVASION, EXPEDITIONS & WORLD CONFLICTS */}
          {buildingId === 'strategy' && (
            <div className="space-y-4">
              {/* Province-by-province Invasion Planner */}
              <div className="p-3.5 rounded-xl bg-[#142947] border border-[#C8A252]/45 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="text-xs font-bold text-[#FDE68A] flex items-center gap-1.5">
                    <Swords className="w-4 h-4" />
                    <span>Chiến dịch Xâm chiếm theo từng tỉnh thành</span>
                  </div>
                  <span className="text-[11px] text-slate-300">
                    Địch bố trí quân phòng thủ tại từng tỉnh để chặn đánh
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[10.5px] text-slate-300 mb-1">1. Chọn quốc gia mục tiêu</label>
                    <select
                      value={targetCountry?.id || ''}
                      onChange={(e) => setTargetCountryId(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#0D1D34] border border-[#C8A252]/45 text-xs text-white"
                    >
                      {foreignCountries.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.nameVi} (QH: {c.relation}/100 · Quân lực {formatMilitaryPower(c.militaryPower)})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10.5px] text-slate-300 mb-1">
                      2. Chọn tỉnh thành mục tiêu ({targetProvinces.length} tỉnh)
                    </label>
                    <select
                      value={selectedProvId}
                      onChange={(e) => setSelectedProvId(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#0D1D34] border border-[#C8A252]/45 text-xs text-white"
                    >
                      {targetProvinces.map((p) => {
                        const owned = occupiedIds.has(p.id);
                        return (
                          <option key={p.id} value={p.id} disabled={owned}>
                            {p.isCapitalProvince ? '★ ' : ''}
                            {p.name} {owned ? '(Đã chiếm)' : ''}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                </div>

                {/* Transport Selection */}
                <div>
                  <div className="text-[10.5px] text-slate-300 mb-1.5">
                    3. Chọn phương tiện vận chuyển quân ({isLandInvasionRoute ? 'Đường bộ · theo giây' : 'Đường biển/không · theo giây'} · {previewDistKm.toLocaleString('en-US')} km)
                  </div>
                  <div
                    className={`grid gap-2 ${
                      allowedInvasionTransports.length === 1
                        ? 'grid-cols-1'
                        : allowedInvasionTransports.length === 2
                          ? 'grid-cols-2'
                          : 'grid-cols-3'
                    }`}
                  >
                    {allowedInvasionTransports.map((tt) => {
                      const def = TRANSPORT_DEFS[tt];
                      const check = isTransportUnlocked(gameState, tt);
                      const count = gameState.fleet[tt] || 0;
                      const seconds = computeTransportTravelSeconds(
                        previewDistKm,
                        tt,
                        gameState.research,
                        isLandInvasionRoute,
                      );
                      const usable = tt === 'foot' ? true : check.unlocked && count > 0;
                      return (
                        <button
                          key={tt}
                          type="button"
                          disabled={!usable}
                          onClick={() => setInvasionTransport(tt)}
                          className={`p-2 rounded-lg border text-left flex items-center gap-2 ${
                            invasionTransport === tt && usable
                              ? 'bg-[#1D4073] border-[#FDE047]'
                              : usable
                                ? 'bg-[#0D1D34] border-white/15 hover:bg-[#173157] cursor-pointer'
                                : 'bg-[#091322] border-white/10 opacity-50 cursor-not-allowed'
                          }`}
                        >
                          <div className="w-10 h-8 rounded overflow-hidden shrink-0 border border-[#C8A252]/50">
                            <TechAndUnitIcon iconKey={tt} className="w-full h-full object-cover" />
                          </div>
                          <div className="min-w-0 leading-tight">
                            <div className="text-[11px] font-bold text-white truncate">{def.nameVi}</div>
                            <div className="text-[10px] text-emerald-300 tabular-nums">
                              {usable
                                ? `${seconds} giây (${def.speedKmh} km/h)${tt === 'foot' ? '' : ` · (${count})`}`
                                : check.reason || 'Chưa có phương tiện'}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Troops Allocation */}
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5 flex-wrap">
                    <span className="text-[10.5px] text-slate-300">
                      4. Điều động lực lượng tham chiến (chia quân mang đi đánh tỉnh)
                    </span>
                    <div className="flex items-center gap-1">
                      {(
                        [
                          [0.25, '25%'],
                          [0.5, '50%'],
                          [1, '100%'],
                        ] as const
                      ).map(([ratio, label]) => (
                        <button
                          key={label}
                          type="button"
                          onClick={() => {
                            const next: Partial<MilitaryInventory> = {};
                            for (const uid of MILITARY_UNIT_ORDER) {
                              const avail = gameState.military[uid] || 0;
                              if (avail > 0) {
                                next[uid] = Math.max(0, Math.floor(avail * ratio));
                              }
                            }
                            setSendUnits(next);
                          }}
                          className="px-2 py-0.5 rounded bg-[#0D1D34] hover:bg-[#19355C] border border-[#C8A252]/45 text-[10px] font-bold text-[#FDE68A] cursor-pointer"
                        >
                          {label} quân
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {MILITARY_UNIT_ORDER.filter((uid) => (gameState.military[uid] || 0) > 0).map((uid) => {
                      const avail = gameState.military[uid] || 0;
                      const val = Math.min(avail, sendUnits[uid] || 0);
                      return (
                        <div key={uid} className="p-2 rounded-lg bg-[#0D1D34] border border-white/10 space-y-1">
                          <div className="text-[10.5px] font-bold text-[#FDE68A] truncate">
                            {MILITARY_UNIT_DEFS[uid].nameVi}
                          </div>
                          <div className="flex items-center justify-between gap-1 text-[10px] text-slate-400">
                            <span>Có: {avail.toLocaleString('vi-VN')}</span>
                            <input
                              type="number"
                              min={0}
                              max={avail}
                              value={val}
                              onChange={(e) =>
                                setSendUnits((prev) => ({
                                  ...prev,
                                  [uid]: Math.max(0, Math.min(avail, Number(e.target.value) || 0)),
                                }))
                              }
                              className="w-20 px-1.5 py-0.5 rounded bg-[#142947] border border-white/20 text-white text-right tabular-nums"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
                  <div className="text-xs space-x-3 tabular-nums">
                    <span
                      title={formatMilitaryPowerFull(previewAttackPower)}
                      className={`font-bold ${
                        previewAttackPower > previewDefenderGarrison ? 'text-emerald-300' : 'text-amber-300'
                      }`}
                    >
                      Sức tấn công: {formatMilitaryPower(previewAttackPower)}
                    </span>
                    <span
                      title={formatMilitaryPowerFull(previewDefenderGarrison)}
                      className="text-rose-300 font-bold"
                    >
                      Quân phòng thủ tỉnh: ~{formatMilitaryPower(previewDefenderGarrison)}
                    </span>
                    <span className="text-sky-300 font-semibold">
                      Thời gian hành quân: {previewTravelSeconds} giây
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={!targetCountry || !selectedProvince || occupiedIds.has(selectedProvince.id)}
                    onClick={() => {
                      if (targetCountry && selectedProvince) {
                        onLaunchInvasion(
                          targetCountry.id,
                          selectedProvince,
                          invasionTransport,
                          sendUnits,
                          targetProvinces.length,
                        );
                      }
                    }}
                    className="px-4 py-2 rounded-lg bg-gradient-to-b from-[#DC2626] to-[#991B1B] hover:from-[#EF4444] hover:to-[#B91C1C] border border-red-300/60 text-white text-xs font-extrabold cursor-pointer shadow-md"
                  >
                    Xuất quân tiến đánh tỉnh
                  </button>
                </div>
              </div>

              {/* Active Expeditions */}
              {(gameState.expeditions || []).length > 0 && (
                <div className="p-3 rounded-xl bg-[#142947] border border-white/10 space-y-2">
                  <div className="text-xs font-bold text-[#E7C66D] flex items-center gap-1.5">
                    <Compass className="w-4 h-4" />
                    <span>Chiến dịch đang di chuyển & Kết quả gần đây</span>
                  </div>
                  <div className="space-y-1.5 max-h-44 overflow-y-auto">
                    {gameState.expeditions.map((exp) => {
                      const att = gameState.countries[exp.attackerCountryId];
                      const def = gameState.countries[exp.defenderCountryId];
                      const isInbound = exp.defenderCountryId === gameState.playerCountryId;
                      return (
                        <div
                          key={exp.id}
                          className={`p-2 rounded-lg border text-xs flex items-center justify-between gap-2 ${
                            isInbound
                              ? 'bg-red-950/55 border-red-400/50'
                              : 'bg-[#0D1D34] border-white/10'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="font-bold text-white truncate">
                              {att?.nameVi} → {exp.targetProvinceName} ({def?.nameVi})
                            </div>
                            <div className="text-[10.5px] text-slate-300 tabular-nums">
                              {TRANSPORT_DEFS[exp.transportType].nameVi} · {exp.distanceKm} km · Công {formatMilitaryPower(exp.attackPower)}
                              {exp.status !== 'in_transit' && exp.powerLost !== undefined && (
                                <span className="text-rose-300">
                                  {' '}· {exp.casualtyTier === 'low' ? 'Mất ít' : exp.casualtyTier === 'high' ? 'Mất nhiều' : 'Mất vừa'} (-{formatMilitaryPower(exp.powerLost)})
                                </span>
                              )}
                            </div>
                          </div>
                          <span
                            className={`shrink-0 px-2 py-0.5 rounded text-[10.5px] font-bold tabular-nums ${
                              exp.status === 'in_transit'
                                ? 'bg-amber-600/30 text-amber-200 border border-amber-400/40'
                                : exp.status === 'won'
                                  ? 'bg-emerald-700/60 text-emerald-200'
                                  : 'bg-slate-700 text-slate-300'
                            }`}
                          >
                            {exp.status === 'in_transit'
                              ? `Còn ${Math.ceil(exp.remainingSeconds)}/${exp.totalTravelSeconds} giây`
                              : exp.status === 'won'
                                ? 'Thắng lợi'
                                : 'Bị đẩy lùi'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* World Conflicts System (~30% spawn, org conflict gated by membership) */}
              <div className="p-3.5 rounded-xl bg-[#142947] border border-white/10 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-bold text-[#E7C66D] flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-amber-400" />
                    <span>Xung đột Quốc tế ({activeConflicts.length} đang diễn ra)</span>
                  </div>
                  <span className="text-[10px] text-slate-400">
                    Khác chủ nghĩa · Tư tưởng · Biên giới · Tổ chức
                  </span>
                </div>

                {activeConflicts.length === 0 ? (
                  <div className="p-4 text-center rounded-lg bg-[#0D1D34] text-xs text-slate-300">
                    Hiện chưa có điểm nóng xung đột mới. Xung đột xuất hiện ngẫu nhiên (~30%) khi có bất đồng tư tưởng, biên giới hoặc tổ chức quốc tế.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {activeConflicts.map((cf) => {
                      const a = gameState.countries[cf.countryAId];
                      const b = gameState.countries[cf.countryBId];
                      const involvesPlayer =
                        cf.countryAId === gameState.playerCountryId ||
                        cf.countryBId === gameState.playerCountryId;
                      return (
                        <div
                          key={cf.id}
                          data-testid={`conflict-card-${cf.id}`}
                          className={`p-3 rounded-xl border space-y-2 ${
                            involvesPlayer
                              ? 'bg-[#1A2D4D] border-amber-400/60'
                              : 'bg-[#0D1D34] border-white/10'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              {a && <CountryFlag iso2={a.iso2} className="w-5 h-3.5 rounded-[1px]" />}
                              <span className="text-xs font-bold text-[#FDE68A] truncate">{cf.title}</span>
                              {b && <CountryFlag iso2={b.iso2} className="w-5 h-3.5 rounded-[1px]" />}
                            </div>
                            <span
                              className={`shrink-0 px-1.5 py-0.5 rounded text-[9.5px] font-bold uppercase ${
                                cf.severity === 'high'
                                  ? 'bg-red-700 text-white'
                                  : cf.severity === 'medium'
                                    ? 'bg-amber-600 text-white'
                                    : 'bg-slate-600 text-white'
                              }`}
                            >
                              {cf.severity === 'high' ? 'Căng thẳng cao' : cf.severity === 'medium' ? 'Trung bình' : 'Nhẹ'}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-300">{cf.description}</p>
                          <div className="flex items-center justify-between gap-2 pt-1">
                            <span className="text-[10px] text-slate-400">{cf.createdDateStr}</span>
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => onResolveConflict(cf.id, 'agreement')}
                                className="px-2.5 py-1 rounded bg-emerald-700 hover:bg-emerald-600 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                              >
                                <Handshake className="w-3 h-3" />
                                <span>Thỏa thuận</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onResolveConflict(cf.id, 'war')}
                                className="px-2.5 py-1 rounded bg-red-700 hover:bg-red-600 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                              >
                                <Swords className="w-3 h-3" />
                                <span>Chiến tranh</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {resolvedConflicts.length > 0 && (
                  <div className="text-[10.5px] text-slate-400 pt-1">
                    Đã giải quyết gần đây:{' '}
                    {resolvedConflicts
                      .slice(0, 3)
                      .map((r) => `${r.title} (${r.resolution === 'agreement' ? 'Thỏa thuận' : 'Chiến tranh'})`)
                      .join(' · ')}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 4. KINH TẾ QUÂN SỰ */}
          {buildingId === 'mil_economy' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-[#142947] border border-[#C8A252]/40 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="mil-budget-slider" className="text-xs font-bold text-[#FDE68A]">
                    Ngân sách Quốc phòng & Trang bị
                  </label>
                  <span className="text-sm font-extrabold text-white tabular-nums">
                    {gameState.militaryBudgetPct}%
                  </span>
                </div>
                <input
                  id="mil-budget-slider"
                  type="range"
                  min={5}
                  max={35}
                  step={1}
                  value={gameState.militaryBudgetPct}
                  onChange={(e) => onSetMilitaryBudget(Number(e.target.value))}
                  className="w-full accent-[#C8A252] cursor-pointer"
                />
                <div className="text-[11px] text-slate-300">
                  Ngân sách cao giúp tăng trực tiếp chỉ số Công & Thủ của toàn quân đội (mức mặc định 12% không tốn phụ phí thêm).
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-center">
                <div className="p-3 rounded-xl bg-[#142947] border border-white/10">
                  <div className="text-[10.5px] text-slate-400">Ngân khố hiện tại</div>
                  <div className="text-base font-extrabold text-[#FDE68A] tabular-nums mt-0.5">
                    {formatUsd(gameState.treasury)}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#142947] border border-white/10">
                  <div className="text-[10.5px] text-slate-400">Thu nhập ròng / ngày</div>
                  <div className="text-base font-extrabold text-emerald-300 tabular-nums mt-0.5">
                    {formatDailyUsd(getDailyNetIncomeUsd(gameState))}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#142947] border border-white/10">
                  <div className="text-[10.5px] text-slate-400">Máy xử lí dầu</div>
                  <div className="text-base font-extrabold text-sky-300 tabular-nums mt-0.5">
                    Cấp {gameState.research.find((r) => r.id === 'oil-refinery')?.level || 0}/5
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 5. ĐẦU TƯ & ĐẠI SỨ QUÁN */}
          {buildingId === 'embassy' && (
            <div className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-[#E7C66D] mb-1">
                  Chọn quốc gia làm việc tại Đại sứ quán
                </label>
                <select
                  value={embassyTarget?.id || ''}
                  onChange={(e) => setEmbassyTargetId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#142947] border border-[#C8A252]/45 text-xs text-white"
                >
                  {foreignCountries.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nameVi} — Quan hệ {c.relation}/100 ({getRelationTierLabel(c.relation)})
                    </option>
                  ))}
                </select>
              </div>

              {embassyTarget && (
                <div className="p-3.5 rounded-xl bg-[#142947] border border-[#C8A252]/40 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <CountryFlag iso2={embassyTarget.iso2} className="w-9 h-6 rounded border border-white/25" />
                      <div>
                        <div className="text-sm font-bold text-[#FDE68A]">{embassyTarget.nameVi}</div>
                        <div className="text-[11px] text-slate-300">
                          Chủ nghĩa: {IDEOLOGY_DEFS[embassyTarget.ideology]?.nameVi} · Quan hệ:{' '}
                          <strong className="text-white">{embassyTarget.relation}/100</strong>
                        </div>
                      </div>
                    </div>
                    <div className="text-right text-[10.5px] text-sky-300">
                      <div>Vận tải viện trợ: {TRANSPORT_DEFS[bestAidTransport].nameVi}</div>
                      <div>Thời gian: {aidTravelSeconds} giây ({aidDistKm} km)</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      disabled={embassyTarget.goodwillSent}
                      onClick={() => onDiplomaticAction(embassyTarget.id, 'improve')}
                      className={`py-2 px-2 rounded-lg text-xs font-bold border ${
                        embassyTarget.goodwillSent
                          ? 'bg-slate-800 border-slate-600 text-slate-400 cursor-not-allowed'
                          : 'bg-[#1C3B66] hover:bg-[#244B82] border-white/15 text-emerald-300 cursor-pointer'
                      }`}
                    >
                      {embassyTarget.goodwillSent ? 'Đã thiện chí' : 'Thiện chí (+12)'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDiplomaticAction(embassyTarget.id, 'trade')}
                      className="py-2 px-2 rounded-lg bg-[#1C3B66] hover:bg-[#244B82] border border-white/15 text-xs font-bold text-sky-300 cursor-pointer"
                    >
                      {embassyTarget.hasTradePact ? 'Đã ký Thương mại' : 'Ký Thương mại'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDiplomaticAction(embassyTarget.id, 'alliance')}
                      className="py-2 px-2 rounded-lg bg-[#C8A252] hover:bg-[#DFB964] text-xs font-bold text-[#0D1D34] cursor-pointer"
                    >
                      {embassyTarget.hasAlliance ? 'Đã là Đồng minh' : 'Lập Đồng minh'}
                    </button>
                  </div>

                  <div className="p-2.5 rounded-lg bg-[#0D1D34] border border-white/10 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setAidKind('money')}
                      className={`px-2.5 py-1 rounded text-xs font-bold flex items-center gap-1 cursor-pointer ${
                        aidKind === 'money' ? 'bg-[#C8A252] text-[#0D1D34]' : 'bg-[#142947] text-slate-300'
                      }`}
                    >
                      <DollarSign className="w-3 h-3" /> Tiền
                    </button>
                    <button
                      type="button"
                      onClick={() => setAidKind('resource')}
                      className={`px-2.5 py-1 rounded text-xs font-bold flex items-center gap-1 cursor-pointer ${
                        aidKind === 'resource' ? 'bg-[#C8A252] text-[#0D1D34]' : 'bg-[#142947] text-slate-300'
                      }`}
                    >
                      <Package className="w-3 h-3" /> Tài nguyên
                    </button>
                    {aidKind === 'resource' && (
                      <select
                        value={aidResource}
                        onChange={(e) => setAidResource(e.target.value as ResourceType)}
                        className="px-2 py-1 rounded bg-[#142947] border border-white/15 text-xs text-white"
                      >
                        {RESOURCE_TYPES.map((rt) => (
                          <option key={rt} value={rt}>
                            {RESOURCE_DEFS[rt].nameVi} ({gameState.resourceInventory[rt]})
                          </option>
                        ))}
                      </select>
                    )}
                    <input
                      type="number"
                      min={1}
                      value={aidAmount}
                      onChange={(e) => setAidAmount(Math.max(1, Number(e.target.value) || 1))}
                      className="w-20 px-2 py-1 rounded bg-[#142947] border border-white/20 text-xs text-white tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() => onSendAid(embassyTarget.id, aidKind, aidAmount, aidResource)}
                      className="ml-auto px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white cursor-pointer flex items-center gap-1"
                    >
                      <Gift className="w-3.5 h-3.5" />
                      <span>Viện trợ</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 7. QUẢN LÍ ĐẤT CHIẾM ĐƯỢC */}
          {buildingId === 'occupied_land' && (
            <div className="space-y-3">
              <div className="p-3 rounded-xl bg-[#142947] border border-[#C8A252]/40 text-xs text-slate-200 flex flex-wrap items-center justify-between gap-2">
                <span>
                  Lòng dân xuống <strong className="text-rose-400">0%</strong> sẽ gây <strong className="text-rose-300">bạo loạn thương vong nặng</strong>. Đáp ứng lương thực, tài nguyên & tiền để đạt <strong className="text-emerald-300">100%</strong> (quy thuận vĩnh viễn).
                </span>
                <span className="font-bold text-[#FDE68A] tabular-nums">
                  Tổng: {(gameState.occupiedProvinces || []).length} tỉnh
                </span>
              </div>

              {(gameState.occupiedProvinces || []).length === 0 ? (
                <div className="p-6 text-center rounded-xl bg-[#142947] border border-white/10 text-xs text-slate-300">
                  Bạn chưa chiếm đóng tỉnh thành nào. Hãy mở <strong>Khu chiến lược (3)</strong> để tiến hành chiến dịch xâm chiếm từng tỉnh thành.
                </div>
              ) : (
                <div className="space-y-3">
                  {gameState.occupiedProvinces.map((op) => {
                    const orig = gameState.countries[op.originalCountryId];
                    const recipientId = cedeRecipientByProv[op.provinceId] || foreignCountries[0]?.id || '';
                    return (
                      <div
                        key={op.provinceId}
                        data-testid={`occupied-card-${op.provinceId}`}
                        className={`p-3.5 rounded-xl border space-y-2.5 ${
                          op.integrated
                            ? 'bg-emerald-950/35 border-emerald-500/45'
                            : op.loyalty <= 20
                              ? 'bg-red-950/45 border-red-400/55'
                              : 'bg-[#142947] border-white/15'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2 flex-wrap">
                          <div>
                            <div className="text-sm font-bold text-[#FDE68A] flex items-center gap-1.5">
                              <MapPin className="w-4 h-4" />
                              <span>{op.name}</span>
                              {op.integrated && (
                                <span className="px-2 py-0.5 rounded bg-emerald-700 text-white text-[10px] font-bold flex items-center gap-1">
                                  <CheckCircle2 className="w-3 h-3" /> Quy thuận 100%
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-300 mt-0.5">
                              Thuộc {orig?.nameVi ?? op.originalIso2} trước đây · Thu nhập: +${op.dailyIncomeUsd}/ngày · Chiếm ngày {op.capturedDateStr}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-xs font-extrabold tabular-nums text-white">
                              Lòng dân: {op.loyalty}%
                            </div>
                            {op.rebellionCount > 0 && (
                              <div className="text-[10px] text-rose-300 font-semibold">
                                Đã bạo loạn: {op.rebellionCount} lần
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Loyalty bar */}
                        <div className="h-2 rounded-full bg-[#091525] overflow-hidden border border-white/10">
                          <div
                            className={`h-full transition-all ${
                              op.loyalty >= 80
                                ? 'bg-emerald-500'
                                : op.loyalty >= 35
                                  ? 'bg-amber-400'
                                  : 'bg-red-500'
                            }`}
                            style={{ width: `${op.loyalty}%` }}
                          />
                        </div>

                        {!op.integrated && (
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => onSupplyOccupied(op.provinceId, 'food')}
                              className="px-2.5 py-1.5 rounded-lg bg-[#1A3860] hover:bg-[#234A7E] border border-white/15 text-[11px] font-bold text-amber-200 cursor-pointer"
                            >
                              Cấp Lương thực (-20 Lúa/Cây LT)
                            </button>
                            <button
                              type="button"
                              onClick={() => onSupplyOccupied(op.provinceId, 'resource')}
                              className="px-2.5 py-1.5 rounded-lg bg-[#1A3860] hover:bg-[#234A7E] border border-white/15 text-[11px] font-bold text-sky-200 cursor-pointer"
                            >
                              Cấp Tài nguyên (-20 Gỗ/Đá/Sắt)
                            </button>
                            <button
                              type="button"
                              onClick={() => onSupplyOccupied(op.provinceId, 'money')}
                              className="px-2.5 py-1.5 rounded-lg bg-[#C8A252] hover:bg-[#DFB964] text-[#0D1D34] text-[11px] font-bold cursor-pointer"
                            >
                              Trợ cấp Tiền (-$20)
                            </button>
                          </div>
                        )}

                        {/* Cede Land to Another Country (+50 relation) */}
                        <div className="pt-2 border-t border-white/10 flex flex-wrap items-center gap-2">
                          <span className="text-[11px] text-slate-300">Trao vùng đất cho nước khác:</span>
                          <select
                            value={recipientId}
                            onChange={(e) =>
                              setCedeRecipientByProv((prev) => ({
                                ...prev,
                                [op.provinceId]: e.target.value,
                              }))
                            }
                            className="flex-1 min-w-[160px] px-2 py-1 rounded bg-[#0D1D34] border border-white/20 text-xs text-white"
                          >
                            {foreignCountries.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.nameVi} (QH: {c.relation}/100)
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => onCedeOccupied(op.provinceId, recipientId)}
                            className="px-3 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-[11px] font-bold cursor-pointer"
                          >
                            Trao đất (+50 quan hệ)
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
