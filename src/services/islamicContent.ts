/**
 * Data providers for the Islamic Daily Companion.
 *
 * Religious text is NEVER generated or edited here. It is fetched from documented sources:
 *  - Quran (Uthmani Arabic + Sahih International): https://alquran.cloud/api  (api.alquran.cloud)
 *  - Hadith: HadeethEnc.com API v1 (https://hadeethenc.com/ar/api-docs) – content must be shown unmodified
 *    with HadeethEnc.com credited as the source.
 * We only choose WHICH reference to show each day. If a source is unreachable the UI shows a fallback message.
 */

export interface DailyItem {
  id: string;
  kind: 'verse' | 'dua' | 'hadith';
  arabic: string;
  translation?: string;
  reference: string;
  extra?: string[];
  sourceName: string;
  sourceUrl: string;
}

const QURAN_API = 'https://api.alquran.cloud/v1';
const HADEETH_API = 'https://hadeethenc.com/api/v1';

// References only (surah:ayah). The text itself always comes from the Quran API.
const VERSE_REFS = [
  '2:152', '2:153', '2:186', '2:255', '2:45', '3:139', '3:159', '3:173', '3:200', '8:46',
  '11:115', '13:28', '14:7', '16:97', '20:14', '29:69', '39:10', '39:53', '40:60', '55:13',
  '65:2', '65:3', '93:5', '94:5', '94:6', '112:1',
];
const QURAN_DUA_REFS = [
  '2:201', '2:286', '3:8', '3:147', '7:23', '14:40', '14:41', '17:24', '20:25', '20:114',
  '21:87', '23:118', '25:74', '28:24', '59:10',
];
// Hadeeth ids taken from HadeethEnc.com pages (used only if the daily list request fails).
const FALLBACK_HADEETH_IDS = ['4560', '4563', '4792', '65000', '65007', '10098', '6765', '65008', '3419', '3390', '2962'];

const CACHE_KEY = 'redora-companion-cache-v1';

interface CacheShape {
  [key: string]: { day: string; item: DailyItem } | undefined;
}

function readCache(): CacheShape {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY) || '{}') as CacheShape;
  } catch {
    return {};
  }
}

function writeCache(key: string, day: string, item: DailyItem): void {
  try {
    const cache = readCache();
    cache[key] = { day, item };
    localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
  } catch {
    /* storage unavailable: ignore */
  }
}

/** Calendar day (YYYY-MM-DD) in the user's timezone + a stable integer index for rotation. */
export function getDayKey(timeZone = 'Africa/Cairo', now = new Date()): { day: string; index: number } {
  let day: string;
  try {
    day = now.toLocaleDateString('en-CA', { timeZone });
  } catch {
    day = now.toLocaleDateString('en-CA');
  }
  const [y, m, d] = day.split('-').map(Number);
  return { day, index: Math.floor(Date.UTC(y, m - 1, d) / 86_400_000) };
}

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as T;
}

interface AyahEdition {
  text: string;
  numberInSurah: number;
  surah: { number: number; name: string; englishName: string };
  edition: { identifier: string };
}

async function fetchAyah(ref: string, kind: 'verse' | 'dua'): Promise<DailyItem> {
  const body = await getJson<{ data: AyahEdition[] }>(
    `${QURAN_API}/ayah/${ref}/editions/quran-uthmani,en.sahih`,
  );
  const ar = body.data.find((e) => e.edition.identifier === 'quran-uthmani');
  const en = body.data.find((e) => e.edition.identifier === 'en.sahih');
  if (!ar) throw new Error('Arabic text missing');
  const { number: sNum, name, englishName } = ar.surah;
  return {
    id: `${kind}:${sNum}:${ar.numberInSurah}`,
    kind,
    arabic: ar.text,
    translation: en?.text,
    reference: `${name} (${englishName}) — ${sNum}:${ar.numberInSurah}`,
    sourceName: 'Quran text: Al Quran Cloud (Uthmani) · Translation: Sahih International',
    sourceUrl: `https://quran.com/${sNum}/${ar.numberInSurah}`,
  };
}

interface HadeethOne {
  id: string;
  title: string;
  hadeeth: string;
  attribution?: string;
  grade?: string;
  explanation?: string;
  reference?: string;
  hadeeth_ar?: string;
  attribution_ar?: string;
  grade_ar?: string;
}

async function fetchHadeethById(id: string, lang: 'ar' | 'en'): Promise<DailyItem> {
  const ar = await getJson<HadeethOne>(`${HADEETH_API}/hadeeths/one/?id=${id}&language=ar`);
  let en: HadeethOne | null = null;
  if (lang === 'en') {
    try {
      en = await getJson<HadeethOne>(`${HADEETH_API}/hadeeths/one/?id=${id}&language=en`);
    } catch {
      en = null; // not translated: Arabic original is still shown
    }
  }
  const extra: string[] = [];
  if (ar.attribution) extra.push(`${lang === 'ar' ? 'التخريج' : 'Attribution'}: ${en?.attribution ?? ar.attribution}`);
  if (ar.grade) extra.push(`${lang === 'ar' ? 'الدرجة' : 'Grade'}: ${en?.grade ?? ar.grade}`);
  return {
    id: `hadith:${ar.id}`,
    kind: 'hadith',
    arabic: ar.hadeeth,
    translation: en?.hadeeth,
    reference: (ar.reference || '').split('\n').filter(Boolean).slice(0, 3).join(' · ') || ar.title,
    extra,
    sourceName: 'HadeethEnc.com',
    sourceUrl: `https://hadeethenc.com/ar/browse/hadith/${ar.id}`,
  };
}

async function fetchHadeeth(index: number, lang: 'ar' | 'en'): Promise<DailyItem> {
  let id = FALLBACK_HADEETH_IDS[index % FALLBACK_HADEETH_IDS.length];
  try {
    // Category 5 = virtues & manners. One hadeeth per page => a stable daily rotation.
    const page = (index % 1000) + 1;
    const list = await getJson<{ data: { id: string }[] }>(
      `${HADEETH_API}/hadeeths/list/?language=ar&category_id=5&page=${page}&per_page=1`,
    );
    if (list.data?.[0]?.id) id = list.data[0].id;
  } catch {
    /* use the fallback id */
  }
  return fetchHadeethById(id, lang);
}

export type DailyKind = 'verse' | 'dua' | 'hadith';

export interface DailyResult {
  item: DailyItem | null;
  /** true when the shown item is from an earlier day (offline/unreachable source). */
  stale: boolean;
}

export async function loadDaily(kind: DailyKind, lang: 'ar' | 'en', timeZone: string): Promise<DailyResult> {
  const { day, index } = getDayKey(timeZone);
  const cacheKey = kind === 'hadith' ? `${kind}-${lang}` : kind;
  const cached = readCache()[cacheKey];
  if (cached && cached.day === day) return { item: cached.item, stale: false };
  try {
    const item =
      kind === 'verse'
        ? await fetchAyah(VERSE_REFS[index % VERSE_REFS.length], 'verse')
        : kind === 'dua'
          ? await fetchAyah(QURAN_DUA_REFS[index % QURAN_DUA_REFS.length], 'dua')
          : await fetchHadeeth(index, lang);
    writeCache(cacheKey, day, item);
    return { item, stale: false };
  } catch {
    return cached ? { item: cached.item, stale: true } : { item: null, stale: false };
  }
}

export type DuaCategoryId =
  | 'quranic'
  | 'morning-evening'
  | 'sleep'
  | 'forgiveness'
  | 'distress'
  | 'travel'
  | 'guidance';

export interface DuaCategoryMeta {
  id: DuaCategoryId;
  labelAr: string;
  labelEn: string;
  sourceKind: 'quran' | 'hadeethenc';
  /** Verified Quran surah:ayah refs returned 200 OK from api.alquran.cloud/v1 */
  quranRefs?: string[];
  /** Verified HadeethEnc API v1 category_id from /categories/list/ */
  hadeethCategoryId?: string;
}

export const DUA_CATEGORIES: DuaCategoryMeta[] = [
  {
    id: 'quranic',
    labelAr: 'أدعية قرآنية',
    labelEn: 'Quranic Duas',
    sourceKind: 'quran',
    quranRefs: ['2:201', '2:286', '3:8', '25:74', '14:40', '17:24'],
  },
  {
    id: 'guidance',
    labelAr: 'الهداية والتيسير',
    labelEn: 'Guidance & Ease',
    sourceKind: 'quran',
    quranRefs: ['20:25', '20:114', '17:80', '60:4', '28:24'],
  },
  {
    id: 'forgiveness',
    labelAr: 'الاستغفار والتوبة',
    labelEn: 'Forgiveness',
    sourceKind: 'quran',
    quranRefs: ['21:87', '23:118', '71:28'],
    hadeethCategoryId: '321',
  },
  {
    id: 'travel',
    labelAr: 'السفر والتنقل',
    labelEn: 'Travel',
    sourceKind: 'quran',
    quranRefs: ['43:13', '43:14'],
    hadeethCategoryId: '292',
  },
  {
    id: 'morning-evening',
    labelAr: 'الصباح والمساء',
    labelEn: 'Morning & Evening',
    sourceKind: 'hadeethenc',
    hadeethCategoryId: '301',
  },
  {
    id: 'sleep',
    labelAr: 'النوم والاستيقاظ',
    labelEn: 'Sleep & Waking',
    sourceKind: 'hadeethenc',
    hadeethCategoryId: '293',
  },
  {
    id: 'distress',
    labelAr: 'تيسير الكرب والشدة',
    labelEn: 'Hard Times',
    sourceKind: 'hadeethenc',
    hadeethCategoryId: '307',
  },
];

const DUA_CAT_CACHE_KEY = 'redora-dua-categories-cache-v1';

interface CategoryCacheShape {
  [key: string]: { savedAt: number; items: DailyItem[] } | undefined;
}

function readCategoryCache(): CategoryCacheShape {
  try {
    return JSON.parse(localStorage.getItem(DUA_CAT_CACHE_KEY) || '{}') as CategoryCacheShape;
  } catch {
    return {};
  }
}

function writeCategoryCache(key: string, items: DailyItem[]): void {
  try {
    const cache = readCategoryCache();
    cache[key] = { savedAt: Date.now(), items };
    localStorage.setItem(DUA_CAT_CACHE_KEY, JSON.stringify(cache));
  } catch {
    /* ignore storage quota/privacy errors */
  }
}

export interface CategoryDuasResult {
  items: DailyItem[];
  stale: boolean;
}

/**
 * Loads authenticated duas/supplications for a category strictly from verified APIs:
 * - Quranic verses via api.alquran.cloud/v1 (Uthmani + Sahih International)
 * - Prophetic supplications via HadeethEnc.com API v1 (unmodified, credited with source links)
 * Falls back gracefully to cached results when offline; never invents religious text.
 */
export async function loadDuaCategory(
  categoryId: DuaCategoryId,
  lang: 'ar' | 'en',
  limit = 6,
): Promise<CategoryDuasResult> {
  const meta = DUA_CATEGORIES.find((c) => c.id === categoryId);
  if (!meta) return { items: [], stale: false };

  const cacheKey = `${categoryId}-${lang}`;
  const cached = readCategoryCache()[cacheKey];
  const FRESH_MS = 24 * 60 * 60 * 1000;
  if (cached && cached.items.length > 0 && Date.now() - cached.savedAt < FRESH_MS) {
    return { items: cached.items, stale: false };
  }

  try {
    const results: DailyItem[] = [];

    if (meta.quranRefs?.length) {
      const ayahItems = await Promise.allSettled(
        meta.quranRefs.slice(0, limit).map((ref) => fetchAyah(ref, 'dua')),
      );
      for (const r of ayahItems) {
        if (r.status === 'fulfilled') results.push(r.value);
      }
    }

    if (meta.hadeethCategoryId && results.length < limit) {
      const remaining = Math.min(4, limit - results.length);
      const list = await getJson<{ data?: { id: string }[] }>(
        `${HADEETH_API}/hadeeths/list/?language=ar&category_id=${meta.hadeethCategoryId}&page=1&per_page=${remaining}`,
      );
      const ids = (list.data ?? []).map((entry) => entry.id).filter(Boolean);
      const hadithItems = await Promise.allSettled(ids.map((id) => fetchHadeethById(id, lang)));
      for (const r of hadithItems) {
        if (r.status === 'fulfilled') {
          results.push({ ...r.value, kind: 'dua' });
        }
      }
    }

    if (results.length > 0) {
      writeCategoryCache(cacheKey, results);
      return { items: results, stale: false };
    }
    return cached ? { items: cached.items, stale: true } : { items: [], stale: false };
  } catch {
    return cached ? { items: cached.items, stale: true } : { items: [], stale: false };
  }
}

const SAHABA_CACHE_KEY = 'redora-sahaba-cache-v1';

export interface SahabaSnippetItem {
  id: string;
  title: string;
  arabic: string;
  translation?: string;
  reference: string;
  sourceUrl: string;
}

/**
 * Loads authentic narrations about the Sahaba (Companions) strictly from HadeethEnc.com API v1
 * verified category 276 ("Merits of the Companions"). Never fabricates religious text.
 * Caches results for 24h in localStorage so the floating desktop pill works offline after first fetch.
 */
export async function loadSahabaSnippets(
  lang: 'ar' | 'en',
  limit = 10,
): Promise<{ items: SahabaSnippetItem[]; stale: boolean }> {
  const cacheKey = `sahaba-276-${lang}`;
  let cached: { savedAt: number; items: SahabaSnippetItem[] } | undefined;
  try {
    const raw = JSON.parse(localStorage.getItem(SAHABA_CACHE_KEY) || '{}') as Record<
      string,
      { savedAt: number; items: SahabaSnippetItem[] } | undefined
    >;
    cached = raw[cacheKey];
  } catch {
    cached = undefined;
  }

  const FRESH_MS = 24 * 60 * 60 * 1000;
  if (cached && cached.items.length > 0 && Date.now() - cached.savedAt < FRESH_MS) {
    return { items: cached.items, stale: false };
  }

  try {
    const list = await getJson<{ data?: { id: string; title: string }[] }>(
      `${HADEETH_API}/hadeeths/list/?language=ar&category_id=276&page=1&per_page=${Math.min(15, limit)}`,
    );
    const entries = (list.data ?? []).filter((entry) => entry.id && entry.title);
    const items: SahabaSnippetItem[] = entries.map((entry) => ({
      id: `sahaba:${entry.id}`,
      title: entry.title,
      arabic: entry.title,
      reference: lang === 'ar' ? 'فضائل الصحابة · HadeethEnc.com' : 'Merits of the Companions · HadeethEnc.com',
      sourceUrl: `https://hadeethenc.com/ar/browse/hadith/${entry.id}`,
    }));

    if (items.length > 0) {
      // Enrich English titles when language is EN (non-blocking best-effort)
      if (lang === 'en') {
        try {
          const enList = await getJson<{ data?: { id: string; title: string }[] }>(
            `${HADEETH_API}/hadeeths/list/?language=en&category_id=276&page=1&per_page=${Math.min(15, limit)}`,
          );
          const enMap = new Map((enList.data ?? []).map((e) => [e.id, e.title]));
          for (const item of items) {
            const rawId = item.id.replace('sahaba:', '');
            const enTitle = enMap.get(rawId);
            if (enTitle) {
              item.title = enTitle;
              item.translation = enTitle;
            }
          }
        } catch {
          // Keep verified Arabic titles if EN list fails
        }
      }

      try {
        const all = JSON.parse(localStorage.getItem(SAHABA_CACHE_KEY) || '{}') as Record<
          string,
          { savedAt: number; items: SahabaSnippetItem[] }
        >;
        all[cacheKey] = { savedAt: Date.now(), items };
        localStorage.setItem(SAHABA_CACHE_KEY, JSON.stringify(all));
      } catch {
        // ignore storage errors
      }
      return { items, stale: false };
    }

    return cached ? { items: cached.items, stale: true } : { items: [], stale: false };
  } catch {
    return cached ? { items: cached.items, stale: true } : { items: [], stale: false };
  }
}
