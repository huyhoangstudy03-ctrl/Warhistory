import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import type { GameState } from '../types/game';
import {
  canCountryExtractOil,
  POWER_PLANT_DEFS,
  RESOURCE_DEFS,
  RESOURCE_TYPES,
} from '../data/countryResources';
import {
  buildAllCountryMeshes,
  buildSphereCountryMeshes,
  MAP_HALF_H,
  MAP_HALF_W,
  robinsonToMapXZ,
  TopoJsonCountryInput,
  unwrapRing,
} from './geoTriangulator';
import { computeCountryProvincesEconomy } from './provinceEconomy';
import {
  advanceSimDate,
  applyToOrganization,
  buildFacility,
  calculateEconomicRates,
  createInitialGameState,
  DEFAULT_TAXES,
  formatSimDate,
  getDailyNetIncomeUsd,
  getPowerStats,
  getRelationTierLabel,
  INITIAL_RELATION,
  performDiplomaticAction,
  PROTEST_APPROVAL_THRESHOLD,
  RELATION_DECAY_DAYS,
  sendAidToCountry,
  stepSimulationDay,
} from './simulation';

const SAMPLE_SEEDS = [
  { id: '704', rawName: 'Vietnam', centroidLon: 106, centroidLat: 16 },
  { id: '840', rawName: 'United States of America', centroidLon: -98, centroidLat: 38 },
  { id: '643', rawName: 'Russia', centroidLon: 90, centroidLat: 60 },
  { id: '116', rawName: 'Cambodia', centroidLon: 105, centroidLat: 12.5 },
  { id: '156', rawName: 'China', centroidLon: 104, centroidLat: 35 },
  { id: '356', rawName: 'India', centroidLon: 78, centroidLat: 21 },
  { id: '364', rawName: 'Iran', centroidLon: 53, centroidLat: 32 },
  { id: '792', rawName: 'Turkey', centroidLon: 35, centroidLat: 39 },
  { id: '764', rawName: 'Thailand', centroidLon: 101, centroidLat: 15 },
  { id: '702', rawName: 'Singapore', centroidLon: 103.8, centroidLat: 1.35 },
  { id: '682', rawName: 'Saudi Arabia', centroidLon: 45, centroidLat: 24 },
  { id: '586', rawName: 'Pakistan', centroidLon: 69.3, centroidLat: 30.3 },
  { id: '626', rawName: 'Timor-Leste', centroidLon: 125.7, centroidLat: -8.8 },
];

test('robinsonToMapXZ projects coordinates within map bounds with proper orientation', () => {
  const [vx, vz] = robinsonToMapXZ(106, 16);
  assert.ok(vx > 0 && vx < MAP_HALF_W);
  assert.ok(vz < 0 && vz > -MAP_HALF_H);

  const [ux, uz] = robinsonToMapXZ(-98, 38);
  assert.ok(ux < 0 && ux > -MAP_HALF_W);
  assert.ok(uz < 0 && uz > -MAP_HALF_H);
});

test('unwrapRing removes antimeridian longitude jumps', () => {
  const unwrapped = unwrapRing([
    [179, 65],
    [-179, 66],
    [-175, 64],
  ]);
  assert.equal(unwrapped[0][0], 179);
  assert.equal(unwrapped[1][0], 181);
  assert.equal(unwrapped[2][0], 185);
});

test('buildAllCountryMeshes and real Admin-1 provinces dataset load cleanly with zero NaNs', () => {
  const raw = fs.readFileSync(
    path.resolve(process.cwd(), 'node_modules/world-atlas/countries-50m.json'),
    'utf8',
  );
  const topo = JSON.parse(raw) as TopoJsonCountryInput;
  const meshes = buildAllCountryMeshes(topo);

  assert.ok(meshes.length >= 220, `Expected >=220 countries, got ${meshes.length}`);
  const ids = new Set(meshes.map((m) => m.id));
  for (const required of ['704', '840', '643', '242', '702', '250', '392', '036']) {
    assert.ok(ids.has(required), `Missing required country id ${required}`);
  }
  assert.equal(ids.has('010'), false);

  for (const m of meshes) {
    assert.ok(m.positions.length > 0);
    assert.ok(m.uvs.length === (m.positions.length / 3) * 2);
    assert.ok(m.indices.length > 0);
    assert.ok(m.borderPositions.length > 0);
    assert.ok(Number.isFinite(m.mainBounds.minX) && m.mainBounds.maxX >= m.mainBounds.minX);
    assert.ok(Number.isFinite(m.mainBounds.minZ) && m.mainBounds.maxZ >= m.mainBounds.minZ);
    for (let i = 0; i < m.positions.length; i++) {
      assert.ok(Number.isFinite(m.positions[i]), `NaN/Inf in ${m.id} positions`);
    }
    for (let i = 0; i < m.uvs.length; i++) {
      assert.ok(Number.isFinite(m.uvs[i]) && m.uvs[i] >= 0 && m.uvs[i] <= 1, `Invalid UV in ${m.id}`);
    }
  }

  const sphere = buildSphereCountryMeshes(topo);
  assert.ok(sphere.length >= 220);

  // Check real Admin-1 global provinces + borders dataset
  const adminRaw = fs.readFileSync(
    path.resolve(process.cwd(), 'public/data/admin1-provinces.json'),
    'utf8',
  );
  const admin = JSON.parse(adminRaw) as {
    provinces: Array<[string, string, number, number, number, number]>;
    lines: number[][];
  };
  assert.ok(admin.provinces.length >= 4500, `Expected >=4500 provinces, got ${admin.provinces.length}`);
  assert.ok(admin.lines.length >= 7000, `Expected >=7000 province lines, got ${admin.lines.length}`);
  assert.ok(admin.lines[0].length >= 4 && admin.lines[0].length % 2 === 0);
  for (const v of admin.lines[0]) {
    assert.ok(Number.isFinite(v));
  }
  const vnProvinces = admin.provinces.filter((p) => p[0] === 'VN');
  assert.ok(vnProvinces.length >= 60, `Expected >=60 VN provinces, got ${vnProvinces.length}`);
  const vnNames = new Set(vnProvinces.map((p) => p[1]));
  assert.equal(vnNames.has('Đồng Nai'), true);
  assert.equal(vnNames.has('Bắc Kạn'), true);
  assert.equal(vnNames.has('Hưng Yên'), true);
  assert.equal(vnNames.has('Đông Nam Bộ'), false);
  assert.equal(vnNames.has('Vùng Đông Bắc'), false);
  assert.equal(vnNames.has('Đồng Bằng Sông Hồng'), false);
});

test('wealth tiers enforce exact initial USD (1000/500/200) and base daily income (50/25/10)', () => {
  const usState = createInitialGameState(SAMPLE_SEEDS, '840', 'Alex');
  assert.equal(usState.treasury, 1000);
  assert.equal(getDailyNetIncomeUsd(usState), 50);

  const vnState = createInitialGameState(SAMPLE_SEEDS, '704', 'Nguyễn Minh');
  assert.equal(vnState.treasury, 500);
  assert.equal(getDailyNetIncomeUsd(vnState), 25);

  const khState = createInitialGameState(SAMPLE_SEEDS, '116', 'Sokha');
  assert.equal(khState.treasury, 200);
  assert.equal(getDailyNetIncomeUsd(khState), 10);
});

test('resource factories, power grid, and oil factory exclusivity obey exact constraints', () => {
  // Power and money constraints on all definitions
  for (const type of RESOURCE_TYPES) {
    assert.ok(RESOURCE_DEFS[type].powerCost >= 1 && RESOURCE_DEFS[type].powerCost <= 4);
    assert.ok(RESOURCE_DEFS[type].buildMoneyCost <= 30);
  }
  assert.equal(POWER_PLANT_DEFS.hydro.powerOutput, 60);
  assert.equal(POWER_PLANT_DEFS.thermal.powerOutput, 20);
  assert.ok(POWER_PLANT_DEFS.hydro.buildMoneyCost <= 30);
  assert.ok(POWER_PLANT_DEFS.thermal.buildMoneyCost <= 30);

  // Only USA (840) and Russia (643) have oil extraction factories
  assert.equal(canCountryExtractOil('840'), true);
  assert.equal(canCountryExtractOil('643'), true);
  assert.equal(canCountryExtractOil('704'), false);
  assert.equal(canCountryExtractOil('682'), false);

  const vnState = createInitialGameState(SAMPLE_SEEDS, '704', 'Nguyễn Minh');
  assert.equal(vnState.hydroDams, 1);
  assert.equal(vnState.thermalPlants, 1);
  assert.equal(getPowerStats(vnState.factories, vnState.hydroDams, vnState.thermalPlants).produced, 80);
  assert.equal(vnState.factories.rice, 2);
  assert.equal(vnState.factories.oil, 0);

  // Vietnam has oil deposits geographically, but cannot build oil extraction factory
  const oilBuildAttempt = buildFacility(vnState, 'oil');
  assert.equal(oilBuildAttempt.ok, false);

  // Singapore (702) has no rice deposit -> cannot build rice factory
  const sgState = createInitialGameState(SAMPLE_SEEDS, '702', 'Lee');
  assert.equal(sgState.factories.rice, 0);
  assert.equal(buildFacility(sgState, 'rice').ok, false);

  // USA (840) starts with 2 oil factories and can queue another when stocked (completes after buildDays)
  const rawUsState = createInitialGameState(SAMPLE_SEEDS, '840', 'Alex');
  assert.equal(rawUsState.factories.oil, 2);
  const usState = {
    ...rawUsState,
    resourceInventory: {
      ...rawUsState.resourceInventory,
      stone: 2000,
      wood: 1000,
      iron: 1000,
      coal: 500,
    },
  };
  const usOilBuild = buildFacility(usState, 'oil');
  assert.equal(usOilBuild.ok, true);
  assert.equal(usOilBuild.nextState.constructionQueue.length, 1);
  assert.equal(usOilBuild.nextState.treasury, 1000 - RESOURCE_DEFS.oil.buildMoneyCost);
  let usProg = usOilBuild.nextState;
  for (let i = 0; i < RESOURCE_DEFS.oil.buildDays; i++) {
    usProg = stepSimulationDay(usProg);
  }
  assert.equal(usProg.factories.oil, 3);
  assert.equal(usProg.constructionQueue.length, 0);

  // Building a hydro dam queues construction when stocked with 2500 stone, 1250 wood, 50 aluminum, 500 iron, 4 engines
  const vnHydroReady = {
    ...vnState,
    resourceInventory: {
      ...vnState.resourceInventory,
      stone: 3000,
      wood: 1500,
      aluminum: 100,
      iron: 1000,
    },
    industrialStock: {
      ...vnState.industrialStock,
      engine: 4,
    },
  };
  const damBuild = buildFacility(vnHydroReady, 'hydro');
  assert.equal(damBuild.ok, true);
  assert.equal(damBuild.nextState.constructionQueue.length, 1);
  let vnProg = damBuild.nextState;
  for (let i = 0; i < POWER_PLANT_DEFS.hydro.buildDays; i++) {
    vnProg = stepSimulationDay(vnProg);
  }
  assert.equal(vnProg.hydroDams, 2);
  assert.equal(
    getPowerStats(vnProg.factories, vnProg.hydroDams, vnProg.thermalPlants).produced,
    140,
  );
});

test('high taxes trigger protests when approval <= 20%, shrinking daily income & GDP', () => {
  let state = createInitialGameState(SAMPLE_SEEDS, '704', 'Nguyễn Minh');
  const normalDaily = getDailyNetIncomeUsd(state);
  assert.equal(state.protestActive, false);

  // Max out all 6 taxes to drive satisfaction below 20%
  state = {
    ...state,
    taxes: {
      incomeTax: 45,
      housingTax: 45,
      propertyTax: 45,
      factoryTax: 45,
      businessTax: 45,
      corporateTax: 45,
    },
    taxRate: 45,
    publicSpending: 10,
  };

  for (let i = 0; i < 30; i++) {
    state = stepSimulationDay(state);
  }
  assert.ok(state.approval <= PROTEST_APPROVAL_THRESHOLD, `Expected approval <= 20, got ${state.approval}`);
  assert.equal(state.protestActive, true);
  assert.ok(state.gdpGrowthRate < 0, `Expected negative GDP growth during protest, got ${state.gdpGrowthRate}`);
  assert.ok(getDailyNetIncomeUsd(state) < normalDaily, 'Expected protest to slash daily income');
});

test('goodwill is 1-time & 0-cost; money/resource aid scales relations proportionally; orgs & 70-day decay work', () => {
  let state = createInitialGameState(SAMPLE_SEEDS, '704', 'Nguyễn Minh');
  assert.equal(formatSimDate(state.date), '01/01/1000');
  assert.equal(state.organizations.length, 0);
  assert.equal(state.countries['156'].relation, INITIAL_RELATION);
  assert.equal(getRelationTierLabel(50), 'Trung lập');
  assert.equal(getRelationTierLabel(0), 'Kẻ thù');
  assert.equal(getRelationTierLabel(10), 'Căng thẳng');

  // 1-time 0-cost goodwill
  const initialDip = state.diplomaticPoints;
  const gw1 = performDiplomaticAction(state, '156', 'improve');
  assert.equal(gw1.ok, true);
  assert.equal(gw1.nextState.diplomaticPoints, initialDip);
  assert.equal(gw1.nextState.countries['156'].relation, INITIAL_RELATION + 12);
  assert.equal(gw1.nextState.countries['156'].goodwillSent, true);

  // Second goodwill attempt on same country is blocked
  const gw2 = performDiplomaticAction(gw1.nextState, '156', 'improve');
  assert.equal(gw2.ok, false);

  // Money & Resource Aid give proportional relation gain
  const smallAid = sendAidToCountry(state, '356', 'money', 20);
  const largeAid = sendAidToCountry(state, '364', 'money', 150);
  assert.equal(smallAid.ok, true);
  assert.equal(largeAid.ok, true);
  assert.ok(largeAid.relationGain > smallAid.relationGain);
  assert.equal(smallAid.nextState.treasury, 480);

  const resAid = sendAidToCountry(state, '792', 'resource', 25, 'rice');
  assert.equal(resAid.ok, true);
  assert.ok(resAid.relationGain >= 5);
  assert.equal(resAid.nextState.resourceInventory.rice, state.resourceInventory.rice - 25);

  // Advance 5 days -> first org forms
  for (let i = 0; i < 5; i++) {
    state = stepSimulationDay(state);
  }
  assert.ok(state.organizations.length >= 1);
  const firstOrg = state.organizations[0];
  assert.equal(applyToOrganization(state, firstOrg.id).result?.admitted, false);

  // Boost majority of members via 1-time free goodwill + aid
  let boosted = state;
  for (const mId of firstOrg.memberIds.slice(0, Math.ceil(firstOrg.memberIds.length / 2) + 1)) {
    boosted = performDiplomaticAction(boosted, mId, 'improve').nextState;
  }
  const passed = applyToOrganization(boosted, firstOrg.id);
  assert.equal(passed.result?.admitted, true);

  // 70-day relation decay (-1)
  let decayState = state;
  for (let i = 5; i < RELATION_DECAY_DAYS; i++) {
    decayState = stepSimulationDay(decayState);
  }
  assert.equal(decayState.totalDays, 70);
  assert.equal(decayState.countries['156'].relation, INITIAL_RELATION - 1);

  assert.equal(formatSimDate(advanceSimDate({ year: 1000, month: 12, day: 31 }, 1)), '01/01/1001');
  const lowTax = calculateEconomicRates(DEFAULT_TAXES, 24, [], 0, 0);
  const highTax = calculateEconomicRates({ ...DEFAULT_TAXES, incomeTax: 40, corporateTax: 40 }, 24, [], 0, 0);
  assert.ok(lowTax.approvalTarget > highTax.approvalTarget);
});

test('computeCountryProvincesEconomy sums daily contributions to country income and classifies wealth & resources', () => {
  const adminRaw = fs.readFileSync(
    path.resolve(process.cwd(), 'public/data/admin1-provinces.json'),
    'utf8',
  );
  const admin = JSON.parse(adminRaw) as {
    provinces: Array<[string, string, number, number, number, number]>;
  };

  const buildProvInfos = (iso2: string) =>
    admin.provinces
      .filter((r) => r[0] === iso2)
      .map((r, idx) => ({
        id: `adm1-${iso2}-${idx}`,
        iso2,
        name: r[1],
        lon: r[2],
        lat: r[3],
        areaDeg2: r[4],
        isCapitalProvince: r[5] === 1,
        showAtDist: 10,
      }));

  const state = createInitialGameState(SAMPLE_SEEDS, '704', 'Nguyễn Minh');

  // Player country: Vietnam ($25/day)
  const vnInfos = buildProvInfos('VN');
  const vnEcon = computeCountryProvincesEconomy(state.countries['704'], vnInfos, state);
  const vnValues = Object.values(vnEcon);
  assert.equal(vnValues.length, vnInfos.length);
  const vnSum = vnValues.reduce((s, p) => s + p.dailyContributionUsd, 0);
  assert.ok(Math.abs(vnSum - getDailyNetIncomeUsd(state)) < 0.05, `VN sum ${vnSum} != 25`);

  const dongNai = vnValues.find((p) => p.name === 'Đồng Nai');
  assert.ok(dongNai, 'Expected Đồng Nai in VN province economy');
  assert.equal(dongNai.wealthTier, 'rich');
  assert.ok(dongNai.dailyContributionUsd > 0);
  assert.ok(dongNai.resources.length > 0);

  // Foreign rich country: USA ($50/day)
  const usInfos = buildProvInfos('US');
  const usEcon = computeCountryProvincesEconomy(state.countries['840'], usInfos, state);
  const usValues = Object.values(usEcon);
  const usSum = usValues.reduce((s, p) => s + p.dailyContributionUsd, 0);
  assert.ok(Math.abs(usSum - 50) < 0.05, `US sum ${usSum} != 50`);
  assert.ok(usValues.some((p) => p.wealthTier === 'rich'));
  assert.ok(usValues.every((p) => p.resources.length > 0));

  // Foreign poor country: Cambodia ($10/day)
  const khInfos = buildProvInfos('KH');
  const khEcon = computeCountryProvincesEconomy(state.countries['116'], khInfos, state);
  const khSum = Object.values(khEcon).reduce((s, p) => s + p.dailyContributionUsd, 0);
  assert.ok(Math.abs(khSum - 10) < 0.05, `KH sum ${khSum} != 10`);
});

test('1/1/1000 starts with only infantry, artillery & wooden ship; research year & prereq gates work accurately', async () => {
  const sim = await import('./simulation');
  let state = createInitialGameState(SAMPLE_SEEDS, '840', 'Alex');

  // 1/1/1000 starting forces
  assert.ok(state.military.infantry > 0);
  assert.ok(state.military.artillery > 0);
  assert.equal(state.military.tank, 0);
  assert.equal(state.military.fighter_jet, 0);
  assert.ok(state.fleet.wooden_ship > 0);
  assert.equal(state.fleet.ship, 0);
  assert.equal(state.fleet.plane, 0);

  // Car locked below 1200
  const carProj = state.research.find((r) => r.id === 'car')!;
  assert.equal(sim.isResearchUnlocked(state, carProj).unlocked, false);

  // Jump to year 1200 -> car still locked until engine, vehicle-frame, plastic completed
  state = sim.advanceSimYears(state, 200);
  assert.equal(state.date.year, 1200);
  assert.equal(sim.isResearchUnlocked(state, carProj).unlocked, false);

  // Mark engine, vehicle-frame, plastic completed -> car unlocks!
  state = {
    ...state,
    research: state.research.map((r) =>
      ['engine', 'vehicle-frame', 'plastic'].includes(r.id) ? { ...r, completed: true, level: 1 } : r,
    ),
  };
  assert.equal(sim.isResearchUnlocked(state, carProj).unlocked, true);

  // Jet engine requires 1195; Tank requires 1300 + engine + steel-frame; Spacecraft requires 1500 + rocket-engine + heat-shield + steel-frame
  const tankProj = state.research.find((r) => r.id === 'tank')!;
  const rocketProj = state.research.find((r) => r.id === 'rocket-engine')!;
  const shieldProj = state.research.find((r) => r.id === 'heat-shield')!;
  const spaceProj = state.research.find((r) => r.id === 'spacecraft')!;
  assert.equal(sim.isResearchUnlocked(state, tankProj).unlocked, false); // year 1200 < 1300
  assert.equal(sim.isResearchUnlocked(state, shieldProj).unlocked, false); // year 1200 < 1400

  state = sim.advanceSimYears(state, 300); // year 1500
  state = {
    ...state,
    research: state.research.map((r) =>
      ['steel-frame', 'rocket-engine', 'heat-shield'].includes(r.id)
        ? { ...r, completed: true, level: 1 }
        : r,
    ),
  };
  assert.equal(sim.isResearchUnlocked(state, tankProj).unlocked, true);
  assert.equal(sim.isResearchUnlocked(state, rocketProj).unlocked, true);
  assert.equal(sim.isResearchUnlocked(state, spaceProj).unlocked, true);
});

test('province invasion travel times, relation-0 70% AI attacks, occupied loyalty rebellions, 100% integration & +50 cede', async () => {
  const sim = await import('./simulation');
  let state = createInitialGameState(SAMPLE_SEEDS, '840', 'Alex');

  // Wooden ship (30 km/h) takes much longer than ship (75 km/h) and plane (800 km/h) over 5000 km
  const woodSec = sim.computeTransportTravelSeconds(5000, 'wooden_ship', state.research);
  const shipSec = sim.computeTransportTravelSeconds(5000, 'ship', state.research);
  const planeSec = sim.computeTransportTravelSeconds(5000, 'plane', state.research);
  assert.ok(woodSec > shipSec && shipSec > planeSec);

  // Launch invasion against a poor country province with overwhelming infantry
  state = {
    ...state,
    military: { ...state.military, infantry: 1_200_000, artillery: 500 },
  };
  const invRes = sim.launchProvinceInvasion(
    state,
    '116',
    {
      id: 'prov-kh-1',
      iso2: 'KH',
      name: 'Siem Reap',
      lon: 103.85,
      lat: 13.36,
      areaDeg2: 2,
      showAtDist: 8,
    },
    'wooden_ship',
    { infantry: 400_000, artillery: 150 },
  );
  assert.equal(invRes.ok, true);
  state = invRes.nextState;
  const expSec = state.expeditions[0].totalTravelSeconds;
  state = sim.stepMovementsTick(state, expSec, () => 0.99);
  assert.equal(state.occupiedProvinces.length, 1);
  assert.equal(state.occupiedProvinces[0].name, 'Siem Reap');

  // Drive occupied loyalty down to 0% -> triggers rebellion causing troop casualties
  const beforeInf = state.military.infantry;
  state = {
    ...state,
    totalDays: 4, // Next step is day 5 (% 5 === 0)
    occupiedProvinces: [{ ...state.occupiedProvinces[0], loyalty: 2, foodNeed: 30, resourceNeed: 20, moneyNeed: 20 }],
  };
  state = stepSimulationDay(state, () => 0.99);
  assert.equal(state.occupiedProvinces[0].rebellionCount, 1);
  assert.ok(state.military.infantry < beforeInf);

  // Supply food/resource/money until loyalty hits 100% -> integrated
  for (let i = 0; i < 6; i++) {
    if (state.occupiedProvinces[0].integrated) break;
    state = sim.supplyOccupiedProvince(state, 'prov-kh-1', i % 3 === 0 ? 'money' : i % 3 === 1 ? 'food' : 'resource').nextState;
  }
  assert.equal(state.occupiedProvinces[0].loyalty, 100);
  assert.equal(state.occupiedProvinces[0].integrated, true);

  // Cede occupied province to Thailand (764) -> +50 relation!
  const relBefore = state.countries['764'].relation;
  const cedeRes = sim.cedeOccupiedProvince(state, 'prov-kh-1', '764');
  assert.equal(cedeRes.ok, true);
  assert.equal(cedeRes.nextState.occupiedProvinces.length, 0);
  assert.equal(cedeRes.nextState.countries['764'].relation, Math.min(100, relBefore + 50));

  // Relation 0 -> 70% probability AI invasion (with rng returning 0.2 < 0.7)
  let warState = createInitialGameState(SAMPLE_SEEDS, '704', 'Nguyễn Minh');
  warState = {
    ...warState,
    countries: {
      ...warState.countries,
      '156': { ...warState.countries['156'], relation: 0, zeroRelationAttackRolled: false },
    },
  };
  warState = stepSimulationDay(warState, () => 0.2);
  assert.ok(
    warState.expeditions.some((ex) => ex.attackerCountryId === '156' && ex.defenderCountryId === '704'),
  );
  // Organization conflicts do not exist for player when player is in 0 orgs
  assert.equal(
    warState.conflicts.some(
      (c) =>
        c.type === 'organization' &&
        (c.countryAId === warState.playerCountryId || c.countryBId === warState.playerCountryId),
    ),
    false,
  );
});

test('7s/day speed, 100% tax sliders, taxTolerance, dailyBirths, aidShipments & UNSC resolutions work accurately', async () => {
  const sim = await import('./simulation');
  assert.equal(sim.MS_PER_DAY_X1, 7000);

  let state = createInitialGameState(SAMPLE_SEEDS, '704', 'Nguyễn Minh');
  const startPop = state.countries['704'].populationM;
  const demoLow = sim.calculateDemographicsAndTolerance(DEFAULT_TAXES, 24, 72, startPop);
  const demo100 = sim.calculateDemographicsAndTolerance(100, 24, 20, startPop);
  assert.ok(demoLow.taxTolerance > demo100.taxTolerance);
  assert.ok(demoLow.dailyBirths > demo100.dailyBirths);

  // Laffer curve at 55% yields more than 18%, while 100% drops vs 55% due to evasion/diminishing returns
  const rev55 = getDailyNetIncomeUsd({ ...state, taxRate: 55, approval: 70, protestActive: false });
  const rev100 = getDailyNetIncomeUsd({ ...state, taxRate: 100, approval: 70, protestActive: false });
  assert.ok(rev55 > 25);
  assert.ok(rev100 < rev55);

  // Population grows each day via dailyBirths
  const nextDay = stepSimulationDay(state);
  assert.ok(nextDay.countries['704'].populationM > startPop);

  // Aid shipment starts in_transit and transitions to delivered via seconds tick
  const aidRes = sendAidToCountry(nextDay, '156', 'money', 40);
  assert.equal(aidRes.ok, true);
  assert.equal(aidRes.nextState.aidShipments.length, 1);
  assert.equal(aidRes.nextState.aidShipments[0].status, 'in_transit');
  const aidState = sim.stepMovementsTick(aidRes.nextState, aidRes.travelSeconds);
  assert.equal(aidState.aidShipments[0].status, 'delivered');

  // UNSC resolution passes and records history
  const unsc = sim.passSecurityResolution(aidState, 'humanitarian');
  assert.equal(unsc.ok, true);
  assert.equal(unsc.nextState.securityResolutions.length, 1);
  assert.equal(unsc.nextState.securityResolutions[0].type, 'humanitarian');
});

test('military power K/M/B formatting, distinct unit strengths, and troop-split invasion win/loss', async () => {
  const sim = await import('./simulation');
  const { MILITARY_UNIT_DEFS } = await import('../data/techAndMilitary');

  assert.equal(sim.formatMilitaryPower(12500), '12.5K');
  assert.equal(sim.formatMilitaryPower(60100000), '60.1M');
  assert.equal(sim.formatMilitaryPower(14990000000), '14.99B');

  assert.equal(sim.getCountryPowerTier(240000).unitLabel, 'K');
  assert.equal(sim.getCountryPowerTier(60000000).unitLabel, 'M');
  assert.equal(sim.getCountryPowerTier(1500000000).unitLabel, 'B');

  // Distinct per-unit combat power hierarchy
  assert.ok(MILITARY_UNIT_DEFS.missile.attack > MILITARY_UNIT_DEFS.fighter_jet.attack);
  assert.ok(MILITARY_UNIT_DEFS.fighter_jet.attack > MILITARY_UNIT_DEFS.tank.attack);
  assert.ok(MILITARY_UNIT_DEFS.tank.attack > MILITARY_UNIT_DEFS.artillery.attack);
  assert.ok(MILITARY_UNIT_DEFS.artillery.attack > MILITARY_UNIT_DEFS.infantry.attack);

  // Country tiers: Cambodia (weak K) < Vietnam (medium M) < USA (strong B)
  const state = createInitialGameState(SAMPLE_SEEDS, '704', 'Nguyễn Minh');
  assert.equal(sim.getCountryPowerTier(state.countries['116'].militaryPower).tier, 'weak');
  assert.equal(sim.getCountryPowerTier(state.countries['704'].militaryPower).tier, 'medium');
  assert.equal(sim.getCountryPowerTier(state.countries['840'].militaryPower).tier, 'strong');

  // Small split force attacking superpower capital loses (repelled)
  const smallForce = sim.launchProvinceInvasion(
    state,
    '840',
    {
      id: 'adm1-US-cap',
      iso2: 'US',
      name: 'District of Columbia',
      lon: -77.03,
      lat: 38.9,
      areaDeg2: 0.2,
      showAtDist: 10,
      isCapitalProvince: true,
    },
    'wooden_ship',
    { infantry: 1 },
    51,
  );
  assert.equal(smallForce.ok, true);
  assert.ok(
    smallForce.nextState.expeditions[0].attackPower <
      smallForce.nextState.expeditions[0].defenderGarrisonPower,
  );
  const loseSec = smallForce.nextState.expeditions[0].totalTravelSeconds;
  const loseState = sim.stepMovementsTick(smallForce.nextState, loseSec, () => 0.99);
  assert.equal(loseState.expeditions[0].status, 'repelled');
  assert.equal(loseState.occupiedProvinces.length, 0);

  // Strong combined force from Vietnam attacking a weak Cambodia province (land route -> foot) wins
  const winForce = sim.launchProvinceInvasion(
    state,
    '116',
    {
      id: 'adm1-KH-btb',
      iso2: 'KH',
      name: 'Battambang',
      lon: 103.2,
      lat: 13.1,
      areaDeg2: 1.5,
      showAtDist: 10,
    },
    'foot',
    { infantry: 350_000, artillery: 120 },
    25,
  );
  assert.equal(winForce.ok, true);
  assert.ok(
    winForce.nextState.expeditions[0].attackPower >
      winForce.nextState.expeditions[0].defenderGarrisonPower,
  );
  const winSec = winForce.nextState.expeditions[0].totalTravelSeconds;
  const winState = sim.stepMovementsTick(winForce.nextState, winSec, () => 0.99);
  assert.equal(winState.expeditions[0].status, 'won');
  assert.equal(winState.occupiedProvinces.length, 1);
  assert.equal(winState.occupiedProvinces[0].provinceId, 'adm1-KH-btb');
});

test('war casualties scale by relative enemy strength (low/medium/high) and deduct exact power', async () => {
  const sim = await import('./simulation');

  const lowProf = sim.computeWarCasualtyProfile(100_000_000, 10_000_000, true);
  const medProf = sim.computeWarCasualtyProfile(100_000_000, 100_000_000, true);
  const highProf = sim.computeWarCasualtyProfile(100_000_000, 300_000_000, true);
  assert.equal(lowProf.tier, 'low');
  assert.equal(medProf.tier, 'medium');
  assert.equal(highProf.tier, 'high');
  assert.ok(lowProf.lossRate < medProf.lossRate && medProf.lossRate < highProf.lossRate);

  const runCampaignAgainst = (targetId: string, powerRatioOrAbs: { abs?: number; mult?: number }) => {
    let st = createInitialGameState(SAMPLE_SEEDS, '704', 'Nguyễn Minh');
    st = {
      ...st,
      military: { ...st.military, infantry: 500_000, artillery: 200 },
    };
    const startPlayerPower = sim.getPlayerMilitaryPower(st).totalPower;
    const targetPower =
      powerRatioOrAbs.abs ?? Math.round(startPlayerPower * (powerRatioOrAbs.mult ?? 1));
    st = {
      ...st,
      countries: {
        ...st.countries,
        [targetId]: { ...st.countries[targetId], militaryPower: targetPower },
      },
    };
    const targetLon = st.countries[targetId].centroidLon;
    const targetLat = st.countries[targetId].centroidLat;
    const isLand = sim.isLandRouteBetween(st.countries['704'], st.countries[targetId], targetLon, targetLat);
    const inv = sim.launchProvinceInvasion(
      st,
      targetId,
      {
        id: `adm1-test-${targetId}`,
        iso2: st.countries[targetId].iso2,
        name: 'Test Province',
        lon: targetLon,
        lat: targetLat,
        areaDeg2: 1.5,
        showAtDist: 10,
      },
      isLand ? 'foot' : 'wooden_ship',
      { infantry: 250_000, artillery: 100 },
      25,
    );
    assert.equal(inv.ok, true);
    let curr = inv.nextState;
    const secs = curr.expeditions[0].totalTravelSeconds;
    curr = sim.stepMovementsTick(curr, secs, () => 0.99);
    const afterPower = curr.countries['704'].militaryPower;
    const lostUnits = curr.expeditions[0].unitsLost || {};
    const totalLostUnits = (lostUnits.infantry || 0) + (lostUnits.artillery || 0);
    return {
      exp: curr.expeditions[0],
      startPlayerPower,
      afterPower,
      totalLostUnits,
    };
  };

  // Fighting weak (0.1x), equal (1.0x), stronger (2.5x) relative to player's full strength
  const vsWeak = runCampaignAgainst('116', { mult: 0.1 });
  const vsEqual = runCampaignAgainst('764', { mult: 1.0 });
  const vsStrong = runCampaignAgainst('840', { mult: 2.5 });

  assert.equal(vsWeak.exp.casualtyTier, 'low');
  assert.equal(vsEqual.exp.casualtyTier, 'medium');
  assert.equal(vsStrong.exp.casualtyTier, 'high');

  assert.ok(vsWeak.totalLostUnits > 0);
  assert.ok(vsWeak.totalLostUnits < vsEqual.totalLostUnits);
  assert.ok(vsEqual.totalLostUnits < vsStrong.totalLostUnits);

  assert.ok((vsWeak.exp.powerLost || 0) > 0);
  assert.ok(vsWeak.afterPower < vsWeak.startPlayerPower);
  assert.ok((vsWeak.exp.powerLost || 0) < (vsEqual.exp.powerLost || 0));
  assert.ok((vsEqual.exp.powerLost || 0) < (vsStrong.exp.powerLost || 0));
});

test('construction <= 6 days, smart land vs sea transport, and real-time seconds travel (km/h)', async () => {
  const sim = await import('./simulation');
  const { RESOURCE_DEFS, POWER_PLANT_DEFS } = await import('../data/countryResources');
  const { TRANSPORT_DEFS } = await import('../data/techAndMilitary');

  for (const [key, def] of Object.entries(RESOURCE_DEFS)) {
    assert.ok(def.buildDays >= 4 && def.buildDays <= 6, `${key} buildDays should be 4..6`);
  }
  for (const [key, def] of Object.entries(POWER_PLANT_DEFS)) {
    assert.ok(def.buildDays >= 4 && def.buildDays <= 6, `${key} buildDays should be 4..6`);
  }

  assert.equal(TRANSPORT_DEFS.wooden_ship.speedKmh, 30);
  assert.equal(TRANSPORT_DEFS.ship.speedKmh, 75);
  assert.equal(TRANSPORT_DEFS.plane.speedKmh, 800);

  const state = createInitialGameState(SAMPLE_SEEDS, '704', 'Nguyễn Minh');
  const vn = state.countries['704'];
  const kh = state.countries['116'];
  const cn = state.countries['156'];
  const us = state.countries['840'];

  assert.equal(sim.isLandRouteBetween(vn, kh), true);
  assert.equal(sim.isLandRouteBetween(vn, cn), true);
  assert.equal(sim.isLandRouteBetween(vn, us), false);

  assert.deepEqual(sim.getAllowedTransportsForRoute(true), ['foot']);
  assert.deepEqual(sim.getAllowedTransportsForRoute(false), ['wooden_ship', 'ship', 'plane']);

  assert.equal(sim.getBestUnlockedTransport(state, true), 'foot');
  assert.equal(sim.getBestUnlockedTransport(state, false), 'wooden_ship');

  // Speed ordering in seconds matches km/h and scales realistically with distance
  const footSec = sim.computeTransportTravelSeconds(1500, 'foot', state.research, true);
  const footLongSec = sim.computeTransportTravelSeconds(4500, 'foot', state.research, true);
  assert.ok(footLongSec > footSec && footSec >= 3);

  const woodSec = sim.computeTransportTravelSeconds(8000, 'wooden_ship', state.research, false);
  const shipSec = sim.computeTransportTravelSeconds(8000, 'ship', state.research, false);
  const planeSec = sim.computeTransportTravelSeconds(8000, 'plane', state.research, false);
  assert.ok(woodSec > shipSec && shipSec > planeSec && planeSec >= 3);

  // Land invasion rejects maritime ship / foot mismatch on sea route, and rejects ships on land route
  const badSeaOnLand = sim.launchProvinceInvasion(
    state,
    '840',
    {
      id: 'adm1-US-ca',
      iso2: 'US',
      name: 'California',
      lon: -119.5,
      lat: 36.7,
      areaDeg2: 4,
      showAtDist: 10,
    },
    'foot',
    { infantry: 4 },
  );
  assert.equal(badSeaOnLand.ok, false);

  const badShipOnLand = sim.launchProvinceInvasion(
    state,
    '116',
    {
      id: 'adm1-KH-pp',
      iso2: 'KH',
      name: 'Phnom Penh',
      lon: 104.9,
      lat: 11.55,
      areaDeg2: 0.4,
      showAtDist: 10,
    },
    'wooden_ship',
    { infantry: 100_000 },
  );
  assert.equal(badShipOnLand.ok, false);

  const goodLandFoot = sim.launchProvinceInvasion(
    state,
    '116',
    {
      id: 'adm1-KH-pp',
      iso2: 'KH',
      name: 'Phnom Penh',
      lon: 104.9,
      lat: 11.55,
      areaDeg2: 0.4,
      showAtDist: 10,
    },
    'foot',
    { infantry: 250_000, artillery: 80 },
  );
  assert.equal(goodLandFoot.ok, true);
  assert.ok(goodLandFoot.nextState.expeditions[0].totalTravelSeconds >= 2);

  // Aid shipment picks foot for nearby neighbor and wooden_ship for distant US, tracking seconds
  const aidKh = sendAidToCountry(state, '116', 'money', 20);
  assert.equal(aidKh.ok, true);
  assert.equal(aidKh.nextState.aidShipments[0].transportType, 'foot');
  assert.ok(aidKh.travelSeconds >= 2);

  const aidUs = sendAidToCountry(state, '840', 'money', 20);
  assert.equal(aidUs.ok, true);
  assert.equal(aidUs.nextState.aidShipments[0].transportType, 'wooden_ship');
  assert.ok(aidUs.travelSeconds > aidKh.travelSeconds);
});

test('starting infantry & artillery scale cleanly across rich/medium/poor/small tiers and batch recruit works', async () => {
  const sim = await import('./simulation');

  // Vietnam (medium default): exact 500,000 infantry & 200 artillery
  const vnState = createInitialGameState(SAMPLE_SEEDS, '704', 'Nguyễn Minh');
  assert.equal(vnState.military.infantry, 500_000);
  assert.equal(vnState.military.artillery, 200);

  // Rich country (USA): >= 1,000,000 infantry & 500 artillery
  const usState = createInitialGameState(SAMPLE_SEEDS, '840', 'Alex');
  assert.ok(usState.military.infantry >= 1_000_000);
  assert.equal(usState.military.artillery, 500);

  // Standard poor country (Cambodia): >= 100,000 infantry & 50 artillery
  const khState = createInitialGameState(SAMPLE_SEEDS, '116', 'Sokha');
  assert.ok(khState.military.infantry >= 100_000);
  assert.equal(khState.military.artillery, 50);

  // Large poor country (Pakistan): >= 200,000 infantry & 50 artillery
  const pkState = createInitialGameState(SAMPLE_SEEDS, '586', 'Sharif');
  assert.ok(pkState.military.infantry >= 200_000);
  assert.equal(pkState.military.artillery, 50);

  // Small poor country (Timor-Leste): >= 10,000 and < 100,000 infantry & 50 artillery
  const tlState = createInitialGameState(SAMPLE_SEEDS, '626', 'Ramos-Horta');
  assert.ok(tlState.military.infantry >= 10_000 && tlState.military.infantry < 100_000);
  assert.equal(tlState.military.artillery, 50);

  // Batch recruitment of 10,000 infantry deducts $12, 8 rice, 4 iron and enters 150-day trainingQueue
  const rec = sim.recruitMilitaryUnit(vnState, 'infantry', 10_000);
  assert.equal(rec.ok, true);
  assert.equal(rec.nextState.military.infantry, 500_000);
  assert.equal(rec.nextState.trainingQueue?.length, 1);
  assert.equal(rec.nextState.trainingQueue?.[0].remainingDays, sim.TROOP_TRAINING_DAYS);
  assert.equal(rec.nextState.treasury, vnState.treasury - 12);
  assert.equal(rec.nextState.resourceInventory.rice, vnState.resourceInventory.rice - 8);
  assert.equal(rec.nextState.resourceInventory.iron, vnState.resourceInventory.iron - 4);
});

test('distance-based travel seconds, capital departure, AI-vs-AI war/trade movements, and promoting rich province to city', async () => {
  const sim = await import('./simulation');
  const cities = await import('../data/cities');

  // 1. Distance-based realistic travel duration in seconds
  const shortFoot = sim.computeTransportTravelSeconds(320, 'foot', [], true);
  const longFoot = sim.computeTransportTravelSeconds(2000, 'foot', [], true);
  assert.ok(shortFoot < longFoot, `Expected shortFoot (${shortFoot}) < longFoot (${longFoot})`);
  assert.ok(shortFoot >= 2);

  const shortWood = sim.computeTransportTravelSeconds(700, 'wooden_ship', [], false);
  const longWood = sim.computeTransportTravelSeconds(15000, 'wooden_ship', [], false);
  const longSteel = sim.computeTransportTravelSeconds(15000, 'ship', [], false);
  const longPlane = sim.computeTransportTravelSeconds(15000, 'plane', [], false);
  assert.ok(shortWood < longWood, `Expected shortWood (${shortWood}) < longWood (${longWood})`);
  assert.ok(longWood > longSteel && longSteel > longPlane);

  // 2. Capital-to-target distance (Hanoi -> Beijing vs centroid -> Beijing)
  let state = createInitialGameState(SAMPLE_SEEDS, '704', 'Nguyễn Minh');
  const vnCap = cities.getCountryCapitalCoords(state.countries['704']);
  assert.equal(vnCap.name, 'Hà Nội');
  assert.ok(Math.abs(vnCap.lat - 21.03) < 0.1);

  const bjProvince = {
    id: 'adm1-CN-bj',
    iso2: 'CN',
    name: 'Bắc Kinh',
    lon: 116.4,
    lat: 39.9,
    areaDeg2: 0.4,
    showAtDist: 10,
  };
  const invCn = sim.launchProvinceInvasion(state, '156', bjProvince, 'foot', {
    infantry: 200_000,
    artillery: 60,
  });
  assert.equal(invCn.ok, true);
  const expectedCapDist = sim.haversineDistanceKm(vnCap.lon, vnCap.lat, bjProvince.lon, bjProvince.lat);
  const expSecs = sim.computeTransportTravelSeconds(expectedCapDist, 'foot', state.research, true);
  assert.equal(invCn.nextState.expeditions[0].totalTravelSeconds, expSecs);

  // 3. AI-vs-AI war & trade movements spawn and resolve cleanly without altering player forces
  const spawned = sim.spawnAiWorldMovements(
    state,
    state.countries,
    [],
    [],
    1,
    () => 0.25,
    true,
  );
  assert.ok(spawned.newExpeditions.length >= 1, 'Expected at least 1 AI-vs-AI war expedition');
  assert.ok(spawned.newAid.length >= 1, 'Expected at least 1 AI-vs-AI trade/aid convoy');
  const aiWar = spawned.newExpeditions[0];
  assert.notEqual(aiWar.attackerCountryId, state.playerCountryId);
  assert.notEqual(aiWar.defenderCountryId, state.playerCountryId);

  // Also test escalating a foreign conflict via resolveConflict(..., 'war') launches AI-vs-AI expedition
  const foreignConflict = {
    id: 'cf-foreign-test',
    type: 'border' as const,
    title: 'Tranh chấp biên giới',
    countryAId: '156',
    countryBId: '356',
    severity: 'high' as const,
    description: 'Căng thẳng leo thang',
    createdDateStr: '01/01/1000',
    resolved: false,
  };
  let aiWarState = {
    ...state,
    conflicts: [foreignConflict],
    expeditions: [...spawned.newExpeditions],
    aidShipments: [...spawned.newAid],
  };
  const escalated = sim.resolveConflict(aiWarState, 'cf-foreign-test', 'war');
  assert.equal(escalated.ok, true);
  assert.ok(
    escalated.nextState.expeditions.some(
      (ex) =>
        ex.attackerCountryId !== state.playerCountryId &&
        ex.defenderCountryId !== state.playerCountryId &&
        (ex.attackerCountryId === '156' || ex.attackerCountryId === '356'),
    ),
  );

  // Advance enough seconds to resolve AI-vs-AI expedition cleanly without touching player military
  const playerInfBefore = escalated.nextState.military.infantry;
  const maxExpSec = Math.max(10, ...escalated.nextState.expeditions.map((e) => e.totalTravelSeconds));
  const stepped = sim.stepMovementsTick(escalated.nextState, maxExpSec + 5, () => 0.4);
  assert.equal(stepped.military.infantry, playerInfBefore);
  assert.ok(
    stepped.expeditions.every((ex) => ex.status !== 'in_transit'),
    'All expedited movements resolve cleanly after totalTravelSeconds elapse',
  );

  // 4. Promote rich province to city boosts daily income (+$4/day * modeMult) & GDP, rejects poor/medium
  const vnRichProvince = {
    id: 'adm1-VN-hcm',
    iso2: 'VN',
    name: 'TP. Hồ Chí Minh',
    lon: 106.7,
    lat: 10.8,
    areaDeg2: 0.25,
    showAtDist: 12,
  };
  const vnPoorProvince = {
    id: 'adm1-VN-lc',
    iso2: 'VN',
    name: 'Lai Châu',
    lon: 103.4,
    lat: 22.4,
    areaDeg2: 0.7,
    showAtDist: 10,
  };

  const failPoor = sim.promoteProvinceToCity(state, vnPoorProvince, 'poor');
  assert.equal(failPoor.ok, false);

  const failMedium = sim.promoteProvinceToCity(state, vnRichProvince, 'medium');
  assert.equal(failMedium.ok, false);

  const baseNetIncome = getDailyNetIncomeUsd(state);
  const baseGdp = state.countries['704'].gdpB;
  const promoted = sim.promoteProvinceToCity(state, vnRichProvince, 'rich');
  assert.equal(promoted.ok, true);
  assert.equal(promoted.nextState.treasury, Number((state.treasury - sim.PROMOTE_CITY_COST_USD).toFixed(2)));
  assert.equal(promoted.nextState.promotedCities.length, 1);
  assert.equal(promoted.nextState.promotedCities[0].provinceId, vnRichProvince.id);
  assert.ok(promoted.nextState.countries['704'].gdpB > baseGdp);

  const boostedNetIncome = getDailyNetIncomeUsd(promoted.nextState);
  assert.ok(
    Math.abs(boostedNetIncome - baseNetIncome - sim.PROMOTE_CITY_DAILY_BONUS_USD) < 0.05,
    `Expected daily net income increase of +$4, got ${boostedNetIncome - baseNetIncome}`,
  );

  // Duplicate promotion rejected
  const dupPromote = sim.promoteProvinceToCity(promoted.nextState, vnRichProvince, 'rich');
  assert.equal(dupPromote.ok, false);
});

test('17. 3-slot research queue, unlimited construction, existing city protection, tech-gated factories & capacities, conquered nation map', async () => {
  const sim = await import('./simulation');
  const tech = await import('../data/techAndMilitary');
  const resMod = await import('../data/countryResources');

  let state = createInitialGameState(SAMPLE_SEEDS, '704', 'Nguyễn Minh', 'standard');
  state = {
    ...state,
    treasury: 50_000,
    date: { year: 2025, month: 1, day: 1 },
    hydroDams: 20,
    thermalPlants: 20,
    resourceInventory: {
      ...state.resourceInventory,
      stone: 2000,
      wood: 2000,
      iron: 2000,
      coal: 2000,
      rice: 2000,
      crops: 2000,
      oil: 500,
      gold: 500,
      aluminum: 500,
      copper: 500,
      steel: 500,
    },
  };

  // A. All research techs capped at maxLevel = 5
  assert.ok(state.research.every((r) => r.maxLevel === 5), 'All techs must have maxLevel 5');

  // B. 3-slot consecutive research queue (max 3 total, auto-advance, cancel refund)
  // copper = 12 days, plastic = 14 days, propeller = 12 days, steel-frame = 14 days (all minYear 1000, prereqIds [])
  const r1 = sim.startResearchProject(state, 'copper');
  assert.equal(r1.ok, true);
  assert.equal(r1.nextState.activeResearchId, 'copper');

  const r2 = sim.startResearchProject(r1.nextState, 'plastic');
  assert.equal(r2.ok, true);
  assert.deepEqual(r2.nextState.researchQueue, ['plastic']);

  const r3 = sim.startResearchProject(r2.nextState, 'propeller');
  assert.equal(r3.ok, true);
  assert.deepEqual(r3.nextState.researchQueue, ['plastic', 'propeller']);

  const r4 = sim.startResearchProject(r3.nextState, 'steel-frame');
  assert.equal(r4.ok, false, '4th consecutive research slot should be rejected');

  const cancelled = sim.cancelQueuedResearch(r3.nextState, 'propeller');
  assert.equal(cancelled.ok, true);
  assert.deepEqual(cancelled.nextState.researchQueue, ['plastic']);
  assert.ok(cancelled.nextState.treasury > r3.nextState.treasury);

  // Advance days until 'copper' finishes -> 'plastic' auto-promotes to activeResearchId
  let adv = cancelled.nextState;
  for (let i = 0; i < 16; i++) {
    adv = stepSimulationDay(adv, () => 0.99);
    if (adv.activeResearchId === 'plastic') break;
  }
  assert.equal(adv.activeResearchId, 'plastic');
  assert.deepEqual(adv.researchQueue, []);

  // C. Unlimited construction queue
  let qState = state;
  for (let i = 0; i < 8; i++) {
    const b = buildFacility(qState, 'iron');
    assert.equal(b.ok, true);
    qState = b.nextState;
  }
  assert.equal(qState.constructionQueue.length, 8);

  // D. New real-world resources & tech-gating
  for (const k of ['gold', 'aluminum', 'copper', 'steel'] as const) {
    assert.ok(RESOURCE_TYPES.includes(k));
  }
  assert.equal(buildFacility(state, 'gold').ok, false, 'Gold mine blocked before Lv 1 tech');
  assert.equal(buildFacility(state, 'shipyard').ok, false, 'Shipyard blocked before Lv 1 tech');
  assert.equal(
    sim.buildFacility(state, 'plastic').ok,
    false,
    'Plastic factory blocked before Lv 1 tech',
  );
  assert.equal(
    sim.startProductionOrder(state, 'ship', 1).ok,
    false,
    'Ship production blocked before Lv 1 tech',
  );
  assert.ok(resMod.getCountryDeposits('704', 106, 16, 'Đông Nam Á', 'medium').length >= 4);

  // E. Production duration reduction (-2 months = 60 days per level above 1, max Lv 5)
  assert.equal(tech.computeProductionDurationDays(24, 1), 720); // 2 years
  assert.equal(tech.computeProductionDurationDays(24, 2), 660); // -2 months
  assert.equal(tech.computeProductionDurationDays(24, 5), 480); // max level 5
  assert.equal(tech.computeProductionDurationDays(60, 1), 1800); // 5 years for missile
  assert.equal(tech.computeProductionDurationDays(60, 5), 1560);

  // F. Infrastructure build times & capacities (Shipyard 5m/2 ships, Aircraft Factory 5m/5 planes, Airport 1y, Missile Factory 2y/1 missile)
  assert.equal(tech.INFRASTRUCTURE_DEFS.shipyard.buildDays, 150);
  assert.equal(tech.INFRASTRUCTURE_DEFS.aircraft_factory.buildDays, 150);
  assert.equal(tech.INFRASTRUCTURE_DEFS.airport.buildDays, 360);
  assert.equal(tech.INFRASTRUCTURE_DEFS.missile_factory.buildDays, 720);

  const unlockedState = {
    ...state,
    research: state.research.map((r) => ({ ...r, level: 2, completed: true })),
  };
  // Without shipyard -> ship fails
  assert.equal(sim.startProductionOrder(unlockedState, 'ship', 1).ok, false);
  // With 1 shipyard -> allows 2 ships, blocks 3rd
  const withShipyard = {
    ...unlockedState,
    infrastructure: { ...unlockedState.infrastructure, shipyard: 1 },
  };
  const ship1 = sim.startProductionOrder(withShipyard, 'ship', 2);
  assert.equal(ship1.ok, true);
  assert.equal(ship1.nextState.productionQueue[0].totalDays, 660); // Lv 2 -> 24 - 2 = 22 months
  assert.equal(sim.startProductionOrder(ship1.nextState, 'ship', 1).ok, false);

  // Plane requires aircraft_factory AND airport
  const noAirport = {
    ...unlockedState,
    infrastructure: { ...unlockedState.infrastructure, aircraft_factory: 1, airport: 0 },
  };
  assert.equal(sim.startProductionOrder(noAirport, 'plane', 1).ok, false);
  const withAirport = {
    ...noAirport,
    infrastructure: { ...noAirport.infrastructure, airport: 1 },
  };
  const plane1 = sim.startProductionOrder(withAirport, 'plane', 1);
  assert.equal(plane1.ok, true);

  // Missile requires missile_factory (1 per factory)
  const withMissileFac = {
    ...unlockedState,
    infrastructure: { ...unlockedState.infrastructure, missile_factory: 1 },
  };
  const mis1 = sim.startProductionOrder(withMissileFac, 'missile', 1);
  assert.equal(mis1.ok, true);
  assert.equal(mis1.nextState.productionQueue[0].totalDays, 1740); // Lv 2 -> 60 - 2 = 58 months
  assert.equal(sim.startProductionOrder(mis1.nextState, 'missile', 1).ok, false);

  // G. Existing city cannot be promoted again
  const vnProvs = [
    {
      id: 'vn-hanoi',
      iso2: 'VN',
      name: 'Hà Nội',
      lon: 105.85,
      lat: 21.03,
      areaDeg2: 0.3,
      showAtDist: 10,
      isCapitalProvince: true,
    },
    {
      id: 'vn-danang',
      iso2: 'VN',
      name: 'Đà Nẵng',
      lon: 108.2,
      lat: 16.05,
      areaDeg2: 0.2,
      showAtDist: 10,
    },
  ];
  const econMap = computeCountryProvincesEconomy(state.countries['704'], vnProvs, state);
  assert.equal(econMap['vn-hanoi'].isExistingCity, true);
  assert.equal(
    sim.promoteProvinceToCity(state, vnProvs[0], 'rich', true).ok,
    false,
    'Existing city must not be promotable',
  );

  // H. Conquered nation mapping
  const conqueredMap = sim.getConqueredCountriesMap(
    [
      {
        provinceId: 'kh-1',
        name: 'Phnom Penh',
        originalCountryId: '116',
        originalIso2: 'KH',
        lon: 104.9,
        lat: 11.55,
        wealthTier: 'medium',
        dailyIncomeUsd: 2,
        loyalty: 80,
        foodNeed: 20,
        resourceNeed: 20,
        moneyNeed: 20,
        capturedDateStr: '01/01/1000',
        integrated: false,
        rebellionCount: 0,
      },
    ],
    state.countries,
    {
      KH: [
        {
          id: 'kh-1',
          iso2: 'KH',
          name: 'Phnom Penh',
          lon: 104.9,
          lat: 11.55,
          areaDeg2: 0.2,
          showAtDist: 10,
        },
      ],
    },
    '704',
  );
  assert.equal(conqueredMap['116'], '704');
});

test('USD K/M/B/T formatting, UN Council permanent (>=3) vs non-permanent (relation > 70 & yes > no), all 6 bans, appeals, embassies, and AI world autonomy', async () => {
  const sim = await import('./simulation');

  // 1. USD formatting K / M / B / T
  assert.equal(sim.formatUsd(500), '$500');
  assert.equal(sim.formatUsd(1_000), '$1K');
  assert.equal(sim.formatUsd(1_500_000), '$1.5M');
  assert.equal(sim.formatUsd(2_000_000_000), '$2B');
  assert.equal(sim.formatUsd(3_500_000_000_000), '$3.5T');
  assert.equal(sim.formatGdpUsd(468), '$468B');
  assert.equal(sim.formatGdpUsd(1_250), '$1.25T');

  const COUNCIL_SEEDS = [
    ...SAMPLE_SEEDS,
    { id: '250', rawName: 'France', centroidLon: 2.35, centroidLat: 46.6 },
    { id: '826', rawName: 'United Kingdom', centroidLon: -1.5, centroidLat: 52.5 },
  ];

  // Initial treasury stays exact $500
  let state = createInitialGameState(COUNCIL_SEEDS, '704', 'Nguyễn Minh');
  assert.equal(state.treasury, 500);

  // 2. Embassy construction (+12 relation, sets hasEmbassy)
  const relPreEmb = state.countries['250'].relation;
  const embRes = sim.buildEmbassy(state, '250');
  assert.equal(embRes.ok, true);
  assert.equal(embRes.nextState.countries['250'].hasEmbassy, true);
  assert.equal(embRes.nextState.countries['250'].relation, Math.min(100, relPreEmb + 12));
  state = embRes.nextState;

  // 3. Council voting rules: Permanent (>= 3 votes out of 5 P5; agrees iff relation > 70)
  // Default relations are 50 -> P5 won't have 3 yes votes -> fails
  const lowEval = sim.evaluateCouncilVotes(state, 'permanent', '704', '116', 'yes');
  assert.equal(lowEval.ballots.length, 5);
  assert.equal(lowEval.passed, false);

  // Raise 3 P5 countries (840, 826, 250) relation > 70 -> passes with >= 3 votes
  const highP5State: typeof state = {
    ...state,
    diplomaticPoints: 200,
    treasury: 5000,
    countries: {
      ...state.countries,
      '840': { ...state.countries['840'], relation: 75 },
      '826': { ...state.countries['826'], relation: 72 },
      '250': { ...state.countries['250'], relation: 80 },
      '643': { ...state.countries['643'], relation: 50 },
      '156': { ...state.countries['156'], relation: 50 },
    },
  };
  const highP5Eval = sim.evaluateCouncilVotes(highP5State, 'permanent', '704', '116', 'yes');
  assert.ok(highP5Eval.yesVotes >= 3);
  assert.equal(highP5Eval.passed, true);

  // Non-permanent (All nations): agrees iff relation > 70, passes iff yesVotes > noVotes
  const nonPermFail = sim.evaluateCouncilVotes(highP5State, 'non_permanent', '704', '116', 'yes');
  assert.equal(nonPermFail.passed, nonPermFail.yesVotes > nonPermFail.noVotes);

  const allAgreeCountries = Object.fromEntries(
    Object.entries(highP5State.countries).map(([id, c]) => [id, { ...c, relation: 75 }]),
  );
  const nonPermPass = sim.evaluateCouncilVotes(
    { ...highP5State, countries: allAgreeCountries },
    'non_permanent',
    '704',
    '116',
    'yes',
  );
  assert.ok(nonPermPass.yesVotes > nonPermPass.noVotes);
  assert.equal(nonPermPass.passed, true);

  // Propose war_ban against 116 via permanent chamber -> enters 20-day P5 deliberation, then activates ban on day 20
  const proposeWarBan = sim.proposeCouncilResolution(highP5State, 'permanent', 'war_ban', '116');
  assert.equal(proposeWarBan.ok, true);
  assert.equal(proposeWarBan.passed, false);
  assert.equal(proposeWarBan.nextState.councilProposals[0].deadlineDays, sim.PERMANENT_DELIBERATION_DAYS);
  assert.equal(sim.hasActiveBan(proposeWarBan.nextState, '116', 'war_ban'), false);
  let warBanWaitState = proposeWarBan.nextState;
  for (let d = 0; d < sim.PERMANENT_DELIBERATION_DAYS; d++) {
    warBanWaitState = stepSimulationDay(warBanWaitState, () => 0.99);
  }
  assert.equal(sim.hasActiveBan(warBanWaitState, '116', 'war_ban'), true);

  // Now test each of the 6 bans enforced on player when player is targetCountryId ('704')
  const makeBannedState = (banType: import('../types/game').CouncilBanType) => ({
    ...highP5State,
    activeBans: [
      {
        id: `test-ban-${banType}`,
        banType,
        chamber: 'permanent' as const,
        proposerCountryId: '840',
        targetCountryId: '704',
        remainingDays: 100,
        title: `Lệnh cấm ${banType}`,
        dateStr: '01/01/1000',
      },
    ],
  });

  // 4a. war_ban blocks invasion
  const warBanned = makeBannedState('war_ban');
  const blockedInv = sim.launchProvinceInvasion(
    warBanned,
    '116',
    {
      id: 'kh-test',
      iso2: 'KH',
      name: 'Phnom Penh',
      lon: 104.9,
      lat: 11.55,
      areaDeg2: 1,
      showAtDist: 10,
    },
    'foot',
    { infantry: 10_000 },
  );
  assert.equal(blockedInv.ok, false);

  // 4b. research_ban blocks startResearchProject
  const resBanned = makeBannedState('research_ban');
  assert.equal(sim.startResearchProject(resBanned, 'eco-agri').ok, false);

  // 4c. military_ban reduces power & blocks recruit
  const basePower = sim.getPlayerMilitaryPower(highP5State).totalPower;
  const milBanned = makeBannedState('military_ban');
  assert.ok(sim.getPlayerMilitaryPower(milBanned).totalPower < basePower);
  assert.equal(sim.recruitMilitaryUnit(milBanned, 'infantry', 1000).ok, false);

  // 4d. embargo cuts income & blocks aid/trade
  const baseIncome = sim.getDailyNetIncomeUsd(highP5State);
  const embBanned = makeBannedState('embargo');
  assert.ok(sim.getDailyNetIncomeUsd(embBanned) < baseIncome);
  assert.equal(sim.sendAidToCountry(embBanned, '250', 'money', 20).ok, false);
  assert.equal(sim.performDiplomaticAction(embBanned, '250', 'trade').ok, false);

  // 4e. production_ban (CẤM SẢN XUẤT VŨ KHÍ) allows civilian farms/factories but blocks weapons/military facilities & weapon orders
  const rawProdBanned = makeBannedState('production_ban');
  const prodBanned = {
    ...rawProdBanned,
    resourceInventory: { ...rawProdBanned.resourceInventory, stone: 500, wood: 500 },
  };
  assert.equal(sim.buildFacility(prodBanned, 'rice').ok, true);
  assert.equal(sim.buildFacility(prodBanned, 'missile_factory').ok, false);
  assert.equal(sim.startProductionOrder(prodBanned, 'missile', 1).ok, false);
  assert.equal(sim.recruitMilitaryUnit(prodBanned, 'tank', 1).ok, false);

  // 4f. economic_ban cuts daily income
  const ecoBanned = makeBannedState('economic_ban');
  assert.ok(sim.getDailyNetIncomeUsd(ecoBanned) < baseIncome);

  // 5. Appeal council ban in Permanent chamber takes 20 days and succeeds when P5 relations > 70
  const appealRes = sim.appealCouncilBan(warBanned, 'test-ban-war_ban', 'permanent');
  assert.equal(appealRes.ok, true);
  assert.equal(appealRes.lifted, false);
  let appealWaitState = appealRes.nextState;
  for (let d = 0; d < sim.PERMANENT_DELIBERATION_DAYS; d++) {
    appealWaitState = stepSimulationDay(appealWaitState, () => 0.99);
  }
  assert.equal(sim.hasActiveBan(appealWaitState, '704', 'war_ban'), false);

  // 6. Permanent Council forbids player yes/no vote (only P5 decide via relation with proposer); Non-Permanent allows player vote
  const stateWithInbox: typeof state = {
    ...highP5State,
    councilProposals: [
      {
        id: 'prop-test-1',
        chamber: 'permanent',
        banType: 'embargo',
        proposerCountryId: '840',
        targetCountryId: '156',
        title: 'Test embargo',
        description: 'Căng thẳng thương mại song phương.',
        createdDateStr: '01/01/1000',
        playerVote: null,
        deadlineDays: 3,
        resolved: false,
      },
      {
        id: 'prop-test-nonperm',
        chamber: 'non_permanent',
        banType: 'economic_ban',
        proposerCountryId: '840',
        targetCountryId: '156',
        title: 'Test economic ban',
        description: 'Trừng phạt kinh tế đa phương.',
        createdDateStr: '01/01/1000',
        playerVote: null,
        deadlineDays: 3,
        resolved: false,
      },
    ],
    aiRequests: [
      {
        id: 'req-test-1',
        fromCountryId: '250',
        kind: 'trade',
        title: 'Pháp đề nghị Thương mại',
        description: 'Ký hiệp định thương mại song phương.',
        dateStr: '01/01/1000',
        resolved: false,
      },
    ],
  };

  // Player CANNOT vote yes/no on a permanent council proposal
  const blockedPermVote = sim.voteOnCouncilProposal(stateWithInbox, 'prop-test-1', 'yes');
  assert.equal(blockedPermVote.ok, false);
  assert.equal(blockedPermVote.nextState.councilProposals[0].resolved, false);

  // Even when player IS a P5 member (e.g. '840'), permanent evaluation ignores playerVoteOverride and uses bilateral relation with proposer ('643' -> '840')
  const playerAsUsaLowRel = {
    ...highP5State,
    playerCountryId: '840',
    countries: {
      ...highP5State.countries,
      '643': { ...highP5State.countries['643'], relation: 35 },
    },
  };
  const usaEvalNo = sim.evaluateCouncilVotes(playerAsUsaLowRel, 'permanent', '643', '116', 'yes');
  const usaBallot = usaEvalNo.ballots.find((b) => b.countryId === '840');
  assert.equal(usaBallot?.relation, 35);
  assert.equal(usaBallot?.votedYes, false);

  // Permanent proposal cannot be finalized early while deadlineDays > 0
  const earlyFinalize = sim.finalizePermanentCouncilProposal(stateWithInbox, 'prop-test-1');
  assert.equal(earlyFinalize.ok, false);

  // Permanent proposal resolves purely from the 5 P5 members' relation with the requesting country once 20 days finish (deadlineDays <= 0)
  const readyStateForFinalize = {
    ...stateWithInbox,
    councilProposals: stateWithInbox.councilProposals.map((p) =>
      p.id === 'prop-test-1' ? { ...p, deadlineDays: 0 } : p,
    ),
  };
  const finalizeP5Res = sim.finalizePermanentCouncilProposal(readyStateForFinalize, 'prop-test-1');
  assert.equal(finalizeP5Res.ok, true);
  assert.equal(finalizeP5Res.nextState.councilProposals[0].resolved, true);
  assert.equal(finalizeP5Res.nextState.councilProposals[0].playerVote, null);

  // Player CAN vote yes/no on a non-permanent council proposal
  const voteRes = sim.voteOnCouncilProposal(finalizeP5Res.nextState, 'prop-test-nonperm', 'yes');
  assert.equal(voteRes.ok, true);
  assert.equal(voteRes.nextState.councilProposals[1].resolved, true);
  assert.equal(voteRes.nextState.councilProposals[1].playerVote, 'yes');

  const aiReqRes = sim.respondToAiRequest(voteRes.nextState, 'req-test-1', true);
  assert.equal(aiReqRes.ok, true);
  assert.equal(aiReqRes.nextState.countries['250'].hasTradePact, true);

  // 7. Autonomous AI world progression grows AI economies/military over simulated days
  let autoState = createInitialGameState(COUNCIL_SEEDS, '704', 'Nguyễn Minh');
  const usaMilBefore = autoState.countries['840'].militaryPower;
  for (let d = 0; d < 20; d++) {
    autoState = stepSimulationDay(autoState, () => 0.15);
  }
  assert.ok(
    autoState.countries['840'].militaryPower > usaMilBefore,
    'AI nations should autonomously grow their military power over time',
  );
  assert.ok(
    autoState.aiRequests.length > 0 || autoState.councilProposals.length > 0,
    'Autonomous AI nations should generate diplomatic requests or council proposals over time',
  );
});

test('19. strict chamber separation, 5 ban durations, non-permanent invasion authorization (-20 penalty prevention), and country merger', async () => {
  const sim = await import('./simulation');

  const MERGE_SEEDS = [
    ...SAMPLE_SEEDS,
    { id: '250', rawName: 'France', centroidLon: 2.35, centroidLat: 46.6 },
    { id: '826', rawName: 'United Kingdom', centroidLon: -1.5, centroidLat: 52.5 },
  ];

  // 1. Strictly separate Permanent vs Non-Permanent bans
  for (const b of sim.PERMANENT_BAN_TYPES) {
    assert.equal(sim.isBanAllowedInChamber('permanent', b), true);
    assert.equal(sim.isBanAllowedInChamber('non_permanent', b), b === 'war_ban');
  }
  for (const b of sim.NON_PERMANENT_BAN_TYPES) {
    assert.equal(sim.isBanAllowedInChamber('non_permanent', b), true);
    assert.equal(sim.isBanAllowedInChamber('permanent', b), b === 'war_ban');
  }

  // 2. All 5 duration options exist: 5m (150), 15m (450), 5y (1800), 10y (3600), 20y (7200)
  assert.deepEqual(
    sim.COUNCIL_DURATION_OPTIONS.map((d) => d.days),
    [150, 450, 1800, 3600, 7200],
  );

  let state = createInitialGameState(MERGE_SEEDS, '704', 'Nguyễn Minh');
  const friendlyCountries = Object.fromEntries(
    Object.entries(state.countries).map(([id, c]) => [id, { ...c, relation: 80 }]),
  );
  state = {
    ...state,
    treasury: 2000,
    diplomaticPoints: 300,
    countries: friendlyCountries,
  };

  // Cross-chamber exclusive proposals are rejected
  assert.equal(sim.proposeCouncilResolution(state, 'permanent', 'production_ban', '116', 450).ok, false);
  assert.equal(sim.proposeCouncilResolution(state, 'non_permanent', 'embargo', '116', 450).ok, false);

  // Valid chamber proposals queue 20-day P5 deliberation for permanent, and immediate vote for non_permanent
  const permBan = sim.proposeCouncilResolution(state, 'permanent', 'embargo', '156', 7200); // 20 years
  assert.equal(permBan.ok, true);
  assert.equal(permBan.passed, false);
  assert.equal(permBan.nextState.councilProposals[0].deadlineDays, sim.PERMANENT_DELIBERATION_DAYS);
  assert.equal(permBan.nextState.councilProposals[0].durationDays, 7200);

  let afterPermWait = permBan.nextState;
  for (let d = 0; d < sim.PERMANENT_DELIBERATION_DAYS; d++) {
    afterPermWait = stepSimulationDay(afterPermWait, () => 0.99);
  }
  const embargoBan = afterPermWait.activeBans.find(
    (b) => b.targetCountryId === '156' && b.banType === 'embargo',
  );
  assert.ok(embargoBan);
  assert.equal(embargoBan.remainingDays, 7200);

  const nonPermBan = sim.proposeCouncilResolution(
    afterPermWait,
    'non_permanent',
    'economic_ban',
    '364',
    150, // 5 months
  );
  assert.equal(nonPermBan.ok, true);
  assert.equal(nonPermBan.passed, true);
  const econBan = nonPermBan.nextState.activeBans.find(
    (b) => b.targetCountryId === '364' && b.banType === 'economic_ban',
  );
  assert.ok(econBan);
  assert.equal(econBan.remainingDays, 150);

  // 3. Unauthorized invasion applies -20 relation across third-party nations; authorized invasion avoids penalty
  const khProv = {
    id: 'adm1-KH-pp-auth',
    iso2: 'KH',
    name: 'Phnom Penh',
    lon: 104.9,
    lat: 11.55,
    areaDeg2: 0.4,
    showAtDist: 10,
  };
  const thirdPartyBefore = state.countries['250'].relation;
  const unauthInv = sim.launchProvinceInvasion(state, '116', khProv, 'foot', { infantry: 50_000 });
  assert.equal(unauthInv.ok, true);
  assert.equal(
    unauthInv.nextState.countries['250'].relation,
    thirdPartyBefore - sim.UNAUTHORIZED_INVASION_RELATION_PENALTY,
  );

  // Now authorize invasion of '116' in Non-Permanent chamber for 5 years (1800 days)
  const authRes = sim.proposeInvasionAuthorization(state, '116', 1800);
  assert.equal(authRes.ok, true);
  assert.equal(authRes.passed, true);
  assert.equal(sim.hasAuthorizedInvasion(authRes.nextState, '116'), true);
  assert.equal(authRes.nextState.authorizedInvasions[0].remainingDays, 1800);

  const authInv = sim.launchProvinceInvasion(
    authRes.nextState,
    '116',
    khProv,
    'foot',
    { infantry: 50_000 },
  );
  assert.equal(authInv.ok, true);
  assert.equal(
    authInv.nextState.countries['250'].relation,
    thirdPartyBefore,
    'Authorized invasion must NOT deduct -20 relation from third-party countries',
  );

  // 4. Country merger depends on relation & relative strength -> unifies into 1 nation
  const lowRelMerge = sim.proposeCountryMerger(
    {
      ...state,
      countries: {
        ...state.countries,
        '116': { ...state.countries['116'], relation: 45 },
      },
    },
    '116',
    [khProv],
  );
  assert.equal(lowRelMerge.merged, false);

  const readyState: typeof state = {
    ...state,
    military: { ...state.military, infantry: 1_500_000, artillery: 500 },
    countries: {
      ...state.countries,
      '116': {
        ...state.countries['116'],
        relation: 90,
        hasAlliance: true,
        hasEmbassy: true,
        hasTradePact: true,
        militaryPower: 100_000,
      },
    },
  };
  readyState.countries['704'] = {
    ...readyState.countries['704'],
    militaryPower: sim.getPlayerMilitaryPower(readyState).totalPower,
  };

  const readiness = sim.evaluateMergerReadiness(readyState, '116');
  assert.equal(readiness.eligible, true);
  assert.ok(readiness.score >= readiness.threshold);

  const gdpBefore = readyState.countries['704'].gdpB;
  const popBefore = readyState.countries['704'].populationM;
  const mergeRes = sim.proposeCountryMerger(readyState, '116', [khProv]);
  assert.equal(mergeRes.ok, true);
  assert.equal(mergeRes.merged, true);
  assert.equal(mergeRes.nextState.countries['116'].mergedIntoCountryId, '704');
  assert.equal(mergeRes.nextState.mergedCountryIds.includes('116'), true);
  assert.ok(mergeRes.nextState.countries['704'].gdpB > gdpBefore);
  assert.ok(mergeRes.nextState.countries['704'].populationM > popBefore);
  assert.equal(mergeRes.nextState.occupiedProvinces.some((p) => p.provinceId === khProv.id && p.integrated), true);

  const conquered = sim.getConqueredCountriesMap(
    mergeRes.nextState.occupiedProvinces,
    mergeRes.nextState.countries,
    { KH: [khProv] },
    '704',
  );
  assert.equal(conquered['116'], '704');
});

test('20. random 5 good-relations nations at start, expanded foreign aid, and autonomous AI research & construction', async () => {
  const sim = await import('./simulation');

  const MANY_SEEDS = Array.from({ length: 24 }, (_, idx) => {
    const id = idx === 0 ? '704' : String(900 + idx);
    return {
      id,
      rawName: idx === 0 ? 'Vietnam' : `Nation ${idx}`,
      centroidLon: -80 + idx * 7,
      centroidLat: -20 + (idx % 6) * 8,
    };
  });

  // 1. 5 random non-player countries start with good relations (>= 75)
  const initState = createInitialGameState(MANY_SEEDS, '704', 'Nguyễn Minh', 'standard', {
    rng: () => 0.42,
  });
  const goodFriends = Object.values(initState.countries).filter(
    (c) => c.id !== '704' && c.relation >= 75,
  );
  assert.equal(goodFriends.length, 5, 'Should assign good relations to 5 random countries');

  // 2. Expanded foreign aid: industrial stock, military units, diplomatic advisors
  const targetId = '901';
  const richAidState = {
    ...initState,
    diplomaticPoints: 50,
    industrialStock: {
      ...initState.industrialStock,
      plastic: 20,
    },
    military: {
      ...initState.military,
      infantry: 20_000,
    },
  };
  const indAid = sim.sendAidToCountry(richAidState, targetId, 'industrial', 5, 'rice', 'plastic');
  assert.equal(indAid.ok, true);
  assert.equal(indAid.nextState.industrialStock.plastic, 15);
  assert.ok(indAid.nextState.countries[targetId].relation > richAidState.countries[targetId].relation);

  const milAid = sim.sendAidToCountry(indAid.nextState, targetId, 'military', 200, 'rice', 'infantry');
  assert.equal(milAid.ok, true);
  assert.equal(milAid.nextState.military.infantry, 19_800);
  assert.ok(milAid.nextState.countries[targetId].militaryPower > indAid.nextState.countries[targetId].militaryPower);

  const dipAid = sim.sendAidToCountry(milAid.nextState, targetId, 'diplomatic', 5, 'rice');
  assert.equal(dipAid.ok, true);
  assert.equal(dipAid.nextState.diplomaticPoints, 45);
  assert.ok(dipAid.nextState.countries[targetId].growthRate >= milAid.nextState.countries[targetId].growthRate);

  // 3. Autonomous AI research and construction progress over 40 simulated days
  let aiState = initState;
  for (let d = 0; d < 40; d++) {
    aiState = stepSimulationDay(aiState, () => 0.25);
  }
  const progressedAi = Object.values(aiState.countries).filter(
    (c) =>
      c.id !== '704' &&
      ((c.aiCompletedTechIds && c.aiCompletedTechIds.length > 0) || Boolean(c.aiLastBuildSummary)),
  );
  assert.ok(
    progressedAi.length >= 5,
    'AI nations should autonomously complete technologies and construct facilities',
  );
});

test('21. AI autonomous relation improvement across nations, bilateral council evaluation, and global war ban in both chambers', async () => {
  const sim = await import('./simulation');

  const MANY_SEEDS = Array.from({ length: 24 }, (_, idx) => {
    const id =
      idx === 0
        ? '704'
        : idx === 1
          ? '840'
          : idx === 2
            ? '156'
            : idx === 3
              ? '643'
              : idx === 4
                ? '250'
                : idx === 5
                  ? '826'
                  : String(900 + idx);
    return {
      id,
      rawName: `Nation ${id}`,
      centroidLon: -80 + idx * 7,
      centroidLat: -20 + (idx % 6) * 8,
    };
  });

  let state = createInitialGameState(MANY_SEEDS, '704', 'Nguyễn Minh', 'standard', {
    rng: () => 0.3,
  });

  // 1. AI autonomously improves relations with all nations (player + bilateral AI-AI)
  const initialPlayerRelSum = Object.values(state.countries)
    .filter((c) => c.id !== '704')
    .reduce((acc, c) => acc + c.relation, 0);

  for (let d = 0; d < 25; d++) {
    state = stepSimulationDay(state, () => 0.85);
  }
  const afterPlayerRelSum = Object.values(state.countries)
    .filter((c) => c.id !== '704')
    .reduce((acc, c) => acc + c.relation, 0);
  const bilateralKeys = Object.keys(state.bilateralRelations || {});
  const boostedDipCountries = Object.values(state.countries).filter(
    (c) => c.id !== '704' && (c.aiDiplomacyBonus || 0) > 0,
  );

  assert.ok(afterPlayerRelSum > initialPlayerRelSum, 'AI should autonomously raise player relations');
  assert.ok(bilateralKeys.length > 0, 'AI should autonomously raise bilateral AI-to-AI relations');
  assert.ok(boostedDipCountries.length > 0, 'AI countries should gain aiDiplomacyBonus');

  // 2. Council evaluation checks bilateral relation between requesting country (proposer) and voters
  const lowBaseCountries = Object.fromEntries(
    Object.entries(state.countries).map(([id, c]) => [
      id,
      { ...c, relation: 50, aiDiplomacyBonus: 0, ideology: id === '156' ? ('socialist' as const) : ('republic' as const) },
    ]),
  );
  const lowEvalState = {
    ...state,
    treasury: 2000,
    diplomaticPoints: 200,
    countries: lowBaseCountries,
    organizations: [],
    bilateralRelations: {},
  };
  const beforeBoostEval = sim.evaluateCouncilVotes(lowEvalState, 'permanent', '156', '910');
  const usaBallotBefore = beforeBoostEval.ballots.find((b) => b.countryId === '840');
  assert.ok(usaBallotBefore);
  assert.equal(usaBallotBefore.votedYes, false, 'Without bilateral boost, cross-bloc relation <= 70 votes No');

  const boostedEvalState = {
    ...lowEvalState,
    bilateralRelations: {
      '156:840': 45,
    },
  };
  const afterBoostEval = sim.evaluateCouncilVotes(boostedEvalState, 'permanent', '156', '910');
  const usaBallotAfter = afterBoostEval.ballots.find((b) => b.countryId === '840');
  assert.ok(usaBallotAfter);
  assert.equal(usaBallotAfter.votedYes, true, 'P5 member with boosted bilateral relation to proposer votes Yes');

  // 3. Global war_ban in Non-Permanent forbids ALL countries from warring until expired
  const councilTestState = {
    ...state,
    treasury: 2000,
    diplomaticPoints: 200,
    countries: Object.fromEntries(
      Object.entries(state.countries).map(([id, c]) => [
        id,
        { ...c, relation: 88, aiDiplomacyBonus: 10 },
      ]),
    ),
  };
  const warBanRes = sim.proposeCouncilResolution(
    councilTestState,
    'non_permanent',
    'war_ban',
    '156',
    150,
  );
  assert.equal(warBanRes.ok, true);
  assert.equal(warBanRes.passed, true);
  assert.equal(warBanRes.nextState.activeBans.some((b) => b.banType === 'war_ban' && b.chamber === 'non_permanent'), true);
  assert.equal(sim.hasActiveBan(warBanRes.nextState, '704', 'war_ban'), true);
  assert.equal(sim.hasActiveBan(warBanRes.nextState, '910', 'war_ban'), true);

  // Blocks both invasion authorization and launching wars while active
  const blockedAuth = sim.proposeInvasionAuthorization(warBanRes.nextState, '910', 150);
  assert.equal(blockedAuth.ok, false);

  const blockedInv = sim.launchProvinceInvasion(
    warBanRes.nextState,
    '910',
    {
      id: 'p-910',
      iso2: 'ZZ',
      name: 'Test Prov',
      lon: 10,
      lat: 10,
      areaDeg2: 0.4,
      showAtDist: 10,
    },
    'foot',
    { infantry: 10000 },
  );
  assert.equal(blockedInv.ok, false);
});

test('20. realistic power plant build costs, coal/food consumption, aid requests by relation, and natural disasters', async () => {
  const sim = await import('./simulation');

  // 1. Exact power plant costs & thermal coal consumption
  assert.deepEqual(POWER_PLANT_DEFS.thermal.buildResourceCost, {
    stone: 1500,
    wood: 700,
    iron: 200,
  });
  assert.equal(POWER_PLANT_DEFS.thermal.dailyCoalConsumption, 20);
  assert.deepEqual(POWER_PLANT_DEFS.hydro.buildResourceCost, {
    stone: 2500,
    wood: 1250,
    aluminum: 50,
    iron: 500,
  });
  assert.deepEqual(POWER_PLANT_DEFS.hydro.buildIndustrialCost, { engine: 4 });

  let state = createInitialGameState(SAMPLE_SEEDS, '704', 'Nguyễn Minh');
  // Hydro fails without 4 engines
  const hydroFail = buildFacility(
    {
      ...state,
      treasury: 5000,
      resourceInventory: {
        ...state.resourceInventory,
        stone: 5000,
        wood: 5000,
        aluminum: 500,
        iron: 2000,
        coal: 500,
      },
      industrialStock: { ...state.industrialStock, engine: 3 },
    },
    'hydro',
  );
  assert.equal(hydroFail.ok, false);

  // Hydro succeeds with 4 engines & deducts exact resources + engines
  const hydroOk = buildFacility(
    {
      ...state,
      treasury: 5000,
      resourceInventory: {
        ...state.resourceInventory,
        stone: 3000,
        wood: 2000,
        aluminum: 100,
        iron: 1000,
        coal: 500,
      },
      industrialStock: { ...state.industrialStock, engine: 5 },
    },
    'hydro',
  );
  assert.equal(hydroOk.ok, true);
  assert.equal(hydroOk.nextState.industrialStock.engine, 1);
  assert.equal(hydroOk.nextState.resourceInventory.stone, 500);
  assert.equal(hydroOk.nextState.resourceInventory.wood, 750);
  assert.equal(hydroOk.nextState.resourceInventory.aluminum, 50);
  assert.equal(hydroOk.nextState.resourceInventory.iron, 500);

  // Thermal plant deducts 1500 stone, 700 wood, 200 iron and burns 20 coal/day
  const thermalReady = buildFacility(
    {
      ...state,
      treasury: 5000,
      resourceInventory: {
        ...state.resourceInventory,
        stone: 2000,
        wood: 1000,
        iron: 500,
        coal: 500,
      },
    },
    'thermal',
  );
  assert.equal(thermalReady.ok, true);
  assert.equal(thermalReady.nextState.resourceInventory.stone, 500);
  assert.equal(thermalReady.nextState.resourceInventory.wood, 300);
  assert.equal(thermalReady.nextState.resourceInventory.iron, 300);

  const coalBurnState = {
    ...state,
    thermalPlants: 2,
    factories: { ...state.factories, coal: 0, rice: 0, crops: 0 },
    resourceInventory: { ...state.resourceInventory, coal: 200, rice: 10, crops: 10 },
    countries: {
      ...state.countries,
      '704': { ...state.countries['704'], populationM: 100 },
    },
  };
  const afterCoalAndPop = stepSimulationDay(coalBurnState, () => 0.99);
  // 2 thermal plants = 40 coal/day consumed -> 200 - 40 = 160
  assert.equal(afterCoalAndPop.resourceInventory.coal, 160);
  // 100M pop * 0.00002 = 0.002 rice & crops consumed/day
  assert.ok(afterCoalAndPop.resourceInventory.rice < 10);
  assert.ok(Math.abs((10 - afterCoalAndPop.resourceInventory.rice) - 0.002) < 1e-6);
  assert.ok(Math.abs((10 - afterCoalAndPop.resourceInventory.crops) - 0.002) < 1e-6);

  // 2. Aid Request from AI Country (depends on relation)
  const lowRelState = {
    ...state,
    countries: {
      ...state.countries,
      '840': { ...state.countries['840'], relation: 20 },
    },
  };
  const lowRelReq = sim.evaluateAidRequestPreview(lowRelState, '840', 'money');
  assert.equal(lowRelReq.eligible, false);

  const highRelState = {
    ...state,
    countries: {
      ...state.countries,
      '840': { ...state.countries['840'], relation: 90 },
    },
  };
  const highRelReq = sim.evaluateAidRequestPreview(highRelState, '840', 'food');
  assert.equal(highRelReq.eligible, true);
  assert.ok(highRelReq.chancePct >= 75);

  const aidReqRes = sim.requestAidFromCountry(highRelState, '840', 'food', () => 0.05);
  assert.equal(aidReqRes.ok, true);
  assert.equal(aidReqRes.accepted, true);
  assert.ok(aidReqRes.nextState.resourceInventory.rice > highRelState.resourceInventory.rice);
  assert.ok((aidReqRes.nextState.aidRequestCooldownDays?.['840'] || 0) > 0);

  // 3. Natural Disasters emit 'disaster' news and impact target country
  const disasterTestState = { ...state, totalDays: 10 };
  const disRes = sim.maybeTriggerNaturalDisaster(
    disasterTestState,
    disasterTestState.countries,
    { ...disasterTestState.resourceInventory },
    () => 0.01,
  );
  assert.ok(disRes.newsItem);
  assert.equal(disRes.newsItem.category, 'disaster');

  // 4. Peacetime start (days 1-17) spawns 0 ambient AI-vs-AI wars so 1.mp3 plays until war occurs
  const day2 = stepSimulationDay(state, () => 0.15);
  assert.equal(
    day2.expeditions.filter((ex) => ex.status === 'in_transit').length,
    0,
  );
});

test('21. peace treaty ceasefire (5 months, 1 year, 5 years, 10 years), Eurasia foot-only route, and slower long-distance travel', async () => {
  const sim = await import('./simulation');

  assert.deepEqual(
    sim.PEACE_DURATION_OPTIONS.map((o) => o.days),
    [150, 360, 1800, 3600],
  );

  // Distant Eurasian nations connected overland (Vietnam -> India ~3000km) stay land-only ('foot')
  const state = createInitialGameState(SAMPLE_SEEDS, '704', 'Nguyễn Minh');
  assert.equal(sim.isLandRouteBetween(state.countries['704'], state.countries['356']), true);
  assert.equal(sim.getBestUnlockedTransport(state, true), 'foot');

  // Long sea travel takes noticeably longer than short sea travel (1.0 game-hour/sec scaling)
  const shortShipSec = sim.computeTransportTravelSeconds(500, 'ship', [], false);
  const longShipSec = sim.computeTransportTravelSeconds(12_000, 'ship', [], false);
  const longWoodSec = sim.computeTransportTravelSeconds(12_000, 'wooden_ship', [], false);
  const longPlaneSec = sim.computeTransportTravelSeconds(12_000, 'plane', [], false);
  assert.ok(shortShipSec < longShipSec);
  assert.ok(longWoodSec > longShipSec && longShipSec > longPlaneSec);
  assert.ok(longWoodSec >= 200, `Expected slow trans-oceanic wooden ship (${longWoodSec}s >= 200s)`);

  // Put player at war with Cambodia ('116') with an active in-transit invasion + open bilateral conflict
  const inv = sim.launchProvinceInvasion(
    state,
    '116',
    {
      id: 'adm1-KH-pp',
      iso2: 'KH',
      name: 'Phnom Penh',
      lon: 104.9,
      lat: 11.55,
      areaDeg2: 0.4,
      showAtDist: 10,
    },
    'foot',
    { infantry: 100_000, artillery: 20 },
  );
  assert.equal(inv.ok, true);
  const infDuringTransit = inv.nextState.military.infantry;

  const warState = {
    ...inv.nextState,
    countries: {
      ...inv.nextState.countries,
      '116': { ...inv.nextState.countries['116'], atWarWithPlayer: true, relation: 0 },
    },
    conflicts: [
      {
        id: 'cf-vn-kh',
        type: 'border' as const,
        title: 'Xung đột biên giới',
        countryAId: '704',
        countryBId: '116',
        severity: 'high' as const,
        description: 'Chiến sự đang diễn ra',
        createdDateStr: '01/01/1000',
        resolved: false,
      },
    ],
  };

  // Propose 5-month (150-day) peace treaty & ceasefire (rng 0.2 < 0.7 -> accepted)
  const peace = sim.proposePeaceTreaty(warState, '116', 150, () => 0.2);
  assert.equal(peace.ok, true);
  assert.equal(peace.accepted, true);
  assert.equal(peace.nextState.countries['116'].atWarWithPlayer, false);
  assert.ok(peace.nextState.countries['116'].relation >= 25);
  assert.equal(
    peace.nextState.expeditions.some((e) => e.status === 'in_transit'),
    false,
    'Active bilateral expeditions should be recalled/cancelled on ceasefire',
  );
  assert.equal(
    peace.nextState.military.infantry,
    infDuringTransit + 100_000,
    'Recalled player expedition troops must return safely',
  );
  assert.equal(peace.nextState.conflicts[0].resolved, true);
  assert.equal(peace.nextState.conflicts[0].resolution, 'agreement');

  const treaty = sim.hasActivePeaceTreaty(peace.nextState, '116');
  assert.ok(treaty);
  assert.equal(treaty.durationDays, 150);
  assert.equal(treaty.remainingDays, 150);

  // During ceasefire, invading Cambodia is blocked and AI zero-relation war is blocked
  const blockedInv = sim.launchProvinceInvasion(
    peace.nextState,
    '116',
    {
      id: 'adm1-KH-pp',
      iso2: 'KH',
      name: 'Phnom Penh',
      lon: 104.9,
      lat: 11.55,
      areaDeg2: 0.4,
      showAtDist: 10,
    },
    'foot',
    { infantry: 50_000 },
  );
  assert.equal(blockedInv.ok, false);

  const zeroRelDuringTruce = {
    ...peace.nextState,
    countries: {
      ...peace.nextState.countries,
      '116': { ...peace.nextState.countries['116'], relation: 0 },
    },
  };
  const aiWarBlockedDay = stepSimulationDay(zeroRelDuringTruce, () => 0.01);
  assert.equal(Boolean(aiWarBlockedDay.countries['116'].atWarWithPlayer), false);

  // Stepping simulation days counts down remainingDays and removes treaty after 150 days
  let ticked = peace.nextState;
  for (let d = 0; d < 149; d++) {
    ticked = stepSimulationDay(ticked, () => 0.99);
  }
  assert.equal(sim.hasActivePeaceTreaty(ticked, '116')?.remainingDays, 1);

  ticked = stepSimulationDay(ticked, () => 0.99);
  assert.equal(sim.hasActivePeaceTreaty(ticked, '116'), undefined);

  // Also test 10-year (3600 days) treaty option cleanly
  const warAgain = {
    ...ticked,
    countries: {
      ...ticked.countries,
      '116': { ...ticked.countries['116'], atWarWithPlayer: true },
    },
  };
  const tenYearPeace = sim.proposePeaceTreaty(warAgain, '116', 3600, () => 0.2);
  assert.equal(tenYearPeace.ok, true);
  assert.equal(tenYearPeace.accepted, true);
  assert.equal(sim.hasActivePeaceTreaty(tenYearPeace.nextState, '116')?.remainingDays, 3600);
});

test('friendly council immunity, multi-wave counter-invasions, 70/30 peace, AI recovery, 150d training, stacked armaments, and arms trade', async () => {
  const sim = await import('./simulation');

  const SEEDS = [
    { id: '704', rawName: 'Viet Nam', centroidLon: 105.8, centroidLat: 21.0 },
    { id: '840', rawName: 'United States of America', centroidLon: -98.5, centroidLat: 39.8 },
    { id: '156', rawName: 'China', centroidLon: 104.2, centroidLat: 35.8 },
    { id: '643', rawName: 'Russia', centroidLon: 105.3, centroidLat: 61.5 },
    { id: '250', rawName: 'France', centroidLon: 2.2, centroidLat: 46.2 },
    { id: '826', rawName: 'United Kingdom', centroidLon: -3.4, centroidLat: 55.3 },
    { id: '116', rawName: 'Cambodia', centroidLon: 104.9, centroidLat: 11.55 },
  ];

  // 1. Friendly nations never propose bans against player (even with occupied provinces)
  let friendlyState = createInitialGameState(SEEDS, '704', 'Nguyễn Minh');
  const friendlyCountries = { ...friendlyState.countries };
  for (const cid of Object.keys(friendlyCountries)) {
    if (cid !== '704') {
      friendlyCountries[cid] = {
        ...friendlyCountries[cid],
        relation: 82,
        atWarWithPlayer: false,
      };
    }
  }
  friendlyState = {
    ...friendlyState,
    countries: friendlyCountries,
    occupiedProvinces: [
      {
        provinceId: 'adm1-KH-test',
        originalIso2: 'KH',
        originalCountryId: '116',
        name: 'Kampot',
        lon: 104.1,
        lat: 10.6,
        wealthTier: 'poor',
        dailyIncomeUsd: 2,
        loyalty: 50,
        integrated: false,
        foodNeed: 10,
        resourceNeed: 10,
        moneyNeed: 10,
        rebellionCount: 0,
        capturedDateStr: '01/01/1000',
      },
    ],
  };
  let steppedFriendly = friendlyState;
  for (let d = 0; d < 12; d++) {
    steppedFriendly = stepSimulationDay(steppedFriendly, () => 0.05);
  }
  const bansAgainstPlayer = (steppedFriendly.councilProposals || []).filter(
    (p) => p.targetCountryId === '704' || (p.kind !== 'invasion_auth' && p.banType === 'war_ban'),
  );
  assert.equal(bansAgainstPlayer.length, 0, 'Friendly nations must not propose council bans against player');

  // Even if one AI has low relation (15), if most countries are friendly (>=55), no ban is proposed against player
  const mixedFriendlyState: GameState = {
    ...friendlyState,
    countries: {
      ...friendlyState.countries,
      '156': { ...friendlyState.countries['156'], relation: 15, atWarWithPlayer: false },
    },
  };
  let steppedMixed = mixedFriendlyState;
  for (let d = 0; d < 12; d++) {
    steppedMixed = stepSimulationDay(steppedMixed, () => 0.35);
  }
  const mixedBansAgainstPlayer = (steppedMixed.councilProposals || []).filter(
    (p) => p.targetCountryId === '704' || (p.kind !== 'invasion_auth' && p.banType === 'war_ban'),
  );
  assert.equal(
    mixedBansAgainstPlayer.length,
    0,
    'Third-party nations must not propose bans against player when broad diplomatic relations are friendly',
  );

  // 2. Multi-wave counter-invasions during war + 70/30 peace stops invasions + AI recovery
  let warState = createInitialGameState(SEEDS, '704', 'Nguyễn Minh');
  warState = {
    ...warState,
    occupiedProvinces: [
      {
        provinceId: 'adm1-KH-sr',
        originalIso2: 'KH',
        originalCountryId: '116',
        name: 'Siem Reap',
        lon: 103.85,
        lat: 13.36,
        wealthTier: 'poor',
        dailyIncomeUsd: 3,
        loyalty: 40,
        integrated: false,
        foodNeed: 10,
        resourceNeed: 10,
        moneyNeed: 10,
        rebellionCount: 0,
        capturedDateStr: '01/01/1000',
      },
    ],
    countries: {
      ...warState.countries,
      '116': {
        ...warState.countries['116'],
        atWarWithPlayer: true,
        relation: 5,
        militaryPower: 500, // Depleted to test AI recovery
        aiMilitary: { infantry: 500, artillery: 0, tank: 0 },
      },
    },
  };

  // Run 8 days -> AI militaryPower recovers and counter-invasion wave spawns
  let warTicked = warState;
  for (let d = 0; d < 8; d++) {
    warTicked = stepSimulationDay(warTicked, () => 0.15);
  }
  assert.ok(
    warTicked.countries['116'].militaryPower > 500,
    'Depleted AI country should auto-recover military power',
  );
  assert.ok(
    warTicked.expeditions.some(
      (ex) => ex.attackerCountryId === '116' && ex.defenderCountryId === '704',
    ),
    'Country at war with player should launch counter-invasion waves',
  );

  // 30% peace rejection leaves war active
  const peaceRej = sim.proposePeaceTreaty(warTicked, '116', 150, () => 0.85);
  assert.equal(peaceRej.ok, true);
  assert.equal(peaceRej.accepted, false);
  assert.equal(peaceRej.nextState.countries['116'].atWarWithPlayer, true);

  // 70% peace acceptance stops war and cancels counter-invasions
  const peaceAcc = sim.proposePeaceTreaty(peaceRej.nextState, '116', 150, () => 0.2);
  assert.equal(peaceAcc.ok, true);
  assert.equal(peaceAcc.accepted, true);
  assert.equal(peaceAcc.nextState.countries['116'].atWarWithPlayer, false);
  assert.equal(
    peaceAcc.nextState.expeditions.some(
      (ex) => ex.status === 'in_transit' && ex.attackerCountryId === '116',
    ),
    false,
  );

  // 3. 150-day infantry training completes after 150 days
  let trainState = createInitialGameState(SEEDS, '704', 'Nguyễn Minh');
  trainState = {
    ...trainState,
    treasury: 5000,
    resourceInventory: { ...trainState.resourceInventory, rice: 5000, iron: 5000 },
  };
  const recTrain = sim.recruitMilitaryUnit(trainState, 'infantry', 10_000);
  assert.equal(recTrain.ok, true);
  let trained = recTrain.nextState;
  for (let d = 0; d < sim.TROOP_TRAINING_DAYS; d++) {
    trained = stepSimulationDay(trained, () => 0.99);
  }
  assert.equal(trained.military.infantry, 510_000);
  assert.equal(trained.trainingQueue?.length ?? 0, 0);

  // 4. Stacked timed armament production: tank = 10 days/unit, artillery = 10 days, fighter_jet = 20 days
  let armState = createInitialGameState(SEEDS, '704', 'Nguyễn Minh');
  armState = {
    ...armState,
    treasury: 10_000,
    resourceInventory: { ...armState.resourceInventory, iron: 5000, coal: 5000, oil: 5000 },
    infrastructure: { ...armState.infrastructure, aircraft_factory: 2, airport: 1 },
    research: armState.research.map((r) =>
      r.id === 'tank' || r.id === 'fighter-jet' ? { ...r, level: 1, completed: true } : r,
    ),
  };
  const tankOrder1 = sim.startProductionOrder(armState, 'tank', 2); // 2 * 10 = 20 days
  assert.equal(tankOrder1.ok, true);
  assert.equal(tankOrder1.nextState.productionQueue[0].totalDays, 20);
  const tankOrder2 = sim.startProductionOrder(tankOrder1.nextState, 'tank', 1); // Stacked -> 3 * 10 = 30 days
  assert.equal(tankOrder2.ok, true);
  assert.equal(tankOrder2.nextState.productionQueue.length, 1);
  assert.equal(tankOrder2.nextState.productionQueue[0].quantity, 3);
  assert.equal(tankOrder2.nextState.productionQueue[0].totalDays, 30);

  const jetOrder = sim.startProductionOrder(tankOrder2.nextState, 'fighter_jet', 1);
  assert.equal(jetOrder.ok, true);
  assert.equal(jetOrder.nextState.productionQueue[1].totalDays, 20);

  const tanksBefore = jetOrder.nextState.military.tank || 0;
  let afterTenDays = jetOrder.nextState;
  for (let d = 0; d < 10; d++) {
    afterTenDays = stepSimulationDay(afterTenDays, () => 0.99);
  }
  assert.equal(afterTenDays.military.tank, tanksBefore + 1, 'First tank should roll out after 10 days');

  // 5. Foreign arms trade: buy from AI + sell to AI at custom price
  const baseArmsState = createInitialGameState(SEEDS, '704', 'Nguyễn Minh');
  const offers = sim.getCountryArmsOffers(baseArmsState, '840');
  assert.equal(offers.canTrade, true);
  assert.ok(offers.offers.some((o) => o.unitId === 'artillery'));

  const artBeforeBuy = baseArmsState.military.artillery || 0;
  const buyRes = sim.buyArmsFromCountry(baseArmsState, '840', 'artillery', 2);
  assert.equal(buyRes.ok, true);
  assert.equal(buyRes.nextState.aidShipments[0].aidKind, 'arms_purchase');
  const arrived = sim.stepMovementsTick(buyRes.nextState, 5000);
  assert.equal(arrived.military.artillery, artBeforeBuy + 2);

  // Player selling to AI at custom price
  const sellReqState: GameState = {
    ...arrived,
    military: { ...arrived.military, artillery: 100 },
    aiRequests: [
      {
        id: 'req-arms-sell-test',
        fromCountryId: '250',
        kind: 'arms_buy',
        title: 'Pháp muốn mua 2 Pháo binh',
        description: 'Đề nghị mua vũ khí',
        dateStr: '01/01/1000',
        resolved: false,
        requestedUnitId: 'artillery',
        requestedQuantity: 2,
        fairTotalPriceUsd: 50,
        buyerMaxBudgetUsd: 75,
      },
    ],
  };

  // Excessive price gets rejected
  const greedyRes = sim.respondToAiRequest(sellReqState, 'req-arms-sell-test', true, 999999, () => 0.5);
  assert.equal(greedyRes.ok, true);
  assert.equal(greedyRes.accepted, false);

  // Fair custom price gets accepted and credits treasury
  const fairRes = sim.respondToAiRequest(sellReqState, 'req-arms-sell-test', true, 55, () => 0.1);
  assert.equal(fairRes.ok, true);
  assert.equal(fairRes.accepted, true);
  assert.equal(fairRes.nextState.treasury, Number((sellReqState.treasury + 55).toFixed(2)));
  assert.equal(fairRes.nextState.military.artillery, 98);
});







