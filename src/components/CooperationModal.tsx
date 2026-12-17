import {
  Building2,
  CheckCircle2,
  Crown,
  Handshake,
  Landmark,
  Search,
  Shield,
  Star,
  Users,
  X,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { IDEOLOGY_DEFS } from '../data/techAndMilitary';
import {
  EMBASSY_COST_DIP,
  EMBASSY_COST_USD,
  evaluateMergerReadiness,
  formatGdpUsd,
  formatMilitaryPowerFull,
  formatUsd,
  getRelationTierLabel,
  hasActiveBan,
  MERGER_COST_DIP,
  MERGER_COST_USD,
} from '../game/simulation';
import { CountryRuntimeState, GameState } from '../types/game';
import { CountryFlag } from './CountryFlag';

interface CooperationModalProps {
  gameState: GameState;
  initialPartnerId?: string | null;
  onBuildEmbassy: (countryId: string) => void;
  onOpenNegotiation: (countryId: string) => void;
  onRequestMerger: (countryId: string) => void;
  onClose: () => void;
}

export const CooperationModal: React.FC<CooperationModalProps> = ({
  gameState,
  initialPartnerId,
  onBuildEmbassy,
  onOpenNegotiation,
  onRequestMerger,
  onClose,
}) => {
  const activeForeignCountries = useMemo(
    () =>
      Object.values(gameState.countries)
        .filter((c) => c.id !== gameState.playerCountryId && !c.mergedIntoCountryId)
        .sort((a, b) => {
          const scoreA =
            (a.hasAlliance ? 300 : 0) +
            (a.hasTradePact ? 180 : 0) +
            (a.hasEmbassy ? 120 : 0) +
            a.relation;
          const scoreB =
            (b.hasAlliance ? 300 : 0) +
            (b.hasTradePact ? 180 : 0) +
            (b.hasEmbassy ? 120 : 0) +
            b.relation;
          return scoreB - scoreA || b.gdpB - a.gdpB;
        }),
    [gameState.countries, gameState.playerCountryId],
  );

  const cooperatingAndFriendly = useMemo(
    () =>
      activeForeignCountries.filter(
        (c) => c.hasAlliance || c.hasTradePact || c.hasEmbassy || c.relation >= 60,
      ),
    [activeForeignCountries],
  );

  const mergedCountries = useMemo(
    () =>
      Object.values(gameState.countries).filter(
        (c) => c.mergedIntoCountryId === gameState.playerCountryId,
      ),
    [gameState.countries, gameState.playerCountryId],
  );

  const [listFilter, setListFilter] = useState<'friendly' | 'all'>(() =>
    cooperatingAndFriendly.length > 0 ? 'friendly' : 'all',
  );
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedId, setSelectedId] = useState<string>(() => {
    if (
      initialPartnerId &&
      gameState.countries[initialPartnerId] &&
      initialPartnerId !== gameState.playerCountryId &&
      !gameState.countries[initialPartnerId].mergedIntoCountryId
    ) {
      return initialPartnerId;
    }
    return cooperatingAndFriendly[0]?.id ?? activeForeignCountries[0]?.id ?? '';
  });

  const partner: CountryRuntimeState | undefined =
    (gameState.countries[selectedId] && !gameState.countries[selectedId].mergedIntoCountryId
      ? gameState.countries[selectedId]
      : undefined) ??
    cooperatingAndFriendly[0] ??
    activeForeignCountries[0];

  const displayedList = useMemo(() => {
    const base = listFilter === 'friendly' ? cooperatingAndFriendly : activeForeignCountries;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (c) =>
        c.nameVi.toLowerCase().includes(q) ||
        c.nameEn.toLowerCase().includes(q) ||
        c.capital.toLowerCase().includes(q),
    );
  }, [listFilter, cooperatingAndFriendly, activeForeignCountries, searchQuery]);

  const gdpRank = useMemo(() => {
    if (!partner) return 1;
    const sorted = Object.values(gameState.countries)
      .filter((c) => !c.mergedIntoCountryId)
      .sort((a, b) => b.gdpB - a.gdpB);
    const idx = sorted.findIndex((c) => c.id === partner.id);
    return idx >= 0 ? idx + 1 : 1;
  }, [gameState.countries, partner]);

  if (!partner) return null;

  const relationStars = Math.max(1, Math.min(5, Math.round(partner.relation / 20)));
  const powerStars =
    partner.militaryPower >= 1_000_000_000
      ? 5
      : partner.militaryPower >= 200_000_000
        ? 4
        : partner.militaryPower >= 10_000_000
          ? 3
          : partner.militaryPower >= 500_000
            ? 2
            : 1;

  const ideoDef = IDEOLOGY_DEFS[partner.ideology] ?? IDEOLOGY_DEFS.republic;
  const isEmbargoed =
    hasActiveBan(gameState, gameState.playerCountryId, 'embargo') ||
    hasActiveBan(gameState, partner.id, 'embargo');

  const mergerReadiness = evaluateMergerReadiness(gameState, partner.id);

  const statusParts: string[] = [];
  if (partner.hasAlliance) statusParts.push('Liên minh chiến lược');
  else if (partner.hasTradePact) statusParts.push('Đang phát triển tích cực');
  else if (partner.relation >= 60) statusParts.push('Thân thiện sẵn sàng hợp tác');
  else if (partner.relation <= 25) statusParts.push('Quan hệ căng thẳng');
  else statusParts.push('Bình thường');

  if (partner.hasEmbassy) statusParts.push('Đã thiết lập Đại sứ quán');
  if (partner.hasTradePact) statusParts.push('Hiệp ước thương mại có hiệu lực');
  if (isEmbargoed) statusParts.push('Đang bị cấm vận');

  return (
    <div
      data-testid="cooperation-modal"
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/70 backdrop-blur-[2px] p-3 sm:p-5 pointer-events-auto"
    >
      <div className="relative w-full max-w-5xl max-h-[92vh] flex flex-col">
        {/* Top Crest Emblem */}
        <div className="flex justify-center -mb-5 relative z-20 pointer-events-none">
          <div className="w-14 h-12 flex items-center justify-center">
            <svg viewBox="0 0 80 70" className="w-14 h-12 drop-shadow-[0_4px_10px_rgba(0,0,0,0.85)]" aria-hidden="true">
              <line x1="18" y1="54" x2="62" y2="10" stroke="#DFB654" strokeWidth="4.5" strokeLinecap="round" />
              <line x1="62" y1="54" x2="18" y2="10" stroke="#DFB654" strokeWidth="4.5" strokeLinecap="round" />
              <path
                d="M40 12 L58 20 V38 C58 50 40 60 40 60 C40 60 22 50 22 38 V20 Z"
                fill="#112540"
                stroke="#DFB654"
                strokeWidth="3"
              />
              <polygon
                points="40,22 43.8,31.2 53.5,32 46,38.4 48.3,48 40,42.8 31.7,48 34,38.4 26.5,32 36.2,31.2"
                fill="#FDE047"
              />
            </svg>
          </div>
        </div>

        {/* Main Ornate Modal Frame */}
        <div className="relative rounded-2xl bg-gradient-to-b from-[#0E2038] via-[#0B192D] to-[#081322] border-2 border-[#C8A252] shadow-[0_24px_70px_rgba(0,0,0,0.85)] text-white overflow-hidden flex flex-col">
          {/* Top Header Ribbon */}
          <div className="relative px-6 pt-6 pb-3 border-b border-[#C8A252]/40 bg-gradient-to-r from-[#0A182B] via-[#132C4E] to-[#0A182B] text-center">
            <h2 className="text-xl sm:text-2xl font-black tracking-wider text-[#FDE68A] uppercase drop-shadow">
              HỢP TÁC QUỐC TẾ &amp; SÁP NHẬP
            </h2>
            <p className="text-[11px] sm:text-xs font-semibold tracking-widest text-slate-300 uppercase mt-0.5">
              CÁC QUỐC GIA HỢP TÁC, QUAN HỆ TỐT &amp; HIỆP ƯỚC HỢP NHẤT QUỐC GIA
            </p>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng hợp tác quốc tế"
              className="absolute top-3.5 right-3.5 w-8 h-8 rounded-md bg-[#122643] hover:bg-[#1C3860] border border-[#C8A252]/80 text-[#FDE68A] flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-4 sm:p-5 space-y-3.5 overflow-y-auto">
            {/* Multi-Country Cooperating & Good Relations Directory */}
            <div
              data-testid="coop-partners-directory"
              className="rounded-xl bg-[#0A182B]/90 border border-[#C8A252]/65 p-3 space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    data-testid="coop-filter-friendly"
                    onClick={() => setListFilter('friendly')}
                    className={`px-3 py-1 rounded-full text-xs font-bold border cursor-pointer transition-all ${
                      listFilter === 'friendly'
                        ? 'bg-[#C8A252] text-[#0A182B] border-[#FEF08A]'
                        : 'bg-[#122643] text-slate-200 border-white/15 hover:border-[#C8A252]/60'
                    }`}
                  >
                    Đang hợp tác &amp; Quan hệ tốt ({cooperatingAndFriendly.length})
                  </button>
                  <button
                    type="button"
                    data-testid="coop-filter-all"
                    onClick={() => setListFilter('all')}
                    className={`px-3 py-1 rounded-full text-xs font-bold border cursor-pointer transition-all ${
                      listFilter === 'all'
                        ? 'bg-[#C8A252] text-[#0A182B] border-[#FEF08A]'
                        : 'bg-[#122643] text-slate-200 border-white/15 hover:border-[#C8A252]/60'
                    }`}
                  >
                    Tất cả quốc gia ({activeForeignCountries.length})
                  </button>
                </div>

                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#142A49] border border-[#C8A252]/40 w-full sm:w-60">
                  <Search className="w-3.5 h-3.5 text-[#E7C66D] shrink-0" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Tìm quốc gia đối tác..."
                    className="w-full bg-transparent text-xs text-white placeholder-slate-400 focus:outline-none"
                  />
                </div>
              </div>

              {displayedList.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-44 overflow-y-auto pr-1">
                  {displayedList.map((c) => {
                    const isSelected = c.id === partner.id;
                    const cMerger = evaluateMergerReadiness(gameState, c.id);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        data-testid={`coop-country-card-${c.id}`}
                        onClick={() => setSelectedId(c.id)}
                        className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border text-left cursor-pointer transition-all ${
                          isSelected
                            ? 'bg-[#C8A252]/25 border-[#FDE047] shadow-[0_0_12px_rgba(253,224,71,0.2)]'
                            : 'bg-[#10223B] border-white/10 hover:bg-[#173154] hover:border-[#C8A252]/50'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <CountryFlag iso2={c.iso2} className="w-7 h-5 rounded-[2px] shrink-0 border border-white/20" />
                          <div className="min-w-0">
                            <div className="text-xs font-extrabold text-white truncate">
                              {c.nameVi}
                            </div>
                            <div className="flex flex-wrap items-center gap-1 mt-0.5">
                              {c.hasAlliance && (
                                <span className="px-1.5 py-0.2 rounded bg-amber-500/25 border border-amber-400/50 text-[9px] font-bold text-amber-200">
                                  Liên minh
                                </span>
                              )}
                              {c.hasTradePact && (
                                <span className="px-1.5 py-0.2 rounded bg-emerald-500/20 border border-emerald-400/40 text-[9px] font-bold text-emerald-200">
                                  Thương mại
                                </span>
                              )}
                              {c.hasEmbassy && (
                                <span className="px-1.5 py-0.2 rounded bg-sky-500/20 border border-sky-400/40 text-[9px] font-bold text-sky-200">
                                  ĐSQ
                                </span>
                              )}
                              {!c.hasAlliance && !c.hasTradePact && !c.hasEmbassy && c.relation >= 60 && (
                                <span className="px-1.5 py-0.2 rounded bg-emerald-500/15 text-[9px] font-semibold text-emerald-300">
                                  Thân thiện
                                </span>
                              )}
                              {cMerger.eligible && (
                                <span className="px-1.5 py-0.2 rounded bg-yellow-400/25 border border-yellow-300/60 text-[9px] font-bold text-yellow-200">
                                  Có thể sáp nhập
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div
                            className={`text-xs font-black tabular-nums ${
                              c.relation >= 70
                                ? 'text-emerald-300'
                                : c.relation >= 50
                                  ? 'text-amber-200'
                                  : 'text-rose-300'
                            }`}
                          >
                            {c.relation}/100
                          </div>
                          <div className="text-[9.5px] text-slate-400 tabular-nums">
                            {formatGdpUsd(c.gdpB)}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="py-4 px-3 rounded-lg bg-[#0D1E36] border border-white/10 text-center space-y-2">
                  <p className="text-xs text-slate-300">
                    {listFilter === 'friendly'
                      ? 'Chưa có quốc gia nào đạt quan hệ ≥ 60 hoặc ký kết hợp tác. Hãy chuyển sang "Tất cả quốc gia" để xây Đại sứ quán hoặc viện trợ tăng quan hệ.'
                      : 'Không tìm thấy quốc gia phù hợp với từ khóa tìm kiếm.'}
                  </p>
                  {listFilter === 'friendly' && (
                    <button
                      type="button"
                      onClick={() => setListFilter('all')}
                      className="px-3 py-1 rounded-lg bg-[#C8A252] text-[#0A182B] text-xs font-bold cursor-pointer"
                    >
                      Xem tất cả quốc gia
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Selected Partner Overview Ornate Card */}
            <div className="rounded-xl bg-gradient-to-r from-[#0F233D] via-[#132B4A] to-[#0F233D] border-2 border-[#C8A252]/80 p-4 shadow-inner grid grid-cols-1 md:grid-cols-12 gap-3.5 items-center">
              {/* Flag & Country Name */}
              <div className="md:col-span-4 flex items-center gap-3 md:border-r md:border-[#C8A252]/30 md:pr-3">
                <div className="flex flex-col items-center shrink-0">
                  <span className="text-[10px] font-semibold text-slate-300 mb-1">Cờ nước</span>
                  <div className="relative p-1.5 rounded-xl bg-[#091526] border-2 border-[#DFB654] shadow">
                    <CountryFlag iso2={partner.iso2} className="w-18 h-12 rounded shadow" />
                  </div>
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] text-slate-300">Quốc gia đang chọn:</div>
                  <div className="text-base sm:text-lg font-black text-white uppercase tracking-wide truncate">
                    {partner.nameVi}
                  </div>
                  <div className="text-xs font-semibold text-[#FDE68A]">{ideoDef.nameVi}</div>
                  {partner.hasEmbassy && (
                    <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-[10px] font-bold text-emerald-200">
                      <Landmark className="w-3 h-3" /> Có Đại sứ quán
                    </span>
                  )}
                </div>
              </div>

              {/* Quan hệ */}
              <div className="md:col-span-4 rounded-xl bg-[#0C1B30]/90 border border-[#C8A252]/40 p-2.5 flex flex-col justify-between">
                <div className="text-[11px] font-semibold text-slate-300 text-center mb-1">
                  Quan hệ song phương
                </div>
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-full bg-[#163156] border border-[#C8A252]/70 flex items-center justify-center shrink-0">
                    <Handshake className="w-5 h-5 text-[#FDE047]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-extrabold text-white uppercase leading-tight">
                      {getRelationTierLabel(partner.relation)} ({partner.relation}/100)
                    </div>
                    <div className="flex items-center gap-0.5 mt-1">
                      {Array.from({ length: 5 }).map((_, idx) => (
                        <Star
                          key={idx}
                          className={`w-3.5 h-3.5 ${
                            idx < relationStars
                              ? 'text-[#FDE047] fill-[#FDE047]'
                              : 'text-slate-600'
                          }`}
                        />
                      ))}
                    </div>
                    <div className="mt-1 h-1.5 rounded-full bg-slate-800 border border-[#C8A252]/40 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-[#C8A252] to-[#FDE047]"
                        style={{ width: `${Math.max(4, partner.relation)}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* GDP + Hạng */}
              <div className="md:col-span-2 rounded-xl bg-[#0C1B30]/90 border border-[#C8A252]/40 p-2.5 text-center flex flex-col items-center justify-center">
                <div className="text-[11px] font-semibold text-slate-300 mb-1">GDP</div>
                <div className="text-base font-black text-white tabular-nums">
                  {formatGdpUsd(partner.gdpB)}
                </div>
                <div className="text-[11px] text-[#FDE68A]">Hạng: {gdpRank}</div>
              </div>

              {/* Sức mạnh */}
              <div className="md:col-span-2 rounded-xl bg-[#0C1B30]/90 border border-[#C8A252]/40 p-2.5 text-center flex flex-col items-center justify-center">
                <div className="text-[11px] font-semibold text-slate-300 mb-1">Quân lực</div>
                <div className="flex items-center gap-1">
                  <Shield className="w-4 h-4 text-[#FDE047]" />
                  <span className="text-xs font-black text-white tabular-nums">
                    {formatMilitaryPowerFull(partner.militaryPower)}
                  </span>
                </div>
                <div className="flex items-center gap-0.5 mt-1">
                  {Array.from({ length: 5 }).map((_, idx) => (
                    <Star
                      key={idx}
                      className={`w-3 h-3 ${
                        idx < powerStars ? 'text-[#FDE047] fill-[#FDE047]' : 'text-slate-600'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Action Buttons Row (Embassy, Negotiation, Merger) */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <button
                type="button"
                data-testid="build-embassy-btn"
                disabled={Boolean(partner.hasEmbassy) || isEmbargoed}
                onClick={() => onBuildEmbassy(partner.id)}
                className={`relative flex items-center gap-3 px-3.5 py-3 rounded-xl border-2 text-left transition-all ${
                  partner.hasEmbassy
                    ? 'bg-emerald-950/60 border-emerald-500/60 text-emerald-200 cursor-default'
                    : isEmbargoed
                      ? 'bg-slate-800/70 border-slate-600 text-slate-400 cursor-not-allowed'
                      : 'bg-gradient-to-r from-[#8E6822] via-[#B58932] to-[#7D5B1C] hover:brightness-110 border-[#FDE68A] text-white shadow-lg cursor-pointer active:scale-[0.99]'
                }`}
              >
                <div className="w-10 h-10 rounded-lg bg-[#0D1D34]/50 border border-[#FDE68A]/70 flex items-center justify-center shrink-0">
                  <Building2 className="w-5 h-5 text-[#FEF08A]" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs sm:text-sm font-black uppercase tracking-wide text-white">
                    {partner.hasEmbassy ? 'ĐÃ CÓ ĐẠI SỨ QUÁN' : 'XÂY ĐẠI SỨ QUÁN'}
                  </div>
                  <div className="text-[10.5px] text-[#FEF3C7] mt-0.5 leading-snug">
                    {partner.hasEmbassy
                      ? 'Đang hoạt động (+12 quan hệ)'
                      : `${formatUsd(EMBASSY_COST_USD)} · ${EMBASSY_COST_DIP} ĐNG (+12 QH)`}
                  </div>
                </div>
              </button>

              <button
                type="button"
                data-testid="coop-negotiate-btn"
                onClick={() => onOpenNegotiation(partner.id)}
                className="relative flex items-center gap-3 px-3.5 py-3 rounded-xl bg-gradient-to-r from-[#1A4278] via-[#24599E] to-[#173968] hover:brightness-110 border-2 border-[#7DD3FC] text-left text-white shadow-lg cursor-pointer transition-all active:scale-[0.99]"
              >
                <div className="w-10 h-10 rounded-lg bg-[#0D1D34]/60 border border-[#BAE6FD]/70 flex items-center justify-center shrink-0">
                  <Handshake className="w-5 h-5 text-[#BAE6FD]" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs sm:text-sm font-black uppercase tracking-wide text-white">
                    ĐÀM PHÁN
                  </div>
                  <div className="text-[10.5px] text-sky-100 mt-0.5 leading-snug">
                    Thương nghị hiệp ước, viện trợ &amp; liên minh
                  </div>
                </div>
              </button>

              <button
                type="button"
                data-testid="coop-merge-btn"
                onClick={() => onRequestMerger(partner.id)}
                title={mergerReadiness.reasons.join(' | ')}
                className={`relative flex items-center gap-3 px-3.5 py-3 rounded-xl border-2 text-left transition-all cursor-pointer active:scale-[0.99] ${
                  mergerReadiness.eligible
                    ? 'bg-gradient-to-r from-[#14532D] via-[#15803D] to-[#166534] hover:brightness-110 border-emerald-300 text-white shadow-lg'
                    : 'bg-gradient-to-r from-[#3B260E] via-[#4D3314] to-[#3B260E] hover:brightness-110 border-[#DFB654]/75 text-amber-100'
                }`}
              >
                <div className="w-10 h-10 rounded-lg bg-[#0D1D34]/60 border border-[#FDE047]/70 flex items-center justify-center shrink-0">
                  <Crown className="w-5 h-5 text-[#FDE047]" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs sm:text-sm font-black uppercase tracking-wide text-white flex items-center gap-1.5">
                    <span>YÊU CẦU SÁP NHẬP</span>
                    {mergerReadiness.eligible && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />}
                  </div>
                  <div className="text-[10px] mt-0.5 leading-snug text-amber-100">
                    Điểm hợp nhất: <strong>{mergerReadiness.score}/{mergerReadiness.threshold}đ</strong> ·{' '}
                    {formatUsd(MERGER_COST_USD)} · {MERGER_COST_DIP} ĐNG
                  </div>
                  <div className="text-[9.5px] text-slate-300 truncate mt-0.5">
                    Quân lực {mergerReadiness.powerRatio.toFixed(1)}x · {mergerReadiness.eligible ? 'Đủ điều kiện thành 1 nước' : 'Cần QH ≥ 70 & sức mạnh áp đảo'}
                  </div>
                </div>
              </button>
            </div>

            {/* Merged Countries Strip (if any) */}
            {mergedCountries.length > 0 && (
              <div className="rounded-lg bg-emerald-950/35 border border-emerald-500/45 px-3 py-2 flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1 font-bold text-emerald-300">
                  <Users className="w-3.5 h-3.5" /> Đã sáp nhập ({mergedCountries.length}):
                </span>
                {mergedCountries.map((mc) => (
                  <span
                    key={mc.id}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#0D1D34] border border-emerald-400/40 text-[11px] text-white"
                  >
                    <CountryFlag iso2={mc.iso2} className="w-3.5 h-2.5 rounded-[1px]" />
                    <span>{mc.nameVi}</span>
                  </span>
                ))}
              </div>
            )}

            {/* Bottom Cooperation Status Strip */}
            <div className="rounded-lg bg-[#091526] border border-[#C8A252]/50 px-4 py-2 text-center text-xs font-semibold text-[#FDE68A]">
              Tình trạng hợp tác ({partner.nameVi}): {statusParts.join(' | ')}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
