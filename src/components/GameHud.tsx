import { User } from 'firebase/auth';
import {
  AlertTriangle,
  Building2,
  Eye,
  FastForward,
  Heart,
  Landmark,
  LogIn,
  LogOut,
  Minus,
  Plus,
  RotateCcw,
  Search,
  Swords,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { getWealthTierLabel } from '../data/countryMetadata';
import { RESOURCE_DEFS } from '../data/countryResources';
import { ProvinceEconomicInfo } from '../game/provinceEconomy';
import {
  formatGdpUsd,
  formatMilitaryPower,
  formatMilitaryPowerFull,
  formatSimDate,
  formatUsd,
  getDailyNetIncomeUsd,
  getPlayerMilitaryPower,
  getPowerStats,
  getRelationTierLabel,
  getSatisfactionLabel,
  PROMOTE_CITY_COST_USD,
  PROMOTE_CITY_DAILY_BONUS_USD,
} from '../game/simulation';
import {
  CountryRuntimeState,
  GameState,
  HudPanelId,
  MapMode,
  ProvinceInfo,
  ResourceType,
  SimSpeed,
  WealthTier,
} from '../types/game';
import { CountryFlag } from './CountryFlag';
import {
  CooperationIcon,
  DailyIncomeIcon,
  GdpIcon,
  IntlOrgIcon,
  MapPinHomeIcon,
  MilitaryPowerHudIcon,
  MoneyIcon,
  NegotiationIcon,
  NewsIcon,
  PopulationIcon,
  ResearchIcon,
  ResourcesIcon,
  SecurityCouncilIcon,
  SettingsGearIcon,
  TaxIcon,
} from './HudIcons';
import { TechAndUnitIcon } from './TechAndUnitIcons';
import {
  CityPin,
  CountryPin,
  MovementPin,
  ProvincePin,
  ResourceMapPin,
} from './WorldGlobeCanvas';

export const Resource2DIcon: React.FC<{
  kind: ResourceType | 'hydro' | 'thermal';
  className?: string;
}> = ({ kind, className = 'w-4 h-4' }) => {
  switch (kind) {
    case 'stone':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <polygon points="3,18 7,8 14,6 21,14 19,19 5,19" fill="#94A3B8" stroke="#334155" strokeWidth="1.5" />
          <polygon points="10,19 14,10 21,14 19,19" fill="#CBD5E1" stroke="#475569" strokeWidth="1.2" />
        </svg>
      );
    case 'wood':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="10.5" y="16" width="3" height="5.5" rx="0.8" fill="#78350F" />
          <polygon points="12,3 5,13 19,13" fill="#15803D" stroke="#052E16" strokeWidth="1.2" />
          <polygon points="12,8 4,17 20,17" fill="#16A34A" stroke="#052E16" strokeWidth="1.2" />
        </svg>
      );
    case 'iron':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <polygon points="5,15 9,9 19,9 16,15" fill="#B45309" stroke="#451A03" strokeWidth="1.3" />
          <polygon points="3,19 7,14 17,14 14,19" fill="#94A3B8" stroke="#334155" strokeWidth="1.3" />
          <line x1="8" y1="11.5" x2="15" y2="11.5" stroke="#FDE68A" strokeWidth="1.2" />
        </svg>
      );
    case 'coal':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <polygon points="4,17 6,9 12,5 19,8 20,16 14,20 6,19" fill="#1E293B" stroke="#94A3B8" strokeWidth="1.3" />
          <polyline points="12,5 11,12 19,8" fill="none" stroke="#64748B" strokeWidth="1.2" />
        </svg>
      );
    case 'rice':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M12 20V8" stroke="#CA8A04" strokeWidth="2" strokeLinecap="round" />
          <ellipse cx="9" cy="12" rx="2.4" ry="1.3" transform="rotate(-28 9 12)" fill="#FACC15" stroke="#854D0E" strokeWidth="0.9" />
          <ellipse cx="15" cy="11" rx="2.4" ry="1.3" transform="rotate(28 15 11)" fill="#FACC15" stroke="#854D0E" strokeWidth="0.9" />
          <ellipse cx="9" cy="7.5" rx="2.2" ry="1.2" transform="rotate(-28 9 7.5)" fill="#FDE047" stroke="#854D0E" strokeWidth="0.9" />
          <ellipse cx="15" cy="6.5" rx="2.2" ry="1.2" transform="rotate(28 15 6.5)" fill="#FDE047" stroke="#854D0E" strokeWidth="0.9" />
          <ellipse cx="12" cy="4.2" rx="1.4" ry="2.2" fill="#FEF08A" stroke="#854D0E" strokeWidth="0.9" />
        </svg>
      );
    case 'crops':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M12 20V9" stroke="#15803D" strokeWidth="2" strokeLinecap="round" />
          <path d="M12 13C7 13 5 9.5 5 6.5C8.5 6.5 11.5 8.5 12 13Z" fill="#84CC16" stroke="#365314" strokeWidth="1.1" />
          <path d="M12 11C17 11 19 7.5 19 4.5C15.5 4.5 12.5 6.5 12 11Z" fill="#65A30D" stroke="#365314" strokeWidth="1.1" />
        </svg>
      );
    case 'oil':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M12 3.5C12 3.5 6.5 10.5 6.5 14.8C6.5 18.1 9 20.5 12 20.5C15 20.5 17.5 18.1 17.5 14.8C17.5 10.5 12 3.5 12 3.5Z" fill="#0F172A" stroke="#F59E0B" strokeWidth="1.6" />
          <path d="M9.8 14.5C9.8 16.2 10.7 17.4 12 17.7" fill="none" stroke="#FCD34D" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      );
    case 'hydro':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M3 16H21V20H3Z" fill="#0284C7" />
          <polygon points="5,6 13,6 17,16 5,16" fill="#E2E8F0" stroke="#0F172A" strokeWidth="1.3" />
          <path d="M13 8L16.5 16" stroke="#38BDF8" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'thermal':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="4" y="12" width="16" height="8" rx="1" fill="#475569" stroke="#F59E0B" strokeWidth="1.2" />
          <polygon points="6,12 8,5 11,5 12,12" fill="#CBD5E1" stroke="#334155" strokeWidth="1" />
          <polygon points="13,12 15,5 18,5 19,12" fill="#CBD5E1" stroke="#334155" strokeWidth="1" />
          <path d="M11 16L13 13L12.5 15.5H14.5L12 19L12.5 16.5Z" fill="#FACC15" />
        </svg>
      );
    case 'gold':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <polygon points="4,17 7,11 15,11 17,17" fill="#FACC15" stroke="#854D0E" strokeWidth="1.2" />
          <polygon points="8,13 11,7 19,7 21,13" fill="#FDE047" stroke="#A16207" strokeWidth="1.2" />
        </svg>
      );
    case 'aluminum':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <polygon points="4,16 8,8 19,8 16,16" fill="#E2E8F0" stroke="#475569" strokeWidth="1.2" />
          <line x1="7" y1="12" x2="17" y2="12" stroke="#94A3B8" strokeWidth="1.2" />
        </svg>
      );
    case 'copper':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <polygon points="4,17 7,9 18,9 20,17" fill="#EA580C" stroke="#7C2D12" strokeWidth="1.3" />
          <polygon points="7,13 10,7 16,7 17,13" fill="#FB923C" stroke="#9A3412" strokeWidth="1.1" />
        </svg>
      );
    case 'steel':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="4" y="7" width="16" height="3.5" rx="0.8" fill="#64748B" stroke="#1E293B" strokeWidth="1.1" />
          <rect x="8.5" y="10.5" width="7" height="4" fill="#475569" stroke="#1E293B" strokeWidth="1" />
          <rect x="4" y="14.5" width="16" height="3.5" rx="0.8" fill="#94A3B8" stroke="#1E293B" strokeWidth="1.1" />
        </svg>
      );
  }
};

const TIER_BADGE_STYLE: Record<WealthTier, string> = {
  rich: 'bg-amber-500/25 text-[#FDE68A] border-amber-400/60',
  medium: 'bg-sky-500/25 text-sky-200 border-sky-400/60',
  poor: 'bg-slate-600/45 text-slate-200 border-slate-400/50',
};

interface GameHudProps {
  gameState: GameState;
  conqueredCountriesMap?: Record<string, string>;
  activePanel: HudPanelId;
  mapMode: MapMode;
  isNight: boolean;
  showCities: boolean;
  muted: boolean;
  hoveredCountry: CountryRuntimeState | null;
  hoveredProvinceEcon: ProvinceEconomicInfo | null;
  hoveredProvinceCountry: CountryRuntimeState | null;
  provinceHoverPos: { x: number; y: number };
  selectedCountryId: string | null;
  selectedCountry: CountryRuntimeState | null;
  detailCardOpen: boolean;
  hoverPos: { x: number; y: number };
  pins: CountryPin[];
  cityPins: CityPin[];
  provincePins: ProvincePin[];
  resourcePins: ResourceMapPin[];
  movementPins: MovementPin[];
  onTogglePanel: (panel: HudPanelId) => void;
  onCycleSpeed: () => void;
  onSetSpeed?: (speed: SimSpeed) => void;
  onChangeMapMode: (mode: MapMode) => void;
  onToggleCities: () => void;
  onToggleMute: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetView: () => void;
  onFocusPlayerCountry: () => void;
  onSelectSearchCountry: (country: CountryRuntimeState) => void;
  onReopenDetailCard: () => void;
  onClearSelection: () => void;
  selectedOwnProvince?: ProvinceInfo | null;
  selectedOwnProvinceEcon?: ProvinceEconomicInfo | null;
  onPromoteProvinceToCity?: (province: ProvinceInfo, wealthTier: WealthTier) => void;
  onClearOwnProvince?: () => void;
  onOpenPlayerCapital: () => void;
  onAdvanceYears: (years: number) => void;
  user?: User | null;
  authLoading?: boolean;
  onGoogleLogin?: () => void;
  onLogout?: () => void;
}

export { formatGdpUsd, formatUsd };

export function formatDailyUsd(amount: number): string {
  const sign = amount >= 0 ? '+' : '-';
  return `${sign}${formatUsd(Math.abs(amount))}/ngày`;
}

export function formatPopulation(populationM: number): string {
  if (populationM >= 1000) return `${(populationM / 1000).toFixed(2)}B`;
  if (populationM >= 1) return `${populationM.toFixed(2)}M`;
  return `${Math.round(populationM * 1000).toLocaleString('en-US')}K`;
}

export const GameHud: React.FC<GameHudProps> = ({
  gameState,
  conqueredCountriesMap = {},
  activePanel,
  mapMode,
  isNight,
  showCities,
  muted,
  hoveredCountry,
  hoveredProvinceEcon,
  hoveredProvinceCountry,
  provinceHoverPos,
  selectedCountryId,
  selectedCountry,
  detailCardOpen,
  hoverPos,
  pins,
  cityPins,
  provincePins,
  resourcePins,
  movementPins,
  onTogglePanel,
  onCycleSpeed,
  onSetSpeed,
  onChangeMapMode,
  onToggleCities,
  onToggleMute,
  onZoomIn,
  onZoomOut,
  onResetView,
  onFocusPlayerCountry,
  onSelectSearchCountry,
  onReopenDetailCard,
  onClearSelection,
  selectedOwnProvince,
  selectedOwnProvinceEcon,
  onPromoteProvinceToCity,
  onClearOwnProvince,
  onOpenPlayerCapital,
  onAdvanceYears,
  user = null,
  authLoading = false,
  onGoogleLogin,
  onLogout,
}) => {
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const playerCountry = gameState.countries[gameState.playerCountryId];
  const dateStr = formatSimDate(gameState.date);
  const satisfaction = getSatisfactionLabel(gameState.approval);
  const dailyNetUsd = getDailyNetIncomeUsd(gameState);
  const power = getPowerStats(
    gameState.factories,
    gameState.hydroDams,
    gameState.thermalPlants,
    gameState.infrastructure,
    gameState.industrialFactories,
  );
  const playerMilitaryPower = getPlayerMilitaryPower(gameState);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = Object.values(gameState.countries);
    if (!q) {
      return list.sort((a, b) => b.gdpB - a.gdpB).slice(0, 10);
    }
    return list
      .filter(
        (c) =>
          c.nameVi.toLowerCase().includes(q) ||
          c.nameEn.toLowerCase().includes(q) ||
          c.capital.toLowerCase().includes(q),
      )
      .slice(0, 12);
  }, [gameState.countries, searchQuery]);

  const speedLabel = gameState.speed === 0 ? 'II' : `x${gameState.speed}`;
  const speedDesc =
    gameState.speed === 0
      ? 'Đang tạm dừng'
      : gameState.speed === 1
        ? 'x1 (7 giây = 1 ngày)'
        : gameState.speed === 2
          ? 'x2 (3.5 giây = 1 ngày)'
          : 'x5 (1.4 giây = 1 ngày)';

  const leftButtons: Array<{
    id: HudPanelId;
    label: string;
    icon: React.ReactNode;
  }> = [
    { id: 'research', label: 'Nghiên cứu', icon: <ResearchIcon className="w-7 h-7" /> },
    { id: 'cooperation', label: 'Hợp tác', icon: <CooperationIcon className="w-7 h-7" /> },
    { id: 'tax', label: 'Thuế', icon: <TaxIcon className="w-7 h-7" /> },
    { id: 'gdp', label: 'GDP tăng trưởng', icon: <GdpIcon className="w-7 h-7" /> },
    {
      id: 'military_power',
      label: `Sức mạnh quân sự (${formatMilitaryPowerFull(playerMilitaryPower.totalPower)})`,
      icon: (
        <MilitaryPowerHudIcon
          formattedPower={formatMilitaryPower(playerMilitaryPower.totalPower)}
          className="w-8 h-8"
        />
      ),
    },
  ];

  const activePlayerConflicts = (gameState.conflicts || []).filter(
    (c) =>
      !c.resolved &&
      (c.countryAId === gameState.playerCountryId || c.countryBId === gameState.playerCountryId),
  ).length;
  const pendingCouncilVotes = (gameState.councilProposals || []).filter((p) => !p.resolved).length;
  const pendingAiRequests = (gameState.aiRequests || []).filter((r) => !r.resolved).length;

  const rightButtons: Array<{
    id: HudPanelId;
    label: string;
    badge?: number;
    icon: React.ReactNode;
  }> = [
    {
      id: 'news',
      label: 'Báo',
      badge: gameState.unreadNewsCount,
      icon: <NewsIcon className="w-7 h-7" />,
    },
    {
      id: 'organizations',
      label: 'Tổ chức quốc tế',
      badge: gameState.organizations.filter((o) => !o.joined).length || undefined,
      icon: <IntlOrgIcon className="w-7 h-7" />,
    },
    {
      id: 'negotiation',
      label: 'Đàm phán',
      badge: pendingAiRequests || undefined,
      icon: <NegotiationIcon className="w-7 h-7" />,
    },
    {
      id: 'security_council',
      label: 'Hội đồng Quyết nghị Quốc tế',
      badge: activePlayerConflicts + pendingCouncilVotes || undefined,
      icon: <SecurityCouncilIcon className="w-7 h-7" />,
    },
  ];

  return (
    <div className="fixed inset-0 pointer-events-none z-20 select-none">
      {/* Stationary Province Names (Admin-1) */}
      {!activePanel &&
        provincePins.map((prov) => (
          <div
            key={prov.id}
            data-testid="province-label"
            style={{
              transform: `translate3d(${prov.x}px, ${prov.y}px, 0) translate(-50%, -50%)`,
            }}
            className={`absolute top-0 left-0 pointer-events-none px-1 py-[0.5px] rounded text-[8px] leading-tight font-semibold whitespace-nowrap ${
              isNight
                ? 'bg-slate-900/78 text-slate-200 border border-slate-600/50'
                : 'bg-white/82 text-slate-800 border border-slate-400/50'
            }`}
          >
            {prov.name}
          </div>
        ))}

      {/* Stationary Capitals & Cities Labels (Player capital is clickable to open 3D Compound) */}
      {!activePanel &&
        showCities &&
        cityPins.map((city) => {
          const isPlayerCap = city.isCapital && city.countryId === gameState.playerCountryId;
          if (isPlayerCap) {
            return (
              <button
                key={city.id}
                type="button"
                data-testid="player-capital-pin"
                onClick={onOpenPlayerCapital}
                title={`Nhấn để vào khu quản lí Thủ đô 3D (${city.name})`}
                style={{
                  transform: `translate3d(${city.x}px, ${city.y}px, 0) translate(-50%, -115%)`,
                }}
                className="pointer-events-auto absolute top-0 left-0 flex items-center gap-1 px-2 py-[2px] rounded-md text-[9.5px] leading-tight font-extrabold whitespace-nowrap shadow-md bg-gradient-to-b from-[#DFB654] to-[#AE8129] hover:from-[#ECC96C] hover:to-[#C59638] text-[#1A1205] border border-[#FEF08A] cursor-pointer transition-transform hover:scale-105"
              >
                <Landmark className="w-2.5 h-2.5 shrink-0" />
                <span>★ {city.name} (3D)</span>
              </button>
            );
          }
          if (city.isPromoted) {
            return (
              <div
                key={city.id}
                data-testid="promoted-city-label"
                style={{
                  transform: `translate3d(${city.x}px, ${city.y}px, 0) translate(-50%, -115%)`,
                }}
                className="absolute top-0 left-0 pointer-events-none flex items-center gap-1 px-1.5 py-[1px] rounded text-[8.5px] leading-tight font-bold whitespace-nowrap shadow-sm bg-emerald-950/92 text-[#FDE68A] border border-emerald-400/80"
              >
                <Building2 className="w-2.5 h-2.5 text-emerald-300 shrink-0" />
                <span>{city.name}</span>
              </div>
            );
          }
          return (
            <div
              key={city.id}
              data-testid="city-label"
              style={{
                transform: `translate3d(${city.x}px, ${city.y}px, 0) translate(-50%, -115%)`,
              }}
              className={`absolute top-0 left-0 pointer-events-none flex items-center gap-0.5 px-1.5 py-[1px] rounded text-[8.5px] leading-tight font-semibold whitespace-nowrap shadow-xs ${
                city.isCapital
                  ? 'bg-[#0D1D34]/92 text-[#FDE68A] border border-[#C8A252]/75'
                  : isNight
                    ? 'bg-slate-900/88 text-amber-200 border border-amber-400/45'
                    : 'bg-white/92 text-slate-800 border border-slate-400/65'
              }`}
            >
              <span>{city.isCapital ? '★' : '•'}</span>
              <span>{city.name}</span>
            </div>
          );
        })}

      {/* Stationary Resource & Power Facility 2D Icons */}
      {!activePanel &&
        resourcePins.map((rp) => (
          <div
            key={rp.id}
            data-testid="resource-map-label"
            style={{
              transform: `translate3d(${rp.x}px, ${rp.y}px, 0) translate(-50%, -115%)`,
            }}
            className={`absolute top-0 left-0 pointer-events-none flex items-center gap-1 px-1 py-[1px] rounded text-[7.5px] leading-tight font-bold whitespace-nowrap shadow-xs ${
              rp.kind === 'hydro'
                ? 'bg-sky-950/92 text-sky-100 border border-sky-400/75'
                : rp.kind === 'thermal'
                  ? 'bg-amber-950/92 text-amber-100 border border-amber-400/75'
                  : rp.kind === 'oil' && !rp.activeExtraction
                    ? 'bg-slate-900/90 text-amber-300 border border-amber-500/65'
                    : 'bg-[#0D1D34]/90 text-emerald-100 border border-emerald-400/65'
            }`}
          >
            <Resource2DIcon kind={rp.kind} className="w-3.5 h-3.5 shrink-0" />
            <span>{rp.label}</span>
          </div>
        ))}

      {/* Moving Transport Routes & Medallion Markers (player & AI-vs-AI) */}
      {!activePanel && movementPins.length > 0 && (
        <>
          <svg
            className="fixed inset-0 w-full h-full pointer-events-none z-10"
            aria-hidden="true"
          >
            {movementPins.map((mv) => {
              const isMil = mv.kind === 'military';
              const isPlayer = mv.isPlayerInvolved !== false;
              const guideColor = isMil
                ? isPlayer
                  ? '#DC2626'
                  : '#EA580C'
                : isPlayer
                  ? '#0284C7'
                  : '#0D9488';
              return (
                <g key={`route-${mv.id}`}>
                  <line
                    x1={mv.fromX}
                    y1={mv.fromY}
                    x2={mv.toX}
                    y2={mv.toY}
                    stroke={guideColor}
                    strokeWidth={isPlayer ? 1.4 : 1.0}
                    strokeDasharray="4 6"
                    opacity={isPlayer ? 0.28 : 0.2}
                  />
                </g>
              );
            })}
          </svg>
          {movementPins.map((mv) => {
            const isPlayer = mv.isPlayerInvolved !== false;
            const bezelGold = isPlayer ? '#DFB654' : mv.kind === 'military' ? '#F97316' : '#38BDF8';
            return (
              <div
                key={`mv-badge-${mv.id}`}
                data-testid="movement-pin"
                data-movement-id={mv.id}
                style={{
                  transform: `translate3d(${mv.curX}px, ${mv.curY}px, 0) translate(-50%, -50%)`,
                }}
                className="absolute top-0 left-0 z-20 pointer-events-none flex flex-col items-center will-change-transform"
              >
                {/* Ornate circular medallion framing the upright transport image */}
                <div className={`relative flex items-center justify-center ${isPlayer ? 'w-11 h-11' : 'w-9 h-9'}`}>
                  <svg
                    viewBox="0 0 64 64"
                    className="absolute inset-0 w-full h-full drop-shadow-md"
                    aria-hidden="true"
                  >
                    <polygon points="32,0 35.5,6.5 28.5,6.5" fill={bezelGold} stroke="#0F213B" strokeWidth="1" />
                    <polygon points="32,64 35.5,57.5 28.5,57.5" fill={bezelGold} stroke="#0F213B" strokeWidth="1" />
                    <polygon points="0,32 6.5,28.5 6.5,35.5" fill={bezelGold} stroke="#0F213B" strokeWidth="1" />
                    <polygon points="64,32 57.5,28.5 57.5,35.5" fill={bezelGold} stroke="#0F213B" strokeWidth="1" />
                    <circle cx="32" cy="32" r="26.5" fill="#0F213B" stroke={bezelGold} strokeWidth="2.4" />
                    <circle cx="32" cy="32" r="22.5" fill="#0D1D34" stroke="#C8A252" strokeWidth="1.2" />
                  </svg>
                  <div
                    className={`relative rounded-full overflow-hidden border border-[#FDE68A]/70 bg-[#0D1D34] ${
                      isPlayer ? 'w-[34px] h-[34px]' : 'w-[27px] h-[27px]'
                    }`}
                  >
                    <TechAndUnitIcon
                      iconKey={mv.transportType}
                      alt={mv.detailLabel}
                      className="w-full h-full object-cover"
                    />
                    <div className="pointer-events-none absolute inset-0 rounded-full bg-gradient-to-br from-white/25 via-transparent to-black/35" />
                  </div>
                </div>
                {/* Compact readable trajectory caption below medallion */}
                <div
                  className={`absolute top-full left-1/2 -translate-x-1/2 mt-1.5 px-1.5 py-[1px] rounded border text-[9px] leading-tight font-bold whitespace-nowrap shadow-sm tabular-nums ${
                    mv.kind === 'military'
                      ? isPlayer
                        ? 'bg-red-950/92 border-[#DFB654]/80 text-[#FDE68A]'
                        : 'bg-orange-950/90 border-orange-400/75 text-orange-100'
                      : 'bg-[#0D1D34]/92 border-[#C8A252]/80 text-[#FDE68A]'
                  }`}
                >
                  {mv.fromName} ➔ {mv.toName} · {Math.ceil(mv.remainingSeconds)}s ({mv.detailLabel})
                </div>
              </div>
            );
          })}
        </>
      )}

      {/* Player, Selected & Conquered Country Marker Pins */}
      {!activePanel &&
        pins
          .filter((pin) => pin.id !== hoveredCountry?.id && pin.id !== selectedCountryId)
          .map((pin) => (
            <div
              key={pin.id}
              data-testid={pin.conqueredByIso2 ? `conquered-pin-${pin.id}` : undefined}
              style={{
                transform: `translate3d(${pin.x}px, ${pin.y}px, 0) translate(-50%, -100%)`,
              }}
              className={`absolute top-0 left-0 pointer-events-none flex items-center gap-1.5 px-2 py-0.5 rounded-md border shadow-sm text-[10px] font-semibold whitespace-nowrap ${
                pin.conqueredByIso2
                  ? 'bg-[#192842] text-white border-[#D4AF37]'
                  : pin.isPlayer
                    ? 'bg-[#0D1D34] text-white border-[#D4AF37]'
                    : 'bg-white/95 text-slate-800 border-slate-300'
              }`}
            >
              {pin.conqueredByIso2 ? (
                <>
                  <CountryFlag iso2={pin.conqueredByIso2} className="w-4 h-2.5 rounded-[1px]" />
                  <span className="text-[#FDE68A]">{pin.conqueredByNameVi}</span>
                  <span className="text-[9px] text-slate-300 inline-flex items-center gap-1">
                    (Trước: <CountryFlag iso2={pin.iso2} className="w-3 h-2 rounded-[1px] opacity-85" /> {pin.nameVi})
                  </span>
                </>
              ) : (
                <>
                  <CountryFlag iso2={pin.iso2} className="w-3.5 h-2.5 rounded-[1px]" />
                  <span>{pin.nameVi}</span>
                </>
              )}
            </div>
          ))}

      {/* Hover Province Tooltip (Wealth Tier + Daily USD Share + Local Resources) */}
      {hoveredProvinceEcon && hoveredProvinceCountry && !activePanel && (
        <div
          data-testid="province-hover-tooltip"
          style={{
            left: Math.min(window.innerWidth - 285, Math.max(16, provinceHoverPos.x + 16)),
            top:
              provinceHoverPos.y > window.innerHeight * 0.62
                ? Math.max(82, provinceHoverPos.y - 175)
                : Math.min(window.innerHeight - 190, Math.max(82, provinceHoverPos.y + 16)),
          }}
          className="fixed z-40 pointer-events-none w-[268px] px-3 py-2.5 rounded-xl bg-[#0D1D34]/95 text-white border-2 border-[#C8A252] shadow-xl space-y-1.5"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              {(() => {
                const conqId = conqueredCountriesMap[hoveredProvinceCountry.id];
                const conq = conqId ? gameState.countries[conqId] : null;
                return conq ? (
                  <div className="flex items-center gap-0.5 shrink-0">
                    <CountryFlag
                      iso2={conq.iso2}
                      className="w-5 h-3.5 rounded-[2px] border border-[#FDE68A]"
                    />
                    <CountryFlag
                      iso2={hoveredProvinceCountry.iso2}
                      className="w-3.5 h-2.5 rounded-[1px] border border-white/40 opacity-85"
                    />
                  </div>
                ) : (
                  <CountryFlag
                    iso2={hoveredProvinceCountry.iso2}
                    className="w-5 h-3.5 rounded-[2px] border border-white/25 shrink-0"
                  />
                );
              })()}
              <div className="min-w-0 leading-tight">
                <div className="text-xs font-bold text-[#FDE68A] truncate">
                  {hoveredProvinceEcon.name}
                </div>
                <div className="text-[10px] text-slate-300 truncate">
                  {conqueredCountriesMap[hoveredProvinceCountry.id]
                    ? `${gameState.countries[conqueredCountriesMap[hoveredProvinceCountry.id]]?.nameVi} (Trước: ${hoveredProvinceCountry.nameVi})`
                    : hoveredProvinceCountry.nameVi}
                </div>
              </div>
            </div>
            <span
              className={`shrink-0 px-1.5 py-0.5 rounded border text-[9.5px] font-bold ${TIER_BADGE_STYLE[hoveredProvinceEcon.wealthTier]}`}
            >
              {getWealthTierLabel(hoveredProvinceEcon.wealthTier)}
            </span>
          </div>

          <div className="px-2 py-1 rounded-lg bg-[#142947] border border-white/10 flex items-center justify-between text-[10.5px]">
            <span className="text-slate-300">Đóng góp thu nhập:</span>
            <span className="font-extrabold text-emerald-300 tabular-nums">
              {formatDailyUsd(hoveredProvinceEcon.dailyContributionUsd)} ({hoveredProvinceEcon.sharePercent}%)
            </span>
          </div>

          {hoveredProvinceEcon.isPromotedCity && (
            <div className="px-2 py-1 rounded-lg bg-emerald-950/75 border border-emerald-400/60 flex items-center justify-between text-[10px]">
              <span className="font-bold text-emerald-200 flex items-center gap-1">
                <Building2 className="w-3 h-3" />
                Thành phố phát triển
              </span>
              <span className="text-[#FDE68A] font-bold tabular-nums">
                +${PROMOTE_CITY_DAILY_BONUS_USD}/ngày
              </span>
            </div>
          )}

          {!hoveredProvinceEcon.isPromotedCity && hoveredProvinceEcon.isExistingCity && (
            <div className="px-2 py-1 rounded-lg bg-sky-950/75 border border-sky-400/50 flex items-center justify-between text-[10px]">
              <span className="font-bold text-sky-200 flex items-center gap-1">
                <Building2 className="w-3 h-3" />
                Thành phố hiện hữu
              </span>
            </div>
          )}

          {(() => {
            const occ = (gameState.occupiedProvinces || []).find(
              (op) => op.provinceId === hoveredProvinceEcon.provinceId,
            );
            if (!occ) return null;
            return (
              <div className="px-2 py-1 rounded-lg bg-red-950/75 border border-[#C8A252]/60 flex items-center justify-between text-[10px]">
                <span className="font-bold text-[#FDE68A]">
                  Đã chiếm ({playerCountry?.nameVi})
                </span>
                <span className="text-emerald-300 font-semibold tabular-nums">
                  Lòng dân {occ.loyalty}%
                </span>
              </div>
            );
          })()}

          <div className="text-[10px] text-slate-300 flex items-center justify-between px-0.5">
            <span>Tổng thu nhập nước:</span>
            <span className="font-semibold text-slate-100 tabular-nums">
              {formatDailyUsd(hoveredProvinceEcon.countryDailyUsd)}
            </span>
          </div>

          <div className="pt-1 border-t border-white/10">
            <div className="text-[9.5px] text-slate-400 mb-1">Tài nguyên tại tỉnh:</div>
            <div className="flex flex-wrap gap-1">
              {hoveredProvinceEcon.resources.length > 0 ? (
                hoveredProvinceEcon.resources.map((rt) => (
                  <span
                    key={rt}
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#142947] border border-white/10 text-[9.5px] font-medium text-slate-100"
                  >
                    <Resource2DIcon kind={rt} className="w-3 h-3" />
                    <span>{RESOURCE_DEFS[rt].nameVi}</span>
                  </span>
                ))
              ) : (
                <span className="text-[9.5px] text-slate-400">Không có mỏ đặc trưng</span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Hover Country Tooltip (only when not showing province tooltip) */}
      {hoveredCountry && !hoveredProvinceEcon && !activePanel && (
        <div
          data-testid="country-hover-tooltip"
          style={{
            left: Math.min(window.innerWidth - 270, Math.max(16, hoverPos.x + 16)),
            top: Math.min(window.innerHeight - 95, Math.max(16, hoverPos.y - 12)),
          }}
          className="fixed z-40 pointer-events-none flex items-center gap-2.5 px-3 py-2 rounded-lg bg-[#0D1D34] text-white border-2 border-[#C8A252] shadow-lg"
        >
          {(() => {
            const conquerorId = conqueredCountriesMap[hoveredCountry.id];
            const conqueror = conquerorId ? gameState.countries[conquerorId] : null;
            if (conqueror) {
              return (
                <>
                  <div className="flex items-center gap-1 shrink-0">
                    <CountryFlag
                      iso2={conqueror.iso2}
                      className="w-7 h-5 rounded-[2px] border border-[#FDE68A]"
                    />
                    <CountryFlag
                      iso2={hoveredCountry.iso2}
                      className="w-4 h-3 rounded-[1px] border border-white/40 opacity-85"
                    />
                  </div>
                  <div className="leading-tight">
                    <div className="text-xs font-bold text-[#FDE68A]">
                      {conqueror.nameVi} (Đã sáp nhập)
                    </div>
                    <div className="text-[10px] text-slate-300">
                      Nước cũ trước xâm chiếm: {hoveredCountry.nameVi} · {hoveredCountry.capital}
                    </div>
                  </div>
                </>
              );
            }
            return (
              <>
                <CountryFlag
                  iso2={hoveredCountry.iso2}
                  className="w-7 h-5 rounded-[2px] border border-white/25"
                />
                <div className="leading-tight">
                  <div className="text-xs font-bold text-[#FDE68A]">{hoveredCountry.nameVi}</div>
                  <div className="text-[10px] text-slate-300">
                    {hoveredCountry.id === gameState.playerCountryId
                      ? `Thủ đô: ${hoveredCountry.capital}`
                      : `${getRelationTierLabel(hoveredCountry.relation)} (${hoveredCountry.relation}/100) · ${hoveredCountry.capital}`}
                  </div>
                </div>
              </>
            );
          })()}
        </div>
      )}

      {/* Selected Own Province Quick Promotion Bar (upgrade rich provinces to City; existing cities cannot be promoted) */}
      {selectedOwnProvince && selectedOwnProvinceEcon && !detailCardOpen && !activePanel && (
        <div
          data-testid="own-province-upgrade-bar"
          className="fixed bottom-16 sm:bottom-[72px] left-1/2 -translate-x-1/2 z-30 pointer-events-auto flex flex-wrap items-center gap-2 px-3 py-1.5 rounded-xl bg-[#0D1D34]/96 text-white border-2 border-[#C8A252] shadow-xl text-xs max-w-[94vw]"
        >
          <span className="font-bold text-[#FDE68A]">{selectedOwnProvince.name}</span>
          <span
            className={`px-1.5 py-0.5 rounded border text-[10px] font-bold ${
              TIER_BADGE_STYLE[selectedOwnProvinceEcon.wealthTier]
            }`}
          >
            {getWealthTierLabel(selectedOwnProvinceEcon.wealthTier)}
          </span>
          <span className="text-[11px] text-emerald-300 font-semibold tabular-nums">
            {formatDailyUsd(selectedOwnProvinceEcon.dailyContributionUsd)}
          </span>
          {selectedOwnProvinceEcon.isPromotedCity ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-800/80 border border-emerald-400/60 text-[10.5px] font-bold text-emerald-100">
              <Building2 className="w-3 h-3" />
              Đã lên Thành phố (+${PROMOTE_CITY_DAILY_BONUS_USD}/ngày)
            </span>
          ) : selectedOwnProvinceEcon.isExistingCity ? (
            <span
              data-testid="existing-city-badge"
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-sky-900/80 border border-sky-400/60 text-[10.5px] font-bold text-sky-100"
            >
              <Building2 className="w-3 h-3" />
              Thành phố hiện hữu
            </span>
          ) : selectedOwnProvinceEcon.wealthTier === 'rich' ? (
            <button
              type="button"
              data-testid="promote-province-city-btn"
              disabled={gameState.treasury < PROMOTE_CITY_COST_USD}
              onClick={() =>
                onPromoteProvinceToCity?.(selectedOwnProvince, selectedOwnProvinceEcon.wealthTier)
              }
              className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold flex items-center gap-1 cursor-pointer ${
                gameState.treasury >= PROMOTE_CITY_COST_USD
                  ? 'bg-gradient-to-b from-[#DFB654] to-[#AE8129] hover:from-[#ECC96C] hover:to-[#C59638] text-[#1A1205] border border-[#FEF08A]'
                  : 'bg-slate-700 text-slate-400 cursor-not-allowed'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>
                Đưa lên Thành phố (+${PROMOTE_CITY_DAILY_BONUS_USD}/ngày · ${PROMOTE_CITY_COST_USD})
              </span>
            </button>
          ) : (
            <span className="text-[10.5px] text-slate-300">
              Chỉ tỉnh loại Giàu mới có thể đưa lên Thành phố
            </span>
          )}
          <button
            type="button"
            onClick={onReopenDetailCard}
            className="px-2 py-0.5 rounded bg-[#19355C] hover:bg-[#23487C] border border-[#C8A252]/50 text-[11px] font-semibold text-white flex items-center gap-1 cursor-pointer"
          >
            <Eye className="w-3 h-3" />
            <span>Quốc gia</span>
          </button>
          <button
            type="button"
            onClick={() => onClearOwnProvince?.()}
            aria-label="Đóng thanh tỉnh"
            className="p-0.5 rounded text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Selected Country Quick Bar when detail dialog is collapsed so provinces stay visible */}
      {selectedCountry && !(selectedOwnProvince && selectedOwnProvinceEcon) && !detailCardOpen && !activePanel && (
        <div
          data-testid="selected-country-bar"
          className="fixed bottom-16 sm:bottom-[72px] left-1/2 -translate-x-1/2 z-30 pointer-events-auto flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#0D1D34]/95 text-white border-2 border-[#C8A252] shadow-lg text-xs"
        >
          {(() => {
            const conqId = conqueredCountriesMap[selectedCountry.id];
            const conq = conqId ? gameState.countries[conqId] : null;
            return conq ? (
              <>
                <CountryFlag iso2={conq.iso2} className="w-5 h-3.5 rounded-[1px]" />
                <CountryFlag iso2={selectedCountry.iso2} className="w-3.5 h-2.5 rounded-[1px] opacity-85" />
                <span className="font-semibold text-[#FDE68A] whitespace-nowrap">
                  {conq.nameVi} (Trước: {selectedCountry.nameVi})
                </span>
              </>
            ) : (
              <>
                <CountryFlag iso2={selectedCountry.iso2} className="w-5 h-3.5 rounded-[1px]" />
                <span className="font-semibold text-[#FDE68A] whitespace-nowrap">
                  {selectedCountry.id === gameState.playerCountryId
                    ? `Đang xem ${selectedCountry.nameVi} · Nhấn vào tỉnh Giàu để đưa lên Thành phố`
                    : `Đang xem tỉnh: ${selectedCountry.nameVi} · Nhấn lần 2 để xem thông số`}
                </span>
              </>
            );
          })()}
          <button
            type="button"
            onClick={onReopenDetailCard}
            className="px-2 py-0.5 rounded bg-[#19355C] hover:bg-[#23487C] border border-[#C8A252]/50 text-[11px] font-semibold text-white flex items-center gap-1 cursor-pointer"
          >
            <Eye className="w-3 h-3" />
            <span>Chi tiết</span>
          </button>
          <button
            type="button"
            onClick={onClearSelection}
            aria-label="Bỏ chọn quốc gia"
            title="Bỏ chọn quốc gia"
            className="p-0.5 rounded text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* TOP BAR */}
      <div className="absolute top-3 left-3 right-3 sm:top-4 sm:left-5 sm:right-5 flex items-start justify-between gap-2">
        {/* (1) Leader + Citizen Satisfaction + Protest Alert */}
        <div className="pointer-events-auto flex flex-col items-start gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onTogglePanel('leader')}
            aria-label="Hồ sơ chủ tịch nước / tổng thống"
            className="group relative flex items-center cursor-pointer focus:outline-none"
          >
            <div className="relative z-10 w-12 h-12 sm:w-13 sm:h-13 rounded-full bg-white border-[3px] border-[#0D1D34] ring-2 ring-[#C8A252] shadow-md flex items-center justify-center overflow-hidden transition-transform group-hover:scale-105">
              {playerCountry ? (
                <CountryFlag
                  iso2={playerCountry.iso2}
                  className="w-8 h-5.5 rounded-[2px] shadow-xs"
                  title={playerCountry.nameVi}
                />
              ) : null}
            </div>
            <div className="-ml-4 pl-5 pr-3.5 py-1.5 rounded-r-full bg-[#0D1D34] border-2 border-[#C8A252] shadow-md text-left transition-colors group-hover:bg-[#132948]">
              <div className="text-xs sm:text-sm font-bold text-[#F8FAFC] leading-tight">
                {gameState.playerLeaderName}
              </div>
              <div className="text-[10px] font-medium text-[#E7C66D] leading-tight">
                {playerCountry?.leaderTitle} {playerCountry?.nameVi}
              </div>
            </div>
          </button>

          <div className="flex flex-wrap items-center gap-1.5 ml-1">
            <div
              data-testid="citizen-satisfaction"
              className="px-2.5 py-0.5 rounded-full bg-[#0D1D34] border border-[#C8A252] shadow-md flex items-center gap-1.5 text-[10.5px]"
              title="Mức độ hài lòng của người dân"
            >
              <Heart className="w-3 h-3 text-rose-400 fill-rose-400 shrink-0" />
              <span className="text-slate-200 font-medium">Hài lòng dân:</span>
              <span className="font-bold text-[#FDE68A] tabular-nums">
                {Math.round(gameState.approval)}%
              </span>
              <span
                className={`text-[9.5px] font-semibold px-1.5 py-[1px] rounded ${
                  satisfaction.tone === 'emerald'
                    ? 'bg-emerald-600/30 text-emerald-300'
                    : satisfaction.tone === 'sky'
                      ? 'bg-sky-600/30 text-sky-300'
                      : satisfaction.tone === 'amber'
                        ? 'bg-amber-600/30 text-amber-300'
                        : 'bg-red-600/35 text-red-300'
                }`}
              >
                {satisfaction.label}
              </span>
            </div>

            {gameState.protestActive && (
              <button
                type="button"
                data-testid="protest-alert"
                onClick={() => onTogglePanel('tax')}
                className="px-2.5 py-0.5 rounded-full bg-red-700 border border-red-300 shadow-md flex items-center gap-1 text-[10.5px] font-bold text-white cursor-pointer"
              >
                <AlertTriangle className="w-3 h-3 text-amber-200" />
                <span>Biểu tình! Sụt giảm kinh tế</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenPlayerCapital}
              data-testid="hud-open-capital-3d"
              className="px-2.5 py-0.5 rounded-full bg-gradient-to-b from-[#DFB654] to-[#AE8129] hover:from-[#ECC96C] hover:to-[#C59638] border border-[#FEF08A] shadow-md flex items-center gap-1 text-[10.5px] font-extrabold text-[#1A1205] cursor-pointer"
            >
              <Landmark className="w-3 h-3" />
              <span>Thủ đô {playerCountry?.capital ?? '3D'}</span>
            </button>

            {((gameState.conflicts || []).some(
              (c) =>
                !c.resolved &&
                (c.countryAId === gameState.playerCountryId ||
                  c.countryBId === gameState.playerCountryId),
            ) ||
              (gameState.expeditions || []).some(
                (ex) => ex.status === 'in_transit' && ex.defenderCountryId === gameState.playerCountryId,
              )) && (
              <button
                type="button"
                onClick={onOpenPlayerCapital}
                className="px-2.5 py-0.5 rounded-full bg-red-800/95 border border-red-300/70 shadow-md flex items-center gap-1 text-[10.5px] font-bold text-white cursor-pointer"
              >
                <Swords className="w-3 h-3 text-amber-200" />
                <span>Xung đột / Chiến sự</span>
              </button>
            )}
          </div>
        </div>

        {/* (11, 12, 13, 16) TOP-CENTER: Số tiền (USD), Thu nhập theo ngày, Tài nguyên (chỉ tổng số) & Số dân */}
        <div className="hidden md:flex items-center justify-center gap-2 lg:gap-2.5 pointer-events-auto pt-0.5 flex-wrap">
          <button
            type="button"
            onClick={() => onTogglePanel('tax')}
            data-testid="hud-money"
            title="Ngân khố quốc gia (USD)"
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#0D1D34] border-2 border-[#C8A252] shadow-md hover:bg-[#142947] cursor-pointer text-left"
          >
            <MoneyIcon className="w-6 h-6 shrink-0" />
            <div className="leading-tight">
              <div className="text-[10px] font-medium text-slate-300">Số tiền</div>
              <div className="text-xs lg:text-sm font-extrabold text-[#F8FAFC] tabular-nums">
                {formatUsd(gameState.treasury)}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onTogglePanel('gdp')}
            data-testid="hud-daily-income"
            title="Thu nhập ròng mỗi ngày (USD)"
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#0D1D34] border-2 border-[#C8A252] shadow-md hover:bg-[#142947] cursor-pointer text-left"
          >
            <DailyIncomeIcon className="w-6 h-6 shrink-0" />
            <div className="leading-tight">
              <div className="text-[10px] font-medium text-slate-300">Thu nhập theo ngày</div>
              <div
                className={`text-xs lg:text-sm font-extrabold tabular-nums ${
                  dailyNetUsd >= 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {formatDailyUsd(dailyNetUsd)}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onTogglePanel('resources')}
            data-testid="hud-resources"
            title="Kho tài nguyên, nhà máy & lưới điện quốc gia"
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#0D1D34] border-2 border-[#C8A252] shadow-md hover:bg-[#142947] cursor-pointer text-left"
          >
            <ResourcesIcon className="w-6 h-6 shrink-0" />
            <div className="leading-tight">
              <div className="text-[10px] font-medium text-slate-300 flex items-center gap-1.5">
                <span>Tài nguyên</span>
                <span className="inline-flex items-center gap-0.5 text-amber-300 font-bold">
                  <Zap className="w-2.5 h-2.5" />
                  {power.used}/{power.produced}
                </span>
              </div>
              <div className="text-xs lg:text-sm font-extrabold text-[#F8FAFC] tabular-nums">
                {gameState.resources.toLocaleString('en-US')}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onTogglePanel('tax')}
            data-testid="hud-population"
            title={`Dân số quốc gia · Sinh +${gameState.dailyBirths.toLocaleString('en-US')} người/ngày`}
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#0D1D34] border-2 border-[#C8A252] shadow-md hover:bg-[#142947] cursor-pointer text-left"
          >
            <PopulationIcon className="w-6 h-6 shrink-0" />
            <div className="leading-tight">
              <div className="text-[10px] font-medium text-slate-300">Số dân</div>
              <div className="text-xs lg:text-sm font-extrabold text-[#F8FAFC] tabular-nums">
                {formatPopulation(playerCountry?.populationM ?? 0)}
              </div>
            </div>
          </button>
        </div>

        {/* (3) TOP-RIGHT: Google Login / Account + Mute + Gear Settings */}
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 shrink-0">
          {user ? (
            <div className="flex items-center gap-1.5 pl-1.5 pr-2 py-1 rounded-full bg-[#0D1D34] border-2 border-[#C8A252] shadow-md">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'Tài khoản'}
                  referrerPolicy="no-referrer"
                  className="w-6 h-6 rounded-full border border-[#FDE68A]/70 object-cover"
                />
              ) : (
                <span className="w-6 h-6 rounded-full bg-[#C8A252] text-[#0D1D34] text-[11px] font-black flex items-center justify-center">
                  {(user.displayName || user.email || 'U').charAt(0).toUpperCase()}
                </span>
              )}
              <span className="hidden lg:inline text-[11px] font-bold text-[#FDE68A] max-w-[95px] truncate">
                {user.displayName || user.email}
              </span>
              {onLogout && (
                <button
                  type="button"
                  onClick={onLogout}
                  data-testid="hud-logout-btn"
                  title="Đăng xuất Google"
                  className="p-1 rounded-full hover:bg-white/10 text-slate-300 hover:text-rose-300 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ) : (
            onGoogleLogin && (
              <button
                type="button"
                disabled={authLoading}
                onClick={onGoogleLogin}
                data-testid="hud-login-btn"
                title="Đăng nhập Google để sao lưu đám mây"
                className="px-2.5 sm:px-3 h-9 sm:h-10 rounded-full bg-[#0D1D34] hover:bg-[#152D4F] border-2 border-[#C8A252] shadow-md flex items-center gap-1.5 text-[11px] font-bold text-[#FDE68A] cursor-pointer disabled:opacity-60"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">
                  {authLoading ? 'Đang tải...' : 'Đăng nhập'}
                </span>
              </button>
            )
          )}
          <button
            type="button"
            onClick={onToggleMute}
            tabIndex={-1}
            aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
            title={muted ? 'Bật âm thanh (M)' : 'Tắt âm thanh (M)'}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white border-2 border-[#0D1D34] ring-2 ring-[#C8A252] shadow-md flex items-center justify-center text-[#0D1D34] hover:bg-amber-50 cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => onTogglePanel('settings')}
            aria-label="Cài đặt"
            title="Cài đặt"
            className={`w-10 h-10 sm:w-11 sm:h-11 rounded-full border-2 border-[#0D1D34] ring-2 ring-[#C8A252] shadow-md flex items-center justify-center transition-transform hover:scale-105 cursor-pointer ${
              activePanel === 'settings'
                ? 'bg-[#0D1D34] text-[#FDE68A]'
                : 'bg-white text-[#0D1D34] hover:bg-amber-50'
            }`}
          >
            <SettingsGearIcon className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>
        </div>
      </div>

      {/* Mobile strip for (11, 12, 13, 16) */}
      <div className="md:hidden absolute top-[92px] left-3 right-3 flex items-center justify-between gap-1 pointer-events-auto">
        <button
          type="button"
          onClick={() => onTogglePanel('tax')}
          className="flex-1 px-2 py-1 rounded-lg bg-[#0D1D34] border border-[#C8A252] text-[10px] leading-tight text-left cursor-pointer"
        >
          <div className="text-slate-300">Số tiền</div>
          <div className="font-bold text-[#FDE68A] tabular-nums truncate">
            {formatUsd(gameState.treasury)}
          </div>
        </button>
        <button
          type="button"
          onClick={() => onTogglePanel('gdp')}
          className="flex-1 px-2 py-1 rounded-lg bg-[#0D1D34] border border-[#C8A252] text-[10px] leading-tight text-left cursor-pointer"
        >
          <div className="text-slate-300">Thu nhập/ngày</div>
          <div
            className={`font-bold tabular-nums truncate ${
              dailyNetUsd >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {formatDailyUsd(dailyNetUsd)}
          </div>
        </button>
        <button
          type="button"
          onClick={() => onTogglePanel('resources')}
          className="px-2 py-1 rounded-lg bg-[#0D1D34] border border-[#C8A252] text-[10px] leading-tight text-left cursor-pointer"
        >
          <div className="text-slate-300">TN · {power.used}/{power.produced}⚡</div>
          <div className="font-bold text-white tabular-nums">
            {gameState.resources.toLocaleString('en-US')}
          </div>
        </button>
        <button
          type="button"
          onClick={() => onTogglePanel('tax')}
          className="px-2 py-1 rounded-lg bg-[#0D1D34] border border-[#C8A252] text-[10px] leading-tight text-left cursor-pointer"
        >
          <div className="text-slate-300">Số dân</div>
          <div className="font-bold text-[#FDE68A] tabular-nums">
            {formatPopulation(playerCountry?.populationM ?? 0)}
          </div>
        </button>
      </div>

      {/* (4, 5, 6, 7) LEFT COLUMN */}
      <div className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 pointer-events-auto flex flex-col gap-3">
        {leftButtons.map((btn) => {
          const isOpen = activePanel === btn.id;
          return (
            <button
              key={btn.id}
              type="button"
              data-testid={`hud-btn-${btn.id}`}
              onClick={() => onTogglePanel(btn.id)}
              aria-label={btn.label}
              title={btn.label}
              className={`group relative w-12 h-12 sm:w-[54px] sm:h-[54px] rounded-xl bg-[#0D1D34] border-2 flex items-center justify-center shadow-md transition-transform hover:scale-105 cursor-pointer ${
                isOpen
                  ? 'border-[#FDE047] ring-2 ring-[#FDE047]/60 bg-[#152D4F]'
                  : 'border-[#C8A252] hover:border-[#FDE68A]'
              }`}
            >
              {btn.icon}
              <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute left-full ml-2.5 px-2.5 py-1 rounded-md bg-[#0D1D34] text-[#FDE68A] border border-[#C8A252] text-xs font-semibold whitespace-nowrap shadow-md">
                {btn.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* (8, 9, 10) RIGHT COLUMN */}
      <div className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 pointer-events-auto flex flex-col gap-3">
        {rightButtons.map((btn) => {
          const isOpen = activePanel === btn.id;
          return (
            <button
              key={btn.id}
              type="button"
              onClick={() => onTogglePanel(btn.id)}
              aria-label={btn.label}
              title={btn.label}
              className={`group relative w-12 h-12 sm:w-[54px] sm:h-[54px] rounded-xl bg-[#0D1D34] border-2 flex items-center justify-center shadow-md transition-transform hover:scale-105 cursor-pointer ${
                isOpen
                  ? 'border-[#FDE047] ring-2 ring-[#FDE047]/60 bg-[#152D4F]'
                  : 'border-[#C8A252] hover:border-[#FDE68A]'
              }`}
            >
              {btn.icon}
              {btn.badge !== undefined && btn.badge > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center border border-[#FDE68A] tabular-nums">
                  {btn.badge > 9 ? '9+' : btn.badge}
                </span>
              )}
              <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute right-full mr-2.5 px-2.5 py-1 rounded-md bg-[#0D1D34] text-[#FDE68A] border border-[#C8A252] text-xs font-semibold whitespace-nowrap shadow-md">
                {btn.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* BOTTOM-LEFT */}
      <div className="absolute bottom-3 left-3 sm:bottom-5 sm:left-6 pointer-events-auto flex flex-col gap-2 items-start">
        {searchOpen && (
          <div className="w-64 rounded-xl bg-[#0D1D34] border-2 border-[#C8A252] shadow-xl p-2 text-white">
            <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[#162C4D] border border-[#C8A252]/40">
              <Search className="w-3.5 h-3.5 text-[#E7C66D]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm quốc gia hoặc thủ đô..."
                aria-label="Tìm quốc gia trên bản đồ"
                className="w-full bg-transparent text-xs text-white placeholder-slate-400 focus:outline-none"
                autoFocus
              />
            </div>
            <div className="mt-1.5 max-h-48 overflow-y-auto divide-y divide-white/10">
              {searchResults.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  data-testid={`search-result-${c.id}`}
                  onClick={() => {
                    onSelectSearchCountry(c);
                    setSearchOpen(false);
                  }}
                  className="w-full flex items-center gap-2 px-2 py-1.5 text-left hover:bg-[#1A355B] rounded text-xs cursor-pointer"
                >
                  <CountryFlag iso2={c.iso2} className="w-5 h-3.5 rounded-[1px]" />
                  <span className="font-medium truncate flex-1">{c.nameVi}</span>
                  <span className="text-[10px] text-slate-400 truncate max-w-[75px]">{c.capital}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center gap-1 sm:gap-1.5 flex-wrap">
          <div className="flex items-center rounded-lg bg-[#0D1D34] border-2 border-[#C8A252] shadow-md overflow-hidden">
            <button
              type="button"
              onClick={onZoomIn}
              aria-label="Phóng to bản đồ"
              title="Phóng to (+)"
              className="w-8 h-8 flex items-center justify-center text-[#FDE68A] hover:bg-[#173154] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onZoomOut}
              aria-label="Thu nhỏ bản đồ"
              title="Thu nhỏ (-)"
              className="w-8 h-8 flex items-center justify-center text-[#FDE68A] hover:bg-[#173154] border-l border-[#C8A252]/40 cursor-pointer"
            >
              <Minus className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onResetView}
              aria-label="Đặt lại góc nhìn bản đồ"
              title="Đặt lại toàn bản đồ"
              className="w-8 h-8 flex items-center justify-center text-[#FDE68A] hover:bg-[#173154] border-l border-[#C8A252]/40 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleCities}
            aria-label="Hiển thị thành phố và thủ đô"
            title="Bật/tắt hiển thị thành phố & thủ đô"
            className={`h-8 sm:h-9 px-2 sm:px-2.5 rounded-lg border-2 text-xs font-semibold flex items-center gap-1.5 shadow-md cursor-pointer ${
              showCities
                ? 'bg-[#0D1D34] border-[#C8A252] text-[#FDE68A]'
                : 'bg-slate-800 border-slate-500 text-slate-300'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Đô thị</span>
          </button>

          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            aria-label="Tìm kiếm quốc gia"
            title="Tìm kiếm quốc gia"
            className="h-8 sm:h-9 px-2 sm:px-2.5 rounded-lg bg-[#0D1D34] border-2 border-[#C8A252] text-[#FDE68A] text-xs font-semibold flex items-center gap-1.5 shadow-md hover:bg-[#173154] cursor-pointer"
          >
            <Search className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Tìm nước</span>
          </button>

          <div className="hidden lg:flex items-center rounded-lg bg-[#0D1D34] border-2 border-[#C8A252] shadow-md overflow-hidden text-[11px] font-semibold">
            {(
              [
                ['political', 'Chính trị'],
                ['economy', 'Kinh tế'],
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
                className={`px-2 h-8 cursor-pointer transition-colors ${
                  mapMode === mode
                    ? 'bg-[#C8A252] text-[#0D1D34]'
                    : 'text-slate-200 hover:bg-[#173154]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* (15) BOTTOM-CENTER: Bản đồ — Focus back on player's chosen country */}
      <div className="absolute bottom-3 sm:bottom-5 left-1/2 -translate-x-1/2 pointer-events-auto">
        <button
          type="button"
          onClick={onFocusPlayerCountry}
          data-testid="hud-map-home"
          aria-label="Di chuyển về quốc gia của bạn"
          title={`Bản đồ: Về quốc gia của bạn (${playerCountry?.nameVi ?? ''})`}
          className="group relative w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-[#0D1D34] hover:bg-[#163056] border-2 border-[#C8A252] shadow-xl flex items-center justify-center transition-transform hover:scale-105 cursor-pointer"
        >
          <MapPinHomeIcon className="w-7 h-7" />
          <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute bottom-full mb-2 px-2.5 py-1 rounded-md bg-[#0D1D34] text-[#FDE68A] border border-[#C8A252] text-xs font-semibold whitespace-nowrap shadow-md">
            Bản đồ ({playerCountry?.nameVi ?? 'Quốc gia'})
          </span>
        </button>
      </div>

      {/* (2) BOTTOM-RIGHT: Year Skip + Speed Toggle + Date */}
      <div className="absolute bottom-3 right-3 sm:bottom-5 sm:right-6 pointer-events-auto flex items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={() => onAdvanceYears(10)}
          title="Tua nhanh +10 năm (Mở khóa công nghệ các thời kỳ)"
          className="hidden sm:flex h-8 sm:h-9 px-2.5 rounded-lg bg-[#0D1D34] border-2 border-[#C8A252] text-[#FDE68A] text-xs font-bold shadow-md hover:bg-[#173154] items-center gap-1 cursor-pointer tabular-nums"
        >
          <FastForward className="w-3.5 h-3.5" />
          <span>+10 năm</span>
        </button>
        {onSetSpeed ? (
          <div
            data-testid="speed-selector-group"
            className="flex items-center rounded-lg bg-[#0D1D34] border-2 border-[#C8A252] shadow-md overflow-hidden"
          >
            {(
              [
                [0, 'II', 'Tạm dừng'],
                [1, 'x1', 'x1 Tốc độ chuẩn'],
                [2, 'x2', 'x2 Nhanh gấp đôi'],
                [5, 'x5', 'x5 Siêu nhanh'],
              ] as const
            ).map(([sp, lbl, tip], idx) => (
              <button
                key={sp}
                type="button"
                data-testid={gameState.speed === sp ? 'speed-toggle' : `speed-btn-${sp}`}
                onClick={() => onSetSpeed(sp)}
                title={tip}
                aria-label={`Tốc độ mô phỏng ${lbl}`}
                className={`h-8 sm:h-9 px-2 sm:px-2.5 text-xs font-bold tabular-nums cursor-pointer transition-colors ${
                  idx > 0 ? 'border-l border-[#C8A252]/35' : ''
                } ${
                  gameState.speed === sp
                    ? 'bg-[#C8A252] text-[#0D1D34]'
                    : 'text-[#F8FAFC] hover:bg-[#173154]'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        ) : (
          <button
            type="button"
            onClick={onCycleSpeed}
            data-testid="speed-toggle"
            aria-label={`Tốc độ mô phỏng ${speedLabel}`}
            title={speedDesc}
            className="h-8 sm:h-9 min-w-[38px] sm:min-w-[46px] px-2 sm:px-3 rounded-lg bg-[#0D1D34] border-2 border-[#C8A252] text-[#F8FAFC] text-xs sm:text-sm font-bold shadow-md hover:bg-[#173154] tabular-nums cursor-pointer"
          >
            {speedLabel}
          </button>
        )}
        <div
          data-testid="game-date"
          className="h-8 sm:h-9 px-2.5 sm:px-3.5 rounded-lg bg-[#0D1D34] border-2 border-[#C8A252] text-[#F8FAFC] text-xs sm:text-sm font-bold shadow-md flex items-center tabular-nums"
        >
          {dateStr}
        </div>
      </div>
    </div>
  );
};
