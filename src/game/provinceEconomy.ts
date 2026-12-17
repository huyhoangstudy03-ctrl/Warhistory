import { getCitiesForCountry } from '../data/cities';
import { getBaseDailyIncomeByTier } from '../data/countryMetadata';
import {
  getCountryAvailableResourceSet,
  getCountryDeposits,
} from '../data/countryResources';
import {
  CountryRuntimeState,
  GameState,
  ProvinceInfo,
  ResourceType,
  WealthTier,
} from '../types/game';
import { getDailyNetIncomeUsd } from './simulation';

export interface ProvinceEconomicInfo {
  provinceId: string;
  countryId: string;
  name: string;
  wealthTier: WealthTier;
  dailyContributionUsd: number;
  countryDailyUsd: number;
  sharePercent: number;
  resources: ResourceType[];
  isEconomicHub: boolean;
  isPromotedCity: boolean;
  isExistingCity: boolean;
}

const EXISTING_CITY_STATE_IDS = new Set(['702', '492', '336', '344', '446']);

const VN_PROVINCE_CURATED: Record<
  string,
  { tier?: WealthTier; weightBonus?: number; resources?: ResourceType[] }
> = {
  'Hà Nội': { tier: 'rich', weightBonus: 3.4, resources: ['crops', 'rice', 'stone'] },
  'Thành phố Hồ Chí Minh': { tier: 'rich', weightBonus: 3.8, resources: ['rice', 'crops'] },
  'Hải Phòng': { tier: 'rich', weightBonus: 2.3, resources: ['rice', 'stone'] },
  'Đà Nẵng': { tier: 'rich', weightBonus: 2.0, resources: ['stone', 'wood'] },
  'Cần Thơ': { tier: 'rich', weightBonus: 1.9, resources: ['rice', 'crops'] },
  'Bình Dương': { tier: 'rich', weightBonus: 2.4, resources: ['wood', 'crops', 'stone'] },
  'Đồng Nai': { tier: 'rich', weightBonus: 2.3, resources: ['wood', 'stone', 'crops'] },
  'Bà Rịa - Vũng Tàu': { tier: 'rich', weightBonus: 2.2, resources: ['oil', 'stone'] },
  'Quảng Ninh': { tier: 'rich', weightBonus: 2.2, resources: ['coal', 'stone'] },
  'Bắc Ninh': { tier: 'rich', weightBonus: 1.9, resources: ['rice', 'crops'] },
  'Thái Nguyên': { tier: 'medium', weightBonus: 1.5, resources: ['iron', 'coal', 'wood'] },
  'Thanh Hóa': { tier: 'medium', weightBonus: 1.5, resources: ['stone', 'rice', 'wood'] },
  'Nghệ An': { tier: 'medium', weightBonus: 1.4, resources: ['wood', 'stone', 'rice'] },
  'Hà Tĩnh': { tier: 'medium', weightBonus: 1.4, resources: ['iron', 'stone'] },
  'Ninh Bình': { tier: 'medium', weightBonus: 1.3, resources: ['stone', 'rice'] },
  'Lâm Đồng': { tier: 'medium', weightBonus: 1.3, resources: ['wood', 'crops'] },
  'Khánh Hòa': { tier: 'medium', weightBonus: 1.35, resources: ['stone', 'crops'] },
  'Lào Cai': { tier: 'medium', weightBonus: 1.25, resources: ['iron', 'wood', 'stone'] },
  'Sơn La': { tier: 'medium', weightBonus: 1.2, resources: ['crops', 'wood'] },
  'Gia Lai': { tier: 'poor', weightBonus: 0.95, resources: ['wood', 'crops'] },
  'Kon Tum': { tier: 'poor', weightBonus: 0.9, resources: ['wood', 'crops'] },
  'Đắk Lắk': { tier: 'medium', weightBonus: 1.15, resources: ['crops', 'wood'] },
  'Đắk Nông': { tier: 'poor', weightBonus: 0.9, resources: ['wood', 'crops'] },
  'Bắc Kạn': { tier: 'poor', weightBonus: 0.8, resources: ['wood', 'iron'] },
  'Hưng Yên': { tier: 'medium', weightBonus: 1.35, resources: ['rice', 'crops'] },
  'Hải Dương': { tier: 'medium', weightBonus: 1.35, resources: ['rice', 'crops'] },
  'Vĩnh Phúc': { tier: 'medium', weightBonus: 1.35, resources: ['crops', 'stone'] },
  'Long An': { tier: 'medium', weightBonus: 1.3, resources: ['rice', 'crops'] },
  'Tiền Giang': { tier: 'medium', weightBonus: 1.2, resources: ['rice', 'crops'] },
  'An Giang': { tier: 'medium', weightBonus: 1.2, resources: ['rice', 'crops'] },
  'Kiên Giang': { tier: 'medium', weightBonus: 1.25, resources: ['rice', 'stone'] },
  'Cà Mau': { tier: 'medium', weightBonus: 1.15, resources: ['rice', 'oil'] },
};

function hashStr(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function getCountryDailyIncomeUsd(
  country: CountryRuntimeState,
  state?: GameState,
): number {
  if (state && country.id === state.playerCountryId) {
    return getDailyNetIncomeUsd(state);
  }
  return getBaseDailyIncomeByTier(country.wealthTier);
}

/**
 * Computes deterministic economic tier, exact daily USD contribution (summing to 100% of
 * the country's daily income), and local resources for every province in a country.
 */
export function computeCountryProvincesEconomy(
  country: CountryRuntimeState,
  countryProvinces: ProvinceInfo[],
  state?: GameState,
): Record<string, ProvinceEconomicInfo> {
  const result: Record<string, ProvinceEconomicInfo> = {};
  const countryDailyUsd = getCountryDailyIncomeUsd(country, state);
  if (countryProvinces.length === 0) return result;

  const deposits = getCountryDeposits(
    country.id,
    country.centroidLon,
    country.centroidLat,
    country.region,
    country.wealthTier,
  );
  const availableSet = getCountryAvailableResourceSet(
    country.id,
    country.centroidLon,
    country.centroidLat,
    country.region,
    country.wealthTier,
  );
  const availableList = Array.from(availableSet);
  const cities = getCitiesForCountry(country.id);

  // Pin each national ResourceDeposit to its nearest province in this country
  const pinnedDeposits = new Map<string, Set<ResourceType>>();
  for (const dep of deposits) {
    let bestProv: ProvinceInfo | null = null;
    let bestD2 = Infinity;
    for (const p of countryProvinces) {
      const dl = p.lon - dep.lon;
      const da = p.lat - dep.lat;
      const d2 = dl * dl + da * da;
      if (d2 < bestD2) {
        bestD2 = d2;
        bestProv = p;
      }
    }
    if (bestProv) {
      let set = pinnedDeposits.get(bestProv.id);
      if (!set) {
        set = new Set<ResourceType>();
        pinnedDeposits.set(bestProv.id, set);
      }
      set.add(dep.type);
    }
  }

  // Pin each major city to its nearest province in this country
  const cityBoostByProv = new Map<string, { boost: number; isCapital: boolean }>();
  for (const ct of cities) {
    let bestProv: ProvinceInfo | null = null;
    let bestD2 = Infinity;
    for (const p of countryProvinces) {
      const dl = p.lon - ct.lon;
      const da = p.lat - ct.lat;
      const d2 = dl * dl + da * da;
      if (d2 < bestD2) {
        bestD2 = d2;
        bestProv = p;
      }
    }
    if (bestProv) {
      const prev = cityBoostByProv.get(bestProv.id) || { boost: 0, isCapital: false };
      cityBoostByProv.set(bestProv.id, {
        boost: prev.boost + Math.min(2.6, 0.55 + ct.populationM * 0.14),
        isCapital: prev.isCapital || ct.isCapital,
      });
    }
  }

  const promotedSet = new Set(
    (state?.promotedCities || [])
      .filter((pc) => pc.countryId === country.id)
      .map((pc) => pc.provinceId),
  );

  // Score & assign resources for each province
  const scored = countryProvinces.map((p) => {
    const h = hashStr(`${p.iso2}:${p.name}`);
    const vnCurated = country.id === '704' ? VN_PROVINCE_CURATED[p.name] : undefined;
    const cityInfo = cityBoostByProv.get(p.id);
    const isPromotedCity = promotedSet.has(p.id);
    const depositSet = new Set<ResourceType>(pinnedDeposits.get(p.id) || []);

    if (vnCurated?.resources) {
      for (const r of vnCurated.resources) {
        depositSet.add(r);
      }
    } else if (depositSet.size === 0 && availableList.length > 0) {
      // Assign 1-2 geographically plausible local resources from country's pool (never invent oil randomly)
      const nonOil = availableList.filter((r) => r !== 'oil');
      const pool = nonOil.length > 0 ? nonOil : availableList;
      const first = pool[h % pool.length];
      depositSet.add(first);
      if (pool.length > 1 && h % 3 !== 0) {
        const second = pool[(h + 3) % pool.length];
        if (second !== first) depositSet.add(second);
      }
    }

    const resources = Array.from(depositSet);
    const areaFactor = Math.min(1.45, Math.max(0.65, Math.pow(Math.max(0.08, p.areaDeg2), 0.22)));
    const resourceBonus = resources.length * 0.18 + (depositSet.has('oil') ? 0.55 : 0);
    const adminCapBonus = p.isCapitalProvince || cityInfo?.isCapital ? 1.6 : 0;
    const cityPopBonus = cityInfo?.boost ?? 0;
    const promotedBonus = isPromotedCity ? 1.85 : 0;
    const randomVar = 0.72 + ((h % 100) / 100) * 0.56;

    const rawWeight = vnCurated?.weightBonus
      ? vnCurated.weightBonus + depositSet.size * 0.1 + promotedBonus
      : (0.75 * areaFactor * randomVar) + resourceBonus + adminCapBonus + cityPopBonus + promotedBonus;

    const weight = Math.max(0.25, rawWeight);
    const isEconomicHub =
      isPromotedCity ||
      Boolean(p.isCapitalProvince || cityInfo?.isCapital || (cityInfo && cityInfo.boost >= 1.0)) ||
      vnCurated?.tier === 'rich';
    const isExistingCity = Boolean(
      cityInfo ||
        p.isCapitalProvince ||
        EXISTING_CITY_STATE_IDS.has(country.id) ||
        (countryProvinces.length === 1 && cities.length > 0),
    );

    return {
      province: p,
      weight,
      resources,
      isEconomicHub,
      isPromotedCity,
      isExistingCity,
      forcedTier: vnCurated?.tier,
    };
  });

  const totalWeight = scored.reduce((s, item) => s + item.weight, 0) || 1;
  const avgWeight = totalWeight / scored.length;

  // Determine wealth tier relative to both country wealth tier & province relative score
  let runningUsd = 0;
  scored.forEach((item, idx) => {
    const isLast = idx === scored.length - 1;
    const share = item.weight / totalWeight;
    const dailyContributionUsd = isLast
      ? Number((countryDailyUsd - runningUsd).toFixed(2))
      : Number((countryDailyUsd * share).toFixed(2));
    runningUsd += dailyContributionUsd;

    let wealthTier: WealthTier;
    if (item.forcedTier) {
      wealthTier = item.forcedTier;
    } else if (scored.length === 1) {
      wealthTier = country.wealthTier;
    } else {
      const ratio = item.weight / avgWeight;
      if (country.wealthTier === 'rich') {
        wealthTier = ratio >= 1.15 || item.isEconomicHub ? 'rich' : ratio >= 0.78 ? 'medium' : 'poor';
      } else if (country.wealthTier === 'medium') {
        wealthTier = ratio >= 1.32 || item.isEconomicHub ? 'rich' : ratio >= 0.85 ? 'medium' : 'poor';
      } else {
        wealthTier = ratio >= 1.55 || item.isEconomicHub ? 'rich' : ratio >= 0.95 ? 'medium' : 'poor';
      }
    }

    result[item.province.id] = {
      provinceId: item.province.id,
      countryId: country.id,
      name: item.province.name,
      wealthTier,
      dailyContributionUsd,
      countryDailyUsd,
      sharePercent: Number((share * 100).toFixed(1)),
      resources: item.resources,
      isEconomicHub: item.isEconomicHub,
      isPromotedCity: item.isPromotedCity,
      isExistingCity: item.isExistingCity,
    };
  });

  return result;
}
