import {
  EGYPT_GOVERNORATES,
  EGYPT_GOVERNORATE_BY_ID,
} from '../data/egyptLocations';
import {
  EgyptCity,
  EgyptGovernorate,
  LocationMode,
  UserLocationPreference,
} from '../types/location';
import { Language } from '../types/redora';
import { formatHijriDate } from './prayerTimes';

const KAABA_LAT = 21.422487;
const KAABA_LON = 39.826206;
const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

/** Normalizes Arabic text for resilient search (hamza, ta marbuta, alif maqsura, tashkeel, common prefixes). */
export function normalizeEgyptArabic(input: string): string {
  return input
    .trim()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/^(محافظه|مدينه|حي|مركز|واحه)\s+/u, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function matchesBilingualQuery(nameEn: string, nameAr: string, query: string): boolean {
  const trimmed = query.trim();
  if (!trimmed) return true;
  const qEn = trimmed.toLowerCase();
  if (nameEn.toLowerCase().includes(qEn)) return true;
  const normArTarget = normalizeEgyptArabic(nameAr);
  const arTokens = normalizeEgyptArabic(trimmed).split(' ').filter(Boolean);
  if (arTokens.length > 0 && arTokens.every((t) => normArTarget.includes(t))) return true;
  return false;
}

export function getGovernorateById(id: string | null | undefined): EgyptGovernorate | null {
  if (!id) return null;
  return EGYPT_GOVERNORATE_BY_ID.get(id) ?? null;
}

export function getCitiesForGovernorate(governorateId: string | null | undefined): EgyptCity[] {
  const gov = getGovernorateById(governorateId);
  return gov ? gov.cities : [];
}

export function getCityById(
  governorateId: string | null | undefined,
  cityId: string | null | undefined,
): EgyptCity | null {
  if (!cityId) return null;
  const gov = getGovernorateById(governorateId);
  if (gov) {
    return gov.cities.find((c) => c.id === cityId) ?? null;
  }
  for (const g of EGYPT_GOVERNORATES) {
    const hit = g.cities.find((c) => c.id === cityId);
    if (hit) return hit;
  }
  return null;
}

export function searchEgyptGovernorates(query: string): EgyptGovernorate[] {
  if (!query.trim()) return EGYPT_GOVERNORATES;
  return EGYPT_GOVERNORATES.filter((g) => matchesBilingualQuery(g.nameEn, g.nameAr, query));
}

export function searchCitiesInGovernorate(
  governorateId: string | null | undefined,
  query: string,
): EgyptCity[] {
  const cities = getCitiesForGovernorate(governorateId);
  if (!query.trim()) return cities;
  return cities.filter((c) => matchesBilingualQuery(c.nameEn, c.nameAr, query));
}

/** Great-circle Haversine distance in kilometers. */
export function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const dLat = (lat2 - lat1) * DEG2RAD;
  const dLon = (lon2 - lon1) * DEG2RAD;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * DEG2RAD) * Math.cos(lat2 * DEG2RAD) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** Matches GPS coordinates to the closest Egyptian governorate & city (or null if outside Egypt >250km). */
export function findNearestEgyptCity(
  latitude: number,
  longitude: number,
): { governorate: EgyptGovernorate; city: EgyptCity; distanceKm: number } | null {
  let best: { governorate: EgyptGovernorate; city: EgyptCity; distanceKm: number } | null = null;
  for (const gov of EGYPT_GOVERNORATES) {
    for (const city of gov.cities) {
      const dist = haversineDistanceKm(latitude, longitude, city.latitude, city.longitude);
      if (!best || dist < best.distanceKm) {
        best = { governorate: gov, city, distanceKm: dist };
      }
    }
  }
  if (!best || best.distanceKm > 250) return null;
  return { ...best, distanceKm: Math.round(best.distanceKm * 10) / 10 };
}

export interface QiblaInfo {
  bearingDeg: number; // 0..360 clockwise from True North
  cardinalEn: string;
  cardinalAr: string;
  distanceKm: number;
}

const CARDINALS: { en: string; ar: string }[] = [
  { en: 'N', ar: 'شمال' },
  { en: 'NE', ar: 'شمال شرق' },
  { en: 'E', ar: 'شرق' },
  { en: 'SE', ar: 'جنوب شرق' },
  { en: 'S', ar: 'جنوب' },
  { en: 'SW', ar: 'جنوب غرب' },
  { en: 'W', ar: 'غرب' },
  { en: 'NW', ar: 'شمال غرب' },
];

/** Calculates exact great-circle Qibla bearing and distance from coordinates to the Kaaba. */
export function calculateQiblaDirection(latitude: number, longitude: number): QiblaInfo {
  const phi1 = latitude * DEG2RAD;
  const phi2 = KAABA_LAT * DEG2RAD;
  const dLambda = (KAABA_LON - longitude) * DEG2RAD;

  const y = Math.sin(dLambda) * Math.cos(phi2);
  const x =
    Math.cos(phi1) * Math.sin(phi2) -
    Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLambda);
  const bearingDeg = ((Math.atan2(y, x) * RAD2DEG) + 360) % 360;
  const idx = Math.round(bearingDeg / 45) % 8;
  const cardinal = CARDINALS[idx];
  const distanceKm = Math.round(haversineDistanceKm(latitude, longitude, KAABA_LAT, KAABA_LON));

  return {
    bearingDeg: Math.round(bearingDeg * 10) / 10,
    cardinalEn: cardinal.en,
    cardinalAr: cardinal.ar,
    distanceKm,
  };
}

/** Computes live UTC offset in hours for an IANA timezone (handles Egypt DST accurately). */
export function getTimezoneOffsetHours(timeZone = 'Africa/Cairo', date = new Date()): number {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      timeZoneName: 'shortOffset',
      hour: '2-digit',
    }).formatToParts(date);
    const tzPart = parts.find((p) => p.type === 'timeZoneName')?.value ?? '';
    const m = tzPart.match(/GMT([+-])(\d{1,2})(?::(\d{2}))?/i);
    if (!m) return 2;
    const sign = m[1] === '-' ? -1 : 1;
    const hours = Number(m[2]);
    const mins = m[3] ? Number(m[3]) / 60 : 0;
    return sign * (hours + mins);
  } catch {
    return 2;
  }
}

export interface LocalTimeInfo {
  timeStr: string;
  gregorianDateStr: string;
  hijriDateStr: string;
  timezone: string;
  offsetHours: number;
  offsetLabel: string;
}

export function getLocationTimeAndDate(
  date: Date,
  timezone = 'Africa/Cairo',
  lang: Language = 'en',
  fallbackOffset?: number,
): LocalTimeInfo {
  const locale = lang === 'ar' ? 'ar-EG' : 'en-GB';
  let timeStr = '';
  let gregorianDateStr = '';
  let offsetHours = fallbackOffset ?? 2;
  let safeTz = timezone;

  try {
    offsetHours = getTimezoneOffsetHours(timezone, date);
    timeStr = new Intl.DateTimeFormat(locale, {
      timeZone: timezone,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    }).format(date);
    gregorianDateStr = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-US', {
      timeZone: timezone,
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
  } catch {
    safeTz = 'Africa/Cairo';
    timeStr = date.toLocaleTimeString(locale);
    gregorianDateStr = date.toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }

  const hijriDateStr = formatHijriDate(date, lang);
  const sign = offsetHours >= 0 ? '+' : '';
  const offsetLabel = `UTC${sign}${offsetHours}`;

  return { timeStr, gregorianDateStr, hijriDateStr, timezone: safeTz, offsetHours, offsetLabel };
}

export function buildEgyptLocationPreference(
  governorate: EgyptGovernorate,
  city: EgyptCity,
  mode: Extract<LocationMode, 'egypt-manual' | 'egypt-gps'> = 'egypt-manual',
): UserLocationPreference {
  return {
    mode,
    governorateId: governorate.id,
    cityId: city.id,
    labelEn: `${city.nameEn}, ${governorate.nameEn}`,
    labelAr: `${city.nameAr}، ${governorate.nameAr}`,
    governorateNameEn: governorate.nameEn,
    governorateNameAr: governorate.nameAr,
    cityNameEn: city.nameEn,
    cityNameAr: city.nameAr,
    latitude: city.latitude,
    longitude: city.longitude,
    timezone: 'Africa/Cairo',
    updatedAt: Date.now(),
  };
}

export function createDefaultEgyptLocation(): UserLocationPreference {
  const cairo = EGYPT_GOVERNORATE_BY_ID.get('cairo') ?? EGYPT_GOVERNORATES[0];
  const city = cairo.cities.find((c) => c.id === cairo.capitalId) ?? cairo.cities[0];
  return buildEgyptLocationPreference(cairo, city, 'egypt-manual');
}

export function formatLocationShort(
  location: UserLocationPreference | null | undefined,
  lang: Language,
  fallbackCity = 'Cairo',
): string {
  if (!location) return fallbackCity;
  if (lang === 'ar') {
    return location.cityNameAr ?? location.labelAr ?? fallbackCity;
  }
  return location.cityNameEn ?? location.labelEn ?? fallbackCity;
}

export function formatLocationFull(
  location: UserLocationPreference | null | undefined,
  lang: Language,
  fallbackCity = 'Cairo',
): string {
  if (!location) return fallbackCity;
  if (lang === 'ar') return location.labelAr || location.cityNameAr || fallbackCity;
  return location.labelEn || location.cityNameEn || fallbackCity;
}

export function isValidEgyptLocation(loc: Partial<UserLocationPreference> | null | undefined): boolean {
  if (!loc) return false;
  if (loc.mode === 'egypt-manual' || loc.mode === 'egypt-gps') {
    return Boolean(getGovernorateById(loc.governorateId) && getCityById(loc.governorateId, loc.cityId));
  }
  return (
    typeof loc.latitude === 'number' &&
    Number.isFinite(loc.latitude) &&
    typeof loc.longitude === 'number' &&
    Number.isFinite(loc.longitude)
  );
}

