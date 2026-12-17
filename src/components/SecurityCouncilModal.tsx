import {
  AlertTriangle,
  Award,
  Ban,
  Check,
  Clock,
  Coins,
  Crosshair,
  Factory,
  FlaskConical,
  Globe2,
  ScrollText,
  Search,
  ShieldAlert,
  Ship,
  Swords,
  ThumbsDown,
  ThumbsUp,
  X,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { IDEOLOGY_DEFS } from '../data/techAndMilitary';
import {
  COUNCIL_BAN_DEFS,
  COUNCIL_DURATION_OPTIONS,
  evaluateCouncilVotes,
  formatCouncilDuration,
  formatUsd,
  getRelationTierLabel,
  hasAuthorizedInvasion,
  INVASION_AUTH_COST_DIP,
  INVASION_AUTH_COST_USD,
  PERMANENT_DELIBERATION_DAYS,
} from '../game/simulation';
import {
  CouncilBanType,
  CouncilChamber,
  CouncilDurationDays,
  GameState,
  NonPermanentBanType,
  PermanentBanType,
} from '../types/game';
import { CountryFlag } from './CountryFlag';

interface SecurityCouncilModalProps {
  gameState: GameState;
  initialTargetId?: string | null;
  onProposeBan: (
    chamber: CouncilChamber,
    banType: CouncilBanType,
    targetCountryId: string,
    durationDays: CouncilDurationDays,
  ) => void;
  onAuthorizeInvasion: (
    targetCountryId: string,
    durationDays: CouncilDurationDays,
  ) => void;
  onVoteProposal: (proposalId: string, vote: 'yes' | 'no') => void;
  onFinalizePermanentProposal?: (proposalId: string) => void;
  onAppealBan: (banId: string, chamber: CouncilChamber) => void;
  onPassLegacyResolution: (
    resolutionType: 'peacekeeping' | 'ceasefire' | 'humanitarian',
    conflictId?: string,
  ) => void;
  onClose: () => void;
}

const PERMANENT_BAN_BUTTONS: Array<{
  type: PermanentBanType;
  label: string;
  subLabel: string;
  icon: React.ReactNode;
}> = [
  {
    type: 'war_ban',
    label: 'CẤM CHIẾN TRANH',
    subLabel: 'Cấm TẤT CẢ các nước chiến tranh đến khi hết hạn',
    icon: <Swords className="w-6 h-6 text-rose-400" />,
  },
  {
    type: 'research_ban',
    label: 'CẤM NGHIÊN CỨU',
    subLabel: 'Đình chỉ tiến độ công nghệ',
    icon: <FlaskConical className="w-6 h-6 text-sky-300" />,
  },
  {
    type: 'military_ban',
    label: 'CẤM QUÂN SỰ',
    subLabel: 'Cấm tuyển quân & cắt giảm 25% lực lượng',
    icon: <ShieldAlert className="w-6 h-6 text-amber-300" />,
  },
  {
    type: 'embargo',
    label: 'CẤM VẬN',
    subLabel: 'Phong tỏa giao thương & viện trợ',
    icon: <Ship className="w-6 h-6 text-orange-300" />,
  },
];

const NON_PERMANENT_BAN_BUTTONS: Array<{
  type: NonPermanentBanType;
  label: string;
  subLabel: string;
  icon: React.ReactNode;
}> = [
  {
    type: 'war_ban',
    label: 'CẤM CHIẾN TRANH',
    subLabel: 'Cấm TẤT CẢ các nước chiến tranh đến khi hết hạn',
    icon: <Swords className="w-6 h-6 text-rose-400" />,
  },
  {
    type: 'production_ban',
    label: 'CẤM SẢN XUẤT VŨ KHÍ',
    subLabel: 'Khóa sản xuất vũ khí & khí tài quân sự',
    icon: <Factory className="w-6 h-6 text-amber-400" />,
  },
  {
    type: 'economic_ban',
    label: 'CẤM KINH TẾ',
    subLabel: 'Giảm 60% ngân sách & suy giảm GDP',
    icon: <Coins className="w-6 h-6 text-yellow-300" />,
  },
];

export const SecurityCouncilModal: React.FC<SecurityCouncilModalProps> = ({
  gameState,
  initialTargetId,
  onProposeBan,
  onAuthorizeInvasion,
  onVoteProposal,
  onFinalizePermanentProposal,
  onAppealBan,
  onPassLegacyResolution,
  onClose,
}) => {
  const [chamber, setChamber] = useState<CouncilChamber>('permanent');
  const [durationDays, setDurationDays] = useState<CouncilDurationDays>(450);

  const foreignCountries = useMemo(
    () =>
      Object.values(gameState.countries)
        .filter((c) => c.id !== gameState.playerCountryId && !c.mergedIntoCountryId)
        .sort((a, b) => a.relation - b.relation || b.gdpB - a.gdpB),
    [gameState.countries, gameState.playerCountryId],
  );

  const [targetId, setTargetId] = useState<string>(() => {
    if (
      initialTargetId &&
      gameState.countries[initialTargetId] &&
      initialTargetId !== gameState.playerCountryId &&
      !gameState.countries[initialTargetId].mergedIntoCountryId
    ) {
      return initialTargetId;
    }
    return foreignCountries[0]?.id ?? '';
  });
  const [targetPickerOpen, setTargetPickerOpen] = useState(false);
  const [targetSearch, setTargetSearch] = useState('');
  const [appealDrawerOpen, setAppealDrawerOpen] = useState(false);
  const [nationSearch, setNationSearch] = useState('');

  const target =
    (gameState.countries[targetId] && !gameState.countries[targetId].mergedIntoCountryId
      ? gameState.countries[targetId]
      : undefined) ?? foreignCountries[0];

  const filteredTargets = useMemo(() => {
    const q = targetSearch.trim().toLowerCase();
    if (!q) return foreignCountries;
    return foreignCountries.filter(
      (c) => c.nameVi.toLowerCase().includes(q) || c.nameEn.toLowerCase().includes(q),
    );
  }, [foreignCountries, targetSearch]);

  const voteEval = useMemo(() => {
    if (!target) return null;
    return evaluateCouncilVotes(
      gameState,
      chamber,
      gameState.playerCountryId,
      target.id,
      'yes',
    );
  }, [gameState, chamber, target]);

  const displayedBallots = useMemo(() => {
    if (!voteEval) return [];
    const q = nationSearch.trim().toLowerCase();
    if (chamber === 'permanent' || !q) return voteEval.ballots;
    return voteEval.ballots.filter((b) => b.nameVi.toLowerCase().includes(q));
  }, [voteEval, chamber, nationSearch]);

  const pendingProposals = useMemo(
    () => (gameState.councilProposals || []).filter((p) => !p.resolved),
    [gameState.councilProposals],
  );
  const activeBans = gameState.activeBans || [];
  const activeGlobalWarBan = activeBans.find((b) => b.banType === 'war_ban');
  const authorizedInvasions = gameState.authorizedInvasions || [];
  const targetBans = target
    ? activeBans.filter((b) => b.banType === 'war_ban' || b.targetCountryId === target.id)
    : [];
  const targetAuth = target
    ? authorizedInvasions.find((a) => a.targetCountryId === target.id && a.remainingDays > 0)
    : undefined;
  const playerBans = activeBans.filter(
    (b) => b.banType === 'war_ban' || b.targetCountryId === gameState.playerCountryId,
  );
  const openConflicts = (gameState.conflicts || []).filter((c) => !c.resolved);

  if (!target || !voteEval) return null;

  const targetIdeo = IDEOLOGY_DEFS[target.ideology] ?? IDEOLOGY_DEFS.republic;
  const durationLabel = formatCouncilDuration(durationDays);
  const chamberButtons =
    chamber === 'permanent' ? PERMANENT_BAN_BUTTONS : NON_PERMANENT_BAN_BUTTONS;
  const isInvasionAuthorized = hasAuthorizedInvasion(gameState, target.id);
  const formatIssuerBadge = (c: CouncilChamber) =>
    c === 'permanent' ? '5 Ủy viên Thường trực' : 'Hội đồng Không thường trực (Cả nước)';

  return (
    <div
      data-testid="security-council-modal"
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-2.5 sm:p-4 pointer-events-auto"
    >
      <div className="relative w-full max-w-6xl max-h-[92vh] flex flex-col">
        {/* Top Ornate Crest */}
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
        <div className="relative rounded-2xl bg-gradient-to-b from-[#0E2038] via-[#0B192D] to-[#081322] border-2 border-[#C8A252] shadow-[0_24px_70px_rgba(0,0,0,0.88)] text-white overflow-hidden flex flex-col">
          {/* Header */}
          <div className="relative px-6 pt-6 pb-3 border-b border-[#C8A252]/40 bg-gradient-to-r from-[#0A182B] via-[#132C4E] to-[#0A182B] text-center">
            <h2 className="text-lg sm:text-2xl font-black tracking-wider text-[#FDE68A] uppercase">
              HỘI ĐỒNG QUYẾT NGHỊ QUỐC TẾ
            </h2>
            <p className="text-[11px] font-semibold tracking-widest text-slate-300 uppercase mt-0.5">
              {chamber === 'permanent'
                ? `5 ĐẠI BIỂU THƯỜNG TRỰC · XÉT THUẬN / CHỐNG TRONG ${PERMANENT_DELIBERATION_DAYS} NGÀY (ĐẠT ≥ 3 PHIẾU)`
                : 'KHÔNG THƯỜNG TRỰC (TẤT CẢ CÁC NƯỚC) · BẠN ĐƯỢC QUYỀN DUYỆT ĐỒNG Ý / KHÔNG ĐỒNG Ý'}
            </p>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng hội đồng quốc tế"
              className="absolute top-3.5 right-3.5 w-8 h-8 rounded-md bg-[#122643] hover:bg-[#1C3860] border border-[#C8A252]/80 text-[#FDE68A] flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Chamber Tabs */}
            <div className="mt-3 flex items-center justify-center gap-3">
              <button
                type="button"
                data-testid="council-tab-permanent"
                onClick={() => setChamber('permanent')}
                className={`px-5 py-1.5 rounded-full border-2 text-xs font-black tracking-wider uppercase cursor-pointer transition-all ${
                  chamber === 'permanent'
                    ? 'bg-gradient-to-r from-[#8E6822] via-[#C89D3D] to-[#8E6822] border-[#FEF08A] text-white shadow-[0_0_16px_rgba(223,182,84,0.45)]'
                    : 'bg-[#10223B] border-[#64748B]/60 text-slate-300 hover:border-[#C8A252]'
                }`}
              >
                THƯỜNG TRỰC
              </button>
              <button
                type="button"
                data-testid="council-tab-non-permanent"
                onClick={() => setChamber('non_permanent')}
                className={`px-5 py-1.5 rounded-full border-2 text-xs font-black tracking-wider uppercase cursor-pointer transition-all ${
                  chamber === 'non_permanent'
                    ? 'bg-gradient-to-r from-[#8E6822] via-[#C89D3D] to-[#8E6822] border-[#FEF08A] text-white shadow-[0_0_16px_rgba(223,182,84,0.45)]'
                    : 'bg-[#10223B] border-[#64748B]/60 text-slate-300 hover:border-[#C8A252]'
                }`}
              >
                KHÔNG THƯỜNG TRỰC
              </button>
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="p-3.5 sm:p-5 overflow-y-auto space-y-3.5">
            {/* Pending AI Council Proposals Docket */}
            {pendingProposals.length > 0 && (
              <div
                data-testid="council-pending-proposals"
                className="rounded-xl bg-amber-950/45 border-2 border-[#DFB654] p-3 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold text-[#FDE68A] uppercase tracking-wide">
                  <span className="flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-amber-400" />
                    Phiên họp Hội đồng Quốc tế đang diễn ra ({pendingProposals.length})
                  </span>
                  <span className="text-[11px] font-semibold text-amber-200">
                    Điểm ngoại giao: {gameState.diplomaticPoints} · Ngân khố: {formatUsd(gameState.treasury)}
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {pendingProposals.map((prop) => {
                    const propTarget = gameState.countries[prop.targetCountryId];
                    const propProposer = gameState.countries[prop.proposerCountryId];
                    const isPermanentProp = prop.chamber === 'permanent';
                    const propEval = evaluateCouncilVotes(
                      gameState,
                      prop.chamber,
                      prop.proposerCountryId,
                      prop.targetCountryId,
                    );
                    const p5Eval = isPermanentProp ? propEval : null;
                    const kindBadge =
                      prop.kind === 'invasion_auth'
                        ? 'Xin phép chiến tranh'
                        : prop.kind === 'appeal'
                          ? 'Kháng nghị dỡ cấm'
                          : 'Đề xuất lệnh cấm';

                    return (
                      <div
                        key={prop.id}
                        data-testid={`council-proposal-${prop.id}`}
                        className="rounded-lg bg-[#0D1E36] border border-[#C8A252]/50 p-2.5 flex flex-col justify-between gap-2"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="font-bold text-amber-300">
                              {isPermanentProp ? 'Thường trực (5 Ủy viên)' : 'Không thường trực (Bạn được duyệt)'} · {prop.deadlineDays} ngày còn lại
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-slate-800 border border-white/15 text-[10px] font-semibold text-slate-200">
                              {kindBadge}
                            </span>
                          </div>
                          <div className="text-xs font-extrabold text-white mt-0.5 flex items-center gap-1.5">
                            {prop.banType === 'war_ban' ? (
                              <Globe2 className="w-4 h-4 text-rose-400 shrink-0" />
                            ) : (
                              propTarget && <CountryFlag iso2={propTarget.iso2} className="w-4 h-3 rounded-[1px]" />
                            )}
                            <span>{prop.title}</span>
                          </div>
                          <div className="text-[10.5px] text-amber-200/90 mt-0.5 flex flex-wrap items-center gap-1.5">
                            <span>Nước yêu cầu:</span>
                            {propProposer && <CountryFlag iso2={propProposer.iso2} className="w-3.5 h-2.5 rounded-[1px]" />}
                            <strong className="text-white">{propProposer?.nameVi ?? prop.proposerCountryId}</strong>
                            <span className="text-[10px] text-sky-300 tabular-nums">
                              · Phiếu hiện tại: {propEval.yesVotes} Đồng ý / {propEval.noVotes} Không đồng ý
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-300 mt-0.5">{prop.description}</p>
                        </div>

                        {isPermanentProp && p5Eval ? (
                          <div className="space-y-1.5 pt-1 border-t border-white/10">
                            {(() => {
                              const totalDays =
                                prop.totalDeliberationDays ?? PERMANENT_DELIBERATION_DAYS;
                              const elapsedDays = Math.max(0, totalDays - prop.deadlineDays);
                              const pct = Math.min(
                                100,
                                Math.round((elapsedDays / Math.max(1, totalDays)) * 100),
                              );
                              return (
                                <div className="space-y-1">
                                  <div className="flex items-center justify-between text-[10px] font-semibold text-amber-200 tabular-nums">
                                    <span>
                                      5 Ủy viên đang xét thuận / chống ({elapsedDays}/{totalDays} ngày)
                                    </span>
                                    <span>Còn {prop.deadlineDays} ngày</span>
                                  </div>
                                  <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                                    <div
                                      className="h-full rounded-full bg-gradient-to-r from-[#DFB654] to-emerald-400 transition-all"
                                      style={{ width: `${pct}%` }}
                                    />
                                  </div>
                                </div>
                              );
                            })()}
                            <div className="text-[10px] text-slate-300">
                              Dựa theo quan hệ với nước yêu cầu — bạn không được Đồng ý / Không đồng ý tại Thường trực.
                            </div>
                            <div className="grid grid-cols-5 gap-1">
                              {p5Eval.ballots.map((b) => (
                                <div
                                  key={b.countryId}
                                  title={`${b.nameVi}: ${b.reason}`}
                                  className={`rounded px-1 py-1 border text-center flex flex-col items-center gap-0.5 ${
                                    b.votedYes
                                      ? 'bg-emerald-950/60 border-emerald-400/50 text-emerald-200'
                                      : 'bg-slate-900/70 border-slate-600/60 text-slate-300'
                                  }`}
                                >
                                  <CountryFlag iso2={b.iso2} className="w-4 h-3 rounded-[1px]" />
                                  <span className="text-[9px] font-bold tabular-nums">QH {b.relation}</span>
                                  <span className="text-[9px] font-black">
                                    {b.votedYes ? '✓' : '✕'}
                                  </span>
                                </div>
                              ))}
                            </div>
                            <div className="flex items-center justify-between gap-2">
                              <span className={`text-[10.5px] font-bold tabular-nums ${p5Eval.passed ? 'text-emerald-300' : 'text-rose-300'}`}>
                                Thời gian thực: {p5Eval.yesVotes} Đồng ý · {p5Eval.noVotes} Không đồng ý ({p5Eval.passed ? 'Thuận ≥ 3' : 'Chưa thuận'})
                              </span>
                              {prop.deadlineDays > 0 ? (
                                <span
                                  data-testid={`council-pending-p5-${prop.id}`}
                                  className="py-1 px-2.5 rounded-lg bg-slate-800/90 border border-[#C8A252]/40 text-amber-200 text-[10px] font-bold tabular-nums shrink-0 flex items-center gap-1"
                                >
                                  <Clock className="w-3 h-3" />
                                  Chờ {prop.deadlineDays}/{prop.totalDeliberationDays ?? PERMANENT_DELIBERATION_DAYS} ngày
                                </span>
                              ) : (
                                onFinalizePermanentProposal && (
                                  <button
                                    type="button"
                                    data-testid={`council-finalize-p5-${prop.id}`}
                                    onClick={() => onFinalizePermanentProposal(prop.id)}
                                    className="py-1 px-2.5 rounded-lg bg-[#1A365D] hover:bg-[#23487C] border border-[#C8A252]/70 text-[#FDE68A] text-[10.5px] font-bold cursor-pointer shrink-0"
                                  >
                                    Ghi nhận kết quả P5
                                  </button>
                                )
                              )}
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              data-testid={`council-vote-yes-${prop.id}`}
                              onClick={() => onVoteProposal(prop.id, 'yes')}
                              className="flex-1 py-1.5 px-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                            >
                              <ThumbsUp className="w-3.5 h-3.5" /> ĐỒNG Ý
                            </button>
                            <button
                              type="button"
                              data-testid={`council-vote-no-${prop.id}`}
                              onClick={() => onVoteProposal(prop.id, 'no')}
                              className="flex-1 py-1.5 px-2.5 rounded-lg bg-rose-700 hover:bg-rose-600 text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                            >
                              <ThumbsDown className="w-3.5 h-3.5" /> KHÔNG ĐỒNG Ý
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Active Bans Ledger: Who is banned, what ban, and which chamber imposed it */}
            <div
              data-testid="council-active-bans-ledger"
              className="rounded-xl bg-[#0D1E36] border border-[#C8A252]/65 p-3 space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-black tracking-wide text-[#FDE68A] uppercase">
                  <Ban className="w-4 h-4 text-rose-400" />
                  <span>DANH SÁCH LỆNH CẤM ĐANG HIỆU LỰC ({activeBans.length})</span>
                </div>
                {activeGlobalWarBan && (
                  <span className="px-2 py-0.5 rounded-full bg-rose-900/80 border border-rose-400/70 text-[10px] font-bold text-rose-100">
                    Đình chiến toàn cầu ({formatIssuerBadge(activeGlobalWarBan.chamber)} · Còn {formatCouncilDuration(activeGlobalWarBan.remainingDays)})
                  </span>
                )}
              </div>

              {activeBans.length === 0 ? (
                <div className="text-[11px] text-slate-300">
                  Hiện chưa có quốc gia nào chịu lệnh cấm quốc tế.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 max-h-40 overflow-y-auto pr-1">
                  {activeBans.map((ban) => {
                    const bannedCountry = gameState.countries[ban.targetCountryId];
                    const proposerCountry = gameState.countries[ban.proposerCountryId];
                    const isGlobalWarBan = ban.banType === 'war_ban';
                    const isPermIssuer = ban.chamber === 'permanent';
                    return (
                      <div
                        key={ban.id}
                        data-testid={`council-active-ban-${ban.id}`}
                        className="rounded-lg bg-[#091526] border border-white/15 px-2.5 py-2 space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-1.5 min-w-0 text-xs font-extrabold text-white">
                            {isGlobalWarBan ? (
                              <Globe2 className="w-4 h-4 text-rose-400 shrink-0" />
                            ) : (
                              bannedCountry && (
                                <CountryFlag iso2={bannedCountry.iso2} className="w-4 h-3 rounded-[1px] shrink-0" />
                              )
                            )}
                            <span className="truncate">
                              {isGlobalWarBan
                                ? 'Tất cả các nước (Toàn cầu)'
                                : bannedCountry?.nameVi ?? ban.targetCountryId}
                            </span>
                          </span>
                          <span className="text-[10px] font-bold text-amber-300 shrink-0 tabular-nums">
                            {formatCouncilDuration(ban.remainingDays)}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-1 text-[10.5px]">
                          <span className="font-bold text-rose-300">
                            {COUNCIL_BAN_DEFS[ban.banType].nameVi}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded border text-[9.5px] font-bold ${
                              isPermIssuer
                                ? 'bg-amber-950/70 border-amber-400/60 text-amber-200'
                                : 'bg-sky-950/70 border-sky-400/60 text-sky-200'
                            }`}
                          >
                            {formatIssuerBadge(ban.chamber)}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-400 truncate">
                          Nước đề xuất: {proposerCountry?.nameVi ?? ban.proposerCountryId}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Main 3-Column Council Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch">
              {/* LEFT COLUMN: QUỐC GIA BỊ XỬ LÝ & CẢNH BÁO */}
              <div className="lg:col-span-3 rounded-xl bg-[#0F213B] border-2 border-[#C8A252]/70 p-3 flex flex-col gap-3">
                <div className="text-center border-b border-[#C8A252]/40 pb-2">
                  <div className="text-xs font-black tracking-wide text-[#FDE68A] uppercase">
                    QUỐC GIA XỬ QUYẾT &amp; CẢNH BÁO
                  </div>
                  <div className="text-[10px] font-semibold text-slate-300 mt-0.5 uppercase">
                    CHỌN NƯỚC ĐỂ CẤM HOẶC XIN PHÉP XÂM CHIẾM
                  </div>
                </div>

                <div className="flex items-center gap-3 px-1">
                  <div className="p-1.5 rounded-xl bg-[#091526] border-2 border-[#DFB654] shrink-0">
                    <CountryFlag iso2={target.iso2} className="w-16 h-11 rounded" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] text-slate-300">Tên nước:</div>
                    <div className="text-base font-black text-white leading-tight truncate">
                      {target.nameVi}
                    </div>
                    <div className="text-[11px] text-[#FDE68A] font-semibold">
                      {targetIdeo.nameVi} · QH {target.relation}/100
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  data-testid="council-select-target-btn"
                  onClick={() => setTargetPickerOpen((v) => !v)}
                  className="w-full py-2 px-3 rounded-lg bg-gradient-to-r from-[#8E6822] via-[#B58932] to-[#8E6822] hover:brightness-110 border border-[#FEF08A] text-white text-xs font-black tracking-wide uppercase flex items-center justify-center gap-1.5 shadow cursor-pointer"
                >
                  <Crosshair className="w-4 h-4" />
                  <span>CHỌN QUỐC GIA XỬ QUYẾT</span>
                </button>

                {targetPickerOpen && (
                  <div className="rounded-lg bg-[#091526] border border-[#C8A252] p-2 space-y-1.5">
                    <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-[#142A49] border border-white/15">
                      <Search className="w-3.5 h-3.5 text-[#E7C66D]" />
                      <input
                        type="text"
                        value={targetSearch}
                        onChange={(e) => setTargetSearch(e.target.value)}
                        placeholder="Tìm quốc gia..."
                        className="w-full bg-transparent text-xs text-white focus:outline-none"
                      />
                    </div>
                    <div className="max-h-40 overflow-y-auto space-y-1">
                      {filteredTargets.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            setTargetId(c.id);
                            setTargetPickerOpen(false);
                          }}
                          className={`w-full flex items-center justify-between gap-2 px-2 py-1 rounded text-xs cursor-pointer ${
                            c.id === target.id
                              ? 'bg-[#C8A252]/30 text-[#FDE68A] font-bold'
                              : 'hover:bg-white/10 text-slate-200'
                          }`}
                        >
                          <span className="flex items-center gap-1.5 truncate">
                            <CountryFlag iso2={c.iso2} className="w-4 h-2.5 rounded-[1px]" />
                            <span className="truncate">{c.nameVi}</span>
                          </span>
                          <span className="text-[10px] text-slate-400">QH {c.relation}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Red Alert Warning Box */}
                <div className="mt-auto rounded-xl bg-gradient-to-b from-[#451316] to-[#2B0C0E] border-2 border-red-600/80 p-3 space-y-2">
                  <div className="text-[11px] font-black text-red-200 uppercase text-center border-b border-red-500/40 pb-1">
                    LỜI CẢNH BÁO ĐẾN NƯỚC BỊ NÊU TÊN
                  </div>
                  <div className="flex items-start gap-2.5">
                    <div className="w-9 h-9 rounded-full bg-red-900/70 border border-red-400 flex items-center justify-center shrink-0 mt-0.5">
                      <ShieldAlert className="w-5 h-5 text-red-300" />
                    </div>
                    <ul className="text-[11px] text-red-100 space-y-1 leading-snug">
                      <li>• Cảnh báo ngoại giao khẩn cấp</li>
                      <li>• Thời hạn nghị quyết đang chọn: <strong>{durationLabel}</strong></li>
                      <li>• Xâm chiếm không phép sẽ bị <strong>-20 quan hệ</strong> toàn cầu</li>
                    </ul>
                  </div>

                  {targetAuth && (
                    <div className="pt-1.5 border-t border-emerald-400/40">
                      <div className="flex items-center justify-between text-[10px] bg-emerald-950/60 border border-emerald-400/40 px-2 py-1 rounded text-emerald-200">
                        <span className="font-bold">Được phép xâm chiếm</span>
                        <span>Còn {formatCouncilDuration(targetAuth.remainingDays)}</span>
                      </div>
                    </div>
                  )}

                  {targetBans.length > 0 && (
                    <div className="pt-1.5 border-t border-red-500/35 space-y-1">
                      <div className="text-[10px] font-bold text-amber-300 uppercase">
                        Đang chịu {targetBans.length} lệnh trừng phạt:
                      </div>
                      {targetBans.map((b) => (
                        <div
                          key={b.id}
                          className="flex items-center justify-between text-[10px] bg-black/30 px-2 py-1 rounded text-red-200"
                        >
                          <span className="font-bold">{COUNCIL_BAN_DEFS[b.banType].nameVi}</span>
                          <span>{formatCouncilDuration(b.remainingDays)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* CENTER COLUMN: STRICTLY SEPARATED BY CHAMBER + DURATION PICKER */}
              <div className="lg:col-span-5 rounded-xl bg-[#0F213B] border-2 border-[#C8A252]/70 p-3 flex flex-col gap-2.5">
                <div className="text-center border-b border-[#C8A252]/40 pb-2">
                  <div className="text-xs font-black tracking-wide text-[#FDE68A] uppercase">
                    {chamber === 'permanent'
                      ? 'LỆNH CẤM CHIẾN LƯỢC (THƯỜNG TRỰC)'
                      : 'BIỆN PHÁP ĐẠI HỘI (KHÔNG THƯỜNG TRỰC)'}
                  </div>
                  <div className="text-[10px] text-slate-300 mt-0.5 tabular-nums">
                    Biểu quyết trực tiếp:{' '}
                    <strong className={voteEval.passed ? 'text-emerald-300' : 'text-rose-300'}>
                      {voteEval.yesVotes} Đồng ý · {voteEval.noVotes} Không đồng ý (
                      {voteEval.passed ? 'ĐỦ PHIẾU THÔNG QUA' : 'CHƯA ĐỦ PHIẾU'})
                    </strong>
                  </div>
                </div>

                {/* 5 Selectable Ban/Authorization Durations */}
                <div
                  data-testid="council-duration-selector"
                  className="rounded-lg bg-[#091526] border border-[#C8A252]/45 p-2 space-y-1.5"
                >
                  <div className="flex items-center justify-between text-[10.5px] font-bold text-[#FDE68A]">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      <span>THỜI HẠN ÁP DỤNG NGHỊ QUYẾT</span>
                    </span>
                    <span className="text-slate-300 tabular-nums">{durationDays} ngày</span>
                  </div>
                  <div className="grid grid-cols-5 gap-1">
                    {COUNCIL_DURATION_OPTIONS.map((opt) => (
                      <button
                        key={opt.days}
                        type="button"
                        data-testid={`council-duration-${opt.days}`}
                        onClick={() => setDurationDays(opt.days)}
                        className={`py-1.5 px-1 rounded border text-[10.5px] font-extrabold cursor-pointer transition-all ${
                          durationDays === opt.days
                            ? 'bg-[#C8A252] text-[#091526] border-[#FEF08A]'
                            : 'bg-[#122643] text-slate-200 border-white/15 hover:border-[#C8A252]/60'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Strictly Chamber-Specific Ban Buttons (No overlap!) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {chamberButtons.map((item) => {
                    const def = COUNCIL_BAN_DEFS[item.type];
                    const alreadyOnTarget = targetBans.some((b) => b.banType === item.type);
                    return (
                      <button
                        key={item.type}
                        type="button"
                        data-testid={`council-ban-${item.type}`}
                        onClick={() => onProposeBan(chamber, item.type, target.id, durationDays)}
                        title={`${def.effectSummary} (${def.costDip} ĐNG · ${formatUsd(def.costUsd)} · ${durationLabel})`}
                        className={`group rounded-xl border p-2.5 flex flex-col items-center justify-center text-center gap-1.5 cursor-pointer transition-all ${
                          alreadyOnTarget
                            ? 'bg-rose-950/50 border-rose-500/70 text-rose-100'
                            : 'bg-gradient-to-b from-[#162D4E] to-[#10223B] hover:from-[#1E3B65] hover:to-[#152D4F] border-[#C8A252]/65 hover:border-[#FDE047]'
                        }`}
                      >
                        <div className="w-10 h-10 rounded-full bg-[#091526] border border-[#C8A252]/60 flex items-center justify-center relative">
                          {item.icon}
                          <Ban className="w-3.5 h-3.5 text-red-500 absolute -bottom-0.5 -right-0.5 bg-[#091526] rounded-full" />
                        </div>
                        <div className="text-[11px] font-black text-white uppercase leading-tight">
                          {item.label}
                        </div>
                        <div className="text-[10px] text-slate-300 leading-tight">
                          {item.subLabel}
                        </div>
                        <div className="text-[9.5px] font-bold text-[#FDE68A]">
                          {alreadyOnTarget
                            ? `Gia hạn (${durationLabel})`
                            : `${def.costDip} ĐNG · ${formatUsd(def.costUsd)} · ${durationLabel}`}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Non-Permanent Exclusive: Request Permission to Invade Selected Country */}
                {chamber === 'non_permanent' && (
                  <button
                    type="button"
                    data-testid="council-authorize-invasion-btn"
                    onClick={() => onAuthorizeInvasion(target.id, durationDays)}
                    className={`rounded-xl border-2 p-3 flex items-center gap-3 text-left cursor-pointer transition-all ${
                      activeGlobalWarBan
                        ? 'bg-slate-900/70 border-rose-500/60 text-slate-300 opacity-85'
                        : isInvasionAuthorized
                          ? 'bg-emerald-950/55 border-emerald-400/75 text-emerald-100'
                          : 'bg-gradient-to-r from-[#5A1E1E] via-[#7A2727] to-[#5A1E1E] hover:brightness-110 border-[#FBBF24] text-white shadow-lg'
                    }`}
                  >
                    <div className="w-11 h-11 rounded-lg bg-[#091526]/70 border border-[#FDE047]/70 flex items-center justify-center shrink-0">
                      <Swords className="w-6 h-6 text-[#FDE047]" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-black uppercase tracking-wide text-white">
                        {activeGlobalWarBan
                          ? `ĐANG CẤM CHIẾN TRANH TOÀN CẦU (${formatIssuerBadge(activeGlobalWarBan.chamber).toUpperCase()})`
                          : isInvasionAuthorized
                            ? `ĐÃ ĐƯỢC PHÉP XÂM CHIẾM ${target.nameVi.toUpperCase()} (GIA HẠN)`
                            : `YÊU CẦU ĐƯỢC PHÉP XÂM CHIẾM ${target.nameVi.toUpperCase()}`}
                      </div>
                      <div className="text-[10.5px] text-amber-100 mt-0.5 leading-snug">
                        {activeGlobalWarBan
                          ? `Tất cả các nước bị cấm chiến tranh thêm ${formatCouncilDuration(activeGlobalWarBan.remainingDays)}`
                          : targetAuth
                            ? `Hiệu lực còn ${formatCouncilDuration(targetAuth.remainingDays)} — miễn phạt -20 quan hệ toàn cầu`
                            : `Trình Không thường trực (${durationLabel}) để miễn phạt -20 điểm quan hệ khi tiến công`}
                      </div>
                      <div className="text-[9.5px] font-bold text-[#FDE68A] mt-0.5">
                        Chi phí: {INVASION_AUTH_COST_DIP} ĐNG · {formatUsd(INVASION_AUTH_COST_USD)}
                      </div>
                    </div>
                  </button>
                )}

                {/* Bottom PHẢN HỒI + Peacekeeping/Ceasefire Bar */}
                <div className="mt-auto space-y-2">
                  <button
                    type="button"
                    data-testid="council-appeal-btn"
                    onClick={() => setAppealDrawerOpen((v) => !v)}
                    className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-b from-[#162D4E] to-[#0E1E35] hover:brightness-110 border-2 border-[#C8A252]/75 flex items-center justify-center gap-2.5 cursor-pointer"
                  >
                    <ScrollText className="w-5 h-5 text-[#FDE68A]" />
                    <div className="text-left">
                      <div className="text-xs font-black text-white uppercase">
                        PHẢN HỒI ({playerBans.length > 0 ? `${playerBans.length} lệnh nhắm vào bạn` : `${activeBans.length} lệnh đang hiệu lực`})
                      </div>
                      <div className="text-[10px] text-slate-300">
                        Kháng nghị dỡ bỏ trừng phạt hoặc thông qua hòa bình / nhân đạo
                      </div>
                    </div>
                  </button>

                  {appealDrawerOpen && (
                    <div className="rounded-lg bg-[#091526] border border-[#C8A252]/60 p-2.5 space-y-2 text-xs">
                      {activeBans.length > 0 ? (
                        <div className="space-y-1.5 max-h-28 overflow-y-auto">
                          {activeBans.map((ban) => {
                            const tc = gameState.countries[ban.targetCountryId];
                            return (
                              <div
                                key={ban.id}
                                className="flex items-center justify-between gap-2 px-2 py-1.5 rounded bg-[#132947] border border-white/10"
                              >
                                <div className="min-w-0">
                                  <div className="font-bold text-amber-200 truncate">
                                    {COUNCIL_BAN_DEFS[ban.banType].nameVi} · {tc?.nameVi ?? ban.targetCountryId}
                                  </div>
                                  <div className="text-[10px] text-slate-400">
                                    Còn {formatCouncilDuration(ban.remainingDays)} ({ban.remainingDays} ngày)
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => onAppealBan(ban.id, chamber)}
                                  className="px-2.5 py-1 rounded bg-sky-700 hover:bg-sky-600 text-white text-[10px] font-bold cursor-pointer shrink-0"
                                >
                                  Phản hồi dỡ (10 ĐNG · $20)
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="text-[11px] text-slate-400 text-center">
                          Hiện không có lệnh cấm nào đang hiệu lực.
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-white/10">
                        <button
                          type="button"
                          onClick={() => onPassLegacyResolution('peacekeeping')}
                          className="py-1.5 px-2 rounded bg-[#18345B] hover:bg-[#21467A] text-[#FDE68A] text-[10px] font-bold cursor-pointer"
                        >
                          Mũ nồi xanh (+16% ổn định)
                        </button>
                        <button
                          type="button"
                          onClick={() => onPassLegacyResolution('humanitarian')}
                          className="py-1.5 px-2 rounded bg-[#18345B] hover:bg-[#21467A] text-emerald-300 text-[10px] font-bold cursor-pointer"
                        >
                          Quỹ Nhân đạo (+6% dân)
                        </button>
                      </div>
                      {openConflicts.length > 0 && (
                        <div className="space-y-1 pt-1 border-t border-white/10">
                          {openConflicts.slice(0, 2).map((cf) => (
                            <button
                              key={cf.id}
                              type="button"
                              onClick={() => onPassLegacyResolution('ceasefire', cf.id)}
                              className="w-full py-1 px-2 rounded bg-amber-900/40 hover:bg-amber-800/50 border border-amber-500/40 text-[10px] text-amber-200 font-semibold cursor-pointer text-left truncate"
                            >
                              Lệnh ngừng bắn: {cf.title}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* RIGHT COLUMN: 5 P5 DELEGATES OR ALL-NATIONS BALLOTS */}
              <div className="lg:col-span-4 rounded-xl bg-[#0F213B] border-2 border-[#C8A252]/70 p-3 flex flex-col gap-2.5">
                <div className="text-center border-b border-[#C8A252]/40 pb-2">
                  <div className="text-xs font-black tracking-wide text-[#FDE68A] uppercase">
                    {chamber === 'permanent'
                      ? '5 ĐẠI BIỂU THƯỜNG TRỰC & MỐI QUAN HỆ'
                      : 'TẤT CẢ NƯỚC PHÁN QUYẾT & MỐI QUAN HỆ'}
                  </div>
                  <div className="text-[10px] text-slate-300 mt-0.5">
                    {chamber === 'permanent'
                      ? `Chỉ 5 Ủy viên xét theo quan hệ với nước yêu cầu (> 70 Đồng ý · ≥ 3/5 thông qua) · Tốn ${PERMANENT_DELIBERATION_DAYS} ngày để ra kết quả · Bạn chỉ duyệt ở Không thường trực`
                      : 'Các nước có QH với nước yêu cầu > 70 sẽ đồng ý · Cần Đồng ý > Không đồng ý'}
                  </div>
                </div>

                {chamber === 'non_permanent' && (
                  <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#091526] border border-[#C8A252]/40">
                    <Search className="w-3.5 h-3.5 text-[#E7C66D]" />
                    <input
                      type="text"
                      value={nationSearch}
                      onChange={(e) => setNationSearch(e.target.value)}
                      placeholder="Lọc quốc gia biểu quyết..."
                      className="w-full bg-transparent text-xs text-white placeholder-slate-400 focus:outline-none"
                    />
                  </div>
                )}

                <div className="flex-1 max-h-[340px] overflow-y-auto space-y-2 pr-1">
                  {displayedBallots.map((b) => (
                    <div
                      key={b.countryId}
                      className={`rounded-lg px-2.5 py-2 border flex items-center justify-between gap-2 ${
                        b.votedYes
                          ? 'bg-[#122B4A] border-[#C8A252]/75'
                          : 'bg-[#0C1B30] border-slate-700/80'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <CountryFlag iso2={b.iso2} className="w-9 h-6 rounded-[2px] shrink-0 border border-white/20" />
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold text-white truncate">
                            {b.nameVi}
                          </div>
                          <div className="text-[10px] text-slate-300">
                            QH với nước yêu cầu:{' '}
                            <span
                              className={
                                b.relation > 70
                                  ? 'text-emerald-300 font-bold'
                                  : b.relation < 30
                                    ? 'text-rose-300 font-bold'
                                    : 'text-amber-200 font-semibold'
                              }
                            >
                              {getRelationTierLabel(b.relation)} ({b.relation})
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="shrink-0 text-right">
                        {chamber === 'permanent' ? (
                          <div className="flex items-center gap-1">
                            {b.votedYes ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-[10px] font-bold text-emerald-200">
                                <Award className="w-3 h-3 text-[#FDE047]" /> Đồng ý
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-700/60 border border-slate-500/50 text-[10px] font-bold text-slate-300">
                                Không đồng ý
                              </span>
                            )}
                          </div>
                        ) : (
                          <span
                            className={`inline-flex items-center gap-1 text-[10px] font-black uppercase ${
                              b.votedYes ? 'text-emerald-300' : 'text-rose-300'
                            }`}
                          >
                            {b.votedYes ? (
                              <>
                                <Check className="w-3 h-3" /> ĐỒNG Ý PHÁN QUYẾT
                              </>
                            ) : (
                              <>
                                <X className="w-3 h-3" /> KHÔNG ĐỒNG Ý
                              </>
                            )}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Summary Tally Footer */}
                <div className="rounded-lg bg-[#091526] border border-[#C8A252]/55 px-3 py-2 text-center text-[10.5px] font-bold text-[#FDE68A] tabular-nums">
                  {chamber === 'permanent'
                    ? `ĐẠI BIỂU THƯỜNG TRỰC: ${voteEval.yesVotes} ĐỒNG Ý · ${voteEval.noVotes} KHÔNG ĐỒNG Ý (${voteEval.passed ? 'ĐẠT NGƯỠNG ≥ 3' : 'CHƯA ĐẠT'})`
                    : `TẤT CẢ QUỐC GIA THAM GIA BIỂU QUYẾT: 100% | ${voteEval.yesVotes} ĐỒNG Ý · ${voteEval.noVotes} KHÔNG ĐỒNG Ý`}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
