import { User } from 'firebase/auth';
import {
  Cloud,
  FolderOpen,
  LogIn,
  LogOut,
  Search,
  Sparkles,
  Upload,
} from 'lucide-react';
import { motion } from 'motion/react';
import React, { useMemo, useRef, useState } from 'react';
import {
  getAllCuratedCountries,
  getBaseDailyIncomeByTier,
  getInitialMoneyByTier,
  getWealthTierLabel,
} from '../data/countryMetadata';
import { GAME_MODE_LIST, getInitialMilitaryForCountry } from '../data/techAndMilitary';
import { formatGdpUsd, formatUsd } from '../game/simulation';
import { CloudBackupRecord } from '../services/cloudBackup';
import { GameMode } from '../types/game';
import { CountryFlag } from './CountryFlag';

interface TitleScreenProps {
  leaderName: string;
  countryId: string;
  gameMode: GameMode;
  user: User | null;
  authLoading?: boolean;
  cloudBackups?: CloudBackupRecord[];
  cloudBusy?: boolean;
  onChangeLeaderName: (val: string) => void;
  onChangeCountryId: (id: string) => void;
  onChangeGameMode: (mode: GameMode) => void;
  onGoogleLogin: () => void;
  onLogout: () => void;
  onLoadCloudBackup?: (backup: CloudBackupRecord) => void;
  onImportLocalBackup?: (rawText: string) => void;
  onStart: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  leaderName,
  countryId,
  gameMode,
  user,
  authLoading = false,
  cloudBackups = [],
  cloudBusy = false,
  onChangeLeaderName,
  onChangeCountryId,
  onChangeGameMode,
  onGoogleLogin,
  onLogout,
  onLoadCloudBackup,
  onImportLocalBackup,
  onStart,
}) => {
  const [countryQuery, setCountryQuery] = useState('');
  const [restoreOpen, setRestoreOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const allCountries = useMemo(() => {
    const list = getAllCuratedCountries();
    const vnIdx = list.findIndex((c) => c.id === '704');
    if (vnIdx > 0) {
      const [vn] = list.splice(vnIdx, 1);
      list.unshift(vn);
    }
    return list;
  }, []);

  const filteredCountries = useMemo(() => {
    const q = countryQuery.trim().toLowerCase();
    if (!q) return allCountries;
    return allCountries.filter(
      (c) =>
        c.nameVi.toLowerCase().includes(q) ||
        c.nameEn.toLowerCase().includes(q) ||
        c.capital.toLowerCase().includes(q) ||
        c.region.toLowerCase().includes(q),
    );
  }, [allCountries, countryQuery]);

  const activeCountry =
    allCountries.find((n) => n.id === countryId) || allCountries[0];

  const tierMoney = activeCountry ? getInitialMoneyByTier(activeCountry.wealthTier) : 500;
  const tierIncome = activeCountry ? getBaseDailyIncomeByTier(activeCountry.wealthTier) : 25;
  const tierLabel = activeCountry ? getWealthTierLabel(activeCountry.wealthTier) : 'Trung bình';
  const startMilitary = activeCountry
    ? getInitialMilitaryForCountry(
        activeCountry.wealthTier,
        activeCountry.populationM,
        activeCountry.gdpB,
      )
    : getInitialMilitaryForCountry('medium', 100.3, 468);

  return (
    <div className="fixed inset-0 z-30 pointer-events-none flex flex-col justify-between p-4 sm:p-7 overflow-y-auto">
      {/* Top Bar: Brand Status + Auth & Backup Quick Dock */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#09182C]/90 border border-[#C8A252]/50 text-[11px] font-semibold text-amber-200 shadow-md">
          <Sparkles className="w-3.5 h-3.5 text-[#DFB654]" />
          <span>Chiến lược Địa chính trị 3D · 5 Đồng minh khởi đầu ngẫu nhiên</span>
        </div>

        <div className="pointer-events-auto flex items-center gap-2 ml-auto">
          <button
            type="button"
            onClick={() => setRestoreOpen((v) => !v)}
            data-testid="title-restore-toggle"
            className="px-3 py-1.5 rounded-xl bg-[#0D1D34]/95 hover:bg-[#152D4F] border border-[#C8A252]/65 text-xs font-bold text-[#FDE68A] flex items-center gap-1.5 shadow-lg cursor-pointer"
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span>Sao lưu &amp; Khôi phục</span>
            {user && cloudBackups.length > 0 && (
              <span className="px-1.5 py-0.2 rounded bg-emerald-500/25 text-emerald-200 text-[10px] tabular-nums">
                {cloudBackups.length}
              </span>
            )}
          </button>

          {user ? (
            <div className="flex items-center gap-2 pl-2 pr-1.5 py-1 rounded-xl bg-[#0D1D34]/95 border border-[#C8A252]/80 shadow-lg">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'Tài khoản'}
                  referrerPolicy="no-referrer"
                  className="w-6 h-6 rounded-full border border-[#FDE68A]/70 object-cover"
                />
              ) : (
                <div className="w-6 h-6 rounded-full bg-[#C8A252] text-[#0D1D34] text-xs font-black flex items-center justify-center">
                  {(user.displayName || user.email || 'U').charAt(0).toUpperCase()}
                </div>
              )}
              <span className="text-xs font-bold text-white max-w-[120px] truncate">
                {user.displayName || user.email}
              </span>
              <button
                type="button"
                onClick={onLogout}
                data-testid="title-logout-btn"
                title="Đăng xuất tài khoản Google"
                className="px-2 py-1 rounded-lg bg-[#162D4E] hover:bg-rose-900/70 border border-white/15 text-[11px] font-semibold text-slate-200 flex items-center gap-1 cursor-pointer"
              >
                <LogOut className="w-3 h-3" />
                <span>Đăng xuất</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={authLoading}
              onClick={onGoogleLogin}
              data-testid="title-login-btn"
              className="px-3.5 py-1.5 rounded-xl bg-gradient-to-b from-[#DFB654] to-[#B6892C] hover:from-[#ECC96C] hover:to-[#C89B3B] border border-[#FEF08A] text-[#1A1205] text-xs font-extrabold flex items-center gap-1.5 shadow-lg cursor-pointer disabled:opacity-60"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>{authLoading ? 'Đang kiểm tra...' : 'Đăng nhập Google'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Content Row */}
      <div className="flex flex-col lg:flex-row items-start justify-between gap-4 my-auto py-3">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          className="pointer-events-auto max-w-[470px] w-full rounded-2xl bg-[#09182C]/94 border-2 border-[#C8A252]/90 shadow-[0_24px_60px_rgba(0,0,0,0.75)] p-5 text-white"
        >
          <svg
            viewBox="0 0 360 72"
            className="w-full h-auto mb-2"
            role="img"
            aria-label="Địa Cầu Quyền Lực 3D"
          >
            <circle cx="34" cy="36" r="26" fill="#152D4F" stroke="#D4AF37" strokeWidth="2.5" />
            <ellipse cx="34" cy="36" rx="11" ry="26" fill="none" stroke="#93C5FD" strokeWidth="1.4" />
            <line x1="8" y1="36" x2="60" y2="36" stroke="#93C5FD" strokeWidth="1.4" />
            <path d="M12 23H56M12 49H56" stroke="#D4AF37" strokeWidth="1" opacity="0.7" />
            <text
              x="74"
              y="33"
              fill="#FDE68A"
              fontSize="24"
              fontWeight="800"
              letterSpacing="0.5"
            >
              ĐỊA CẦU QUYỀN LỰC
            </text>
            <text
              x="74"
              y="54"
              fill="#94A3B8"
              fontSize="11.5"
              fontWeight="700"
              letterSpacing="2.2"
            >
              CHIẾN LƯỢC THẾ GIỚI 3D
            </text>
          </svg>

          <div className="space-y-3 mt-2">
            <div>
              <label
                htmlFor="title-leader-input"
                className="block text-[11px] font-bold text-[#E7C66D] uppercase tracking-wider mb-1"
              >
                Tên Chủ tịch nước / Tổng thống
              </label>
              <input
                id="title-leader-input"
                type="text"
                value={leaderName}
                onChange={(e) => onChangeLeaderName(e.target.value)}
                placeholder="Nhập tên lãnh đạo..."
                className="w-full px-3 py-2 rounded-lg bg-[#122645] border border-[#C8A252]/60 text-sm text-white focus:outline-none focus:border-[#FDE047]"
              />
            </div>

            {/* Game Mode Selection */}
            <div>
              <span className="block text-[11px] font-bold text-[#E7C66D] uppercase tracking-wider mb-1.5">
                Chế độ chơi
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {GAME_MODE_LIST.map((gm) => {
                  const active = gameMode === gm.id;
                  return (
                    <button
                      key={gm.id}
                      type="button"
                      onClick={() => onChangeGameMode(gm.id)}
                      title={gm.description}
                      className={`px-2 py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#C8A252] text-[#09182C] border-[#FDE68A] shadow-sm'
                          : 'bg-[#122645] text-slate-200 border-white/15 hover:bg-[#19355C]'
                      }`}
                    >
                      {gm.nameVi}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-bold text-[#E7C66D] uppercase tracking-wider">
                  Chọn Quốc gia ({filteredCountries.length} quốc gia)
                </span>
                <span className="text-[11px] text-amber-200 font-semibold truncate max-w-[160px]">
                  {activeCountry?.nameVi}
                </span>
              </div>

              <div className="flex items-center gap-1.5 px-2.5 py-1.5 mb-2 rounded-lg bg-[#122645] border border-[#C8A252]/40">
                <Search className="w-3.5 h-3.5 text-[#E7C66D] shrink-0" />
                <input
                  type="text"
                  value={countryQuery}
                  onChange={(e) => setCountryQuery(e.target.value)}
                  placeholder="Tìm tên nước, thủ đô, châu lục..."
                  aria-label="Tìm quốc gia khởi đầu"
                  className="w-full bg-transparent text-xs text-white placeholder-slate-400 focus:outline-none"
                />
              </div>

              <div
                data-testid="title-country-list"
                className="grid grid-cols-2 gap-1.5 max-h-40 overflow-y-auto pr-1"
              >
                {filteredCountries.map((n) => {
                  const startUsd = getInitialMoneyByTier(n.wealthTier);
                  return (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => onChangeCountryId(n.id)}
                      className={`flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer transition-colors text-left ${
                        countryId === n.id
                          ? 'bg-[#C8A252] text-[#0D1D34] border-[#FDE68A] font-bold'
                          : 'bg-[#122645] text-slate-200 border-white/15 hover:bg-[#1A355E]'
                      }`}
                    >
                      <span className="flex items-center gap-1.5 min-w-0">
                        <CountryFlag iso2={n.iso2} className="w-4.5 h-3 rounded-[1px] shrink-0" />
                        <span className="truncate">{n.nameVi}</span>
                      </span>
                      <span
                        className={`text-[10px] tabular-nums shrink-0 ${
                          countryId === n.id ? 'text-[#0D1D34]/85' : 'text-amber-300'
                        }`}
                      >
                        ${startUsd >= 1000 ? formatUsd(startUsd).replace('$', '') : startUsd}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {activeCountry && (
              <div
                data-testid="title-wealth-summary"
                className="flex flex-col gap-1.5 px-3 py-2.5 rounded-xl bg-[#122645] border border-[#C8A252]/40 text-[11px]"
              >
                <div className="flex items-center justify-between">
                  <span className="text-slate-300">
                    Hạng kinh tế: <strong className="text-[#FDE68A]">{tierLabel}</strong>
                  </span>
                  <span className="tabular-nums text-emerald-300 font-bold">
                    {formatUsd(tierMoney)} · +{formatUsd(tierIncome)}/ngày
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10.5px] text-slate-300">
                  <span>
                    GDP: <strong className="text-white tabular-nums">{formatGdpUsd(activeCountry.gdpB)}</strong>
                  </span>
                  <span>
                    Dân số: <strong className="text-white tabular-nums">{activeCountry.populationM.toFixed(1)}M</strong>
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10.5px] text-slate-300 pt-1 border-t border-white/10">
                  <span>Quân khởi đầu:</span>
                  <span className="tabular-nums text-[#FDE68A] font-semibold">
                    {startMilitary.infantry.toLocaleString('vi-VN')} bộ binh ·{' '}
                    {startMilitary.artillery.toLocaleString('vi-VN')} pháo
                  </span>
                </div>
              </div>
            )}

            <button
              type="button"
              data-start="true"
              onClick={onStart}
              className="w-full mt-1 py-3 px-4 rounded-xl bg-gradient-to-b from-[#DFB654] to-[#B6892C] hover:from-[#ECC96C] hover:to-[#C89B3B] text-[#1A1205] font-extrabold text-sm tracking-wide shadow-lg flex items-center justify-center gap-2 cursor-pointer transition-transform active:scale-[0.99] border border-[#FEF08A]"
            >
              {activeCountry && (
                <CountryFlag iso2={activeCountry.iso2} className="w-5 h-3.5 rounded-[1px]" />
              )}
              <span>Bắt đầu Nhiệm kỳ ({activeCountry?.nameVi})</span>
            </button>
          </div>
        </motion.div>

        {/* Optional Cloud & File Backup Restore Drawer */}
        {restoreOpen && (
          <motion.div
            initial={{ opacity: 0, x: 14 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.25 }}
            className="pointer-events-auto w-full max-w-sm rounded-2xl bg-[#09182C]/95 border-2 border-[#C8A252]/80 shadow-2xl p-4 text-white space-y-3"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <div className="text-xs font-extrabold text-[#FDE68A] uppercase tracking-wider flex items-center gap-1.5">
                <Cloud className="w-4 h-4" />
                <span>Khôi phục dữ liệu đã sao lưu</span>
              </div>
              <button
                type="button"
                onClick={() => setRestoreOpen(false)}
                className="text-xs text-slate-300 hover:text-white cursor-pointer"
              >
                Đóng
              </button>
            </div>

            {user ? (
              <div className="space-y-2">
                <div className="text-[11px] text-slate-300">
                  Bản lưu Đám mây (Google: {user.displayName || user.email}):
                </div>
                {cloudBackups.length === 0 ? (
                  <div className="p-3 rounded-lg bg-[#122645] border border-white/10 text-[11px] text-slate-400 text-center">
                    Chưa có bản sao lưu đám mây nào. Bạn có thể lưu trong mục Cài đặt khi đang chơi.
                  </div>
                ) : (
                  <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                    {cloudBackups.map((bk) => (
                      <div
                        key={bk.id}
                        className="p-2.5 rounded-lg bg-[#122645] border border-[#C8A252]/40 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate">{bk.slotName}</div>
                          <div className="text-[10px] text-slate-300 tabular-nums">
                            {bk.countryName} · {bk.simDateStr} · {formatUsd(bk.treasury)}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={cloudBusy}
                          onClick={() => onLoadCloudBackup?.(bk)}
                          className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold cursor-pointer shrink-0 disabled:opacity-50"
                        >
                          Vào chơi
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="p-3 rounded-lg bg-[#122645] border border-[#C8A252]/35 space-y-2 text-[11px]">
                <p className="text-slate-300">
                  Đăng nhập Google để đồng bộ và khôi phục bản lưu từ đám mây trên mọi thiết bị.
                </p>
                <button
                  type="button"
                  onClick={onGoogleLogin}
                  className="w-full py-1.5 px-3 rounded-lg bg-[#C8A252] hover:bg-[#DFB964] text-[#0D1D34] font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Đăng nhập Google ngay</span>
                </button>
              </div>
            )}

            <div className="pt-2 border-t border-white/10">
              <input
                ref={fileInputRef}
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
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-2 px-3 rounded-lg bg-[#122645] hover:bg-[#19355C] border border-[#C8A252]/50 text-xs font-semibold text-[#FDE68A] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Nhập bản sao lưu từ file (.json)</span>
              </button>
            </div>
          </motion.div>
        )}
      </div>

      <div className="text-center">
        <span className="inline-block px-4 py-1.5 rounded-full bg-[#09182C]/92 border border-[#C8A252]/65 text-xs font-medium text-slate-200 shadow-sm">
          Chọn quốc gia để vào bản đồ 2D · Kéo di chuyển · Cuộn phóng to gần tỉnh thành &amp; tài nguyên · Enter Bắt đầu
        </span>
      </div>
    </div>
  );
};
