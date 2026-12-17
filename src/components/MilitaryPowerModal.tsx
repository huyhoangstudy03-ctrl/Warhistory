import {
  ArrowLeft,
  Check,
  Crosshair,
  Shield,
  Sparkles,
  Star,
  Swords,
  X,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import {
  IDEOLOGY_DEFS,
  IDEOLOGY_LIST,
  MILITARY_UNIT_DEFS,
  MILITARY_UNIT_ORDER,
  PRODUCTION_ITEM_DEFS,
  TRANSPORT_DEFS,
} from '../data/techAndMilitary';
import {
  ARMAMENT_UNIT_DAYS,
  formatGdpUsd,
  formatMilitaryPower,
  formatMilitaryPowerFull,
  getCountryPowerTier,
  getPlayerMilitaryPower,
  isMilitaryUnitUnlocked,
  TROOP_TRAINING_DAYS,
} from '../game/simulation';
import {
  CountryRuntimeState,
  GameState,
  IdeologyId,
  MilitaryUnitId,
  TransportType,
} from '../types/game';
import { CountryFlag } from './CountryFlag';
import { TechAndUnitIcon } from './TechAndUnitIcons';

interface MilitaryPowerModalProps {
  gameState: GameState;
  onClose: () => void;
  onOpenInvasionMap: () => void;
  onSelectIdeology: (ideologyId: IdeologyId, doctrine?: string) => void;
  onRecruitUnit: (unitId: MilitaryUnitId, quantity?: number) => void;
  onSetMilitaryBudget: (pct: number) => void;
  onFocusCountry: (country: CountryRuntimeState) => void;
}

export const MilitaryPowerModal: React.FC<MilitaryPowerModalProps> = ({
  gameState,
  onClose,
  onOpenInvasionMap,
  onSelectIdeology,
  onRecruitUnit,
  onSetMilitaryBudget,
  onFocusCountry,
}) => {
  const [subView, setSubView] = useState<'overview' | 'defense'>('overview');
  const [ideologyPickerOpen, setIdeologyPickerOpen] = useState(false);

  const playerCountry = gameState.countries[gameState.playerCountryId];
  const playerPower = useMemo(() => getPlayerMilitaryPower(gameState), [gameState]);

  const militaryRankings = useMemo(() => {
    const list = Object.values(gameState.countries).map((c) =>
      c.id === gameState.playerCountryId ? { ...c, militaryPower: playerPower.totalPower } : c,
    );
    return list.sort((a, b) => b.militaryPower - a.militaryPower);
  }, [gameState.countries, gameState.playerCountryId, playerPower.totalPower]);

  if (!playerCountry) return null;

  const playerRank = Math.max(
    1,
    militaryRankings.findIndex((c) => c.id === playerCountry.id) + 1,
  );
  const tierInfo = getCountryPowerTier(playerPower.totalPower);
  const ideologyDef = IDEOLOGY_DEFS[gameState.playerIdeology];
  const powerBarPct = Math.min(
    100,
    Math.max(12, Math.round((Math.log10(Math.max(10_000, playerPower.totalPower)) - 3.6) / 6.5 * 100)),
  );
  const starCount = tierInfo.tier === 'strong' ? 3 : tierInfo.tier === 'medium' ? 2 : 1;

  return (
    <div
      role="dialog"
      aria-label="Sức mạnh Quân sự"
      data-testid="military-power-modal"
      className="fixed inset-0 z-40 flex items-center justify-center p-2 sm:p-4 bg-slate-950/70"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-[min(860px,96vw)] max-h-[90vh] flex flex-col pt-4">
        {/* Top Crest Badge: Crossed Swords + Gold Shield Star + Laurel */}
        <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center pointer-events-none">
          <div className="relative flex items-center justify-center">
            <svg viewBox="0 0 120 56" className="w-24 h-11 drop-shadow-lg" aria-hidden="true">
              {/* Crossed swords behind shield */}
              <path
                d="M36 44 L78 8 L83 12 L41 48 Z"
                fill="#EAB308"
                stroke="#1E293B"
                strokeWidth="1.4"
              />
              <path
                d="M84 44 L42 8 L37 12 L79 48 Z"
                fill="#EAB308"
                stroke="#1E293B"
                strokeWidth="1.4"
              />
              {/* Center shield */}
              <path
                d="M60 10 L78 16 V30 C78 40 60 49 60 49 C60 49 42 40 42 30 V16 Z"
                fill="#102542"
                stroke="#DFB654"
                strokeWidth="2.5"
              />
              <polygon
                points="60,18 63.3,25.2 71.2,26 65.2,31.2 66.9,38.8 60,34.8 53.1,38.8 54.8,31.2 48.8,26 56.7,25.2"
                fill="#FDE047"
              />
            </svg>
          </div>
          <div className="-mt-2 px-7 py-1.5 rounded-md bg-gradient-to-b from-[#1A355B] to-[#0D1D34] border-2 border-[#C8A252] shadow-lg flex items-center gap-2">
            <span className="text-[#DFB654] text-xs">✦</span>
            <h2 className="text-sm sm:text-base font-extrabold tracking-wider text-[#FDE68A] uppercase whitespace-nowrap">
              SỨC MẠNH QUÂN SỰ
            </h2>
            <span className="text-[#DFB654] text-xs">✦</span>
          </div>
        </div>

        {/* Main Ornate Panel Frame */}
        <div className="relative rounded-xl bg-gradient-to-b from-[#132946] via-[#0F213B] to-[#091527] text-slate-100 border-2 border-[#C8A252] shadow-[0_24px_60px_rgba(2,8,20,0.85)] overflow-hidden flex flex-col">
          {/* Corner Filigree Accents */}
          <span className="pointer-events-none absolute top-1 left-1 w-3 h-3 border-t-2 border-l-2 border-[#FDE047]/80" />
          <span className="pointer-events-none absolute top-1 right-1 w-3 h-3 border-t-2 border-r-2 border-[#FDE047]/80" />
          <span className="pointer-events-none absolute bottom-1 left-1 w-3 h-3 border-b-2 border-l-2 border-[#FDE047]/80" />
          <span className="pointer-events-none absolute bottom-1 right-1 w-3 h-3 border-b-2 border-r-2 border-[#FDE047]/80" />

          {/* Close Button Top-Right */}
          <div className="flex items-center justify-end px-3 pt-2.5 pb-1">
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng bảng Sức mạnh Quân sự"
              className="w-7 h-7 rounded border border-[#C8A252] bg-[#163053] hover:bg-[#224778] text-[#FDE68A] flex items-center justify-center cursor-pointer shadow-sm"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="px-4 sm:px-6 pb-5 pt-2 overflow-y-auto">
            {subView === 'overview' ? (
              <div className="grid grid-cols-1 md:grid-cols-[1.08fr_1fr] gap-4 items-stretch">
                {/* LEFT COLUMN: Nation Card + Military Power + Ideology */}
                <div className="relative rounded-xl bg-[#0D1E36]/95 border border-[#C8A252]/80 p-3.5 sm:p-4 flex flex-col justify-between gap-3 shadow-inner">
                  <span className="pointer-events-none absolute top-1.5 left-1.5 w-2.5 h-2.5 border-t border-l border-[#FDE68A]/70" />
                  <span className="pointer-events-none absolute top-1.5 right-1.5 w-2.5 h-2.5 border-t border-r border-[#FDE68A]/70" />
                  <span className="pointer-events-none absolute bottom-1.5 left-1.5 w-2.5 h-2.5 border-b border-l border-[#FDE68A]/70" />
                  <span className="pointer-events-none absolute bottom-1.5 right-1.5 w-2.5 h-2.5 border-b border-r border-[#FDE68A]/70" />

                  {/* Flag + Country Name */}
                  <div className="flex items-center gap-3.5 px-1 pt-1">
                    <div className="flex flex-col items-center shrink-0">
                      <span className="text-[10.5px] font-semibold text-slate-300 mb-1">
                        Cờ nước
                      </span>
                      <div className="relative px-2 py-1">
                        {/* Decorative Gold Laurel Frame */}
                        <div className="rounded-md p-[2px] bg-gradient-to-b from-[#FDE047] via-[#C8A252] to-[#8C661F] shadow-md">
                          <CountryFlag
                            iso2={playerCountry.iso2}
                            className="w-20 h-13 rounded-[3px] block"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold text-slate-300">Tên nước:</div>
                      <div className="text-xl sm:text-2xl font-extrabold text-white leading-tight truncate">
                        {playerCountry.nameVi}
                      </div>
                      <div className="text-xs font-medium text-[#E7C66D] mt-0.5 truncate">
                        {ideologyDef?.nameVi || 'Cộng hòa'}
                      </div>
                    </div>
                  </div>

                  {/* Military Power Score & 3-Star Progress Box */}
                  <div className="rounded-lg bg-gradient-to-b from-[#122745] to-[#0B192E] border border-[#C8A252]/75 px-3.5 py-2.5 space-y-2 shadow-inner">
                    <div className="flex items-center gap-3">
                      {/* Ribbon Star Medal */}
                      <div className="w-11 h-12 shrink-0 flex items-center justify-center">
                        <svg viewBox="0 0 48 56" className="w-10 h-11 drop-shadow" aria-hidden="true">
                          <rect x="13" y="2" width="22" height="16" rx="2" fill="#1D4ED8" stroke="#C8A252" strokeWidth="1.2" />
                          <rect x="20" y="2" width="8" height="16" fill="#DC2626" />
                          <circle cx="24" cy="34" r="16" fill="#C8A252" stroke="#FEF08A" strokeWidth="1.4" />
                          <polygon
                            points="24,21 27.6,29.1 36.4,30 29.8,35.8 31.7,44.4 24,39.8 16.3,44.4 18.2,35.8 11.6,30 20.4,29.1"
                            fill="#FEF08A"
                            stroke="#8C661F"
                            strokeWidth="1"
                          />
                        </svg>
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="text-[11px] text-slate-300 font-semibold">Sức mạnh:</div>
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span
                            data-testid="military-score-value"
                            title={formatMilitaryPowerFull(playerPower.totalPower)}
                            className="text-lg sm:text-xl font-black text-white tabular-nums tracking-tight"
                          >
                            {Math.round(playerPower.totalPower).toLocaleString('vi-VN')} điểm
                          </span>
                          <div className="flex items-center gap-0.5" aria-label={`Cấp ${starCount}/3 sao`}>
                            {[1, 2, 3].map((idx) => (
                              <Star
                                key={idx}
                                className={`w-4 h-4 ${
                                  idx <= starCount
                                    ? 'fill-[#FDE047] text-[#DFB654] drop-shadow'
                                    : 'fill-slate-700 text-slate-600'
                                }`}
                              />
                            ))}
                          </div>
                        </div>
                        <div className="mt-1.5 h-2.5 w-full rounded-full bg-[#07101E] border border-[#C8A252]/65 p-[1.5px] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#AE8129] via-[#FDE047] to-[#FEF08A] transition-all"
                            style={{ width: `${powerBarPct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Clickable Ideology Pill Box */}
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => setIdeologyPickerOpen((v) => !v)}
                      className="w-full rounded-lg bg-gradient-to-b from-[#132948] to-[#0B192E] hover:from-[#1A3760] hover:to-[#102340] border border-[#C8A252]/75 px-3.5 py-2 flex items-center justify-between gap-3 cursor-pointer transition-colors"
                    >
                      <div className="w-10 h-10 rounded-full bg-[#0A172B] border-2 border-[#C8A252] flex items-center justify-center shrink-0 text-[#FDE68A] font-black text-sm">
                        ⚖
                      </div>
                      <div className="text-center flex-1 min-w-0">
                        <div className="text-sm font-bold text-[#F8FAFC] leading-tight">
                          Chế độ chủ nghĩa
                        </div>
                        <div className="text-[11px] font-semibold text-[#FDE68A] truncate">
                          {ideologyDef?.nameVi} (+{ideologyDef?.militaryBonusPct ?? 0}% Quân sự)
                        </div>
                      </div>
                      <div className="w-10 h-10 rounded-full bg-[#1B122C] border-2 border-[#C8A252] flex items-center justify-center shrink-0 text-[#FDE047] text-xs font-bold">
                        ★
                      </div>
                    </button>

                    {ideologyPickerOpen && (
                      <div className="p-2.5 rounded-lg bg-[#081324] border border-[#C8A252]/60 grid grid-cols-2 gap-1.5 max-h-40 overflow-y-auto">
                        {IDEOLOGY_LIST.map((ideo) => {
                          const selected = ideo.id === gameState.playerIdeology;
                          return (
                            <button
                              key={ideo.id}
                              type="button"
                              onClick={() => {
                                onSelectIdeology(ideo.id);
                                setIdeologyPickerOpen(false);
                              }}
                              className={`px-2 py-1.5 rounded text-left border text-[11px] flex items-center justify-between gap-1 cursor-pointer ${
                                selected
                                  ? 'bg-[#1D3E6D] border-[#FDE047] text-[#FDE68A] font-bold'
                                  : 'bg-[#112440] border-white/10 text-slate-200 hover:bg-[#183358]'
                              }`}
                            >
                              <span className="truncate">{ideo.nameVi}</span>
                              <span className="text-[10px] text-emerald-300 shrink-0">
                                +{ideo.militaryBonusPct}%
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* RIGHT COLUMN: Rank + GDP + Primary & Secondary CTA Buttons */}
                <div className="flex flex-col justify-between gap-3.5 py-1">
                  {/* Rank & GDP Row */}
                  <div className="grid grid-cols-2 gap-3 px-1 pt-1">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full bg-gradient-to-b from-[#FDE047]/20 to-[#8C661F]/25 border border-[#C8A252]/60 flex items-center justify-center shrink-0 shadow-[0_0_16px_rgba(253,224,71,0.22)]">
                        <svg viewBox="0 0 40 40" className="w-9 h-9" aria-hidden="true">
                          <rect x="13" y="2" width="14" height="10" fill="#DC2626" rx="1" />
                          <circle cx="20" cy="24" r="12" fill="#DFB654" stroke="#FEF08A" strokeWidth="1.5" />
                          <polygon
                            points="20,15 22.6,20.8 28.9,21.5 24.2,25.6 25.5,31.8 20,28.5 14.5,31.8 15.8,25.6 11.1,21.5 17.4,20.8"
                            fill="#FEF9C3"
                          />
                        </svg>
                      </div>
                      <div className="leading-tight">
                        <div className="text-xs font-semibold text-slate-300">Hạng:</div>
                        <div className="text-2xl font-black text-white tabular-nums">
                          {playerRank}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full bg-gradient-to-b from-[#FDE047]/20 to-[#8C661F]/25 border border-[#C8A252]/60 flex items-center justify-center shrink-0 shadow-[0_0_16px_rgba(253,224,71,0.2)]">
                        <span className="text-2xl font-black text-[#FDE047]">$</span>
                      </div>
                      <div className="leading-tight">
                        <div className="text-xs font-semibold text-slate-300">GDP:</div>
                        <div className="text-2xl font-black text-white tabular-nums">
                          {formatGdpUsd(playerCountry.gdpB)}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Crimson Action Button: CHỌN TỈNH THÀNH XÂM CHIẾM */}
                  <button
                    type="button"
                    data-testid="open-invasion-map-btn"
                    onClick={onOpenInvasionMap}
                    className="group relative flex items-center justify-between gap-3 px-4 py-4 rounded-xl bg-gradient-to-r from-[#8E2B20] via-[#A3372A] to-[#742018] hover:from-[#A33225] hover:via-[#B84031] hover:to-[#85261D] border-2 border-[#DFB654] shadow-[0_10px_24px_rgba(127,29,29,0.5)] cursor-pointer transition-all active:scale-[0.99]"
                  >
                    <div className="w-12 h-12 rounded-full bg-[#4C120D]/80 border-2 border-[#FDE68A]/80 flex items-center justify-center shrink-0">
                      <Crosshair className="w-7 h-7 text-[#FDE68A]" />
                    </div>
                    <div className="flex-1 text-center">
                      <div className="text-sm sm:text-base font-black tracking-wide text-white uppercase leading-snug drop-shadow">
                        CHỌN TỈNH THÀNH
                        <br />
                        XÂM CHIẾM
                      </div>
                    </div>
                    <div className="w-14 h-12 rounded-lg bg-[#5A1811]/70 border border-[#DFB654]/50 flex items-center justify-center shrink-0">
                      <Swords className="w-6 h-6 text-[#FDE68A] group-hover:scale-110 transition-transform" />
                    </div>
                  </button>

                  {/* Royal Blue Action Button: ĐIỀU KHIỂN PHÒNG THỦ */}
                  <button
                    type="button"
                    data-testid="open-defense-control-btn"
                    onClick={() => setSubView('defense')}
                    className="group relative flex items-center justify-between gap-3 px-4 py-4 rounded-xl bg-gradient-to-r from-[#1D487D] via-[#265A98] to-[#163661] hover:from-[#235694] hover:via-[#2E6BB3] hover:to-[#1C4377] border-2 border-[#DFB654] shadow-[0_10px_24px_rgba(15,40,80,0.5)] cursor-pointer transition-all active:scale-[0.99]"
                  >
                    <div className="w-12 h-12 rounded-full bg-[#0F2747]/85 border-2 border-[#FDE68A]/80 flex items-center justify-center shrink-0">
                      <Shield className="w-7 h-7 text-[#FDE68A]" />
                    </div>
                    <div className="flex-1 text-center">
                      <div className="text-sm sm:text-base font-black tracking-wide text-white uppercase leading-snug drop-shadow">
                        ĐIỀU KHIỂN
                        <br />
                        PHÒNG THỦ
                      </div>
                    </div>
                    <div className="w-14 h-12 rounded-lg bg-[#112A4C]/70 border border-[#DFB654]/50 flex items-center justify-center shrink-0">
                      <Sparkles className="w-6 h-6 text-[#FDE68A] group-hover:scale-110 transition-transform" />
                    </div>
                  </button>
                </div>
              </div>
            ) : (
              /* DEFENSE & GLOBAL RANKINGS SUB-VIEW */
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setSubView('overview')}
                    className="px-3 py-1.5 rounded-lg bg-[#163055] hover:bg-[#1F4273] border border-[#C8A252]/60 text-xs font-bold text-[#FDE68A] flex items-center gap-1.5 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Quay lại Tổng quan</span>
                  </button>
                  <button
                    type="button"
                    onClick={onOpenInvasionMap}
                    className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-[#8E2B20] to-[#A3372A] border border-[#DFB654] text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer"
                  >
                    <Crosshair className="w-3.5 h-3.5 text-[#FDE68A]" />
                    <span>Chọn tỉnh thành xâm chiếm</span>
                  </button>
                </div>

                {/* Defense Summary & Budget Slider */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5">
                  <div className="p-2.5 rounded-lg bg-[#122645] border border-white/10">
                    <div className="text-[10px] text-slate-400">Tổng Sức Tấn Công</div>
                    <div className="text-base font-black text-rose-300 tabular-nums">
                      {formatMilitaryPower(playerPower.attack)}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[#122645] border border-white/10">
                    <div className="text-[10px] text-slate-400">Tổng Sức Phòng Thủ</div>
                    <div className="text-base font-black text-sky-300 tabular-nums">
                      {formatMilitaryPower(playerPower.defense)}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[#122645] border border-white/10">
                    <div className="text-[10px] text-slate-400">Hạng & Cấp độ</div>
                    <div className="text-xs font-bold text-[#FDE68A] mt-0.5">
                      #{playerRank} · {tierInfo.label}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[#122645] border border-[#C8A252]/40 space-y-1">
                    <div className="flex items-center justify-between text-[10.5px]">
                      <span className="text-slate-300 font-semibold">Ngân sách QP</span>
                      <span className="font-black text-[#FDE68A] tabular-nums">
                        {gameState.militaryBudgetPct}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={30}
                      step={1}
                      value={gameState.militaryBudgetPct}
                      onChange={(e) => onSetMilitaryBudget(Number(e.target.value))}
                      className="w-full accent-[#DFB654] cursor-pointer"
                    />
                  </div>
                </div>

                {/* Training & Production Queue Summary */}
                {((gameState.trainingQueue || []).length > 0 || (gameState.productionQueue || []).length > 0) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                    {(gameState.trainingQueue || []).length > 0 && (
                      <div className="p-2.5 rounded-lg bg-emerald-950/45 border border-emerald-400/40 space-y-1">
                        <div className="font-bold text-emerald-300">
                          Huấn luyện Bộ binh ({TROOP_TRAINING_DAYS} ngày = 5 tháng):
                        </div>
                        {(gameState.trainingQueue || []).map((job) => (
                          <div key={job.id} className="flex items-center justify-between text-slate-200 tabular-nums">
                            <span>+{job.quantity.toLocaleString('vi-VN')} {job.nameVi}</span>
                            <span className="text-emerald-300 font-bold">
                              Còn {job.remainingDays}/{job.totalDays} ngày
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                    {(gameState.productionQueue || []).length > 0 && (
                      <div className="p-2.5 rounded-lg bg-sky-950/45 border border-sky-400/40 space-y-1">
                        <div className="font-bold text-sky-300">
                          Dây chuyền Sản xuất Vũ khí ({gameState.productionQueue.length}):
                        </div>
                        {(gameState.productionQueue || []).map((job) => (
                          <div key={job.id} className="flex items-center justify-between text-slate-200 tabular-nums">
                            <span>
                              +{job.quantity} {job.nameVi}
                              {job.unitDays ? ` (${job.deliveredQuantity || 0}/${job.quantity} xong)` : ''}
                            </span>
                            <span className="text-sky-300 font-bold">
                              Còn {job.remainingDays}/{job.totalDays} ngày
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Unit Breakdown + Quick Recruit / Production */}
                <div className="space-y-2">
                  <div className="text-xs font-bold text-[#E7C66D] uppercase tracking-wide flex items-center gap-1.5">
                    <Swords className="w-3.5 h-3.5" />
                    <span>Binh chủng phòng thủ &amp; Huấn luyện / Chế tạo vũ khí</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                    {MILITARY_UNIT_ORDER.map((uid) => {
                      const def = MILITARY_UNIT_DEFS[uid];
                      const count = gameState.military[uid] || 0;
                      const unlock = isMilitaryUnitUnlocked(gameState, uid);
                      const batch = def.recruitBatch || 1;
                      const prodDef = uid !== 'infantry' ? PRODUCTION_ITEM_DEFS[uid] : undefined;
                      const batchUsd = prodDef
                        ? prodDef.costUsd * batch
                        : Math.max(1, Math.round(def.costUsd * batch));
                      const unitDays = uid !== 'infantry' ? ARMAMENT_UNIT_DAYS[uid] : undefined;
                      const timingHint =
                        uid === 'infantry'
                          ? '5 tháng (150 ngày)'
                          : unitDays
                            ? `${unitDays} ngày/chiếc`
                            : '60 tháng';
                      const batchLabel = batch === 10000 ? '+10K (5T)' : `+${batch}`;
                      return (
                        <div
                          key={uid}
                          className="p-2 rounded-lg bg-[#142947] border border-white/10 flex items-center gap-2.5"
                        >
                          <div className="w-11 h-9 rounded border border-[#C8A252]/50 overflow-hidden shrink-0 bg-[#091525]">
                            <TechAndUnitIcon
                              iconKey={uid}
                              alt={def.nameVi}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-xs font-bold text-white truncate">
                                {def.nameVi}
                              </span>
                              <span className="text-xs font-extrabold text-[#FDE68A] tabular-nums">
                                x{count.toLocaleString('vi-VN')}
                              </span>
                            </div>
                            <div className="text-[10px] text-slate-300 tabular-nums">
                              Công {formatMilitaryPower(def.attack)} · Thủ{' '}
                              {formatMilitaryPower(def.defense)} · <span className="text-sky-300">{timingHint}</span>
                            </div>
                          </div>
                          {unlock.unlocked ? (
                            <button
                              type="button"
                              onClick={() => onRecruitUnit(uid, batch)}
                              className="px-2 py-1 rounded bg-[#C8A252] hover:bg-[#DFB964] text-[#0D1D34] text-[10px] font-extrabold cursor-pointer shrink-0"
                            >
                              {batchLabel} (${batchUsd})
                            </button>
                          ) : (
                            <span className="text-[9.5px] text-amber-300/80 shrink-0 max-w-[90px] text-right leading-tight">
                              {unlock.reason}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Fleet Overview */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {(['foot', 'apc', 'wooden_ship', 'ship', 'plane'] as TransportType[]).map((tt) => {
                    const def = TRANSPORT_DEFS[tt];
                    const count = gameState.fleet[tt] || 0;
                    return (
                      <div
                        key={tt}
                        className="p-2 rounded-lg bg-[#142947] border border-white/10 flex items-center gap-2"
                      >
                        <div className="w-8 h-7 rounded overflow-hidden shrink-0 border border-[#C8A252]/40">
                          <TechAndUnitIcon iconKey={tt} className="w-full h-full object-cover" />
                        </div>
                        <div className="min-w-0 leading-tight">
                          <div className="text-[10px] font-bold text-white truncate">
                            {def.nameVi}
                          </div>
                          <div className="text-[10px] text-sky-300 tabular-nums font-semibold">
                            {tt === 'foot' ? 'Sẵn sàng' : `${count} chiếc`}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Global Rankings */}
                <div className="space-y-1.5">
                  <div className="text-xs font-bold text-[#E7C66D] uppercase tracking-wide flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5" />
                    <span>Bảng xếp hạng Sức mạnh Quân sự Thế giới (Top 50)</span>
                  </div>
                  <div className="max-h-44 overflow-y-auto space-y-1 pr-1">
                    {militaryRankings.slice(0, 50).map((c, idx) => {
                      const tier = getCountryPowerTier(c.militaryPower);
                      const isPlayer = c.id === gameState.playerCountryId;
                      return (
                        <div
                          key={c.id}
                          className={`px-2.5 py-1.5 rounded-lg border flex items-center justify-between gap-2 text-xs ${
                            isPlayer
                              ? 'bg-[#1A3863] border-[#FDE047]'
                              : 'bg-[#142947] border-white/10'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="w-6 text-[11px] font-extrabold text-[#E7C66D] tabular-nums">
                              #{idx + 1}
                            </span>
                            <CountryFlag
                              iso2={c.iso2}
                              className="w-5 h-3.5 rounded-[1px] shrink-0"
                            />
                            <span className="font-bold text-white truncate">
                              {c.nameVi} {isPlayer ? '(Bạn)' : ''}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {!isPlayer && (c.aiCompletedTechIds?.length || 0) > 0 && (
                              <span
                                title={c.aiLastBuildSummary || 'Công nghệ AI đã tự nghiên cứu'}
                                className="px-1.5 py-0.5 rounded bg-sky-900/60 border border-sky-400/35 text-[9.5px] font-semibold text-sky-200 tabular-nums"
                              >
                                {c.aiCompletedTechIds!.length} CN
                              </span>
                            )}
                            <span
                              title={formatMilitaryPowerFull(c.militaryPower)}
                              className="font-extrabold text-[#FDE68A] tabular-nums"
                            >
                              {formatMilitaryPower(c.militaryPower)} ({tier.unitLabel})
                            </span>
                            {!isPlayer && (
                              <button
                                type="button"
                                onClick={() => onFocusCountry(c)}
                                className="px-2 py-0.5 rounded bg-[#0D1D34] hover:bg-[#1C3A63] border border-[#C8A252]/40 text-[10px] text-sky-300 cursor-pointer"
                              >
                                Xem
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
