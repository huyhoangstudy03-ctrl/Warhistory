import { CheckCircle2, Clock, FastForward, FlaskConical, Lock, X } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { isResearchUnlocked, MAX_CONSECUTIVE_RESEARCH } from '../game/simulation';
import { GameState, ResearchCategory, ResearchProject } from '../types/game';
import { formatUsd } from './GameHud';
import { GoldCoinIcon, TechAndUnitIcon } from './TechAndUnitIcons';

interface ResearchModalProps {
  gameState: GameState;
  onClose: () => void;
  onStartResearch: (projectId: string) => void;
  onCancelQueuedResearch?: (projectId: string) => void;
  onAdvanceYears?: (years: number) => void;
}

const CATEGORY_TABS: Array<{ id: 'all' | ResearchCategory; label: string }> = [
  { id: 'all', label: 'Tất cả (28)' },
  { id: 'materials', label: 'Vật liệu & Khai thác' },
  { id: 'industry', label: 'Động cơ & Linh kiện' },
  { id: 'transport', label: 'Vận tải & Không gian' },
  { id: 'military', label: 'Vũ khí Quân sự' },
  { id: 'electronics', label: 'Điện tử & Rada' },
];

export const ResearchModal: React.FC<ResearchModalProps> = ({
  gameState,
  onClose,
  onStartResearch,
  onCancelQueuedResearch,
  onAdvanceYears,
}) => {
  const [activeTab, setActiveTab] = useState<'all' | ResearchCategory>('all');
  const researchQueue = gameState.researchQueue || [];
  const totalSlotsUsed = (gameState.activeResearchId ? 1 : 0) + researchQueue.length;
  const queueFull = totalSlotsUsed >= MAX_CONSECUTIVE_RESEARCH;

  const filteredProjects = useMemo(() => {
    if (activeTab === 'all') return gameState.research;
    return gameState.research.filter((r) => r.techGroup === activeTab);
  }, [activeTab, gameState.research]);

  const completedCount = useMemo(
    () => gameState.research.filter((r) => r.completed).length,
    [gameState.research],
  );

  const renderCard = (proj: ResearchProject) => {
    const isActive = gameState.activeResearchId === proj.id;
    const queueIdx = researchQueue.indexOf(proj.id);
    const isQueued = queueIdx !== -1;
    const check = isResearchUnlocked(gameState, proj);
    const effectiveCost = Math.round(proj.costUsd * (1 + proj.level * 0.45));
    const canAfford = gameState.treasury >= effectiveCost;
    const pct = Math.min(100, Math.round((proj.progressDays / proj.durationDays) * 100));
    const isMaxed = proj.level >= proj.maxLevel;

    return (
      <div
        key={proj.id}
        data-testid={`research-card-${proj.id}`}
        className={`relative rounded-lg border p-2.5 flex gap-3 transition-colors ${
          isActive
            ? 'bg-[#122D52] border-[#FDE047] shadow-[0_0_14px_rgba(250,204,21,0.22)]'
            : isQueued
              ? 'bg-[#112A4A] border-sky-400/80'
              : proj.completed
                ? 'bg-[#102642] border-[#C8A252]/75'
                : check.unlocked
                  ? 'bg-[#0E223D] border-[#8B6F35] hover:border-[#D4AF37]'
                  : 'bg-[#0A182B] border-[#4A3E24]/80 opacity-90'
        }`}
      >
        {/* Left Framed Illustration */}
        <div className="relative w-[108px] sm:w-[118px] h-[78px] shrink-0 rounded border border-[#C8A252]/80 overflow-hidden bg-[#091525] shadow-inner">
          <TechAndUnitIcon
            iconKey={proj.iconKey}
            alt={proj.name}
            className="w-full h-full object-cover"
          />
          {!check.unlocked && !isMaxed && (
            <div className="absolute inset-0 bg-slate-950/55 flex items-center justify-center">
              <Lock className="w-5 h-5 text-amber-300" />
            </div>
          )}
          {proj.completed && (
            <div className="absolute top-1 left-1 px-1 py-[1px] rounded bg-emerald-700/90 text-[9px] font-bold text-white flex items-center gap-0.5">
              <CheckCircle2 className="w-2.5 h-2.5" />
              <span>Đã mở</span>
            </div>
          )}
        </div>

        {/* Right Info & Action */}
        <div className="flex-1 min-w-0 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-1.5">
              <h3 className="text-[13px] font-bold text-[#F8FAFC] leading-snug truncate">
                {proj.name}
              </h3>
              {proj.minYear > 1000 && (
                <span
                  className={`shrink-0 px-1.5 py-[1px] rounded text-[9.5px] font-bold tabular-nums border ${
                    gameState.date.year >= proj.minYear
                      ? 'bg-emerald-950/60 text-emerald-300 border-emerald-500/40'
                      : 'bg-amber-950/70 text-amber-300 border-amber-500/40'
                  }`}
                >
                  Năm {proj.minYear}+
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-300 leading-snug line-clamp-2 mt-0.5">
              {proj.description}
            </p>
            {!check.unlocked && check.reason && !isMaxed && (
              <div className="text-[10px] font-semibold text-amber-300 mt-0.5 flex items-center gap-1">
                <Lock className="w-2.5 h-2.5 shrink-0" />
                <span className="truncate">{check.reason}</span>
              </div>
            )}
          </div>

          <div className="mt-1.5 flex items-end justify-between gap-2">
            <div className="leading-tight">
              <div className="text-[11px] font-semibold text-slate-200 tabular-nums">
                Cấp {proj.level}/{proj.maxLevel}
              </div>
              <div className="flex items-center gap-1 mt-0.5">
                <GoldCoinIcon className="w-3.5 h-3.5 shrink-0" />
                <span className="text-xs font-extrabold text-[#FDE68A] tabular-nums">
                  {isMaxed ? 'Tối đa' : effectiveCost.toLocaleString('en-US')}
                </span>
              </div>
            </div>

            {isQueued && onCancelQueuedResearch ? (
              <button
                type="button"
                onClick={() => onCancelQueuedResearch(proj.id)}
                data-testid={`cancel-research-${proj.id}`}
                className="shrink-0 px-2.5 py-1 rounded border border-sky-400/70 bg-sky-900/50 hover:bg-red-900/70 hover:border-red-400 text-[11px] font-extrabold text-sky-100 cursor-pointer"
              >
                Hàng đợi #{queueIdx + 2} · Hủy
              </button>
            ) : (
              <button
                type="button"
                disabled={isMaxed || isActive || isQueued || queueFull || !check.unlocked || !canAfford}
                onClick={() => onStartResearch(proj.id)}
                data-testid={`start-research-${proj.id}`}
                className={`shrink-0 px-3 py-1 rounded border text-[11.5px] font-extrabold transition-all shadow-sm ${
                  isMaxed
                    ? 'bg-emerald-900/60 border-emerald-500/40 text-emerald-200 cursor-default'
                    : isActive
                      ? 'bg-amber-500/25 border-[#FDE047] text-[#FDE68A] cursor-wait'
                      : queueFull
                        ? 'bg-slate-800/90 border-slate-600/60 text-slate-400 cursor-not-allowed'
                        : check.unlocked && canAfford
                          ? 'bg-gradient-to-b from-[#DFB654] to-[#AE8129] hover:from-[#ECC96C] hover:to-[#C59638] border-[#FCE59A] text-[#1A1205] cursor-pointer'
                          : 'bg-slate-800/90 border-slate-600/60 text-slate-400 cursor-not-allowed'
                }`}
              >
                {isMaxed
                  ? 'Hoàn tất'
                  : isActive
                    ? `Đang chạy ${pct}%`
                    : queueFull
                      ? 'Đủ 3/3'
                      : 'Nghiên cứu'}
              </button>
            )}
          </div>

          {isActive && (
            <div className="mt-1.5 h-1.5 rounded-full bg-[#071120] border border-[#C8A252]/40 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#D4AF37] to-[#FEF08A]"
                style={{ width: `${pct}%` }}
              />
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      role="dialog"
      aria-label="Nghiên cứu công nghệ"
      data-testid="panel-research"
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/65"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-[min(920px,96vw)] max-h-[90vh] flex flex-col rounded-xl bg-gradient-to-b from-[#0F2442] via-[#0B1B33] to-[#081326] text-slate-100 border-[3px] border-[#C8A252] shadow-[0_24px_70px_rgba(0,0,0,0.75)]">
        {/* Inner ornate gold hairline */}
        <div className="pointer-events-none absolute inset-[5px] rounded-lg border border-[#C8A252]/40" />

        {/* Top Centered Banner Header matching reference */}
        <div className="relative flex items-center justify-center pt-3 pb-2.5 px-12 border-b border-[#C8A252]/45 bg-[#0A182D] rounded-t-lg">
          <div className="px-7 py-1.5 rounded-md bg-gradient-to-b from-[#17355E] to-[#0D213D] border-2 border-[#C8A252] shadow-md flex items-center gap-2">
            <FlaskConical className="w-5 h-5 text-[#FDE68A]" />
            <h2 className="text-base sm:text-lg font-extrabold tracking-wide text-[#E7C66D] uppercase">
              NGHIÊN CỨU
            </h2>
          </div>

          {/* Close X Button */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bảng nghiên cứu"
            className="absolute right-3 top-3 w-8 h-8 rounded bg-[#142D4F] hover:bg-[#1E4170] border-2 border-[#C8A252] flex items-center justify-center text-[#FDE68A] cursor-pointer shadow-sm"
          >
            <X className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>

        {/* Status & Category Filter Strip */}
        <div className="px-4 py-2.5 bg-[#0A192F]/80 border-b border-[#C8A252]/25 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {CATEGORY_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-2.5 py-1 rounded text-[11px] font-bold border transition-colors cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-[#C8A252] text-[#0D1D34] border-[#FEF08A]'
                    : 'bg-[#122949] text-slate-200 border-[#C8A252]/35 hover:bg-[#193863]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="px-2 py-0.5 rounded bg-[#122949] border border-[#C8A252]/40 text-slate-200 tabular-nums flex items-center gap-1">
              <Clock className="w-3 h-3 text-[#E7C66D]" />
              <span>Năm {gameState.date.year}</span>
            </span>
            <span className="px-2 py-0.5 rounded bg-[#122949] border border-[#C8A252]/40 text-[#FDE68A] font-bold tabular-nums">
              {formatUsd(gameState.treasury)}
            </span>
            <span className="hidden sm:inline text-[11px] text-emerald-300 font-semibold tabular-nums">
              {completedCount}/{gameState.research.length} đã mở
            </span>
            {onAdvanceYears && (
              <button
                type="button"
                onClick={() => onAdvanceYears(50)}
                title="Tua nhanh 50 năm để mở khóa công nghệ kỷ nguyên mới"
                className="px-2 py-0.5 rounded bg-[#1B3A66] hover:bg-[#244D85] border border-[#C8A252]/60 text-[10.5px] font-bold text-[#FDE68A] flex items-center gap-1 cursor-pointer"
              >
                <FastForward className="w-3 h-3" />
                <span>+50 năm</span>
              </button>
            )}
          </div>
        </div>

        {/* Consecutive 3-Slot Research Queue Strip */}
        <div
          data-testid="research-queue-strip"
          className="px-4 py-2 bg-[#081529] border-b border-[#C8A252]/25 flex flex-wrap items-center gap-2 text-xs"
        >
          <span className="font-bold text-[#E7C66D] whitespace-nowrap">
            Hàng đợi liên tiếp ({totalSlotsUsed}/{MAX_CONSECUTIVE_RESEARCH}):
          </span>
          {!gameState.activeResearchId && researchQueue.length === 0 ? (
            <span className="text-[11px] text-slate-400">
              Chọn tối đa 3 công nghệ để hệ thống tự động nghiên cứu liên tiếp.
            </span>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5">
              {gameState.activeResearchId && (() => {
                const act = gameState.research.find((r) => r.id === gameState.activeResearchId);
                if (!act) return null;
                const actPct = Math.min(100, Math.round((act.progressDays / act.durationDays) * 100));
                return (
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#14325B] border border-[#FDE047] text-[#FDE68A] text-[11px] font-bold">
                    <span>1. {act.name}</span>
                    <span className="tabular-nums text-emerald-300">({actPct}%)</span>
                  </span>
                );
              })()}
              {researchQueue.map((qid, idx) => {
                const qProj = gameState.research.find((r) => r.id === qid);
                if (!qProj) return null;
                return (
                  <span
                    key={qid}
                    className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#102747] border border-sky-400/60 text-sky-100 text-[11px] font-semibold"
                  >
                    <span>
                      {idx + 2}. {qProj.name}
                    </span>
                    {onCancelQueuedResearch && (
                      <button
                        type="button"
                        onClick={() => onCancelQueuedResearch(qid)}
                        aria-label={`Hủy ${qProj.name}`}
                        className="text-rose-300 hover:text-rose-100 font-bold cursor-pointer"
                      >
                        ×
                      </button>
                    )}
                  </span>
                );
              })}
            </div>
          )}
        </div>

        {/* 2-Column Ornate Cards Grid */}
        <div className="p-3.5 sm:p-4 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredProjects.map(renderCard)}
        </div>
      </div>
    </div>
  );
};
