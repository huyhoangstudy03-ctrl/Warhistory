import { Building2, Compass, Gift, Handshake, Landmark, MapPin, Shield, Swords, TrendingUp, Users, X, Zap } from 'lucide-react';
import React from 'react';
import { getCitiesForCountry } from '../data/cities';
import {
  getBaseDailyIncomeByTier,
  getInitialMoneyByTier,
  getWealthTierLabel,
} from '../data/countryMetadata';
import {
  canCountryExtractOil,
  getCountryDeposits,
  RESOURCE_DEFS,
} from '../data/countryResources';
import { IDEOLOGY_DEFS } from '../data/techAndMilitary';
import {
  AI_TECH_CATALOG,
  formatGdpUsd,
  formatMilitaryPower,
  formatMilitaryPowerFull,
  getCountryPowerTier,
  getPowerStats,
  getRelationTierLabel,
  PEACE_DURATION_OPTIONS,
  RELATION_DECAY_DAYS,
} from '../game/simulation';
import { CountryRuntimeState, PeaceDurationDays, PeaceTreaty } from '../types/game';
import { CountryFlag } from './CountryFlag';
import { Resource2DIcon } from './GameHud';

interface CountryDetailCardProps {
  country: CountryRuntimeState;
  conquerorCountry?: CountryRuntimeState | null;
  peaceTreaty?: PeaceTreaty;
  totalDays: number;
  isPlayerCountry: boolean;
  onClose: () => void;
  onFocusCountry: (country: CountryRuntimeState) => void;
  onFocusPoint: (lon: number, lat: number, dist?: number) => void;
  onOpenNegotiation: (countryId: string) => void;
  onQuickImprove: (countryId: string) => void;
  onProposePeace?: (countryId: string, durationDays: PeaceDurationDays) => void;
  onSwitchLeaderCountry: (countryId: string) => void;
  onOpenPlayerCapital: () => void;
  onOpenInvasionPlanner: (countryId: string) => void;
}

const STATUS_STYLE: Record<CountryRuntimeState['status'], string> = {
  ally: 'bg-blue-600 text-white',
  friendly: 'bg-emerald-600 text-white',
  neutral: 'bg-slate-600 text-white',
  cool: 'bg-slate-500 text-white',
  tense: 'bg-amber-600 text-white',
  enemy: 'bg-red-700 text-white',
};

const TIER_STYLE: Record<CountryRuntimeState['wealthTier'], string> = {
  rich: 'bg-amber-500/20 text-[#FDE68A] border border-amber-400/50',
  medium: 'bg-sky-500/20 text-sky-200 border border-sky-400/50',
  poor: 'bg-slate-600/30 text-slate-200 border border-slate-400/40',
};

export const CountryDetailCard: React.FC<CountryDetailCardProps> = ({
  country,
  conquerorCountry = null,
  peaceTreaty,
  totalDays,
  isPlayerCountry,
  onClose,
  onFocusCountry,
  onFocusPoint,
  onOpenNegotiation,
  onQuickImprove,
  onProposePeace,
  onSwitchLeaderCountry,
  onOpenPlayerCapital,
  onOpenInvasionPlanner,
}) => {
  const [peaceDuration, setPeaceDuration] = React.useState<PeaceDurationDays>(360);
  const cities = getCitiesForCountry(country.id);
  const deposits = getCountryDeposits(
    country.id,
    country.centroidLon,
    country.centroidLat,
    country.region,
    country.wealthTier,
  );
  const power = getPowerStats(country.factories, country.hydroDams, country.thermalPlants);
  const daysToDecay = RELATION_DECAY_DAYS - (totalDays % RELATION_DECAY_DAYS);
  const tierLabel = getRelationTierLabel(country.relation);
  const wealthLabel = getWealthTierLabel(country.wealthTier);
  const startMoney = getInitialMoneyByTier(country.wealthTier);
  const baseDaily = getBaseDailyIncomeByTier(country.wealthTier);
  const canOil = canCountryExtractOil(country.id);
  const milTier = getCountryPowerTier(country.militaryPower);

  return (
    <div
      data-testid="country-detail-card"
      role="dialog"
      aria-label={`Thông tin chi tiết ${country.nameVi}`}
      className="fixed bottom-16 left-1/2 -translate-x-1/2 z-30 w-[min(480px,93vw)] max-h-[78vh] overflow-y-auto rounded-2xl bg-[#0D1D34] text-slate-100 border-2 border-[#C8A252] shadow-2xl p-4"
    >
      <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#C8A252]/35">
        <div className="flex items-center gap-3">
          {conquerorCountry ? (
            <div className="relative shrink-0">
              <CountryFlag
                iso2={conquerorCountry.iso2}
                className="w-12 h-8 rounded border-2 border-[#C8A252] shadow-sm"
                title={`Chủ quyền hiện tại: ${conquerorCountry.nameVi}`}
              />
              <CountryFlag
                iso2={country.iso2}
                className="w-6 h-4 rounded-[2px] border border-white/70 shadow absolute -bottom-1.5 -right-1.5"
                title={`Nước cũ trước khi bị xâm chiếm: ${country.nameVi}`}
              />
            </div>
          ) : (
            <CountryFlag
              iso2={country.iso2}
              className="w-12 h-8 rounded border border-white/30 shadow-sm"
              title={country.nameVi}
            />
          )}
          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <h2 className="text-base font-bold text-[#FDE68A] leading-tight">
                {conquerorCountry ? `${conquerorCountry.nameVi} (Đã sáp nhập)` : country.nameVi}
              </h2>
              <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${TIER_STYLE[country.wealthTier]}`}>
                {wealthLabel} (${startMoney.toLocaleString('en-US')} · +${baseDaily}/ngày)
              </span>
              {isPlayerCountry ? (
                <span className="px-2 py-0.5 rounded bg-[#C8A252] text-[#0D1D34] text-[10px] font-bold">
                  Quốc gia của bạn
                </span>
              ) : (
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-semibold tabular-nums ${STATUS_STYLE[country.status]}`}
                >
                  {tierLabel} ({country.relation}/100)
                </span>
              )}
            </div>
            <p className="text-xs text-slate-300 mt-0.5">
              {country.nameEn} · {country.region} · {IDEOLOGY_DEFS[country.ideology]?.nameVi}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng thông tin quốc gia"
          className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {conquerorCountry && (
        <div
          data-testid="conquered-former-banner"
          className="mt-2.5 px-3 py-2 rounded-lg bg-red-950/70 border border-[#C8A252]/70 flex items-center justify-between gap-2 text-xs"
        >
          <div className="flex items-center gap-2 min-w-0">
            <CountryFlag
              iso2={country.iso2}
              className="w-6 h-4 rounded-[2px] border border-white/40 shrink-0"
              title={country.nameVi}
            />
            <span className="text-amber-100 truncate">
              Nước cũ trước khi bị xâm chiếm: <strong className="text-[#FDE68A]">{country.nameVi}</strong>
            </span>
          </div>
          <span className="shrink-0 text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#C8A252] text-[#0D1D34]">
            Cờ mới: {conquerorCountry.nameVi}
          </span>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2 py-2.5 text-xs">
        <div className="rounded-lg bg-[#142947] p-2 border border-white/10">
          <div className="text-[10px] uppercase tracking-wide text-slate-400 flex items-center gap-1">
            <Landmark className="w-3 h-3 text-[#E7C66D]" /> Thủ đô
          </div>
          <div className="font-semibold text-white mt-0.5 truncate">{country.capital}</div>
        </div>
        <div className="rounded-lg bg-[#142947] p-2 border border-white/10">
          <div className="text-[10px] uppercase tracking-wide text-slate-400">
            {country.leaderTitle}
          </div>
          <div className="font-semibold text-white mt-0.5 truncate">{country.leaderName}</div>
        </div>
        <div className="rounded-lg bg-[#142947] p-2 border border-white/10">
          <div className="text-[10px] uppercase tracking-wide text-slate-400 flex items-center gap-1">
            <Users className="w-3 h-3 text-[#E7C66D]" /> Dân số
          </div>
          <div className="font-semibold text-white mt-0.5 tabular-nums">
            {country.populationM >= 1
              ? `${country.populationM.toFixed(1)} triệu`
              : `${Math.round(country.populationM * 1000)} nghìn`}
          </div>
        </div>
        <div className="rounded-lg bg-[#142947] p-2 border border-white/10">
          <div className="text-[10px] uppercase tracking-wide text-slate-400 flex items-center gap-1">
            <TrendingUp className="w-3 h-3 text-emerald-400" /> GDP danh nghĩa
          </div>
          <div className="font-semibold text-emerald-300 mt-0.5 tabular-nums">
            {formatGdpUsd(country.gdpB)} ({country.growthRate > 0 ? `+${country.growthRate}%` : `${country.growthRate}%`})
          </div>
        </div>
      </div>

      {/* Military Power Summary */}
      <div
        data-testid="detail-military-power"
        title={formatMilitaryPowerFull(country.militaryPower)}
        className="mb-2.5 px-2.5 py-2 rounded-lg bg-[#142947] border border-white/10 flex items-center justify-between text-[11px]"
      >
        <div className="flex items-center gap-1.5 text-rose-300 font-semibold">
          <Shield className="w-3.5 h-3.5 text-[#E7C66D]" />
          <span>Sức mạnh quân sự:</span>
          <strong className="text-[#FDE68A] tabular-nums text-xs">
            {formatMilitaryPower(country.militaryPower)}
          </strong>
        </div>
        <span
          className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
            milTier.tier === 'strong'
              ? 'bg-red-700/70 text-red-100'
              : milTier.tier === 'medium'
                ? 'bg-amber-600/40 text-amber-200'
                : 'bg-slate-600/50 text-slate-200'
          }`}
        >
          {milTier.label}
        </span>
      </div>

      {/* Power Grid Summary */}
      <div className="mb-2.5 px-2.5 py-2 rounded-lg bg-[#142947] border border-white/10 flex items-center justify-between text-[11px]">
        <div className="flex items-center gap-1.5 text-amber-300 font-semibold">
          <Zap className="w-3.5 h-3.5" />
          <span>
            Điện: {power.used}/{power.produced} điểm ({country.hydroDams} Thủy điện + {country.thermalPlants} Nhiệt điện)
          </span>
        </div>
        <span className="text-emerald-300 tabular-nums font-semibold">Dư {power.surplus}⚡</span>
      </div>

      {/* Resource Deposits & Factory Positions */}
      <div className="mb-2.5 p-2.5 rounded-lg bg-[#142947] border border-white/10">
        <div className="text-[10px] uppercase tracking-wide text-[#E7C66D] flex items-center gap-1 mb-1.5">
          <MapPin className="w-3 h-3" /> Tài nguyên & Vị trí mỏ (nhấn để định vị)
        </div>
        <div className="flex flex-wrap gap-1.5">
          {deposits.map((dep) => {
            const def = RESOURCE_DEFS[dep.type];
            const factoryCount = country.factories[dep.type] || 0;
            const oilBlocked = dep.type === 'oil' && !canOil;
            return (
              <button
                key={dep.id}
                type="button"
                onClick={() => onFocusPoint(dep.lon, dep.lat, 2.8)}
                title={`Vị trí: ${dep.locationName}`}
                className="px-2 py-1 rounded bg-[#0D1D34] hover:bg-[#19355C] border border-white/15 text-[10.5px] text-left cursor-pointer flex items-center gap-1.5"
              >
                <Resource2DIcon kind={dep.type} className="w-3.5 h-3.5 shrink-0" />
                <span className="font-semibold text-white">{def.nameVi}</span>
                <span className="text-slate-400 truncate max-w-[115px]">· {dep.locationName}</span>
                <span
                  className={`font-bold tabular-nums ${
                    oilBlocked ? 'text-amber-300' : 'text-emerald-300'
                  }`}
                >
                  {oilBlocked ? '(Chưa khai thác)' : `(${factoryCount} nhà máy)`}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Capitals & Cities list */}
      {cities.length > 0 && (
        <div className="mb-2.5 p-2.5 rounded-lg bg-[#142947] border border-white/10">
          <div className="text-[10px] uppercase tracking-wide text-[#E7C66D] flex items-center gap-1 mb-1.5">
            <Building2 className="w-3 h-3" /> Thủ đô & Thành phố tiêu biểu
          </div>
          <div className="flex flex-wrap gap-1.5">
            {cities.map((ct) => (
              <button
                key={ct.id}
                type="button"
                onClick={() => onFocusPoint(ct.lon, ct.lat, 2.6)}
                className={`px-2 py-0.5 rounded text-[11px] font-medium cursor-pointer ${
                  ct.isCapital
                    ? 'bg-[#C8A252]/20 text-[#FDE68A] border border-[#C8A252]/50'
                    : 'bg-slate-800 text-slate-200 border border-white/10 hover:bg-slate-700'
                }`}
              >
                {ct.isCapital ? '★ ' : ''}
                {ct.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {!isPlayerCountry && (
        <>
          <div className="mb-2.5 p-2 rounded-lg bg-[#142947] border border-sky-400/25 text-[10.5px] space-y-1">
            <div className="flex items-center justify-between text-sky-200 font-semibold">
              <span>Nghiên cứu &amp; Xây dựng AI</span>
              <span className="tabular-nums text-[#FDE68A]">
                {(country.aiCompletedTechIds || []).length} công nghệ
              </span>
            </div>
            <div className="text-slate-300 flex items-center justify-between gap-2">
              <span className="truncate">
                Đang nghiên cứu:{' '}
                <strong className="text-white">
                  {country.aiActiveTechId
                    ? AI_TECH_CATALOG.find((t) => t.id === country.aiActiveTechId)?.name ||
                      country.aiActiveTechId
                    : 'Hoàn tất / Chờ'}
                </strong>
              </span>
              {country.aiActiveTechId && (
                <span className="tabular-nums text-sky-300 shrink-0">
                  {country.aiTechProgressDays || 0} ngày
                </span>
              )}
            </div>
            {country.aiLastBuildSummary && (
              <div className="text-emerald-300/95 truncate">
                Công trình gần nhất: {country.aiLastBuildSummary}
              </div>
            )}
          </div>
          <div className="mb-2.5 text-[11px] text-slate-300 flex items-center justify-between px-1">
            <span>Mức quan hệ: {country.relation}/100 ({tierLabel})</span>
            <span className="text-slate-400 tabular-nums">Giảm -1 sau {daysToDecay} ngày</span>
          </div>
        </>
      )}

      {!isPlayerCountry && country.atWarWithPlayer && onProposePeace && (
        <div
          data-testid="detail-peace-proposal-box"
          className="mb-2.5 p-2.5 rounded-lg bg-emerald-950/65 border border-emerald-400/60 space-y-2"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-emerald-200 flex items-center gap-1.5">
              <Handshake className="w-3.5 h-3.5 text-emerald-300" />
              <span>Đang chiến tranh — Gửi đơn Hòa bình & Ngưng bắn</span>
            </span>
            <span className="text-[10px] font-semibold text-emerald-300 tabular-nums">
              70% đồng ý / 30% từ chối
            </span>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {PEACE_DURATION_OPTIONS.map((opt) => (
              <button
                key={opt.days}
                type="button"
                data-testid={`peace-duration-${opt.days}`}
                onClick={() => setPeaceDuration(opt.days)}
                className={`py-1 px-1.5 rounded text-[11px] font-bold cursor-pointer border ${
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
            data-testid="detail-propose-peace-btn"
            onClick={() => onProposePeace(country.id, peaceDuration)}
            className="w-full py-1.5 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-extrabold text-white flex items-center justify-center gap-1.5 cursor-pointer shadow"
          >
            <Handshake className="w-3.5 h-3.5" />
            <span>
              Gửi đơn Hòa bình ({PEACE_DURATION_OPTIONS.find((o) => o.days === peaceDuration)?.label})
            </span>
          </button>
        </div>
      )}

      {!isPlayerCountry && peaceTreaty && peaceTreaty.remainingDays > 0 && (
        <div
          data-testid="detail-active-truce-badge"
          className="mb-2.5 px-2.5 py-1.5 rounded-lg bg-sky-950/75 border border-sky-400/50 text-[11px] text-sky-200 font-semibold flex items-center justify-between"
        >
          <span>Hiệp ước Hòa bình ({peaceTreaty.durationLabel})</span>
          <span className="text-[#FDE68A] tabular-nums">Còn {peaceTreaty.remainingDays} ngày</span>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 pt-1">
        <button
          type="button"
          onClick={() => onFocusCountry(country)}
          className="flex-1 min-w-[90px] px-3 py-2 rounded-lg bg-[#19355C] hover:bg-[#214575] border border-[#C8A252]/60 text-xs font-semibold text-[#FDE68A] flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Compass className="w-3.5 h-3.5" />
          <span>Bay tới</span>
        </button>

        {isPlayerCountry ? (
          <button
            type="button"
            onClick={onOpenPlayerCapital}
            data-testid="detail-open-capital-3d"
            className="flex-[2] min-w-[180px] px-3 py-2 rounded-lg bg-gradient-to-b from-[#DFB654] to-[#AE8129] hover:from-[#ECC96C] hover:to-[#C59638] text-xs font-extrabold text-[#1A1205] flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
          >
            <Landmark className="w-4 h-4" />
            <span>Vào Khu quản lí Thủ đô 3D</span>
          </button>
        ) : (
          <>
            <button
              type="button"
              disabled={country.goodwillSent}
              onClick={() => onQuickImprove(country.id)}
              data-testid="detail-goodwill-btn"
              className={`flex-1 min-w-[120px] px-3 py-2 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 ${
                country.goodwillSent
                  ? 'bg-slate-800 border-slate-600 text-slate-400 cursor-not-allowed'
                  : 'bg-[#19355C] hover:bg-[#214575] border-[#C8A252]/60 text-emerald-300 cursor-pointer'
              }`}
            >
              <Handshake className="w-3.5 h-3.5" />
              <span>{country.goodwillSent ? 'Đã thiện chí (1/1)' : 'Thiện chí (0đ · 1 lần)'}</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenNegotiation(country.id)}
              className="flex-1 min-w-[115px] px-3 py-2 rounded-lg bg-[#C8A252] hover:bg-[#DFB964] text-xs font-bold text-[#0D1D34] flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Gift className="w-3.5 h-3.5" />
              <span>Đàm phán & Viện trợ</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenInvasionPlanner(country.id)}
              className="flex-1 min-w-[115px] px-3 py-2 rounded-lg bg-red-800 hover:bg-red-700 border border-red-400/50 text-xs font-bold text-white flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Swords className="w-3.5 h-3.5" />
              <span>Xâm chiếm từng tỉnh</span>
            </button>
            <button
              type="button"
              onClick={() => onSwitchLeaderCountry(country.id)}
              className="w-full px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/15 text-[11px] font-medium text-slate-300 cursor-pointer"
            >
              Chuyển sang lãnh đạo {country.nameVi}
            </button>
          </>
        )}
      </div>
    </div>
  );
};
