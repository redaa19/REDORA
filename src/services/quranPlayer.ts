import { audioEngine } from './audioEngine';
import { CURATED_QURAN_RECITERS, CURATED_RECITER_BY_ID } from '../data/quranReciters';
import {
  buildSurahAudioUrl,
  getAvailableSurahs,
  getDefaultMoshaf,
  getReciterMoshafs,
} from '../data/quranAudioSources';
import { SURAH_BY_NUMBER } from '../data/surahs';
import { REDORA_ASSETS } from '../data/themes';
import { QuranMoshaf, QuranReciter } from '../types/quran';
import { useRedoraStore } from '../store/useRedoraStore';

// Runtime registry so dynamic reciters loaded from MP3Quran API v3 also support prev/next/resume seamlessly.
const dynamicReciterMap = new Map<string, QuranReciter>();
let cacheHydrated = false;

export function registerDynamicReciters(list: QuranReciter[]) {
  for (const r of list) {
    dynamicReciterMap.set(r.id, r);
  }
}

function hydrateDynamicRecitersFromCache() {
  if (cacheHydrated || typeof localStorage === 'undefined') return;
  cacheHydrated = true;
  try {
    const raw = localStorage.getItem('redora-mp3quran-directory-v1');
    if (!raw) return;
    const parsed = JSON.parse(raw) as { reciters?: QuranReciter[] };
    if (Array.isArray(parsed?.reciters)) {
      registerDynamicReciters(parsed.reciters);
    }
  } catch {
    // ignore malformed cache
  }
}

export function resolveReciterById(id: string): QuranReciter {
  const curated = CURATED_RECITER_BY_ID.get(id);
  if (curated) return curated;
  if (!dynamicReciterMap.has(id)) {
    hydrateDynamicRecitersFromCache();
  }
  return dynamicReciterMap.get(id) ?? CURATED_QURAN_RECITERS[0];
}

export function resolveMoshaf(reciter: QuranReciter, moshafId?: number | null): QuranMoshaf | null {
  const list = getReciterMoshafs(reciter);
  if (moshafId != null) {
    const found = list.find((m) => m.id === moshafId);
    if (found) return found;
  }
  return getDefaultMoshaf(reciter);
}

export function makeQuranHistoryKey(reciterId: string, moshafId: number, surahNumber: number): string {
  return `${reciterId}:${moshafId}:${surahNumber}`;
}

export interface PlayQuranOptions {
  reciter?: QuranReciter;
  reciterId?: string;
  moshafId?: number | null;
  surahNumber: number;
  startAtSec?: number;
  expandIsland?: boolean;
}

export function playQuranSurah(opts: PlayQuranOptions): boolean {
  const store = useRedoraStore.getState();
  const reciter = opts.reciter ?? resolveReciterById(opts.reciterId ?? store.quran.selectedReciterId);
  const moshaf = resolveMoshaf(reciter, opts.moshafId ?? store.quran.selectedMoshafId);
  if (!moshaf) return false;

  const url = buildSurahAudioUrl(moshaf, opts.surahNumber);
  if (!url) return false;

  const surah = SURAH_BY_NUMBER.get(opts.surahNumber);
  const lang = store.language;
  const surahNameEn = surah?.nameEn ?? `Surah ${opts.surahNumber}`;
  const surahNameAr = surah?.nameAr ?? `${opts.surahNumber}`;

  const quranMeta = {
    reciterId: reciter.id,
    mp3QuranId: reciter.mp3QuranId,
    moshafId: moshaf.id,
    moshafNameEn: moshaf.nameEn,
    moshafNameAr: moshaf.nameAr,
    surahNumber: opts.surahNumber,
    surahNameEn,
    surahNameAr,
    reciterNameEn: reciter.nameEn,
    reciterNameAr: reciter.nameAr,
    reciterPortrait: reciter.portrait?.url ?? null,
    reciterMonogram: reciter.monogram,
    server: moshaf.server,
    surahList: moshaf.surahList,
  };

  store.recordQuranPlay({
    key: makeQuranHistoryKey(reciter.id, moshaf.id, opts.surahNumber),
    reciterId: reciter.id,
    mp3QuranId: reciter.mp3QuranId,
    moshafId: moshaf.id,
    surahNumber: opts.surahNumber,
    positionSec: opts.startAtSec ?? 0,
    durationSec: 0,
    playedAt: Date.now(),
  });

  // Optionally expand Dynamic Island smoothly to show Quran now playing
  const shouldExpand = opts.expandIsland ?? (store.quran.autoExpandIsland && store.island.autoExpand);
  if (shouldExpand) {
    store.openIslandMode('media');
  }

  audioEngine.playTrack(
    {
      id: `quran_${reciter.id}_${moshaf.id}_${opts.surahNumber}`,
      title: lang === 'ar' ? `سورة ${surahNameAr}` : `Surah ${surahNameEn}`,
      artist: lang === 'ar' ? reciter.nameAr : reciter.nameEn,
      source: 'quran-cdn',
      url,
      artwork: reciter.portrait?.url ?? REDORA_ASSETS.islamicPattern,
      isLive: false,
      quranMeta,
    },
    opts.startAtSec,
  );

  return true;
}

export function stepQuranSurah(direction: -1 | 1): boolean {
  const track = audioEngine.getState().track;
  const store = useRedoraStore.getState();

  const reciterId = track?.quranMeta?.reciterId ?? store.quran.lastPlayed?.reciterId ?? store.quran.selectedReciterId;
  const moshafId = track?.quranMeta?.moshafId ?? store.quran.lastPlayed?.moshafId ?? store.quran.selectedMoshafId;
  const currentSurah = track?.quranMeta?.surahNumber ?? store.quran.lastPlayed?.surahNumber ?? 1;

  const reciter = resolveReciterById(reciterId);
  const moshaf = resolveMoshaf(reciter, moshafId);
  if (!moshaf) return false;

  const available = getAvailableSurahs(moshaf);
  if (available.length === 0) return false;

  const idx = available.indexOf(currentSurah);
  const nextIdx =
    idx === -1
      ? 0
      : (idx + direction + available.length) % available.length;

  return playQuranSurah({
    reciter,
    moshafId: moshaf.id,
    surahNumber: available[nextIdx],
    expandIsland: false,
  });
}

export function playRandomReciterSurah(surahNumber?: number): QuranReciter {
  const pool = CURATED_QURAN_RECITERS;
  const currentId = useRedoraStore.getState().quran.selectedReciterId;
  const candidates = pool.filter((r) => r.id !== currentId);
  const chosen = candidates[Math.floor(Math.random() * candidates.length)] ?? pool[0];
  const moshaf = getDefaultMoshaf(chosen);
  let targetSurah = surahNumber ?? 1;
  if (moshaf && !getAvailableSurahs(moshaf).includes(targetSurah)) {
    targetSurah = getAvailableSurahs(moshaf)[0] ?? 1;
  }
  playQuranSurah({
    reciter: chosen,
    moshafId: moshaf?.id ?? null,
    surahNumber: targetSurah,
  });
  return chosen;
}

export function resumeLastQuran(): boolean {
  const last = useRedoraStore.getState().quran.lastPlayed;
  if (!last) return false;
  return playQuranSurah({
    reciterId: last.reciterId,
    moshafId: last.moshafId,
    surahNumber: last.surahNumber,
    startAtSec: last.positionSec,
  });
}

let initialized = false;
let lastSavedAt = 0;

/**
 * Attaches global Quran playback lifecycle hooks to the single RedoraAudioEngine.
 * Safe to call once on app mount; returns cleanup function.
 */
export function initQuranAudioCoordinator(): () => void {
  if (initialized) return () => {};
  initialized = true;
  hydrateDynamicRecitersFromCache();

  audioEngine.setCallbacks({
    onEnded: (track) => {
      if (track?.source !== 'quran-cdn' || !track.quranMeta) return;
      const mode = useRedoraStore.getState().quran.repeatMode;
      if (mode === 'surah') {
        audioEngine.replay();
      } else if (mode === 'continuous') {
        stepQuranSurah(1);
      }
    },
    onNext: () => {
      const track = audioEngine.getState().track;
      if (track?.source === 'quran-cdn' || !track) {
        stepQuranSurah(1);
      }
    },
    onPrevious: () => {
      const track = audioEngine.getState().track;
      if (track?.source === 'quran-cdn' || !track) {
        stepQuranSurah(-1);
      }
    },
  });

  const unsub = audioEngine.subscribe((st) => {
    if (st.track?.source !== 'quran-cdn' || !st.track.quranMeta) return;
    if (st.loading || st.duration <= 0) return;
    if (!st.playing && st.currentTime < 1) return;
    const now = Date.now();
    if (now - lastSavedAt < 5000) return;
    lastSavedAt = now;
    const meta = st.track.quranMeta;
    useRedoraStore
      .getState()
      .updateQuranProgress(
        makeQuranHistoryKey(meta.reciterId, meta.moshafId, meta.surahNumber),
        Math.floor(st.currentTime),
        Math.floor(st.duration),
      );
  });

  return () => {
    unsub();
    initialized = false;
  };
}

