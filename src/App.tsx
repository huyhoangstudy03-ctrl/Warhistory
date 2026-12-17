import { User } from 'firebase/auth';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CapitalBuildingModal } from './components/CapitalBuildingModal';
import { CapitalCompound3D } from './components/CapitalCompound3D';
import { CountryDetailCard } from './components/CountryDetailCard';
import { formatUsd, GameHud } from './components/GameHud';
import { InvasionOverlayHud } from './components/InvasionOverlayHud';
import { ResearchModal } from './components/ResearchModal';
import { StrategyPanels } from './components/StrategyPanels';
import { TitleScreen } from './components/TitleScreen';
import {
  CityPin,
  CountryPin,
  MovementPin,
  ProvincePin,
  ResourceMapPin,
  WorldGlobeCanvas,
  WorldGlobeHandle,
  WorldMovementInput,
} from './components/WorldGlobeCanvas';
import { getCountryCapitalCoords } from './data/cities';
import { getInitialMoneyByTier } from './data/countryMetadata';
import { getInitialInventoryForCountry, sumInventory } from './data/countryResources';
import {
  createTechTreeResearch,
  getInitialFleetForTier,
  getInitialIndustrialFactories,
  getInitialIndustrialStock,
  getInitialInfrastructure,
  getInitialMilitaryForCountry,
  getInitialMilitaryForTier,
  STRATEGIC_DOCTRINES,
} from './data/techAndMilitary';
import { computeCountryProvincesEconomy, ProvinceEconomicInfo } from './game/provinceEconomy';
import {
  advanceSimYears,
  AidExtraType,
  AidKind,
  appealCouncilBan,
  applyToOrganization,
  ARMAMENT_UNIT_DAYS,
  buildEmbassy,
  buildFacility,
  buildTransportVehicle,
  buyArmsFromCountry,
  calculateDemographicsAndTolerance,
  calculateEconomicRates,
  cancelQueuedResearch,
  cedeOccupiedProvince,
  createInitialGameState,
  finalizePermanentCouncilProposal,
  formatMilitaryPower,
  getConqueredCountriesMap,
  getCountryBaseMilitaryPower,
  getDailyNetIncomeUsd,
  getPlayerMilitaryPower,
  hasActivePeaceTreaty,
  isLandRouteBetween,
  launchProvinceInvasion,
  MS_PER_DAY_X1,
  passSecurityResolution,
  performDiplomaticAction,
  PlayerAidRequestKind,
  promoteProvinceToCity,
  proposeCouncilResolution,
  proposeCountryMerger,
  proposeInvasionAuthorization,
  proposePeaceTreaty,
  recruitMilitaryUnit,
  requestAidFromCountry,
  resolveConflict,
  respondToAiRequest,
  selectPlayerIdeology,
  sendAidToCountry,
  startProductionOrder,
  startResearchProject,
  stepMovementsTick,
  stepSimulationDay,
  STIMULUS_COST_USD,
  supplyOccupiedProvince,
  TROOP_TRAINING_DAYS,
  voteOnCouncilProposal,
} from './game/simulation';
import {
  CloudBackupRecord,
  deleteCloudBackup,
  exportBackupJson,
  listCloudBackups,
  parseBackupJson,
  saveCloudBackup,
  signInWithGoogle,
  signOutUser,
  subscribeAuthState,
} from './services/cloudBackup';
import {
  CapitalBuildingId,
  CouncilBanType,
  CouncilChamber,
  CouncilDurationDays,
  CountryRuntimeState,
  GameMode,
  GameScreenState,
  GameState,
  HudPanelId,
  IdeologyId,
  IndustrialFactoryId,
  InfrastructureId,
  MapMode,
  MilitaryInventory,
  MilitaryUnitId,
  PeaceDurationDays,
  ProductionItemId,
  ProvinceInfo,
  ResourceType,
  SimSpeed,
  TaxBreakdown,
  TransportType,
  WealthTier,
} from './types/game';
import { soundEngine } from './utils/audio';

const STORAGE_KEY = 'world_order_3d_save_v5';

function hydrateSavedGameState(parsed: GameState): GameState {
  const playerMeta = parsed.countries[parsed.playerCountryId];
  const tier = playerMeta?.wealthTier ?? 'medium';
  const scaledInitMil = playerMeta
    ? getInitialMilitaryForCountry(tier, playerMeta.populationM, playerMeta.gdpB)
    : getInitialMilitaryForTier(tier);
  const hasLegacySmallMil =
    !parsed.military ||
    ((parsed.military.infantry || 0) < 1000 && (parsed.military.tank || 0) === 0);
  const upgradedCountries: Record<string, CountryRuntimeState> = {};
  for (const [cid, c] of Object.entries(parsed.countries)) {
    upgradedCountries[cid] =
      (c.militaryPower || 0) < 1000
        ? {
            ...c,
            militaryPower: getCountryBaseMilitaryPower(cid, c.gdpB, c.populationM),
          }
        : c;
  }
  const hydrated: GameState = {
    ...parsed,
    countries: upgradedCountries,
    playerIdeology: parsed.playerIdeology || 'republic',
    playerDoctrine: parsed.playerDoctrine || STRATEGIC_DOCTRINES[0],
    gameMode: parsed.gameMode || 'standard',
    militaryBudgetPct: parsed.militaryBudgetPct ?? 12,
    oilRefineryLevel: parsed.oilRefineryLevel ?? 0,
    factories: {
      ...(parsed.factories || {}),
      gold: parsed.factories?.gold ?? 0,
      aluminum: parsed.factories?.aluminum ?? 0,
      copper: parsed.factories?.copper ?? 0,
      steel: parsed.factories?.steel ?? 0,
    },
    resourceInventory: {
      ...(parsed.resourceInventory || {}),
      gold: parsed.resourceInventory?.gold ?? 0,
      aluminum: parsed.resourceInventory?.aluminum ?? 0,
      copper: parsed.resourceInventory?.copper ?? 0,
      steel: parsed.resourceInventory?.steel ?? 0,
    },
    infrastructure: {
      ...getInitialInfrastructure(),
      ...(parsed.infrastructure || {}),
    },
    industrialFactories: {
      ...getInitialIndustrialFactories(),
      ...(parsed.industrialFactories || {}),
    },
    industrialStock: {
      ...getInitialIndustrialStock(),
      ...(parsed.industrialStock || {}),
    },
    productionQueue: Array.isArray(parsed.productionQueue) ? parsed.productionQueue : [],
    trainingQueue: Array.isArray(parsed.trainingQueue) ? parsed.trainingQueue : [],
    researchQueue: Array.isArray(parsed.researchQueue) ? parsed.researchQueue : [],
    military: hasLegacySmallMil ? scaledInitMil : parsed.military,
    fleet: {
      ...getInitialFleetForTier(tier),
      ...(parsed.fleet || {}),
    },
    selectedTransport: parsed.selectedTransport || 'foot',
    constructionQueue: parsed.constructionQueue || [],
    taxTolerance: parsed.taxTolerance ?? 92,
    dailyBirths: parsed.dailyBirths ?? 1200,
    expeditions: (parsed.expeditions || []).map((ex) => {
      const att = upgradedCountries[ex.attackerCountryId];
      const def = upgradedCountries[ex.defenderCountryId];
      if (att && def && isLandRouteBetween(att, def, ex.lon, ex.lat)) {
        return { ...ex, transportType: 'foot' as const };
      }
      return ex;
    }),
    aidShipments: (parsed.aidShipments || []).map((sh) => {
      const fromC = upgradedCountries[sh.fromCountryId];
      const toC = upgradedCountries[sh.toCountryId];
      if (fromC && toC && isLandRouteBetween(fromC, toC, toC.centroidLon, toC.centroidLat)) {
        return { ...sh, transportType: 'foot' as const };
      }
      return sh;
    }),
    occupiedProvinces: parsed.occupiedProvinces || [],
    promotedCities: parsed.promotedCities || [],
    conflicts: parsed.conflicts || [],
    peaceTreaties: Array.isArray(parsed.peaceTreaties) ? parsed.peaceTreaties : [],
    securityResolutions: parsed.securityResolutions || [],
    activeBans: Array.isArray(parsed.activeBans) ? parsed.activeBans : [],
    councilProposals: Array.isArray(parsed.councilProposals) ? parsed.councilProposals : [],
    authorizedInvasions: Array.isArray(parsed.authorizedInvasions)
      ? parsed.authorizedInvasions
      : [],
    mergedCountryIds: Array.isArray(parsed.mergedCountryIds) ? parsed.mergedCountryIds : [],
    aiRequests: Array.isArray(parsed.aiRequests) ? parsed.aiRequests : [],
    aidRequestCooldownDays: parsed.aidRequestCooldownDays || {},
    bilateralRelations: parsed.bilateralRelations || {},
    research:
      Array.isArray(parsed.research) && parsed.research.length >= 20
        ? parsed.research
        : createTechTreeResearch(),
  };
  if (hydrated.countries[hydrated.playerCountryId]) {
    hydrated.countries[hydrated.playerCountryId] = {
      ...hydrated.countries[hydrated.playerCountryId],
      militaryPower: getPlayerMilitaryPower(hydrated).totalPower,
    };
  }
  return hydrated;
}

export default function App() {
  const globeRef = useRef<WorldGlobeHandle | null>(null);
  const countrySeedsRef = useRef<
    Array<{ id: string; rawName: string; centroidLon: number; centroidLat: number }>
  >([]);

  const initialAutoStart = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  }, []);

  const [screenState, setScreenState] = useState<GameScreenState>(
    initialAutoStart ? 'playing' : 'title',
  );
  const [titleLeaderName, setTitleLeaderName] = useState('Nguyễn Minh');
  const [titleCountryId, setTitleCountryId] = useState('704');
  const [titleGameMode, setTitleGameMode] = useState<GameMode>('standard');

  const [gameState, setGameState] = useState<GameState>(() =>
    createInitialGameState([], '704', 'Nguyễn Minh', 'standard'),
  );
  const gameStateRef = useRef(gameState);
  gameStateRef.current = gameState;

  const [activePanel, setActivePanel] = useState<HudPanelId>(null);
  const [mapMode, setMapMode] = useState<MapMode>('political');
  const [dayNightCycleEnabled, setDayNightCycleEnabled] = useState(true);
  const [isNight, setIsNight] = useState(false);
  const [showCities, setShowCities] = useState(true);
  const [muted, setMuted] = useState(false);

  const [hoveredCountryId, setHoveredCountryId] = useState<string | null>(null);
  const [hoverPos, setHoverPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [provincesByIso2, setProvincesByIso2] = useState<Record<string, ProvinceInfo[]>>({});
  const [hoveredProvinceState, setHoveredProvinceState] = useState<{
    province: ProvinceInfo;
    countryId: string;
    x: number;
    y: number;
  } | null>(null);
  const [selectedCountryId, setSelectedCountryId] = useState<string | null>(null);
  const selectedCountryIdRef = useRef<string | null>(null);
  selectedCountryIdRef.current = selectedCountryId;
  const [detailCardOpen, setDetailCardOpen] = useState(false);
  const [negotiationTargetId, setNegotiationTargetId] = useState<string | null>(null);
  const [capitalViewOpen, setCapitalViewOpen] = useState(false);
  const [activeBuilding, setActiveBuilding] = useState<CapitalBuildingId | null>(null);
  const [strategyTargetCountryId, setStrategyTargetCountryId] = useState<string | null>(null);
  const [invasionOverlayOpen, setInvasionOverlayOpen] = useState(false);
  const invasionOverlayOpenRef = useRef(false);
  invasionOverlayOpenRef.current = invasionOverlayOpen;
  const [selectedTargetProvince, setSelectedTargetProvince] = useState<ProvinceInfo | null>(null);
  const [selectedOwnProvince, setSelectedOwnProvince] = useState<ProvinceInfo | null>(null);
  const selectedOwnProvinceRef = useRef<ProvinceInfo | null>(null);
  selectedOwnProvinceRef.current = selectedOwnProvince;
  const playerCountryEconomyMapRef = useRef<Record<string, ProvinceEconomicInfo>>({});
  const [pins, setPins] = useState<CountryPin[]>([]);
  const [cityPins, setCityPins] = useState<CityPin[]>([]);
  const [provincePins, setProvincePins] = useState<ProvincePin[]>([]);
  const [resourcePins, setResourcePins] = useState<ResourceMapPin[]>([]);
  const [movementPins, setMovementPins] = useState<MovementPin[]>([]);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [cloudBackups, setCloudBackups] = useState<CloudBackupRecord[]>([]);
  const [cloudBusy, setCloudBusy] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 3400);
  }, []);

  useEffect(() => {
    document.body.dataset.state = screenState;
  }, [screenState]);

  useEffect(() => {
    soundEngine.startBgm();
  }, []);

  useEffect(() => {
    const unsub = subscribeAuthState((user) => {
      setAuthUser(user);
      setAuthLoading(false);
      if (user) {
        listCloudBackups(user.uid)
          .then((list) => setCloudBackups(list))
          .catch(() => setCloudBackups([]));
      } else {
        setCloudBackups([]);
      }
    });
    return () => unsub();
  }, []);

  const handleMeshesReady = useCallback(
    (
      seeds: Array<{ id: string; rawName: string; centroidLon: number; centroidLat: number }>,
    ) => {
      countrySeedsRef.current = seeds;
      try {
        const savedRaw = localStorage.getItem(STORAGE_KEY);
        if (savedRaw) {
          const parsed = JSON.parse(savedRaw) as GameState;
          if (
            parsed &&
            parsed.countries &&
            Object.keys(parsed.countries).length > 100 &&
            typeof parsed.totalDays === 'number' &&
            typeof parsed.treasury === 'number' &&
            Boolean(parsed.taxes) &&
            Boolean(parsed.factories) &&
            Boolean(parsed.resourceInventory)
          ) {
            const hydrated = hydrateSavedGameState(parsed);
            setGameState(hydrated);
            setTitleLeaderName(hydrated.playerLeaderName);
            setTitleCountryId(hydrated.playerCountryId);
            setTitleGameMode(hydrated.gameMode);
            return;
          }
        }
      } catch {
        // Ignore malformed localStorage
      }
      setGameState(createInitialGameState(seeds, '704', 'Nguyễn Minh', 'standard'));
    },
    [],
  );

  useEffect(() => {
    if (Object.keys(gameState.countries).length < 50) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(gameState));
    } catch {
      // Ignore quota errors
    }
  }, [gameState]);

  // Simulation calendar tick: x1 = 7s (7000ms) per day (movements tick separately in real-time seconds below)
  useEffect(() => {
    if (screenState !== 'playing' || gameState.speed === 0) return;
    const msPerDay = Math.round(MS_PER_DAY_X1 / gameState.speed);
    const id = window.setInterval(() => {
      setGameState((prev) => {
        try {
          return stepSimulationDay(prev, Math.random, { advanceMovementSeconds: 0 });
        } catch (err) {
          console.error('stepSimulationDay error:', err);
          return prev;
        }
      });
    }, msPerDay);
    return () => window.clearInterval(id);
  }, [screenState, gameState.speed]);

  // Real-time movement tick: updates second-based ship/plane/army movements every 250ms scaled by x1/x2/x5
  useEffect(() => {
    if (screenState !== 'playing' || gameState.speed === 0) return;
    const id = window.setInterval(() => {
      setGameState((prev) => {
        try {
          return stepMovementsTick(prev, 0.25 * prev.speed);
        } catch (err) {
          console.error('stepMovementsTick error:', err);
          return prev;
        }
      });
    }, 250);
    return () => window.clearInterval(id);
  }, [screenState, gameState.speed]);

  // Auto Day/Night cycle: 30 seconds Day <-> 30 seconds Night when enabled
  useEffect(() => {
    if (screenState !== 'playing' || !dayNightCycleEnabled) return;
    const id = window.setInterval(() => {
      setIsNight((prev) => !prev);
    }, 30000);
    return () => window.clearInterval(id);
  }, [screenState, dayNightCycleEnabled]);

  const handleStartGame = useCallback(() => {
    soundEngine.startBgm();
    soundEngine.playDiplomacy();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    const cleanName = titleLeaderName.trim() || 'Nguyễn Minh';
    setGameState((prev) => {
      const target = prev.countries[titleCountryId];
      if (!target) return prev;
      const updatedCountries = { ...prev.countries };
      updatedCountries[titleCountryId] = {
        ...target,
        leaderName: cleanName,
      };
      const inv = getInitialInventoryForCountry(target.factories, target.wealthTier);
      const baseTreasury = getInitialMoneyByTier(target.wealthTier);
      const initTreasury =
        titleGameMode === 'hardcore' ? Math.round(baseTreasury * 0.8) : baseTreasury;
      const demo = calculateDemographicsAndTolerance(
        prev.taxes,
        prev.publicSpending,
        prev.approval,
        target.populationM,
        titleGameMode,
      );
      const nextState: GameState = {
        ...prev,
        playerCountryId: titleCountryId,
        playerLeaderName: cleanName,
        playerIdeology: target.ideology,
        gameMode: titleGameMode,
        treasury: initTreasury,
        factories: { ...target.factories },
        resourceInventory: inv,
        resources: sumInventory(inv),
        taxTolerance: demo.taxTolerance,
        dailyBirths: demo.dailyBirths,
        military: getInitialMilitaryForCountry(
          target.wealthTier,
          target.populationM,
          target.gdpB,
        ),
        fleet: getInitialFleetForTier(target.wealthTier),
        hydroDams: target.hydroDams,
        thermalPlants: target.thermalPlants,
        countries: updatedCountries,
      };
      nextState.countries[titleCountryId] = {
        ...nextState.countries[titleCountryId],
        militaryPower: getPlayerMilitaryPower(nextState).totalPower,
      };
      return nextState;
    });
    document.body.dataset.state = 'playing';
    setScreenState('playing');
  }, [titleCountryId, titleGameMode, titleLeaderName]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

      if (screenState === 'title') {
        if ((e.key === 'Enter' || e.key === ' ') && !typing) {
          e.preventDefault();
          handleStartGame();
        }
        return;
      }

      if (typing) return;

      if (e.key === 'Escape') {
        if (activeBuilding) {
          setActiveBuilding(null);
          soundEngine.playClick();
        } else if (capitalViewOpen) {
          setCapitalViewOpen(false);
          soundEngine.playClick();
        } else if (invasionOverlayOpen) {
          setInvasionOverlayOpen(false);
          soundEngine.playClick();
        } else if (activePanel) {
          setActivePanel(null);
          soundEngine.playClick();
        } else if (detailCardOpen) {
          setDetailCardOpen(false);
          soundEngine.playClick();
        } else if (selectedCountryId) {
          setSelectedCountryId(null);
          soundEngine.playClick();
        }
      } else if (e.key.toLowerCase() === 'm') {
        setMuted((prev) => {
          const next = !prev;
          soundEngine.setMuted(next);
          return next;
        });
      } else if (e.key.toLowerCase() === 'n') {
        soundEngine.playClick();
        if (!dayNightCycleEnabled) {
          setIsNight(false);
        } else {
          setIsNight((prev) => !prev);
        }
      } else if (e.key === '+' || e.key === '=') {
        globeRef.current?.zoomIn();
        soundEngine.playZoom(true);
      } else if (e.key === '-') {
        globeRef.current?.zoomOut();
        soundEngine.playZoom(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeBuilding,
    activePanel,
    capitalViewOpen,
    dayNightCycleEnabled,
    detailCardOpen,
    handleStartGame,
    invasionOverlayOpen,
    screenState,
    selectedCountryId,
  ]);

  const handleProvincesLoaded = useCallback((provinces: ProvinceInfo[]) => {
    const grouped: Record<string, ProvinceInfo[]> = {};
    for (const p of provinces) {
      if (!grouped[p.iso2]) grouped[p.iso2] = [];
      grouped[p.iso2].push(p);
    }
    setProvincesByIso2(grouped);
  }, []);

  const handleHoverCountry = useCallback(
    (id: string | null, x: number, y: number) => {
      setHoveredCountryId(id);
      if (id) setHoverPos({ x, y });
    },
    [],
  );

  const handleHoverProvince = useCallback(
    (province: ProvinceInfo | null, countryId: string | null, x: number, y: number) => {
      if (province && countryId) {
        setHoveredProvinceState({ province, countryId, x, y });
      } else {
        setHoveredProvinceState(null);
      }
    },
    [],
  );

  const handleSelectProvince = useCallback(
    (province: ProvinceInfo | null, countryId: string | null) => {
      const gs = gameStateRef.current;
      if (!countryId) {
        setSelectedOwnProvince(null);
        if (invasionOverlayOpenRef.current) {
          setSelectedTargetProvince(null);
        }
        return;
      }

      const isIntegratedOccupied = Boolean(
        province &&
          (gs.occupiedProvinces || []).some(
            (op) => op.provinceId === province.id && op.integrated,
          ),
      );

      if (countryId === gs.playerCountryId || (!invasionOverlayOpenRef.current && isIntegratedOccupied)) {
        if (invasionOverlayOpenRef.current) {
          setSelectedTargetProvince(null);
        }
        setSelectedOwnProvince(province);
        return;
      }

      setSelectedOwnProvince(null);
      if (province) {
        setSelectedTargetProvince(province);
      } else {
        const c = gs.countries[countryId];
        if (c) {
          const list = provincesByIso2[c.iso2] || [];
          setSelectedTargetProvince(
            list[0] || {
              id: `cap-${c.id}`,
              iso2: c.iso2,
              name: c.capital || c.nameVi,
              lon: c.centroidLon,
              lat: c.centroidLat,
              areaDeg2: 1,
              showAtDist: 10,
              isCapitalProvince: true,
            },
          );
        }
      }
    },
    [provincesByIso2],
  );

  const handleSelectCountry = useCallback((id: string | null) => {
    if (!id) {
      setSelectedCountryId(null);
      setDetailCardOpen(false);
      setSelectedOwnProvince(null);
      if (invasionOverlayOpenRef.current) {
        setSelectedTargetProvince(null);
      }
      return;
    }
    soundEngine.playCountrySelect();
    if (invasionOverlayOpenRef.current) {
      setSelectedCountryId(id);
      setDetailCardOpen(false);
      return;
    }
    if (id === gameStateRef.current.playerCountryId) {
      setSelectedCountryId(id);
      setDetailCardOpen(false);
      return;
    }
    if (selectedCountryIdRef.current === id) {
      setDetailCardOpen(true);
    } else {
      setSelectedCountryId(id);
      setDetailCardOpen(false);
    }
  }, []);

  const handlePinsUpdate = useCallback(
    (
      nextCountryPins: CountryPin[],
      nextCityPins: CityPin[],
      nextProvincePins: ProvincePin[],
      nextResourcePins: ResourceMapPin[],
      nextMovementPins: MovementPin[],
    ) => {
      setPins(nextCountryPins);
      setCityPins(nextCityPins);
      setProvincePins(nextProvincePins);
      setResourcePins(nextResourcePins);
      setMovementPins(nextMovementPins);
    },
    [],
  );

  const handleMovementTick = useCallback((mPins: MovementPin[]) => {
    for (const mv of mPins) {
      const nodes = document.querySelectorAll<HTMLElement>(`[data-movement-id="${mv.id}"]`);
      const nextTransform = `translate3d(${mv.curX.toFixed(2)}px, ${mv.curY.toFixed(2)}px, 0) translate(-50%, -50%)`;
      for (const el of nodes) {
        el.style.transform = nextTransform;
      }
    }
  }, []);

  const handleTogglePanel = useCallback((panel: HudPanelId) => {
    soundEngine.playClick();
    setActivePanel((prev) => {
      const next = prev === panel ? null : panel;
      if (next === 'news') {
        setGameState((gs) => ({ ...gs, unreadNewsCount: 0 }));
      }
      return next;
    });
  }, []);

  const handleCycleSpeed = useCallback(() => {
    soundEngine.playClick();
    const order: SimSpeed[] = [1, 2, 5, 0];
    setGameState((prev) => {
      const idx = order.indexOf(prev.speed);
      const next = order[(idx + 1) % order.length];
      return { ...prev, speed: next };
    });
  }, []);

  const handleSetSpeed = useCallback((nextSpeed: SimSpeed) => {
    soundEngine.playClick();
    setGameState((prev) => ({ ...prev, speed: nextSpeed }));
  }, []);

  const handleToggleNight = useCallback(() => {
    soundEngine.playClick();
    if (!dayNightCycleEnabled) {
      setIsNight(false);
      showToast('Chu kỳ Ngày/Đêm đang tắt — chỉ hiển thị Ban ngày.');
      return;
    }
    setIsNight((prev) => !prev);
  }, [dayNightCycleEnabled, showToast]);

  const handleToggleDayNightCycle = useCallback(() => {
    soundEngine.playClick();
    setDayNightCycleEnabled((prev) => {
      const next = !prev;
      if (!next) {
        setIsNight(false);
        showToast('Đã tắt chu kỳ Ngày/Đêm — chỉ giữ Ban ngày.');
      } else {
        showToast('Đã bật chu kỳ Ngày/Đêm (30 giây).');
      }
      return next;
    });
  }, [showToast]);

  const handleToggleCities = useCallback(() => {
    soundEngine.playClick();
    setShowCities((prev) => !prev);
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  const handleSwitchCountry = useCallback(
    (newCountryId: string) => {
      soundEngine.playDiplomacy();
      setGameState((prev) => {
        const target = prev.countries[newCountryId];
        if (!target) return prev;
        const inv = getInitialInventoryForCountry(target.factories, target.wealthTier);
        const nextState: GameState = {
          ...prev,
          playerCountryId: newCountryId,
          playerLeaderName: target.leaderName,
          playerIdeology: target.ideology,
          treasury: getInitialMoneyByTier(target.wealthTier),
          factories: { ...target.factories },
          resourceInventory: inv,
          resources: sumInventory(inv),
          infrastructure: getInitialInfrastructure(),
          industrialFactories: getInitialIndustrialFactories(),
          industrialStock: getInitialIndustrialStock(),
          productionQueue: [],
          activeResearchId: null,
          researchQueue: [],
          military: getInitialMilitaryForCountry(
            target.wealthTier,
            target.populationM,
            target.gdpB,
          ),
          fleet: getInitialFleetForTier(target.wealthTier),
          hydroDams: target.hydroDams,
          thermalPlants: target.thermalPlants,
          promotedCities: [],
          authorizedInvasions: [],
          aiRequests: [],
        };
        nextState.countries = {
          ...prev.countries,
          [newCountryId]: {
            ...target,
            militaryPower: getPlayerMilitaryPower(nextState).totalPower,
          },
        };
        return nextState;
      });
      const c = gameStateRef.current.countries[newCountryId];
      if (c) {
        globeRef.current?.focusCountry(c.centroidLon, c.centroidLat, 6.5);
        showToast(`Bạn đang điều hành ${c.nameVi} (${formatUsd(getInitialMoneyByTier(c.wealthTier))})`);
      }
      setSelectedCountryId(null);
      setSelectedOwnProvince(null);
      setDetailCardOpen(false);
      setCapitalViewOpen(false);
      setActiveBuilding(null);
    },
    [showToast],
  );

  const handleUpdateLeaderName = useCallback(
    (name: string) => {
      soundEngine.playClick();
      setGameState((prev) => {
        const p = prev.countries[prev.playerCountryId];
        return {
          ...prev,
          playerLeaderName: name,
          countries: p
            ? {
                ...prev.countries,
                [p.id]: { ...p, leaderName: name },
              }
            : prev.countries,
        };
      });
      showToast(`Đã cập nhật tên lãnh đạo: ${name}`);
    },
    [showToast],
  );

  const handleStartResearch = useCallback(
    (projectId: string) => {
      const res = startResearchProject(gameStateRef.current, projectId);
      if (res.ok) {
        soundEngine.playEconomy();
      } else {
        soundEngine.playAlert();
      }
      showToast(res.message);
      setGameState(res.nextState);
    },
    [showToast],
  );

  const handleCancelQueuedResearch = useCallback(
    (projectId: string) => {
      const res = cancelQueuedResearch(gameStateRef.current, projectId);
      if (res.ok) soundEngine.playClick();
      else soundEngine.playAlert();
      showToast(res.message);
      setGameState(res.nextState);
    },
    [showToast],
  );

  const handleAdvanceYears = useCallback(
    (years: number) => {
      soundEngine.playClick();
      setGameState((prev) => advanceSimYears(prev, years));
      showToast(`Đã tua nhanh +${years} năm tới năm ${gameStateRef.current.date.year + years}`);
    },
    [showToast],
  );

  const handleOpenPlayerCapital = useCallback(() => {
    soundEngine.playDiplomacy();
    setActivePanel(null);
    setDetailCardOpen(false);
    setCapitalViewOpen(true);
  }, []);

  const handleSelectIdeology = useCallback(
    (ideology: IdeologyId, doctrine?: string) => {
      const res = selectPlayerIdeology(gameStateRef.current, ideology, doctrine);
      soundEngine.playDiplomacy();
      showToast(res.message);
      setGameState(res.nextState);
    },
    [showToast],
  );

  const handleRecruitUnit = useCallback(
    (unitId: MilitaryUnitId, quantity: number) => {
      const res = recruitMilitaryUnit(gameStateRef.current, unitId, quantity);
      if (res.ok) soundEngine.playEconomy();
      else soundEngine.playAlert();
      showToast(res.message);
      setGameState(res.nextState);
    },
    [showToast],
  );

  const handleBuildTransport = useCallback(
    (transportType: TransportType, quantity: number) => {
      const res = buildTransportVehicle(gameStateRef.current, transportType, quantity);
      if (res.ok) soundEngine.playEconomy();
      else soundEngine.playAlert();
      showToast(res.message);
      setGameState(res.nextState);
    },
    [showToast],
  );

  const handleLaunchInvasion = useCallback(
    (
      targetCountryId: string,
      province: ProvinceInfo,
      transportType: TransportType,
      units: Partial<MilitaryInventory>,
      targetProvinceCount?: number,
    ) => {
      const cMeta = gameStateRef.current.countries[targetCountryId];
      const provCount =
        targetProvinceCount ?? (cMeta ? (provincesByIso2[cMeta.iso2] || []).length : undefined);
      const res = launchProvinceInvasion(
        gameStateRef.current,
        targetCountryId,
        province,
        transportType,
        units,
        provCount,
      );
      if (res.ok) soundEngine.playDiplomacy();
      else soundEngine.playAlert();
      showToast(res.message);
      setGameState(res.nextState);
    },
    [provincesByIso2, showToast],
  );

  const handleResolveConflict = useCallback(
    (conflictId: string, resolution: 'agreement' | 'war') => {
      const res = resolveConflict(gameStateRef.current, conflictId, resolution);
      if (res.ok) soundEngine.playDiplomacy();
      else soundEngine.playAlert();
      showToast(res.message);
      setGameState(res.nextState);
    },
    [showToast],
  );

  const handleSupplyOccupied = useCallback(
    (provinceId: string, supplyType: 'food' | 'resource' | 'money') => {
      const res = supplyOccupiedProvince(gameStateRef.current, provinceId, supplyType);
      if (res.ok) soundEngine.playEconomy();
      else soundEngine.playAlert();
      showToast(res.message);
      setGameState(res.nextState);
    },
    [showToast],
  );

  const handleCedeOccupied = useCallback(
    (provinceId: string, recipientCountryId: string) => {
      const res = cedeOccupiedProvince(gameStateRef.current, provinceId, recipientCountryId);
      if (res.ok) soundEngine.playDiplomacy();
      else soundEngine.playAlert();
      showToast(res.message);
      setGameState(res.nextState);
    },
    [showToast],
  );

  const handlePromoteProvinceToCity = useCallback(
    (province: ProvinceInfo, wealthTier: WealthTier, isExistingCityArg?: boolean) => {
      const isExisting =
        isExistingCityArg ?? Boolean(playerCountryEconomyMapRef.current[province.id]?.isExistingCity);
      const res = promoteProvinceToCity(gameStateRef.current, province, wealthTier, isExisting);
      if (res.ok) soundEngine.playEconomy();
      else soundEngine.playAlert();
      showToast(res.message);
      setGameState(res.nextState);
    },
    [showToast],
  );

  const handleSetMilitaryBudget = useCallback((budgetPct: number) => {
    setGameState((prev) => ({
      ...prev,
      militaryBudgetPct: budgetPct,
    }));
  }, []);

  const handleSetTaxesAndSpending = useCallback(
    (taxes: TaxBreakdown, publicSpending: number) => {
      setGameState((prev) => {
        const tradePactCount = Object.values(prev.countries).filter((c) => c.hasTradePact).length;
        const joinedOrgs = prev.organizations.filter((o) => o.joined).length;
        const rates = calculateEconomicRates(
          taxes,
          publicSpending,
          prev.research.filter((r) => r.completed),
          tradePactCount,
          joinedOrgs,
          prev.approval,
          prev.playerIdeology,
          prev.gameMode,
        );
        const player = prev.countries[prev.playerCountryId];
        const demo = calculateDemographicsAndTolerance(
          taxes,
          publicSpending,
          prev.approval,
          player?.populationM ?? 20,
          prev.gameMode,
        );
        return {
          ...prev,
          taxes,
          taxRate: rates.taxRate,
          taxTolerance: demo.taxTolerance,
          dailyBirths: demo.dailyBirths,
          publicSpending,
          gdpGrowthRate: rates.gdpGrowthRate,
          inflationRate: rates.inflationRate,
        };
      });
    },
    [],
  );

  const handleSecurityResolution = useCallback(
    (
      type: 'peacekeeping' | 'ceasefire' | 'sanction' | 'humanitarian',
      targetCountryId?: string,
      conflictId?: string,
    ) => {
      const res = passSecurityResolution(
        gameStateRef.current,
        type,
        targetCountryId,
        conflictId,
      );
      if (res.ok) soundEngine.playDiplomacy();
      else soundEngine.playAlert();
      showToast(res.message);
      setGameState(res.nextState);
    },
    [showToast],
  );

  const handleChangeGameMode = useCallback(
    (mode: GameMode) => {
      soundEngine.playClick();
      setTitleGameMode(mode);
      setGameState((prev) => ({ ...prev, gameMode: mode }));
      showToast(`Đã chuyển chế độ chơi: ${mode}`);
    },
    [showToast],
  );

  const handleStimulusBoost = useCallback(() => {
    const prev = gameStateRef.current;
    if (prev.treasury < STIMULUS_COST_USD) return;
    soundEngine.playEconomy();
    showToast('Đã triển khai gói kích thích hạ tầng +3.5% GDP!');
    setGameState((curr) => {
      if (curr.treasury < STIMULUS_COST_USD) return curr;
      const p = curr.countries[curr.playerCountryId];
      if (!p) return curr;
      const nextApproval = Math.min(98, curr.approval + 4);
      return {
        ...curr,
        treasury: Number((curr.treasury - STIMULUS_COST_USD).toFixed(2)),
        approval: nextApproval,
        protestActive: nextApproval <= 20,
        countries: {
          ...curr.countries,
          [p.id]: {
            ...p,
            gdpB: Number((p.gdpB * 1.035).toFixed(1)),
          },
        },
      };
    });
  }, [showToast]);

  const handleBuildFacility = useCallback(
    (target: ResourceType | 'hydro' | 'thermal' | InfrastructureId | IndustrialFactoryId) => {
      const res = buildFacility(gameStateRef.current, target);
      if (res.ok) {
        soundEngine.playEconomy();
      } else {
        soundEngine.playAlert();
      }
      showToast(res.message);
      setGameState(res.nextState);
    },
    [showToast],
  );

  const handleStartProduction = useCallback(
    (itemId: ProductionItemId, quantity = 1) => {
      const res = startProductionOrder(gameStateRef.current, itemId, quantity);
      if (res.ok) {
        soundEngine.playEconomy();
      } else {
        soundEngine.playAlert();
      }
      showToast(res.message);
      setGameState(res.nextState);
    },
    [showToast],
  );

  const handleApplyToOrganization = useCallback(
    (orgId: string) => {
      const res = applyToOrganization(gameStateRef.current, orgId);
      if (res.result?.admitted) {
        soundEngine.playDiplomacy();
      } else {
        soundEngine.playAlert();
      }
      showToast(res.message);
      setGameState(res.nextState);
    },
    [showToast],
  );

  const handleDiplomaticAction = useCallback(
    (targetId: string, action: 'improve' | 'trade' | 'alliance' | 'sanction') => {
      const res = performDiplomaticAction(gameStateRef.current, targetId, action);
      if (res.ok) {
        soundEngine.playDiplomacy();
      } else {
        soundEngine.playAlert();
      }
      showToast(res.message);
      setGameState(res.nextState);
    },
    [showToast],
  );

  const handleSendAid = useCallback(
    (
      targetId: string,
      aidKind: AidKind,
      amount: number,
      resourceType: ResourceType,
      extraType?: AidExtraType,
    ) => {
      const res = sendAidToCountry(
        gameStateRef.current,
        targetId,
        aidKind,
        amount,
        resourceType,
        extraType,
      );
      if (res.ok) {
        soundEngine.playDiplomacy();
      } else {
        soundEngine.playAlert();
      }
      showToast(res.message);
      setGameState(res.nextState);
    },
    [showToast],
  );

  const handleRequestAid = useCallback(
    (targetId: string, reqKind: PlayerAidRequestKind) => {
      const res = requestAidFromCountry(gameStateRef.current, targetId, reqKind);
      if (res.ok && res.accepted) {
        soundEngine.playDiplomacy();
      } else {
        soundEngine.playAlert();
      }
      showToast(res.message);
      setGameState(res.nextState);
    },
    [showToast],
  );

  const handleBuildEmbassy = useCallback(
    (countryId: string) => {
      const res = buildEmbassy(gameStateRef.current, countryId);
      if (res.ok) soundEngine.playDiplomacy();
      else soundEngine.playAlert();
      showToast(res.message);
      setGameState(res.nextState);
    },
    [showToast],
  );

  const handleProposeBan = useCallback(
    (
      chamber: CouncilChamber,
      banType: CouncilBanType,
      targetCountryId: string,
      durationDays?: CouncilDurationDays,
    ) => {
      const res = proposeCouncilResolution(
        gameStateRef.current,
        chamber,
        banType,
        targetCountryId,
        durationDays,
      );
      if (res.ok && res.passed) soundEngine.playDiplomacy();
      else soundEngine.playAlert();
      showToast(res.message);
      setGameState(res.nextState);
    },
    [showToast],
  );

  const handleAuthorizeInvasion = useCallback(
    (targetCountryId: string, durationDays: CouncilDurationDays) => {
      const res = proposeInvasionAuthorization(
        gameStateRef.current,
        targetCountryId,
        durationDays,
      );
      if (res.ok && res.passed) soundEngine.playDiplomacy();
      else soundEngine.playAlert();
      showToast(res.message);
      setGameState(res.nextState);
    },
    [showToast],
  );

  const handleRequestMerger = useCallback(
    (targetCountryId: string) => {
      const target = gameStateRef.current.countries[targetCountryId];
      const provs = target ? provincesByIso2[target.iso2] || [] : [];
      const res = proposeCountryMerger(gameStateRef.current, targetCountryId, provs);
      if (res.ok && res.merged) {
        soundEngine.playDiplomacy();
      } else {
        soundEngine.playAlert();
      }
      showToast(res.message);
      setGameState(res.nextState);
    },
    [provincesByIso2, showToast],
  );

  const handleProposePeace = useCallback(
    (targetCountryId: string, durationDays: PeaceDurationDays) => {
      const res = proposePeaceTreaty(gameStateRef.current, targetCountryId, durationDays);
      if (res.ok && res.accepted) soundEngine.playDiplomacy();
      else soundEngine.playAlert();
      showToast(res.message);
      setGameState(res.nextState);
    },
    [showToast],
  );

  const handleVoteCouncilProposal = useCallback(
    (proposalId: string, vote: 'yes' | 'no') => {
      const res = voteOnCouncilProposal(gameStateRef.current, proposalId, vote);
      if (res.ok) soundEngine.playDiplomacy();
      else soundEngine.playAlert();
      showToast(res.message);
      setGameState(res.nextState);
    },
    [showToast],
  );

  const handleFinalizePermanentCouncilProposal = useCallback(
    (proposalId: string) => {
      const res = finalizePermanentCouncilProposal(gameStateRef.current, proposalId);
      if (res.ok) soundEngine.playDiplomacy();
      else soundEngine.playAlert();
      showToast(res.message);
      setGameState(res.nextState);
    },
    [showToast],
  );

  const handleAppealCouncilBan = useCallback(
    (banId: string, chamber: CouncilChamber) => {
      const res = appealCouncilBan(gameStateRef.current, banId, chamber);
      if (res.ok && res.lifted) soundEngine.playDiplomacy();
      else soundEngine.playAlert();
      showToast(res.message);
      setGameState(res.nextState);
    },
    [showToast],
  );

  const handleRespondAiRequest = useCallback(
    (requestId: string, accept: boolean, customPriceUsd?: number) => {
      const res = respondToAiRequest(gameStateRef.current, requestId, accept, customPriceUsd);
      if (res.ok && res.accepted !== false) soundEngine.playDiplomacy();
      else soundEngine.playAlert();
      showToast(res.message);
      setGameState(res.nextState);
    },
    [showToast],
  );

  const handleBuyArmsFromCountry = useCallback(
    (sellerCountryId: string, unitId: MilitaryUnitId, quantity: number) => {
      const res = buyArmsFromCountry(gameStateRef.current, sellerCountryId, unitId, quantity);
      if (res.ok) soundEngine.playEconomy();
      else soundEngine.playAlert();
      showToast(res.message);
      setGameState(res.nextState);
    },
    [showToast],
  );

  const handleFocusCountry = useCallback((country: CountryRuntimeState) => {
    soundEngine.playClick();
    globeRef.current?.focusCountry(country.centroidLon, country.centroidLat, 5.5);
  }, []);

  const handleFocusPoint = useCallback((lon: number, lat: number, dist = 2.8) => {
    soundEngine.playClick();
    globeRef.current?.focusCountry(lon, lat, dist);
  }, []);

  const handleResetGame = useCallback(() => {
    soundEngine.playClick();
    localStorage.removeItem(STORAGE_KEY);
    const cleanName = titleLeaderName.trim() || 'Nguyễn Minh';
    const fresh = createInitialGameState(
      countrySeedsRef.current,
      titleCountryId || '704',
      cleanName,
      titleGameMode,
    );
    setGameState(fresh);
    setSelectedCountryId(null);
    setSelectedTargetProvince(null);
    setSelectedOwnProvince(null);
    setDetailCardOpen(false);
    setActivePanel(null);
    setInvasionOverlayOpen(false);
    setIsNight(false);
    globeRef.current?.resetView();
    showToast('Đã Reset và khởi tạo ván chơi mới (01/01/1000) với 5 đồng minh ngẫu nhiên!');
  }, [showToast, titleCountryId, titleGameMode, titleLeaderName]);

  const handleGoogleLogin = useCallback(async () => {
    soundEngine.playClick();
    setAuthLoading(true);
    try {
      const user = await signInWithGoogle();
      setAuthUser(user);
      const list = await listCloudBackups(user.uid);
      setCloudBackups(list);
      showToast(`Đã đăng nhập: ${user.displayName || user.email}`);
    } catch (err) {
      soundEngine.playAlert();
      const msg = err instanceof Error ? err.message : 'Không thể đăng nhập Google';
      if (msg.includes('popup-closed-by-user')) {
        showToast('Đã hủy cửa sổ đăng nhập Google');
      } else {
        showToast(`Lỗi đăng nhập: ${msg}`);
      }
    } finally {
      setAuthLoading(false);
    }
  }, [showToast]);

  const handleLogout = useCallback(async () => {
    soundEngine.playClick();
    try {
      await signOutUser();
      setAuthUser(null);
      setCloudBackups([]);
      showToast('Đã đăng xuất tài khoản Google');
    } catch {
      showToast('Không thể đăng xuất lúc này');
    }
  }, [showToast]);

  const handleSaveCloudBackup = useCallback(
    async (slotName: string) => {
      if (!authUser) {
        showToast('Vui lòng đăng nhập Google trước khi sao lưu đám mây');
        return;
      }
      setCloudBusy(true);
      try {
        const slotId = `slot_${gameStateRef.current.playerCountryId}_${Date.now()}`;
        await saveCloudBackup(authUser, slotId, slotName, gameStateRef.current);
        const list = await listCloudBackups(authUser.uid);
        setCloudBackups(list);
        soundEngine.playEconomy();
        showToast('Đã sao lưu dữ liệu ván chơi lên Đám mây!');
      } catch {
        soundEngine.playAlert();
        showToast('Lỗi sao lưu lên Đám mây. Vui lòng thử lại.');
      } finally {
        setCloudBusy(false);
      }
    },
    [authUser, showToast],
  );

  const handleLoadCloudBackup = useCallback(
    (backup: CloudBackupRecord) => {
      if (!backup.saveData || !backup.saveData.countries) {
        showToast('Dữ liệu bản sao lưu không hợp lệ');
        return;
      }
      const hydrated = hydrateSavedGameState(backup.saveData);
      setGameState(hydrated);
      setTitleLeaderName(hydrated.playerLeaderName);
      setTitleCountryId(hydrated.playerCountryId);
      setTitleGameMode(hydrated.gameMode);
      setActivePanel(null);
      setScreenState('playing');
      soundEngine.playDiplomacy();
      showToast(`Đã khôi phục bản lưu: ${backup.slotName}`);
    },
    [showToast],
  );

  const handleDeleteCloudBackup = useCallback(
    async (slotId: string) => {
      if (!authUser) return;
      setCloudBusy(true);
      try {
        await deleteCloudBackup(authUser.uid, slotId);
        const list = await listCloudBackups(authUser.uid);
        setCloudBackups(list);
        showToast('Đã xóa bản sao lưu đám mây');
      } catch {
        showToast('Không thể xóa bản sao lưu');
      } finally {
        setCloudBusy(false);
      }
    },
    [authUser, showToast],
  );

  const handleExportLocalBackup = useCallback(() => {
    soundEngine.playEconomy();
    exportBackupJson(gameStateRef.current);
    showToast('Đã xuất file sao lưu dữ liệu (.json)');
  }, [showToast]);

  const handleImportLocalBackup = useCallback(
    (rawText: string) => {
      const parsed = parseBackupJson(rawText);
      if (!parsed) {
        soundEngine.playAlert();
        showToast('File sao lưu JSON không hợp lệ hoặc bị hỏng');
        return;
      }
      const hydrated = hydrateSavedGameState(parsed);
      setGameState(hydrated);
      setTitleLeaderName(hydrated.playerLeaderName);
      setTitleCountryId(hydrated.playerCountryId);
      setTitleGameMode(hydrated.gameMode);
      setActivePanel(null);
      setScreenState('playing');
      soundEngine.playDiplomacy();
      showToast('Đã khôi phục dữ liệu ván chơi từ file sao lưu!');
    },
    [showToast],
  );

  const hoveredCountry = hoveredCountryId
    ? gameState.countries[hoveredCountryId] || null
    : null;

  const selectedCountry = selectedCountryId
    ? gameState.countries[selectedCountryId] || null
    : null;

  const hoveredProvinceCountry = hoveredProvinceState
    ? gameState.countries[hoveredProvinceState.countryId] || null
    : null;

  const playerDailyNetUsd = getDailyNetIncomeUsd(gameState);
  const playerCountryObj = gameState.countries[gameState.playerCountryId] || null;

  const playerCountryEconomyMap = useMemo(() => {
    if (!playerCountryObj) return {} as Record<string, ProvinceEconomicInfo>;
    const list = provincesByIso2[playerCountryObj.iso2] || [];
    if (list.length === 0) return {} as Record<string, ProvinceEconomicInfo>;
    return computeCountryProvincesEconomy(playerCountryObj, list, gameState);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    playerCountryObj?.id,
    provincesByIso2,
    gameState.playerCountryId,
    playerDailyNetUsd,
    gameState.promotedCities,
  ]);
  playerCountryEconomyMapRef.current = playerCountryEconomyMap;

  const conqueredCountriesMap = useMemo(
    () =>
      getConqueredCountriesMap(
        gameState.occupiedProvinces || [],
        gameState.countries,
        provincesByIso2,
        gameState.playerCountryId,
      ),
    [gameState.occupiedProvinces, gameState.countries, provincesByIso2, gameState.playerCountryId],
  );

  const isAnyWarActive = useMemo(() => {
    if (screenState !== 'playing') return false;
    const hasCountryWar = Object.values(gameState.countries).some(
      (c) => !c.mergedIntoCountryId && !conqueredCountriesMap[c.id] && c.atWarWithPlayer,
    );
    if (hasCountryWar) return true;
    return (gameState.expeditions || []).some((ex) => ex.status === 'in_transit');
  }, [screenState, gameState.countries, gameState.expeditions, conqueredCountriesMap]);

  useEffect(() => {
    soundEngine.setWarMusicActive(isAnyWarActive);
  }, [isAnyWarActive]);

  const selectedOwnProvinceEcon = useMemo<ProvinceEconomicInfo | null>(() => {
    if (!selectedOwnProvince) return null;
    if (playerCountryEconomyMap[selectedOwnProvince.id]) {
      return playerCountryEconomyMap[selectedOwnProvince.id];
    }
    const occ = (gameState.occupiedProvinces || []).find(
      (op) => op.provinceId === selectedOwnProvince.id && op.integrated,
    );
    if (occ) {
      const isPromoted = (gameState.promotedCities || []).some(
        (pc) => pc.provinceId === occ.provinceId,
      );
      return {
        provinceId: occ.provinceId,
        countryId: gameState.playerCountryId,
        name: occ.name,
        wealthTier: occ.wealthTier,
        dailyContributionUsd: occ.dailyIncomeUsd + (isPromoted ? 4 : 0),
        countryDailyUsd: playerDailyNetUsd,
        sharePercent: 0,
        resources: [],
        isEconomicHub: isPromoted,
        isPromotedCity: isPromoted,
        isExistingCity: false,
      };
    }
    return null;
  }, [
    selectedOwnProvince,
    playerCountryEconomyMap,
    gameState.occupiedProvinces,
    gameState.promotedCities,
    gameState.playerCountryId,
    playerDailyNetUsd,
  ]);

  const hoveredCountryEconomyMap = useMemo(() => {
    if (!hoveredProvinceCountry) return null;
    const list = provincesByIso2[hoveredProvinceCountry.iso2];
    if (!list || list.length === 0) return null;
    return computeCountryProvincesEconomy(hoveredProvinceCountry, list, gameState);
    // Recompute only when hovered country, player country, promotedCities, or daily net USD changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    hoveredProvinceCountry?.id,
    provincesByIso2,
    gameState.playerCountryId,
    playerDailyNetUsd,
    gameState.promotedCities,
  ]);

  const hoveredProvinceEcon =
    hoveredProvinceState && hoveredCountryEconomyMap
      ? hoveredCountryEconomyMap[hoveredProvinceState.province.id] || null
      : null;

  const activeMovements = useMemo<WorldMovementInput[]>(() => {
    const out: WorldMovementInput[] = [];
    const pId = gameState.playerCountryId;
    for (const ex of gameState.expeditions || []) {
      if (ex.status !== 'in_transit') continue;
      const fromC = gameState.countries[ex.attackerCountryId];
      const toC = gameState.countries[ex.defenderCountryId];
      if (!fromC) continue;
      const fromCap = getCountryCapitalCoords(fromC);
      const isPlayerInvolved =
        ex.attackerCountryId === pId || ex.defenderCountryId === pId;
      const detailLabel =
        ex.attackerCountryId === pId
          ? `Xuất quân (${formatMilitaryPower(ex.attackPower)})`
          : ex.defenderCountryId === pId
            ? `Địch tiến công (${formatMilitaryPower(ex.attackPower)})`
            : `Chiến tranh (${formatMilitaryPower(ex.attackPower)})`;
      out.push({
        id: ex.id,
        kind: 'military',
        transportType: ex.transportType,
        fromCountryId: ex.attackerCountryId,
        fromName: fromCap.name || fromC.nameVi,
        fromLon: fromCap.lon,
        fromLat: fromCap.lat,
        toCountryId: ex.defenderCountryId,
        toName: ex.targetProvinceName || toC?.nameVi || '',
        toLon: ex.lon,
        toLat: ex.lat,
        remainingSeconds: Math.max(0, ex.remainingSeconds ?? (ex.remainingDays ?? 0) * (MS_PER_DAY_X1 / 1000)),
        totalTravelSeconds: Math.max(1, ex.totalTravelSeconds ?? (ex.totalTravelDays ?? 1) * (MS_PER_DAY_X1 / 1000)),
        detailLabel,
        isPlayerInvolved,
      });
    }
    for (const aid of gameState.aidShipments || []) {
      if (aid.status !== 'in_transit') continue;
      const fromC = gameState.countries[aid.fromCountryId];
      const toC = gameState.countries[aid.toCountryId];
      if (!fromC || !toC) continue;
      const fromCap = getCountryCapitalCoords(fromC);
      const toCap = getCountryCapitalCoords(toC);
      const isPlayerInvolved =
        aid.fromCountryId === pId || aid.toCountryId === pId;
      out.push({
        id: aid.id,
        kind: 'aid',
        transportType: aid.transportType,
        fromCountryId: aid.fromCountryId,
        fromName: fromCap.name || fromC.nameVi,
        fromLon: fromCap.lon,
        fromLat: fromCap.lat,
        toCountryId: aid.toCountryId,
        toName: toCap.name || toC.nameVi,
        toLon: toCap.lon,
        toLat: toCap.lat,
        remainingSeconds: Math.max(0, aid.remainingSeconds ?? (aid.remainingDays ?? 0) * (MS_PER_DAY_X1 / 1000)),
        totalTravelSeconds: Math.max(1, aid.totalTravelSeconds ?? (aid.totalTravelDays ?? 1) * (MS_PER_DAY_X1 / 1000)),
        detailLabel:
          aid.aidKind === 'money'
            ? isPlayerInvolved
              ? `Viện trợ $${aid.amount}`
              : `Giao thương $${aid.amount}`
            : aid.aidKind === 'industrial'
              ? `Hàng CN (${aid.amount})`
              : aid.aidKind === 'military'
                ? `Quân sự (${aid.amount})`
                : aid.aidKind === 'arms_purchase'
                  ? `Mua vũ khí (${aid.amount})`
                  : aid.aidKind === 'diplomatic'
                    ? `Cố vấn ĐNG (${aid.amount})`
                    : `Chở ${aid.amount} đv`,
        isPlayerInvolved,
      });
    }
    return out;
  }, [gameState.aidShipments, gameState.countries, gameState.expeditions, gameState.playerCountryId]);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#0B1B30]">
      <WorldGlobeCanvas
        ref={globeRef}
        screenState={screenState}
        mapMode={mapMode}
        isNight={isNight}
        showCities={showCities}
        playerCountryId={gameState.playerCountryId}
        selectedCountryId={selectedCountryId}
        hoveredCountryId={hoveredCountryId}
        countriesState={gameState.countries}
        occupiedProvinces={gameState.occupiedProvinces}
        promotedCities={gameState.promotedCities}
        activeMovements={activeMovements}
        simSpeed={gameState.speed}
        invasionMode={invasionOverlayOpen}
        selectedProvinceId={
          invasionOverlayOpen
            ? selectedTargetProvince?.id || null
            : selectedOwnProvince?.id || null
        }
        onMeshesReady={handleMeshesReady}
        onProvincesLoaded={handleProvincesLoaded}
        onHoverCountry={handleHoverCountry}
        onHoverProvince={handleHoverProvince}
        onSelectCountry={handleSelectCountry}
        onSelectProvince={handleSelectProvince}
        onOpenPlayerCapital={handleOpenPlayerCapital}
        onPinsUpdate={handlePinsUpdate}
        onMovementTick={handleMovementTick}
      />

      {screenState === 'title' && (
        <TitleScreen
          leaderName={titleLeaderName}
          countryId={titleCountryId}
          gameMode={titleGameMode}
          user={authUser}
          authLoading={authLoading}
          cloudBackups={cloudBackups}
          cloudBusy={cloudBusy}
          onChangeLeaderName={setTitleLeaderName}
          onChangeCountryId={setTitleCountryId}
          onChangeGameMode={setTitleGameMode}
          onGoogleLogin={handleGoogleLogin}
          onLogout={handleLogout}
          onLoadCloudBackup={handleLoadCloudBackup}
          onImportLocalBackup={handleImportLocalBackup}
          onStart={handleStartGame}
        />
      )}

      {screenState === 'playing' && !capitalViewOpen && invasionOverlayOpen && (
        <InvasionOverlayHud
          gameState={gameState}
          showCities={showCities}
          provincesByIso2={provincesByIso2}
          selectedCountryId={selectedCountryId}
          selectedProvince={selectedTargetProvince}
          provincePins={provincePins}
          movementPins={movementPins}
          onClose={() => {
            soundEngine.playClick();
            setInvasionOverlayOpen(false);
          }}
          onZoomIn={() => {
            soundEngine.playZoom(true);
            globeRef.current?.zoomIn();
          }}
          onZoomOut={() => {
            soundEngine.playZoom(false);
            globeRef.current?.zoomOut();
          }}
          onResetView={() => {
            soundEngine.playClick();
            globeRef.current?.resetView();
          }}
          onToggleCities={handleToggleCities}
          onLaunchInvasion={handleLaunchInvasion}
        />
      )}

      {screenState === 'playing' && !capitalViewOpen && !invasionOverlayOpen && (
        <>
          <GameHud
            gameState={gameState}
            conqueredCountriesMap={conqueredCountriesMap}
            activePanel={activePanel}
            mapMode={mapMode}
            isNight={isNight}
            showCities={showCities}
            muted={muted}
            hoveredCountry={hoveredCountry}
            hoveredProvinceEcon={hoveredProvinceEcon}
            hoveredProvinceCountry={hoveredProvinceCountry}
            provinceHoverPos={
              hoveredProvinceState
                ? { x: hoveredProvinceState.x, y: hoveredProvinceState.y }
                : hoverPos
            }
            selectedCountryId={selectedCountryId}
            selectedCountry={selectedCountry}
            detailCardOpen={detailCardOpen}
            hoverPos={hoverPos}
            pins={pins}
            cityPins={cityPins}
            provincePins={provincePins}
            resourcePins={resourcePins}
            movementPins={movementPins}
            onTogglePanel={handleTogglePanel}
            onCycleSpeed={handleCycleSpeed}
            onSetSpeed={handleSetSpeed}
            onChangeMapMode={(m) => {
              soundEngine.playClick();
              setMapMode(m);
            }}
            onToggleCities={handleToggleCities}
            onToggleMute={handleToggleMute}
            onZoomIn={() => {
              soundEngine.playZoom(true);
              globeRef.current?.zoomIn();
            }}
            onZoomOut={() => {
              soundEngine.playZoom(false);
              globeRef.current?.zoomOut();
            }}
            onResetView={() => {
              soundEngine.playClick();
              globeRef.current?.resetView();
            }}
            onFocusPlayerCountry={() => {
              const p = gameStateRef.current.countries[gameStateRef.current.playerCountryId];
              if (p) {
                soundEngine.playClick();
                globeRef.current?.focusCountry(p.centroidLon, p.centroidLat, 6.2);
              }
            }}
            onSelectSearchCountry={(c) => {
              soundEngine.playCountrySelect();
              setSelectedCountryId(c.id);
              setDetailCardOpen(true);
              globeRef.current?.focusCountry(c.centroidLon, c.centroidLat, 5.5);
            }}
            onReopenDetailCard={() => {
              soundEngine.playClick();
              setDetailCardOpen(true);
            }}
            onClearSelection={() => {
              soundEngine.playClick();
              setSelectedCountryId(null);
              setSelectedOwnProvince(null);
              setDetailCardOpen(false);
            }}
            selectedOwnProvince={selectedOwnProvince}
            selectedOwnProvinceEcon={selectedOwnProvinceEcon}
            onPromoteProvinceToCity={handlePromoteProvinceToCity}
            onClearOwnProvince={() => setSelectedOwnProvince(null)}
            onOpenPlayerCapital={handleOpenPlayerCapital}
            onAdvanceYears={handleAdvanceYears}
            user={authUser}
            authLoading={authLoading}
            onGoogleLogin={handleGoogleLogin}
            onLogout={handleLogout}
          />

          {selectedCountry && detailCardOpen && !activePanel && (
            <CountryDetailCard
              country={selectedCountry}
              conquerorCountry={
                conqueredCountriesMap[selectedCountry.id]
                  ? gameState.countries[conqueredCountriesMap[selectedCountry.id]] || null
                  : null
              }
              peaceTreaty={hasActivePeaceTreaty(gameState, selectedCountry.id)}
              totalDays={gameState.totalDays}
              isPlayerCountry={selectedCountry.id === gameState.playerCountryId}
              onClose={() => setDetailCardOpen(false)}
              onFocusCountry={handleFocusCountry}
              onFocusPoint={handleFocusPoint}
              onOpenNegotiation={(id) => {
                setNegotiationTargetId(id);
                setActivePanel('negotiation');
              }}
              onQuickImprove={(id) => handleDiplomaticAction(id, 'improve')}
              onProposePeace={handleProposePeace}
              onSwitchLeaderCountry={handleSwitchCountry}
              onOpenPlayerCapital={handleOpenPlayerCapital}
              onOpenInvasionPlanner={(targetId) => {
                soundEngine.playDiplomacy();
                const tc = gameStateRef.current.countries[targetId];
                const occSet = new Set(
                  (gameStateRef.current.occupiedProvinces || []).map((o) => o.provinceId),
                );
                const provList = tc ? provincesByIso2[tc.iso2] || [] : [];
                const pick =
                  provList.find((p) => !occSet.has(p.id)) ||
                  provList[0] ||
                  (tc
                    ? {
                        id: `cap-${tc.id}`,
                        iso2: tc.iso2,
                        name: tc.capital || tc.nameVi,
                        lon: tc.centroidLon,
                        lat: tc.centroidLat,
                        areaDeg2: 1,
                        showAtDist: 10,
                        isCapitalProvince: true,
                      }
                    : null);
                setDetailCardOpen(false);
                setActivePanel(null);
                setSelectedCountryId(targetId);
                setSelectedTargetProvince(pick);
                setStrategyTargetCountryId(targetId);
                setInvasionOverlayOpen(true);
                if (tc) {
                  globeRef.current?.focusCountry(tc.centroidLon, tc.centroidLat, 6.2);
                }
              }}
            />
          )}

          <StrategyPanels
            activePanel={activePanel}
            gameState={gameState}
            mapMode={mapMode}
            isNight={isNight}
            dayNightCycleEnabled={dayNightCycleEnabled}
            muted={muted}
            negotiationTargetId={negotiationTargetId}
            onClose={() => setActivePanel(null)}
            onUpdateLeaderName={handleUpdateLeaderName}
            onSwitchCountry={handleSwitchCountry}
            onStartResearch={handleStartResearch}
            onCancelQueuedResearch={handleCancelQueuedResearch}
            onSetTaxesAndSpending={handleSetTaxesAndSpending}
            onStimulusBoost={handleStimulusBoost}
            onBuildFacility={handleBuildFacility}
            onStartProduction={handleStartProduction}
            onApplyToOrganization={handleApplyToOrganization}
            onDiplomaticAction={handleDiplomaticAction}
            onSendAid={handleSendAid}
            onRequestAid={handleRequestAid}
            onSelectNegotiationTarget={(id) => {
              setNegotiationTargetId(id);
              setActivePanel('negotiation');
            }}
            onFocusCountry={(c) => {
              setActivePanel(null);
              setSelectedCountryId(c.id);
              setDetailCardOpen(true);
              globeRef.current?.focusCountry(c.centroidLon, c.centroidLat, 5.5);
            }}
            onFocusPoint={handleFocusPoint}
            onChangeMapMode={(m) => {
              soundEngine.playClick();
              setMapMode(m);
            }}
            onToggleNight={handleToggleNight}
            onToggleDayNightCycle={handleToggleDayNightCycle}
            onToggleMute={handleToggleMute}
            onResetGame={handleResetGame}
            onReturnToTitle={() => {
              setActivePanel(null);
              setScreenState('title');
            }}
            onAdvanceYears={handleAdvanceYears}
            onSecurityResolution={handleSecurityResolution}
            onChangeGameMode={handleChangeGameMode}
            onOpenInvasionMap={() => {
              soundEngine.playDiplomacy();
              setDetailCardOpen(false);
              setInvasionOverlayOpen(true);
            }}
            onSelectIdeology={handleSelectIdeology}
            onRecruitUnit={(uid, qty = 1) => handleRecruitUnit(uid, qty)}
            onSetMilitaryBudget={handleSetMilitaryBudget}
            provincesByIso2={provincesByIso2}
            playerCountryEconomyMap={playerCountryEconomyMap}
            onPromoteProvinceToCity={handlePromoteProvinceToCity}
            onBuildEmbassy={handleBuildEmbassy}
            onProposeBan={handleProposeBan}
            onAuthorizeInvasion={handleAuthorizeInvasion}
            onVoteCouncilProposal={handleVoteCouncilProposal}
            onFinalizePermanentCouncilProposal={handleFinalizePermanentCouncilProposal}
            onAppealCouncilBan={handleAppealCouncilBan}
            onRespondAiRequest={handleRespondAiRequest}
            onBuyArms={handleBuyArmsFromCountry}
            onRequestMerger={handleRequestMerger}
            onProposePeace={handleProposePeace}
            user={authUser}
            authLoading={authLoading}
            cloudBackups={cloudBackups}
            cloudBusy={cloudBusy}
            onGoogleLogin={handleGoogleLogin}
            onLogout={handleLogout}
            onSaveCloudBackup={handleSaveCloudBackup}
            onLoadCloudBackup={handleLoadCloudBackup}
            onDeleteCloudBackup={handleDeleteCloudBackup}
            onExportLocalBackup={handleExportLocalBackup}
            onImportLocalBackup={handleImportLocalBackup}
          />
        </>
      )}

      {screenState === 'playing' &&
        capitalViewOpen &&
        gameState.countries[gameState.playerCountryId] && (
          <>
            <CapitalCompound3D
              gameState={gameState}
              playerCountry={gameState.countries[gameState.playerCountryId]}
              activeBuilding={activeBuilding}
              onSelectBuilding={(bId) => {
                soundEngine.playClick();
                setActiveBuilding(bId);
              }}
              onExit={() => {
                soundEngine.playClick();
                setActiveBuilding(null);
                setCapitalViewOpen(false);
              }}
              onAdvanceYears={handleAdvanceYears}
              onCycleSpeed={handleCycleSpeed}
            />

            {activeBuilding === 'mil_tech' && (
              <ResearchModal
                gameState={gameState}
                onClose={() => setActiveBuilding(null)}
                onStartResearch={handleStartResearch}
                onCancelQueuedResearch={handleCancelQueuedResearch}
                onAdvanceYears={handleAdvanceYears}
              />
            )}

            {activeBuilding && activeBuilding !== 'mil_tech' && (
              <CapitalBuildingModal
                buildingId={activeBuilding}
                gameState={gameState}
                provincesByIso2={provincesByIso2}
                initialTargetCountryId={strategyTargetCountryId}
                onClose={() => setActiveBuilding(null)}
                onSelectIdeology={handleSelectIdeology}
                onRecruitUnit={handleRecruitUnit}
                onBuildTransport={handleBuildTransport}
                onStartProduction={handleStartProduction}
                onBuyArms={handleBuyArmsFromCountry}
                onLaunchInvasion={handleLaunchInvasion}
                onResolveConflict={handleResolveConflict}
                onSupplyOccupied={handleSupplyOccupied}
                onCedeOccupied={handleCedeOccupied}
                onSetMilitaryBudget={handleSetMilitaryBudget}
                onDiplomaticAction={handleDiplomaticAction}
                onSendAid={handleSendAid}
                onOpenResearch={() => setActiveBuilding('mil_tech')}
              />
            )}
          </>
        )}

      {toastMsg && (
        <div
          role="status"
          className={`fixed left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-lg bg-[#0D1D34] text-[#FDE68A] border border-[#C8A252] shadow-lg text-xs font-semibold pointer-events-none ${
            activePanel || activeBuilding || invasionOverlayOpen ? 'bottom-24' : 'top-20'
          }`}
        >
          {toastMsg}
        </div>
      )}
    </main>
  );
}
