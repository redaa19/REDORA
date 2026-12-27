export type RevelationType = 'Meccan' | 'Medinan';

export interface SurahMeta {
  number: number; // 1..114
  nameAr: string; // clean searchable Arabic name (e.g., الفاتحة)
  nameUthmani: string; // display Uthmani script (e.g., سُورَةُ ٱلْفَاتِحَةِ)
  nameEn: string; // clean English transliteration (e.g., Al-Fatihah)
  meaningEn: string; // English meaning (e.g., The Opening)
  ayahs: number;
  revelationType: RevelationType;
}

export interface QuranMoshaf {
  id: number;
  nameEn: string;
  nameAr: string;
  server: string; // trailing slash guaranteed
  surahTotal: number;
  /** When null, all 114 surahs (1..114) are available on this server. */
  surahList: number[] | null;
}

export interface QuranPortraitAttribution {
  url: string;
  license: string;
  sourceLabel: string;
}

export interface QuranReciter {
  id: string; // stable slug (e.g., 'mishary-alafasy')
  mp3QuranId: number;
  nameEn: string;
  nameAr: string;
  countryEn: string;
  countryAr: string;
  bioEn: string;
  bioAr: string;
  styleTagEn: string;
  styleTagAr: string;
  portrait: QuranPortraitAttribution | null;
  monogram: string; // dignified Arabic/Latin initials fallback
  accentTone: 'emerald' | 'gold' | 'teal' | 'amber';
  isVerifiedCurated: boolean;
  /** Populated for API-directory entries loaded at runtime. */
  dynamicMoshafs?: QuranMoshaf[];
}

export type QuranRepeatMode = 'none' | 'surah' | 'continuous';

export interface QuranTrackContext {
  reciterId: string;
  mp3QuranId: number;
  moshafId: number;
  moshafNameEn: string;
  moshafNameAr: string;
  surahNumber: number;
  surahNameEn: string;
  surahNameAr: string;
  reciterNameEn: string;
  reciterNameAr: string;
  reciterPortrait: string | null;
  reciterMonogram: string;
  server: string;
  surahList: number[] | null;
}

export interface QuranHistoryEntry {
  key: string; // `${reciterId}:${moshafId}:${surahNumber}`
  reciterId: string;
  mp3QuranId: number;
  moshafId: number;
  surahNumber: number;
  positionSec: number;
  durationSec: number;
  playedAt: number;
}

export interface QuranPreferences {
  selectedReciterId: string;
  selectedMoshafId: number | null;
  favoriteReciters: string[];
  favoriteSurahs: number[];
  recentlyPlayed: QuranHistoryEntry[];
  lastPlayed: QuranHistoryEntry | null;
  repeatMode: QuranRepeatMode;
  autoExpandIsland: boolean;
}

