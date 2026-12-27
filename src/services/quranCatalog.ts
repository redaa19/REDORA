import { QuranMoshaf, QuranReciter } from '../types/quran';
import { CURATED_QURAN_RECITERS } from '../data/quranReciters';
import { getReciterMoshafs } from '../data/quranAudioSources';

const CACHE_KEY = 'redora-mp3quran-directory-v1';
const CACHE_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

interface RawMp3QuranMoshaf {
  id: number;
  name: string;
  server: string;
  surah_total: number;
  surah_list: string;
}

interface RawMp3QuranReciter {
  id: number;
  name: string;
  moshaf: RawMp3QuranMoshaf[];
}

interface CachedDirectory {
  fetchedAt: number;
  reciters: QuranReciter[];
}

export interface DirectorySyncStats {
  total: number;
  curatedMatched: number;
  newlyMerged: number;
  duplicatesSkipped: number;
  partialCount: number;
  source: 'live' | 'cache' | 'offline-cache';
}

export interface SyncedQuranDirectoryResult {
  reciters: QuranReciter[];
  stats: DirectorySyncStats;
}

/** Normalizes Arabic names to catch hamza/ta-marbuta/diacritic/prefix duplicates. */
export function normalizeArabicName(input: string): string {
  return input
    .trim()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '') // strip tashkeel & tatweel
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/^(الشيخ|د\.|دكتور|القارئ)\s+/u, '')
    .replace(/\s+/g, '');
}

/** Matches multi-word Arabic queries by checking each normalized token against the target name. */
export function matchesArabicQuery(target: string, query: string): boolean {
  const normTarget = normalizeArabicName(target);
  if (!normTarget) return false;
  const tokens = query
    .trim()
    .split(/\s+/)
    .map((t) => normalizeArabicName(t))
    .filter(Boolean);
  if (tokens.length === 0) return false;
  return tokens.every((tok) => normTarget.includes(tok));
}

/** Normalizes English names to catch spelling/spacing/title duplicates. */
export function normalizeEnglishName(input: string): string {
  return input
    .toLowerCase()
    .replace(/\b(sheikh|shaykh|dr|imam|al-qaria|qari)\b/g, '')
    .replace(/[^a-z0-9]/g, '');
}

/** Extracts the canonical reciter folder slug from an MP3Quran CDN URL. */
export function extractServerSlug(server: string): string {
  const m = server.match(/\/audio\/([^/]+)\//i);
  return m ? m[1].toLowerCase() : '';
}

const curatedByMp3Id = new Map<number, QuranReciter>();
const curatedByArNorm = new Map<string, QuranReciter>();
const curatedByEnNorm = new Map<string, QuranReciter>();
const curatedByServerSlug = new Map<string, QuranReciter>();

for (const r of CURATED_QURAN_RECITERS) {
  curatedByMp3Id.set(r.mp3QuranId, r);
  const arKey = normalizeArabicName(r.nameAr);
  if (arKey) curatedByArNorm.set(arKey, r);
  const enKey = normalizeEnglishName(r.nameEn);
  if (enKey) curatedByEnNorm.set(enKey, r);
  for (const m of getReciterMoshafs(r)) {
    const slug = extractServerSlug(m.server);
    if (slug) curatedByServerSlug.set(slug, r);
  }
}

function matchCuratedReciter(
  id: number,
  nameEn: string,
  nameAr: string,
  moshafs: QuranMoshaf[],
): QuranReciter | undefined {
  const byId = curatedByMp3Id.get(id);
  if (byId) return byId;
  for (const m of moshafs) {
    const slug = extractServerSlug(m.server);
    if (slug && curatedByServerSlug.has(slug)) {
      return curatedByServerSlug.get(slug);
    }
  }
  const arKey = normalizeArabicName(nameAr);
  if (arKey && curatedByArNorm.has(arKey)) return curatedByArNorm.get(arKey);
  const enKey = normalizeEnglishName(nameEn);
  if (enKey && curatedByEnNorm.has(enKey)) return curatedByEnNorm.get(enKey);
  return undefined;
}

function makeMonogram(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ق';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]} ${parts[parts.length - 1][0]}`.toUpperCase();
}

const TONES: QuranReciter['accentTone'][] = ['emerald', 'gold', 'teal', 'amber'];

function readCachedDirectory(): CachedDirectory | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedDirectory;
    if (parsed && Array.isArray(parsed.reciters) && parsed.reciters.length > 0) {
      return parsed;
    }
  } catch {
    // ignore corrupted cache
  }
  return null;
}

/**
 * Computes deduplicated merge stats for an already-normalized list of reciters.
 */
function buildCacheStats(
  reciters: QuranReciter[],
  source: DirectorySyncStats['source'],
): DirectorySyncStats {
  const curatedMatched = reciters.filter((r) => r.isVerifiedCurated).length;
  const partialCount = reciters.filter((r) => {
    const primary = getReciterMoshafs(r)[0];
    return (primary?.surahTotal ?? 0) < 114;
  }).length;
  return {
    total: reciters.length,
    curatedMatched,
    newlyMerged: reciters.length - curatedMatched,
    duplicatesSkipped: 0,
    partialCount,
    source,
  };
}

/**
 * Safely merges curated reciters with the live MP3Quran.net v3 directory.
 * Deduplicates by MP3Quran ID, server folder slug, normalized Arabic name, and normalized English name.
 * Never overwrites curated metadata, portraits, or user preferences.
 * Falls back cleanly to previously cached entries if offline.
 */
export async function fetchSyncedQuranDirectory(force = false): Promise<SyncedQuranDirectoryResult> {
  const cached = readCachedDirectory();
  if (!force && cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    // Re-hydrate curated entries so newly added curated metadata & portraits always take precedence
    const seenIds = new Set<string>();
    const refreshed: QuranReciter[] = [];
    for (const item of cached.reciters) {
      const moshafs = item.dynamicMoshafs ?? [];
      const curated = matchCuratedReciter(item.mp3QuranId, item.nameEn, item.nameAr, moshafs);
      const entry = curated
        ? { ...curated, dynamicMoshafs: moshafs.length > 0 ? moshafs : undefined }
        : item;
      if (!seenIds.has(entry.id)) {
        seenIds.add(entry.id);
        refreshed.push(entry);
      }
    }
    return { reciters: refreshed, stats: buildCacheStats(refreshed, 'cache') };
  }

  let engJson: { reciters: RawMp3QuranReciter[] };
  let arJson: { reciters: RawMp3QuranReciter[] };
  try {
    const [engRes, arRes] = await Promise.all([
      fetch('https://www.mp3quran.net/api/v3/reciters?language=eng'),
      fetch('https://www.mp3quran.net/api/v3/reciters?language=ar'),
    ]);
    if (!engRes.ok) {
      throw new Error('Failed to load MP3Quran directory.');
    }
    engJson = (await engRes.json()) as { reciters: RawMp3QuranReciter[] };
    arJson = arRes.ok ? ((await arRes.json()) as { reciters: RawMp3QuranReciter[] }) : { reciters: [] };
  } catch (err) {
    if (cached) {
      return { reciters: cached.reciters, stats: buildCacheStats(cached.reciters, 'offline-cache') };
    }
    throw err;
  }

  const arMap = new Map<number, RawMp3QuranReciter>(arJson.reciters.map((r) => [r.id, r]));

  const seenCuratedIds = new Set<string>();
  const seenApiIds = new Set<number>();
  const seenServerSlugs = new Set<string>();
  const seenArNames = new Set<string>();
  const seenEnNames = new Set<string>();

  const normalized: QuranReciter[] = [];
  let curatedMatched = 0;
  let duplicatesSkipped = 0;

  for (let idx = 0; idx < engJson.reciters.length; idx++) {
    const r = engJson.reciters[idx];
    if (!Array.isArray(r.moshaf) || r.moshaf.length === 0) continue;

    const arEntry = arMap.get(r.id);
    const arName = (arEntry?.name ?? r.name).trim();
    const enName = r.name.trim();
    const arMoshafNames = new Map<number, string>(
      (arEntry?.moshaf ?? []).map((m) => [m.id, m.name]),
    );

    const moshafs: QuranMoshaf[] = r.moshaf
      .filter((m) => typeof m.server === 'string' && m.server.startsWith('https://'))
      .map((m) => {
        const slist = (m.surah_list ?? '')
          .split(',')
          .map((x) => Number(x.trim()))
          .filter((n) => Number.isFinite(n) && n >= 1 && n <= 114);
        return {
          id: m.id,
          nameEn: m.name,
          nameAr: arMoshafNames.get(m.id) ?? m.name,
          server: m.server.endsWith('/') ? m.server : `${m.server}/`,
          surahTotal: m.surah_total,
          surahList: slist.length >= 114 ? null : slist,
        };
      })
      .sort((a, b) => b.surahTotal - a.surahTotal);

    if (moshafs.length === 0) continue;

    const curated = matchCuratedReciter(r.id, enName, arName, moshafs);
    if (curated) {
      if (seenCuratedIds.has(curated.id)) {
        duplicatesSkipped++;
        continue;
      }
      seenCuratedIds.add(curated.id);
      seenApiIds.add(r.id);
      curatedMatched++;
      const arNorm = normalizeArabicName(curated.nameAr);
      const enNorm = normalizeEnglishName(curated.nameEn);
      if (arNorm) seenArNames.add(arNorm);
      if (enNorm) seenEnNames.add(enNorm);
      for (const m of moshafs) {
        const slug = extractServerSlug(m.server);
        if (slug) seenServerSlugs.add(slug);
      }
      normalized.push({
        ...curated,
        dynamicMoshafs: moshafs,
      });
      continue;
    }

    const arNorm = normalizeArabicName(arName);
    const enNorm = normalizeEnglishName(enName);
    const primarySlug = extractServerSlug(moshafs[0].server);
    if (
      seenApiIds.has(r.id) ||
      (primarySlug && seenServerSlugs.has(primarySlug)) ||
      (arNorm && seenArNames.has(arNorm)) ||
      (enNorm && seenEnNames.has(enNorm))
    ) {
      duplicatesSkipped++;
      continue;
    }

    seenApiIds.add(r.id);
    if (primarySlug) seenServerSlugs.add(primarySlug);
    if (arNorm) seenArNames.add(arNorm);
    if (enNorm) seenEnNames.add(enNorm);

    const maxTotal = moshafs[0]?.surahTotal ?? 0;
    normalized.push({
      id: `mp3quran-${r.id}`,
      mp3QuranId: r.id,
      nameEn: enName,
      nameAr: arName,
      countryEn: 'MP3Quran Verified',
      countryAr: 'معتمد من MP3Quran',
      bioEn: `Verified reciter from the official MP3Quran.net API v3 directory (${maxTotal} / 114 surahs in primary mushaf).`,
      bioAr: `قارئ معتمد من مكتبة MP3Quran.net الرسمية (${maxTotal} / ١١٤ سورة في المصحف الرئيسي).`,
      styleTagEn: maxTotal >= 114 ? 'Complete 114' : `${maxTotal} Surahs (Partial)`,
      styleTagAr: maxTotal >= 114 ? 'مصحف كامل' : `${maxTotal} سورة (جزئي)`,
      portrait: null,
      monogram: makeMonogram(arName),
      accentTone: TONES[idx % TONES.length],
      isVerifiedCurated: false,
      dynamicMoshafs: moshafs,
    });
  }

  try {
    const payload: CachedDirectory = { fetchedAt: Date.now(), reciters: normalized };
    localStorage.setItem(CACHE_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage quota errors
  }

  const partialCount = normalized.filter((item) => (getReciterMoshafs(item)[0]?.surahTotal ?? 0) < 114).length;

  return {
    reciters: normalized,
    stats: {
      total: normalized.length,
      curatedMatched,
      newlyMerged: normalized.length - curatedMatched,
      duplicatesSkipped,
      partialCount,
      source: 'live',
    },
  };
}

/** Backwards-compatible helper returning only the deduplicated reciter array. */
export async function fetchFullQuranDirectory(force = false): Promise<QuranReciter[]> {
  const { reciters } = await fetchSyncedQuranDirectory(force);
  return reciters;
}

/** Deterministic daily suggestion based on calendar date so every day highlights a verified complete reciter + surah. */
export function getDailyQuranPick(): { reciterId: string; surahNumber: number } {
  const now = new Date();
  const daySeed = now.getFullYear() * 366 + (now.getMonth() + 1) * 31 + now.getDate();
  const completeReciters = CURATED_QURAN_RECITERS.filter(
    (r) => (getReciterMoshafs(r)[0]?.surahTotal ?? 0) >= 114,
  );
  const reciter = completeReciters[daySeed % completeReciters.length] ?? CURATED_QURAN_RECITERS[0];
  const featuredSurahs = [1, 2, 18, 19, 32, 36, 48, 50, 55, 56, 67, 73, 78, 87, 93, 94, 97, 112];
  // Highlight Surah Al-Kahf (18) every Friday!
  const surahNumber = now.getDay() === 5 ? 18 : featuredSurahs[daySeed % featuredSurahs.length];
  return { reciterId: reciter.id, surahNumber };
}

