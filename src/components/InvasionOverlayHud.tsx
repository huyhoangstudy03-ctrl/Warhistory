import {
  Building2,
  Check,
  ChevronDown,
  ChevronUp,
  Lock,
  Minus,
  Plus,
  RotateCcw,
  Shield,
  Swords,
  X,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { getCountryCapitalCoords } from '../data/cities';
import {
  MILITARY_UNIT_DEFS,
  MILITARY_UNIT_ORDER,
  TRANSPORT_DEFS,
} from '../data/techAndMilitary';
import {
  computeExpeditionAttackPower,
  computeProvinceGarrisonPower,
  computeTransportTravelSeconds,
  formatMilitaryPower,
  getAllowedTransportsForRoute,
  getBestUnlockedTransport,
  haversineDistanceKm,
  isLandRouteBetween,
  isTransportUnlocked,
} from '../game/simulation';
import {
  GameState,
  MilitaryInventory,
  MilitaryUnitId,
  ProvinceInfo,
  TransportType,
} from '../types/game';
import { CountryFlag } from './CountryFlag';
import { MovementPin, ProvincePin } from './WorldGlobeCanvas';
import { TechAndUnitIcon } from './TechAndUnitIcons';

export interface BattalionSlot {
  id: number;
  label: string;
  transport: TransportType;
  units: Partial<MilitaryInventory>;
  enabledUnits: Partial<Record<MilitaryUnitId, boolean>>;
  configured: boolean;
}

interface InvasionOverlayHudProps {
  gameState: GameState;
  showCities: boolean;
  provincesByIso2: Record<string, ProvinceInfo[]>;
  selectedCountryId: string | null;
  selectedProvince: ProvinceInfo | null;
  provincePins: ProvincePin[];
  movementPins: MovementPin[];
  onClose: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetView: () => void;
  onToggleCities: () => void;
  onLaunchInvasion: (
    targetCountryId: string,
    province: ProvinceInfo,
    transportType: TransportType,
    unitsToSend: Partial<MilitaryInventory>,
  ) => void;
}

const DEFAULT_CORE_UNITS: MilitaryUnitId[] = ['tank', 'infantry', 'artillery'];

function createDefaultSlots(gameState: GameState): BattalionSlot[] {
  const defaultInf = Math.max(1, Math.round((gameState.military.infantry || 1) * 0.25));
  const defaultTank = Math.min(20, Math.round((gameState.military.tank || 0) * 0.25));
  const defaultArt = Math.max(0, Math.round((gameState.military.artillery || 0) * 0.25));
  return [1, 2, 3, 4].map((num) => ({
    id: num,
    label: `Tđ ${num}`,
    transport: 'foot',
    units: {
      infantry: defaultInf,
      tank: defaultTank,
      artillery: defaultArt,
    },
    enabledUnits: {
      tank: defaultTank > 0,
      infantry: true,
      artillery: defaultArt > 0,
    },
    configured: num === 1,
  }));
}

export const InvasionOverlayHud: React.FC<InvasionOverlayHudProps> = ({
  gameState,
  showCities,
  provincesByIso2,
  selectedCountryId,
  selectedProvince,
  provincePins,
  movementPins,
  onClose,
  onZoomIn,
  onZoomOut,
  onResetView,
  onToggleCities,
  onLaunchInvasion,
}) => {
  const [slots, setSlots] = useState<BattalionSlot[]>(() => createDefaultSlots(gameState));
  const [activeSlotId, setActiveSlotId] = useState<number>(1);
  const [showAllUnits, setShowAllUnits] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const activeSlot = slots.find((s) => s.id === activeSlotId) || slots[0];
  const playerCountry = gameState.countries[gameState.playerCountryId];

  const targetCountry =
    selectedCountryId && selectedCountryId !== gameState.playerCountryId
      ? gameState.countries[selectedCountryId] || null
      : null;

  const isForeignTarget = Boolean(targetCountry && selectedProvince);

  const isLandRoute = useMemo(() => {
    if (!playerCountry || !targetCountry) return null;
    return isLandRouteBetween(
      playerCountry,
      targetCountry,
      selectedProvince?.lon,
      selectedProvince?.lat,
    );
  }, [playerCountry, targetCountry, selectedProvince]);

  const routeDistanceKm = useMemo(() => {
    if (!playerCountry || !targetCountry) return 900;
    const pCap = getCountryCapitalCoords(playerCountry);
    const tCap = getCountryCapitalCoords(targetCountry);
    return haversineDistanceKm(
      pCap.lon,
      pCap.lat,
      selectedProvince?.lon ?? tCap.lon,
      selectedProvince?.lat ?? tCap.lat,
    );
  }, [playerCountry, targetCountry, selectedProvince]);

  const visibleTransports: TransportType[] = useMemo(() => {
    if (isLandRoute !== null) {
      return getAllowedTransportsForRoute(isLandRoute);
    }
    return ['foot', 'wooden_ship', 'ship', 'plane'];
  }, [isLandRoute]);

  // Auto-align active slot transport whenever target land/sea domain changes
  useEffect(() => {
    if (isLandRoute === null) return;
    const allowed = getAllowedTransportsForRoute(isLandRoute);
    if (!allowed.includes(activeSlot.transport)) {
      const best = getBestUnlockedTransport(gameState, isLandRoute);
      setSlots((prev) =>
        prev.map((s) => (s.id === activeSlotId ? { ...s, transport: best } : s)),
      );
    }
  }, [activeSlot.transport, activeSlotId, gameState, isLandRoute]);

  const effectiveUnitsToSend = useMemo(() => {
    const out: Partial<MilitaryInventory> = {};
    for (const uid of MILITARY_UNIT_ORDER) {
      if (!activeSlot.enabledUnits[uid]) continue;
      const avail = gameState.military[uid] || 0;
      const qty = Math.min(avail, Math.max(0, activeSlot.units[uid] || 0));
      if (qty > 0) out[uid] = qty;
    }
    return out;
  }, [activeSlot, gameState.military]);

  const previewAttack = useMemo(
    () => computeExpeditionAttackPower(gameState, effectiveUnitsToSend),
    [gameState, effectiveUnitsToSend],
  );

  const targetProvsList = targetCountry ? provincesByIso2[targetCountry.iso2] || [] : [];
  const occupiedIds = useMemo(
    () => new Set((gameState.occupiedProvinces || []).map((o) => o.provinceId)),
    [gameState.occupiedProvinces],
  );

  const previewGarrison = useMemo(() => {
    if (!targetCountry || !selectedProvince) return 0;
    return computeProvinceGarrisonPower(
      targetCountry,
      gameState.date.year,
      selectedProvince.isCapitalProvince,
      targetProvsList.length,
    );
  }, [targetCountry, selectedProvince, gameState.date.year, targetProvsList.length]);

  const selectedTravelSeconds = useMemo(() => {
    const landMode = isLandRoute ?? (activeSlot.transport === 'foot' || activeSlot.transport === 'apc');
    return computeTransportTravelSeconds(
      routeDistanceKm,
      activeSlot.transport,
      gameState.research,
      landMode,
    );
  }, [activeSlot.transport, gameState.research, isLandRoute, routeDistanceKm]);

  const updateActiveSlot = (updater: (slot: BattalionSlot) => BattalionSlot) => {
    setSlots((prev) => prev.map((s) => (s.id === activeSlotId ? updater(s) : s)));
  };

  const handleSaveBattalion = () => {
    updateActiveSlot((s) => ({ ...s, configured: true }));
    setSavedNotice(`Đã lưu đội hình ${activeSlot.label}`);
    window.setTimeout(() => setSavedNotice(null), 1800);
  };

  const handleDispatch = () => {
    if (!targetCountry || !selectedProvince) return;
    updateActiveSlot((s) => ({ ...s, configured: true }));
    onLaunchInvasion(targetCountry.id, selectedProvince, activeSlot.transport, effectiveUnitsToSend);
  };

  const displayedUnitOrder: MilitaryUnitId[] = showAllUnits
    ? MILITARY_UNIT_ORDER
    : DEFAULT_CORE_UNITS;

  const dd = String(gameState.date.day).padStart(2, '0');
  const mm = String(gameState.date.month).padStart(2, '0');
  const yy = String(gameState.date.year).padStart(2, '0');

  return (
    <div
      data-testid="invasion-overlay-hud"
      className="fixed inset-0 z-30 pointer-events-none select-none overflow-hidden"
    >
      {/* Crisp Outer Antique-Gold Screen Frame */}
      <div className="fixed inset-1.5 sm:inset-2 border-2 border-[#C8A252]/90 rounded-sm pointer-events-none shadow-[inset_0_0_24px_rgba(9,20,38,0.4)]">
        <span className="absolute -top-0.5 -left-0.5 w-4 h-4 border-t-[3px] border-l-[3px] border-[#FDE68A]" />
        <span className="absolute -top-0.5 -right-0.5 w-4 h-4 border-t-[3px] border-r-[3px] border-[#FDE68A]" />
        <span className="absolute -bottom-0.5 -left-0.5 w-4 h-4 border-b-[3px] border-l-[3px] border-[#FDE68A]" />
        <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 border-b-[3px] border-r-[3px] border-[#FDE68A]" />
      </div>

      {/* Live Province Pins & Active Route Lines / Medallions on the Map */}
      {provincePins.map((pin) => {
        const isOcc = occupiedIds.has(pin.id);
        return (
          <div
            key={`inv-prov-${pin.id}`}
            style={{
              transform: `translate3d(${pin.x}px, ${pin.y}px, 0) translate(-50%, -50%)`,
            }}
            className={`absolute top-0 left-0 pointer-events-none px-1.5 py-[1px] rounded text-[9px] font-bold whitespace-nowrap shadow ${
              pin.isSelected
                ? 'bg-[#B91C1C] text-[#FEF08A] border-2 border-[#FDE047] scale-110 z-20'
                : isOcc
                  ? 'bg-emerald-900/90 text-emerald-100 border border-emerald-400/70'
                  : 'bg-[#0D1D34]/85 text-slate-100 border border-[#C8A252]/50'
            }`}
          >
            {pin.isSelected ? `🎯 ${pin.name}` : pin.name}
          </div>
        );
      })}

      {movementPins.length > 0 && (
        <>
          <svg className="fixed inset-0 w-full h-full pointer-events-none z-10" aria-hidden="true">
            {movementPins.map((mv) => (
              <line
                key={`inv-route-${mv.id}`}
                x1={mv.fromX}
                y1={mv.fromY}
                x2={mv.toX}
                y2={mv.toY}
                stroke={mv.kind === 'military' ? '#DC2626' : '#0284C7'}
                strokeWidth={1.8}
                strokeDasharray="5 5"
                opacity={0.5}
              />
            ))}
          </svg>
          {movementPins.map((mv) => (
            <div
              key={`inv-mv-${mv.id}`}
              data-movement-id={mv.id}
              style={{
                transform: `translate3d(${mv.curX}px, ${mv.curY}px, 0) translate(-50%, -50%)`,
              }}
              className="absolute top-0 left-0 z-20 pointer-events-none will-change-transform"
            >
              <div className="w-9 h-9 rounded-full border-2 border-[#DFB654] bg-[#0D1D34] overflow-hidden shadow-md">
                <TechAndUnitIcon
                  iconKey={mv.transportType}
                  alt={mv.detailLabel}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          ))}
        </>
      )}

      {/* TOP-CENTER SELECTED TARGET BANNER & CLOSE BUTTON */}
      <div className="fixed top-4 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 pointer-events-auto max-w-[54vw]">
        <div className="px-3.5 py-1.5 rounded-lg bg-[#0D1D34]/95 border border-[#C8A252] shadow-lg flex items-center gap-2.5 text-xs">
          {targetCountry && selectedProvince ? (
            <>
              <CountryFlag iso2={targetCountry.iso2} className="w-5 h-3.5 rounded-[1px] shrink-0" />
              <div className="min-w-0">
                <span className="font-extrabold text-[#FDE68A] truncate">
                  {selectedProvince.name}
                </span>
                <span className="text-slate-300"> ({targetCountry.nameVi})</span>
                <span className="mx-1.5 text-[#C8A252]">•</span>
                <span className="text-sky-300 font-semibold">
                  {isLandRoute ? 'Đường bộ (tính theo giây)' : 'Đường biển/không (tính theo giây)'}
                </span>
                <span className="mx-1.5 text-[#C8A252]">•</span>
                <span className="text-rose-300 font-bold tabular-nums">
                  Thủ: {formatMilitaryPower(previewGarrison)}
                </span>
              </div>
            </>
          ) : (
            <span className="text-[#FDE68A] font-semibold">
              Nhấn trực tiếp vào tỉnh thành của nước khác trên bản đồ để chọn mục tiêu xâm chiếm
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Thoát bản đồ xâm chiếm"
          className="px-2.5 py-1.5 rounded-lg bg-[#0D1D34]/95 hover:bg-[#19355C] border border-[#C8A252] text-[#FDE68A] text-xs font-bold flex items-center gap-1 cursor-pointer shadow-lg"
        >
          <X className="w-3.5 h-3.5" />
          <span>Thoát</span>
        </button>
      </div>

      {/* LEFT RAIL: PHƯƠNG TIỆN + BOTTOM-LEFT MAP CONTROLS */}
      <div className="fixed top-4 bottom-4 left-3.5 sm:left-4 z-30 flex flex-col justify-between w-[188px] pointer-events-none">
        {/* Top-Left: PHƯƠNG TIỆN */}
        <div className="pointer-events-auto rounded-xl bg-[#0B192E]/94 border-2 border-[#C8A252] shadow-2xl overflow-hidden flex flex-col max-h-[68vh]">
          <div className="px-3 py-2 bg-gradient-to-b from-[#173259] to-[#0D1E37] border-b border-[#C8A252]/75 text-center">
            <h3 className="text-xs font-black tracking-wider text-[#FDE68A] uppercase">
              PHƯƠNG TIỆN
            </h3>
            <div className="text-[9.5px] text-sky-300 font-medium mt-0.5">
              {isLandRoute === null
                ? 'Đường bộ & Biển tự động'
                : isLandRoute
                  ? 'Đường bộ: Chỉ đi bộ hành quân'
                  : 'Đường biển / Xa: Tàu & Máy bay'}
            </div>
          </div>

          <div className="p-2 space-y-2 overflow-y-auto">
            {visibleTransports.map((tt) => {
              const def = TRANSPORT_DEFS[tt];
              const unlock = isTransportUnlocked(gameState, tt);
              const count = gameState.fleet[tt] || 0;
              const usable = tt === 'foot' ? true : unlock.unlocked && count > 0;
              const selected = activeSlot.transport === tt;
              const estSec = computeTransportTravelSeconds(
                routeDistanceKm,
                tt,
                gameState.research,
                def.domain === 'land',
              );

              return (
                <button
                  key={tt}
                  type="button"
                  data-testid={`invasion-transport-${tt}`}
                  disabled={!usable}
                  onClick={() => updateActiveSlot((s) => ({ ...s, transport: tt }))}
                  className={`w-full rounded-lg border p-2 text-left transition-all ${
                    selected
                      ? 'bg-[#1D3E6D] border-[#FDE047] shadow-[0_0_12px_rgba(253,224,71,0.35)]'
                      : usable
                        ? 'bg-[#10233F] border-[#C8A252]/45 hover:bg-[#173258] cursor-pointer'
                        : 'bg-[#091426] border-white/10 opacity-50 cursor-not-allowed'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span className="text-[11px] font-bold text-[#FDE68A] truncate">
                      {def.nameVi}
                    </span>
                    <span className="text-[9.5px] font-bold text-emerald-300 tabular-nums shrink-0">
                      {usable ? `${estSec}s · ${def.speedKmh}km/h` : 'Khóa'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="w-16 h-11 rounded border border-[#C8A252]/50 overflow-hidden bg-[#081322] shrink-0">
                      <TechAndUnitIcon
                        iconKey={tt}
                        alt={def.nameVi}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex flex-col gap-0.5 text-[10px] font-bold text-slate-200 tabular-nums leading-tight">
                      <span className="flex items-center gap-1" title="Sức tấn công">
                        <Swords className="w-2.5 h-2.5 text-[#DFB654]" />
                        {def.attackStat}
                      </span>
                      <span className="flex items-center gap-1" title="Giáp / Phòng thủ">
                        <Shield className="w-2.5 h-2.5 text-sky-300" />
                        {def.defenseStat}
                      </span>
                      <span className="flex items-center gap-1" title="Chỉ huy">
                        <span className="text-[#FDE047] text-[9px]">⚑</span>
                        {def.commandStat}
                      </span>
                    </div>
                  </div>

                  {!usable && (
                    <div className="mt-1 flex items-center gap-1 text-[9px] text-amber-300 truncate">
                      <Lock className="w-2.5 h-2.5 shrink-0" />
                      <span className="truncate">{unlock.reason || 'Chưa đóng phương tiện'}</span>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom-Left: [+], [-], [Reset], [Đô thị] */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={onZoomIn}
            aria-label="Phóng to"
            className="w-8 h-8 rounded bg-[#0D1D34]/95 hover:bg-[#19355C] border border-[#C8A252] text-[#FDE68A] flex items-center justify-center cursor-pointer shadow"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onZoomOut}
            aria-label="Thu nhỏ"
            className="w-8 h-8 rounded bg-[#0D1D34]/95 hover:bg-[#19355C] border border-[#C8A252] text-[#FDE68A] flex items-center justify-center cursor-pointer shadow"
          >
            <Minus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onResetView}
            aria-label="Đặt lại góc nhìn"
            className="w-8 h-8 rounded bg-[#0D1D34]/95 hover:bg-[#19355C] border border-[#C8A252] text-[#FDE68A] flex items-center justify-center cursor-pointer shadow"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onToggleCities}
            className={`h-8 px-2.5 rounded border text-xs font-bold flex items-center gap-1 cursor-pointer shadow ${
              showCities
                ? 'bg-[#1D3E6D] border-[#FDE047] text-[#FDE68A]'
                : 'bg-[#0D1D34]/95 border-[#C8A252] text-slate-300'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>Đô thị</span>
          </button>
        </div>
      </div>

      {/* RIGHT RAIL: UNIT CARDS + TẠO TIỂU ĐOÀN + NGÀY THÁNG */}
      <div className="fixed top-4 bottom-4 right-3.5 sm:right-4 z-30 flex flex-col justify-between w-[244px] pointer-events-none">
        <div className="pointer-events-auto flex flex-col gap-2.5 max-h-[82vh]">
          {/* Checkboxed Units Card Box */}
          <div className="rounded-xl bg-[#0B192E]/94 border-2 border-[#C8A252] p-2.5 space-y-2 shadow-2xl overflow-y-auto">
            {displayedUnitOrder.map((uid) => {
              const def = MILITARY_UNIT_DEFS[uid];
              const avail = gameState.military[uid] || 0;
              const checked = Boolean(activeSlot.enabledUnits[uid]);
              const currentQty = Math.min(avail, activeSlot.units[uid] || 0);
              const displayName = uid === 'tank' ? 'Xe tank' : def.nameVi;
              const stepDelta =
                uid === 'infantry'
                  ? avail >= 100_000
                    ? 25_000
                    : avail >= 10_000
                      ? 5_000
                      : 1_000
                  : uid === 'artillery' && avail >= 50
                    ? 10
                    : 1;

              return (
                <div
                  key={uid}
                  className={`rounded-lg border p-2 transition-colors ${
                    checked && avail > 0
                      ? 'bg-[#122847] border-[#C8A252]/80'
                      : 'bg-[#0B192E] border-white/12 opacity-75'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <label className="flex items-center gap-1.5 cursor-pointer min-w-0">
                      <button
                        type="button"
                        onClick={() =>
                          updateActiveSlot((s) => ({
                            ...s,
                            enabledUnits: { ...s.enabledUnits, [uid]: !checked },
                            units: {
                              ...s.units,
                              [uid]:
                                !checked && (s.units[uid] || 0) === 0
                                  ? Math.min(avail, stepDelta)
                                  : s.units[uid],
                            },
                          }))
                        }
                        aria-label={`Chọn ${displayName}`}
                        className={`w-4 h-4 rounded-[3px] border flex items-center justify-center shrink-0 cursor-pointer ${
                          checked
                            ? 'bg-[#C8A252] border-[#FEF08A] text-[#0D1D34]'
                            : 'bg-[#081322] border-[#C8A252]/60 text-transparent'
                        }`}
                      >
                        <Check className="w-3 h-3 stroke-[3]" />
                      </button>
                      <span className="text-xs font-bold text-white truncate">{displayName}</span>
                    </label>
                    <span className="text-[10px] text-slate-300 tabular-nums shrink-0">
                      Có: {avail.toLocaleString('vi-VN')}
                    </span>
                  </div>

                  <div className="mt-1.5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1 bg-[#081322] rounded border border-white/10 px-1 py-0.5">
                      <button
                        type="button"
                        disabled={!checked || currentQty <= 0}
                        onClick={() =>
                          updateActiveSlot((s) => ({
                            ...s,
                            units: { ...s.units, [uid]: Math.max(0, currentQty - stepDelta) },
                          }))
                        }
                        className="w-5 h-5 rounded bg-[#163053] hover:bg-[#1E406E] disabled:opacity-35 text-[#FDE68A] text-xs font-bold cursor-pointer"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        min={0}
                        max={avail}
                        disabled={!checked}
                        aria-label={`Số lượng ${displayName}`}
                        value={currentQty}
                        onChange={(e) => {
                          const parsed = Math.max(0, Math.min(avail, Number(e.target.value) || 0));
                          updateActiveSlot((s) => ({
                            ...s,
                            units: { ...s.units, [uid]: parsed },
                          }));
                        }}
                        className="w-16 bg-transparent text-center text-xs font-extrabold text-[#FDE68A] tabular-nums focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      />
                      <button
                        type="button"
                        disabled={!checked || currentQty >= avail}
                        onClick={() =>
                          updateActiveSlot((s) => ({
                            ...s,
                            units: { ...s.units, [uid]: Math.min(avail, currentQty + stepDelta) },
                          }))
                        }
                        className="w-5 h-5 rounded bg-[#163053] hover:bg-[#1E406E] disabled:opacity-35 text-[#FDE68A] text-xs font-bold cursor-pointer"
                      >
                        +
                      </button>
                    </div>

                    <div className="w-16 h-10 rounded overflow-hidden border border-[#C8A252]/40 bg-[#081322] shrink-0">
                      <TechAndUnitIcon
                        iconKey={uid}
                        alt={displayName}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>
                </div>
              );
            })}

            <button
              type="button"
              onClick={() => setShowAllUnits((v) => !v)}
              className="w-full py-1 rounded bg-[#122645] hover:bg-[#19355F] border border-white/10 text-[10.5px] font-semibold text-[#E7C66D] flex items-center justify-center gap-1 cursor-pointer"
            >
              {showAllUnits ? (
                <>
                  <ChevronUp className="w-3 h-3" />
                  <span>Thu gọn binh chủng</span>
                </>
              ) : (
                <>
                  <ChevronDown className="w-3 h-3" />
                  <span>Thêm binh chủng khác</span>
                </>
              )}
            </button>

            <div className="pt-1 border-t border-white/10 flex items-center justify-between text-[10.5px]">
              <span className="text-slate-300">Lực lượng xuất quân:</span>
              <span className="font-black text-[#FDE68A] tabular-nums">
                {formatMilitaryPower(previewAttack)}
              </span>
            </div>
          </div>

          {/* Golden CTA: TẠO TIỂU ĐOÀN (+ Launch when target selected) */}
          <button
            type="button"
            data-testid="create-battalion-btn"
            onClick={handleSaveBattalion}
            className="w-full py-3 px-3 rounded-xl bg-gradient-to-b from-[#DFB654] via-[#C89C3C] to-[#987020] hover:from-[#ECC96C] hover:to-[#AE8129] border-2 border-[#FEF08A] text-[#1A1205] shadow-[0_10px_24px_rgba(200,162,82,0.4)] flex flex-col items-center justify-center gap-1 cursor-pointer transition-transform active:scale-[0.98]"
          >
            <div className="w-8 h-8 rounded bg-[#5F4410]/85 border border-[#FEF08A]/75 flex items-center justify-center text-[#FEF08A] text-sm font-black">
              ★
            </div>
            <span className="text-sm font-black tracking-wide uppercase">TẠO TIỂU ĐOÀN</span>
            {savedNotice && (
              <span className="text-[10px] font-bold text-[#0D1D34]">{savedNotice}</span>
            )}
          </button>

          {isForeignTarget && targetCountry && selectedProvince && (
            <button
              type="button"
              data-testid="dispatch-invasion-btn"
              disabled={previewAttack <= 0 || occupiedIds.has(selectedProvince.id)}
              onClick={handleDispatch}
              className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#991B1B] to-[#B91C1C] hover:from-[#B91C1C] hover:to-[#DC2626] disabled:opacity-45 border-2 border-[#DFB654] text-white text-xs font-extrabold uppercase tracking-wide shadow-lg cursor-pointer disabled:cursor-not-allowed"
            >
              {occupiedIds.has(selectedProvince.id)
                ? 'Tỉnh đã chiếm đóng'
                : `Xuất quân (${selectedTravelSeconds} giây)`}
            </button>
          )}
        </div>

        {/* Bottom-Right Date Badge */}
        <div className="pointer-events-auto rounded-lg bg-[#0D1D34]/95 border border-[#C8A252] px-3 py-1.5 text-center text-xs font-bold text-[#FDE68A] tabular-nums shadow">
          Ngày tháng: {dd}/{mm}/{yy}
        </div>
      </div>

      {/* BOTTOM-CENTER TIỂU ĐOÀN BAR */}
      <div className="fixed bottom-2.5 left-1/2 -translate-x-1/2 z-30 pointer-events-auto flex flex-col items-center">
        <div className="px-6 py-1 rounded-t-lg bg-gradient-to-b from-[#173259] to-[#0D1E37] border-t-2 border-x-2 border-[#C8A252] text-xs font-black tracking-wider text-[#FDE68A] uppercase shadow">
          TIỂU ĐOÀN
        </div>
        <div className="px-3 py-2 rounded-xl bg-[#0B192E]/95 border-2 border-[#C8A252] shadow-2xl flex items-center gap-2">
          {slots.map((slot) => {
            const active = slot.id === activeSlotId;
            return (
              <button
                key={slot.id}
                type="button"
                data-testid={`battalion-tab-${slot.id}`}
                onClick={() => setActiveSlotId(slot.id)}
                className={`min-w-[68px] px-3 py-1.5 rounded-lg border text-xs font-extrabold cursor-pointer transition-all ${
                  active
                    ? 'bg-gradient-to-b from-[#DFB654] to-[#9F7622] border-[#FEF08A] text-[#1A1205] shadow'
                    : 'bg-[#122645] hover:bg-[#193560] border-[#C8A252]/55 text-[#FDE68A]'
                }`}
              >
                {slot.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
