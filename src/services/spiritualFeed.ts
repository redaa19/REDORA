import { ADHKAR_LIST, AzkarCategory } from '../data/islamicData';
import { loadDuaCategory, loadSahabaSnippets } from './islamicContent';

export type SpiritualKind = 'dhikr' | 'dua' | 'sahaba';

export interface SpiritualFeedItem {
  id: string;
  kind: SpiritualKind;
  shortText: string;
  fullText: string;
  reference: string;
  sourceUrl?: string;
}

function getPreferredAzkarPeriod(hour: number): AzkarCategory {
  if (hour >= 4 && hour < 12) return 'morning';
  if (hour >= 15 && hour < 20) return 'evening';
  if (hour >= 21 || hour < 4) return 'before-sleep';
  return 'after-prayer';
}

export function truncateSnippet(text: string, maxLen = 46): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  const slice = clean.slice(0, maxLen);
  const lastSpace = slice.lastIndexOf(' ');
  return `${(lastSpace > 18 ? slice.slice(0, lastSpace) : slice).trim()}…`;
}

/** Immediate authenticated local adhkar items (zero network wait, zero fabricated text). */
export function getLocalAdhkarItems(lang: 'ar' | 'en', now = new Date()): SpiritualFeedItem[] {
  const preferred = getPreferredAzkarPeriod(now.getHours());
  const prioritized = [
    ...ADHKAR_LIST.filter((d) => d.period === preferred),
    ...ADHKAR_LIST.filter((d) => d.period !== preferred),
  ];
  return prioritized.map((d) => {
    const fullText = lang === 'ar' ? d.arabic : d.translation;
    return {
      id: `dhikr:${d.id}`,
      kind: 'dhikr',
      shortText: truncateSnippet(fullText, 44),
      fullText,
      reference: d.reference,
    };
  });
}

/**
 * Builds an interleaved rotating feed of:
 *  - Authenticated Adhkar (from local ADHKAR_LIST)
 *  - Verified Quranic Duas (from api.alquran.cloud/v1, cached 24h)
 *  - Verified Sahaba narrations (from HadeethEnc.com API v1 category 276, cached 24h)
 */
export async function loadSpiritualFeed(
  lang: 'ar' | 'en',
  now = new Date(),
): Promise<SpiritualFeedItem[]> {
  const adhkar = getLocalAdhkarItems(lang, now);
  const [duaRes, sahabaRes] = await Promise.allSettled([
    loadDuaCategory('quranic', lang, 6),
    loadSahabaSnippets(lang, 8),
  ]);

  const duas: SpiritualFeedItem[] =
    duaRes.status === 'fulfilled'
      ? duaRes.value.items.map((d) => {
          const text = lang === 'ar' ? d.arabic : d.translation || d.arabic;
          return {
            id: d.id,
            kind: 'dua',
            shortText: truncateSnippet(text, 44),
            fullText: text,
            reference: d.reference,
            sourceUrl: d.sourceUrl,
          };
        })
      : [];

  const sahaba: SpiritualFeedItem[] =
    sahabaRes.status === 'fulfilled'
      ? sahabaRes.value.items.map((s) => {
          const text = lang === 'ar' ? s.arabic : s.translation || s.title;
          return {
            id: s.id,
            kind: 'sahaba',
            shortText: truncateSnippet(text, 44),
            fullText: text,
            reference: s.reference,
            sourceUrl: s.sourceUrl,
          };
        })
      : [];

  // Interleave dhikr -> dua -> sahaba so every few rotations show all three kinds cleanly
  const out: SpiritualFeedItem[] = [];
  const maxLen = Math.max(adhkar.length, duas.length, sahaba.length);
  for (let i = 0; i < maxLen; i += 1) {
    if (adhkar[i]) out.push(adhkar[i]);
    if (sahaba[i]) out.push(sahaba[i]);
    if (duas[i]) out.push(duas[i]);
  }
  return out.length > 0 ? out : adhkar;
}

export function getSpiritualKindMeta(kind: SpiritualKind, isAr: boolean): { label: string; color: string } {
  switch (kind) {
    case 'sahaba':
      return { label: isAr ? 'صحابة' : 'Sahaba', color: '#c4b5fd' };
    case 'dua':
      return { label: isAr ? 'دعاء' : 'Dua', color: '#34d399' };
    case 'dhikr':
    default:
      return { label: isAr ? 'ذكر' : 'Dhikr', color: '#ffd479' };
  }
}
