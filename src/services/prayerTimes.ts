import { PrayerMethod, PrayerSettings } from '../types/redora';

export interface CityPreset {
  name: string;
  nameAr: string;
  country: string;
  latitude: number;
  longitude: number;
  timezoneOffset: number;
  defaultMethod: PrayerMethod;
}

export const CITY_PRESETS: CityPreset[] = [
  { name: 'Cairo', nameAr: 'القاهرة', country: 'Egypt', latitude: 30.0444, longitude: 31.2357, timezoneOffset: 2, defaultMethod: 'EGYPT' },
  { name: 'Alexandria', nameAr: 'الإسكندرية', country: 'Egypt', latitude: 31.2001, longitude: 29.9187, timezoneOffset: 2, defaultMethod: 'EGYPT' },
  { name: 'Makkah', nameAr: 'مكة المكرمة', country: 'Saudi Arabia', latitude: 21.3891, longitude: 39.8579, timezoneOffset: 3, defaultMethod: 'MAKKAH' },
  { name: 'Madinah', nameAr: 'المدينة المنورة', country: 'Saudi Arabia', latitude: 24.5247, longitude: 39.5692, timezoneOffset: 3, defaultMethod: 'MAKKAH' },
  { name: 'Riyadh', nameAr: 'الرياض', country: 'Saudi Arabia', latitude: 24.7136, longitude: 46.6753, timezoneOffset: 3, defaultMethod: 'MAKKAH' },
  { name: 'Dubai', nameAr: 'دبي', country: 'UAE', latitude: 25.2048, longitude: 55.2708, timezoneOffset: 4, defaultMethod: 'GULF' },
  { name: 'Amman', nameAr: 'عمّان', country: 'Jordan', latitude: 31.9454, longitude: 35.9284, timezoneOffset: 3, defaultMethod: 'MWL' },
  { name: 'Istanbul', nameAr: 'إسطنبول', country: 'Turkey', latitude: 41.0082, longitude: 28.9784, timezoneOffset: 3, defaultMethod: 'MWL' },
  { name: 'London', nameAr: 'لندن', country: 'United Kingdom', latitude: 51.5072, longitude: -0.1276, timezoneOffset: 0, defaultMethod: 'MWL' },
  { name: 'Paris', nameAr: 'باريس', country: 'France', latitude: 48.8566, longitude: 2.3522, timezoneOffset: 1, defaultMethod: 'MWL' },
  { name: 'Berlin', nameAr: 'برلين', country: 'Germany', latitude: 52.52, longitude: 13.405, timezoneOffset: 1, defaultMethod: 'MWL' },
  { name: 'New York', nameAr: 'نيويورك', country: 'USA', latitude: 40.7128, longitude: -74.006, timezoneOffset: -5, defaultMethod: 'ISNA' },
  { name: 'Toronto', nameAr: 'تورونتو', country: 'Canada', latitude: 43.6532, longitude: -79.3832, timezoneOffset: -5, defaultMethod: 'ISNA' },
  { name: 'Kuala Lumpur', nameAr: 'كوالالمبور', country: 'Malaysia', latitude: 3.139, longitude: 101.6869, timezoneOffset: 8, defaultMethod: 'MWL' },
  { name: 'Jakarta', nameAr: 'جاكرتا', country: 'Indonesia', latitude: -6.2088, longitude: 106.8456, timezoneOffset: 7, defaultMethod: 'MWL' },
  { name: 'Karachi', nameAr: 'كراتشي', country: 'Pakistan', latitude: 24.8607, longitude: 67.0011, timezoneOffset: 5, defaultMethod: 'KARACHI' },
];

export const METHOD_PARAMS: Record<PrayerMethod, { label: string; labelAr: string; fajrAngle: number; ishaAngle?: number; ishaMinutes?: number }> = {
  EGYPT: { label: 'Egyptian General Authority', labelAr: 'الهيئة المصرية العامة للمساحة', fajrAngle: 19.5, ishaAngle: 17.5 },
  MAKKAH: { label: 'Umm Al-Qura (Makkah)', labelAr: 'أم القرى (مكة المكرمة)', fajrAngle: 18.5, ishaMinutes: 90 },
  MWL: { label: 'Muslim World League', labelAr: 'رابطة العالم الإسلامي', fajrAngle: 18, ishaAngle: 17 },
  ISNA: { label: 'ISNA (North America)', labelAr: 'أمريكا الشمالية (ISNA)', fajrAngle: 15, ishaAngle: 15 },
  KARACHI: { label: 'University of Karachi', labelAr: 'جامعة العلوم الإسلامية بكراتشي', fajrAngle: 18, ishaAngle: 18 },
  GULF: { label: 'Gulf Region', labelAr: 'منطقة الخليج', fajrAngle: 19.5, ishaMinutes: 90 },
};

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

const dsin = (d: number) => Math.sin(d * DEG2RAD);
const dcos = (d: number) => Math.cos(d * DEG2RAD);
const dtan = (d: number) => Math.tan(d * DEG2RAD);
const darcsin = (x: number) => Math.asin(Math.max(-1, Math.min(1, x))) * RAD2DEG;
const darccos = (x: number) => Math.acos(Math.max(-1, Math.min(1, x))) * RAD2DEG;
const darctan2 = (y: number, x: number) => Math.atan2(y, x) * RAD2DEG;
const darccot = (x: number) => Math.atan(1 / x) * RAD2DEG;
const fixAngle = (a: number) => {
  const res = a - 360 * Math.floor(a / 360);
  return res < 0 ? res + 360 : res;
};
const fixHour = (h: number) => {
  const res = h - 24 * Math.floor(h / 24);
  return res < 0 ? res + 24 : res;
};

function julianDate(year: number, month: number, day: number): number {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const A = Math.floor(y / 100);
  const B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + B - 1524.5;
}

function sunPosition(jd: number): { decl: number; eqt: number } {
  const D = jd - 2451545.0;
  const g = fixAngle(357.529 + 0.98560028 * D);
  const q = fixAngle(280.459 + 0.98564736 * D);
  const L = fixAngle(q + 1.915 * dsin(g) + 0.02 * dsin(2 * g));
  const e = 23.439 - 0.00000036 * D;
  const RA = fixHour(darctan2(dcos(e) * dsin(L), dcos(L)) / 15);
  const eqt = q / 15 - RA;
  const decl = darcsin(dsin(e) * dsin(L));
  return { decl, eqt };
}

function computeHourAngle(angle: number, lat: number, decl: number): number {
  const cosVal = (-dsin(angle) - dsin(lat) * dsin(decl)) / (dcos(lat) * dcos(decl));
  if (cosVal > 1) return 0;
  if (cosVal < -1) return 12;
  return darccos(cosVal) / 15;
}

export interface PrayerScheduleItem {
  key: 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
  nameEn: string;
  nameAr: string;
  hours: number; // local 0-24 decimal
  timeStr: string;
  isActualPrayer: boolean;
}

export function formatDecimalHour(decimalHours: number): string {
  const hTotal = fixHour(decimalHours);
  let hh = Math.floor(hTotal);
  let mm = Math.round((hTotal - hh) * 60);
  if (mm >= 60) {
    mm = 0;
    hh = (hh + 1) % 24;
  }
  const arabic = typeof document !== 'undefined' && document.documentElement.lang === 'ar';
  const suffix = hh < 12 ? (arabic ? 'ص' : 'AM') : arabic ? 'م' : 'PM';
  return `${hh % 12 || 12}:${String(mm).padStart(2, '0')} ${suffix}`;
}

export function calculatePrayerTimes(date: Date, settings: PrayerSettings): PrayerScheduleItem[] {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const jd = julianDate(year, month, day) - settings.longitude / (15 * 24);
  const params = METHOD_PARAMS[settings.method];

  const { decl, eqt } = sunPosition(jd + 0.5);
  const dhuhr = fixHour(12 + settings.timezoneOffset - settings.longitude / 15 - eqt);

  const sunriseOffset = computeHourAngle(0.833, settings.latitude, decl);
  const sunrise = fixHour(dhuhr - sunriseOffset);
  const maghrib = fixHour(dhuhr + sunriseOffset);

  const fajrOffset = computeHourAngle(params.fajrAngle, settings.latitude, decl);
  const fajr = fixHour(dhuhr - fajrOffset);

  // Asr shadow factor: 2 for Hanafi, 1 for Standard (Shafi'i, Maliki, Hanbali)
  const asrShadowFactor = settings.asrSchool === 'hanafi' ? 2 : 1;
  const asrAngle = -darccot(asrShadowFactor + dtan(Math.abs(settings.latitude - decl)));
  const asrOffset = computeHourAngle(asrAngle, settings.latitude, decl);
  const asr = fixHour(dhuhr + asrOffset);

  let isha: number;
  if (params.ishaMinutes !== undefined) {
    isha = fixHour(maghrib + params.ishaMinutes / 60);
  } else {
    const ishaOffset = computeHourAngle(params.ishaAngle ?? 17, settings.latitude, decl);
    isha = fixHour(dhuhr + ishaOffset);
  }

  return [
    { key: 'fajr', nameEn: 'Fajr', nameAr: 'الفجر', hours: fajr, timeStr: formatDecimalHour(fajr), isActualPrayer: true },
    { key: 'sunrise', nameEn: 'Sunrise', nameAr: 'الشروق', hours: sunrise, timeStr: formatDecimalHour(sunrise), isActualPrayer: false },
    { key: 'dhuhr', nameEn: 'Dhuhr', nameAr: 'الظهر', hours: dhuhr, timeStr: formatDecimalHour(dhuhr), isActualPrayer: true },
    { key: 'asr', nameEn: 'Asr', nameAr: 'العصر', hours: asr, timeStr: formatDecimalHour(asr), isActualPrayer: true },
    { key: 'maghrib', nameEn: 'Maghrib', nameAr: 'المغرب', hours: maghrib, timeStr: formatDecimalHour(maghrib), isActualPrayer: true },
    { key: 'isha', nameEn: 'Isha', nameAr: 'العشاء', hours: isha, timeStr: formatDecimalHour(isha), isActualPrayer: true },
  ];
}

export function getShiftedWallClock(now: Date, timezoneOffsetHours: number): {
  shiftedDate: Date;
  nowHours: number;
} {
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60_000;
  const shiftedMs = utcMs + timezoneOffsetHours * 3_600_000;
  const shiftedDate = new Date(shiftedMs);
  const nowHours =
    shiftedDate.getHours() +
    shiftedDate.getMinutes() / 60 +
    shiftedDate.getSeconds() / 3600;
  return { shiftedDate, nowHours };
}

export function getNextPrayer(now: Date, settings: PrayerSettings): {
  next: PrayerScheduleItem;
  remainingSeconds: number;
  schedule: PrayerScheduleItem[];
} {
  const { shiftedDate, nowHours } = getShiftedWallClock(now, settings.timezoneOffset);
  const schedule = calculatePrayerTimes(shiftedDate, settings);
  const upcoming = schedule.find((p) => p.isActualPrayer && p.hours > nowHours);
  if (upcoming) {
    return {
      next: upcoming,
      remainingSeconds: Math.max(0, Math.round((upcoming.hours - nowHours) * 3600)),
      schedule,
    };
  }
  const tomorrow = new Date(shiftedDate);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowFajr = calculatePrayerTimes(tomorrow, settings)[0];
  return {
    next: tomorrowFajr,
    remainingSeconds: Math.max(0, Math.round((24 - nowHours + tomorrowFajr.hours) * 3600)),
    schedule,
  };
}

export function formatCountdown(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hh = Math.floor(s / 3600);
  const mm = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}

export function formatHijriDate(date: Date, lang: 'en' | 'ar'): string {
  try {
    const locale = lang === 'ar' ? 'ar-SA-u-ca-islamic-umalqura' : 'en-u-ca-islamic-umalqura';
    return new Intl.DateTimeFormat(locale, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
  } catch {
    return date.toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US');
  }
}

