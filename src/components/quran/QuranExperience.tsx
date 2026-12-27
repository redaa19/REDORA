import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Clock,
  Globe,
  Heart,
  Loader2,
  Pause,
  Play,
  RefreshCw,
  Repeat,
  Repeat1,
  Search,
  Shuffle,
  SkipBack,
  SkipForward,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useRedoraStore } from '../../store/useRedoraStore';
import { audioEngine, AudioEngineState } from '../../services/audioEngine';
import { CURATED_QURAN_RECITERS, PORTRAIT_VERIFIED_COUNT } from '../../data/quranReciters';
import { ALL_SURAHS, SURAH_BY_NUMBER } from '../../data/surahs';
import {
  RIWAYAH_OPTIONS,
  RiwayahFilterKey,
  STYLE_OPTIONS,
  StyleFilterKey,
  extractRiwayah,
  getReciterMoshafs,
  isReciterComplete,
  isSurahAvailableInMoshaf,
  reciterHasRiwayah,
  reciterHasStyle,
} from '../../data/quranAudioSources';
import {
  DirectorySyncStats,
  fetchSyncedQuranDirectory,
  getDailyQuranPick,
  matchesArabicQuery,
} from '../../services/quranCatalog';
import {
  playQuranSurah,
  playRandomReciterSurah,
  registerDynamicReciters,
  resolveMoshaf,
  resolveReciterById,
  resumeLastQuran,
  stepQuranSurah,
} from '../../services/quranPlayer';
import { QuranReciter } from '../../types/quran';
import { AudioVisualizer } from '../AudioVisualizer';
import { formatDuration } from '../../utils/openSafe';
import { ReciterPortrait } from './ReciterPortrait';
import { QuranReciterProfileModal } from './QuranReciterProfileModal';

type QuranSubTab = 'reciters' | 'surahs' | 'favorites' | 'recent' | 'directory' | 'reader';
type SurahFilter = 'all' | 'Meccan' | 'Medinan' | 'available';
type ReciterFilter = 'all' | 'complete' | 'partial' | 'multi' | 'portrait' | 'favorites';

interface SurahAyah {
  numberInSurah: number;
  text: string;
  translation?: string;
}

export function QuranExperience() {
  const {
    language,
    quran,
    updateQuran,
    toggleFavoriteReciter,
    toggleFavoriteSurah,
    setQuranRepeatMode,
    openIslandMode,
  } = useRedoraStore();
  const isAr = language === 'ar';

  const [audio, setAudio] = useState<AudioEngineState>(() => audioEngine.getState());
  const [subTab, setSubTab] = useState<QuranSubTab>('reciters');
  const [reciterSearch, setReciterSearch] = useState('');
  const [reciterFilter, setReciterFilter] = useState<ReciterFilter>('all');
  const [riwayahFilter, setRiwayahFilter] = useState<RiwayahFilterKey>('all');
  const [styleFilter, setStyleFilter] = useState<StyleFilterKey>('all');
  const [surahSearch, setSurahSearch] = useState('');
  const [surahFilter, setSurahFilter] = useState<SurahFilter>('all');
  const [profileReciter, setProfileReciter] = useState<QuranReciter | null>(null);

  // Full live MP3Quran v3 directory (lazy-loaded only when user opens Full API tab)
  const [directory, setDirectory] = useState<QuranReciter[]>([]);
  const [dirStats, setDirStats] = useState<DirectorySyncStats | null>(null);
  const [dirLoading, setDirLoading] = useState(false);
  const [dirError, setDirError] = useState<string | null>(null);
  const [dirSearch, setDirSearch] = useState('');

  // Mushaf text reader (api.alquran.cloud)
  const [readerSurahNum, setReaderSurahNum] = useState(1);
  const [ayahs, setAyahs] = useState<SurahAyah[]>([]);
  const [readerTitle, setReaderTitle] = useState('Al-Fatihah · الفاتحة');
  const [readerLoading, setReaderLoading] = useState(false);
  const [readerError, setReaderError] = useState<string | null>(null);

  useEffect(() => audioEngine.subscribe(setAudio), []);

  const activeReciter = useMemo(
    () => resolveReciterById(audio.track?.quranMeta?.reciterId ?? quran.selectedReciterId),
    [audio.track?.quranMeta?.reciterId, quran.selectedReciterId],
  );
  const activeMoshaf = useMemo(
    () => resolveMoshaf(activeReciter, audio.track?.quranMeta?.moshafId ?? quran.selectedMoshafId),
    [activeReciter, audio.track?.quranMeta?.moshafId, quran.selectedMoshafId],
  );

  const dailyPick = useMemo(() => getDailyQuranPick(), []);
  const dailyReciter = useMemo(() => resolveReciterById(dailyPick.reciterId), [dailyPick.reciterId]);
  const dailySurah = SURAH_BY_NUMBER.get(dailyPick.surahNumber) ?? ALL_SURAHS[0];

  const isQuranActive = audio.track?.source === 'quran-cdn';
  const currentSurahNum = audio.track?.quranMeta?.surahNumber ?? quran.lastPlayed?.surahNumber ?? 1;
  const currentSurahMeta = SURAH_BY_NUMBER.get(currentSurahNum) ?? ALL_SURAHS[0];

  const loadDirectory = async (force = false) => {
    setDirLoading(true);
    setDirError(null);
    try {
      const { reciters, stats } = await fetchSyncedQuranDirectory(force);
      registerDynamicReciters(reciters);
      setDirectory(reciters);
      setDirStats(stats);
    } catch {
      setDirError(
        isAr
          ? `تعذر تحميل دليل MP3Quran.net الكامل حاليًا. القراء المعتمدون الـ ${CURATED_QURAN_RECITERS.length} متاحون دائمًا.`
          : `Unable to load the live MP3Quran.net directory right now. All ${CURATED_QURAN_RECITERS.length} curated reciters remain available.`,
      );
    } finally {
      setDirLoading(false);
    }
  };

  useEffect(() => {
    if (subTab === 'directory' && directory.length === 0 && !dirLoading && !dirError) {
      loadDirectory();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subTab]);

  const loadReaderSurah = async (surahNum: number) => {
    setReaderSurahNum(surahNum);
    setReaderLoading(true);
    setReaderError(null);
    try {
      const [arRes, enRes] = await Promise.all([
        fetch(`https://api.alquran.cloud/v1/surah/${surahNum}/quran-uthmani`),
        fetch(`https://api.alquran.cloud/v1/surah/${surahNum}/en.sahih`),
      ]);
      if (!arRes.ok) throw new Error('Failed to load surah text');
      const arJson = await arRes.json();
      const enJson = enRes.ok ? await enRes.json() : null;
      const enAyahs: { numberInSurah: number; text: string }[] = enJson?.data?.ayahs ?? [];
      const merged: SurahAyah[] = (arJson.data.ayahs ?? []).map(
        (a: { numberInSurah: number; text: string }) => ({
          numberInSurah: a.numberInSurah,
          text: a.text,
          translation: enAyahs.find((e) => e.numberInSurah === a.numberInSurah)?.text,
        }),
      );
      setReaderTitle(`${arJson.data.englishName} · ${arJson.data.name}`);
      setAyahs(merged);
    } catch {
      setReaderError(
        isAr
          ? 'تعذر تحميل الآيات من api.alquran.cloud حاليًا.'
          : 'Unable to load verses from api.alquran.cloud right now.',
      );
    } finally {
      setReaderLoading(false);
    }
  };

  useEffect(() => {
    if (subTab === 'reader' && ayahs.length === 0 && !readerLoading) {
      loadReaderSurah(readerSurahNum);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subTab]);

  const openReaderFor = (surahNum: number) => {
    setSubTab('reader');
    loadReaderSurah(surahNum);
  };

  const filteredReciters = useMemo(() => {
    const q = reciterSearch.trim().toLowerCase();
    return CURATED_QURAN_RECITERS.filter((r) => {
      const moshafs = getReciterMoshafs(r);
      const complete = isReciterComplete(r);
      if (reciterFilter === 'complete' && !complete) return false;
      if (reciterFilter === 'partial' && complete) return false;
      if (reciterFilter === 'multi' && moshafs.length < 2) return false;
      if (reciterFilter === 'portrait' && !r.portrait) return false;
      if (reciterFilter === 'favorites' && !quran.favoriteReciters.includes(r.id)) return false;
      if (!reciterHasRiwayah(r, riwayahFilter)) return false;
      if (!reciterHasStyle(r, styleFilter)) return false;
      if (!q) return true;
      return (
        r.nameEn.toLowerCase().includes(q) ||
        r.nameAr.includes(reciterSearch.trim()) ||
        matchesArabicQuery(r.nameAr, reciterSearch) ||
        r.countryEn.toLowerCase().includes(q) ||
        r.countryAr.includes(reciterSearch.trim()) ||
        r.styleTagEn.toLowerCase().includes(q) ||
        r.styleTagAr.includes(reciterSearch.trim()) ||
        moshafs.some((m) => m.nameEn.toLowerCase().includes(q) || matchesArabicQuery(m.nameAr, reciterSearch))
      );
    });
  }, [reciterSearch, reciterFilter, riwayahFilter, styleFilter, quran.favoriteReciters]);

  const filteredSurahs = useMemo(() => {
    const q = surahSearch.trim().toLowerCase();
    return ALL_SURAHS.filter((s) => {
      if (surahFilter === 'Meccan' && s.revelationType !== 'Meccan') return false;
      if (surahFilter === 'Medinan' && s.revelationType !== 'Medinan') return false;
      if (surahFilter === 'available' && activeMoshaf && !isSurahAvailableInMoshaf(activeMoshaf, s.number)) {
        return false;
      }
      if (!q) return true;
      return (
        String(s.number) === q ||
        s.nameEn.toLowerCase().includes(q) ||
        s.meaningEn.toLowerCase().includes(q) ||
        s.nameAr.includes(q)
      );
    });
  }, [surahSearch, surahFilter, activeMoshaf]);

  const filteredDirectoryAll = useMemo(() => {
    const q = dirSearch.trim().toLowerCase();
    return directory.filter((r) => {
      if (!reciterHasRiwayah(r, riwayahFilter)) return false;
      if (!reciterHasStyle(r, styleFilter)) return false;
      if (!q) return true;
      return (
        r.nameEn.toLowerCase().includes(q) ||
        r.nameAr.includes(dirSearch.trim()) ||
        matchesArabicQuery(r.nameAr, dirSearch)
      );
    });
  }, [directory, dirSearch, riwayahFilter, styleFilter]);

  const filteredDirectory = useMemo(
    () => filteredDirectoryAll.slice(0, 80),
    [filteredDirectoryAll],
  );

  const favoriteReciterItems = useMemo(
    () => quran.favoriteReciters.map((id) => resolveReciterById(id)),
    [quran.favoriteReciters],
  );
  const favoriteSurahItems = useMemo(
    () => quran.favoriteSurahs.map((n) => SURAH_BY_NUMBER.get(n)).filter((x): x is NonNullable<typeof x> => Boolean(x)),
    [quran.favoriteSurahs],
  );

  const cycleRepeat = () => {
    const order = ['none', 'surah', 'continuous'] as const;
    const next = order[(order.indexOf(quran.repeatMode) + 1) % order.length];
    setQuranRepeatMode(next);
  };

  const repeatLabel =
    quran.repeatMode === 'surah'
      ? isAr
        ? 'تكرار السورة'
        : 'Repeat Surah'
      : quran.repeatMode === 'continuous'
        ? isAr
          ? 'تشغيل متواصل'
          : 'Continuous'
        : isAr
          ? 'بدون تكرار'
          : 'No Repeat';

  return (
    <div className="flex flex-col gap-5">
      {/* Premium Liquid Glass Quran Now-Playing Deck */}
      <div
        className="relative rounded-3xl overflow-hidden border p-5 sm:p-6"
        style={{
          background:
            'linear-gradient(145deg, rgba(6, 38, 30, 0.88), rgba(10, 14, 18, 0.94) 58%, rgba(40, 30, 10, 0.55))',
          borderColor: 'rgba(212, 175, 55, 0.24)',
          boxShadow: '0 24px 60px -24px rgba(0, 0, 0, 0.65), inset 0 1px 0 rgba(255,255,255,0.1)',
        }}
      >
        <div className="flex flex-col lg:flex-row lg:items-center gap-5">
          {/* Portrait + Active Metadata */}
          <div className="flex items-center gap-4 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setProfileReciter(activeReciter)}
              className="cursor-pointer shrink-0 transition-transform hover:scale-[1.03]"
              title={isAr ? 'عرض ملف القارئ' : 'Open reciter profile'}
            >
              <ReciterPortrait
                src={activeReciter.portrait?.url}
                name={isAr ? activeReciter.nameAr : activeReciter.nameEn}
                monogram={activeReciter.monogram}
                tone={activeReciter.accentTone}
                size="lg"
                ringActive={isQuranActive && audio.playing}
              />
            </button>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 text-[11px] text-emerald-300/90">
                <span className="inline-flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-amber-400" />
                  {activeMoshaf ? (isAr ? activeMoshaf.nameAr : activeMoshaf.nameEn) : 'MP3Quran CDN'}
                </span>
                <span className="opacity-40">·</span>
                <span className="text-amber-200/80 font-mono-num">
                  {CURATED_QURAN_RECITERS.length} {isAr ? 'قارئ موثق' : 'verified'} · {PORTRAIT_VERIFIED_COUNT}{' '}
                  {isAr ? 'صور حقيقية' : 'portraits'}
                </span>
              </div>

              <h2 className="font-display text-lg sm:text-xl font-bold text-white truncate mt-1">
                {isAr
                  ? `سورة ${currentSurahMeta.nameAr} — ${currentSurahMeta.ayahs} آية`
                  : `Surah ${currentSurahMeta.nameEn} (${currentSurahMeta.nameAr})`}
              </h2>
              <button
                type="button"
                onClick={() => setProfileReciter(activeReciter)}
                className="text-xs text-white/75 hover:text-emerald-300 truncate cursor-pointer transition-colors"
              >
                {isAr ? activeReciter.nameAr : activeReciter.nameEn}
              </button>
            </div>
            <div className="hidden sm:block shrink-0">
              <AudioVisualizer playing={isQuranActive && audio.playing} bars={16} height={36} />
            </div>
          </div>

          {/* Right Quick Actions: Random Reciter & Resume */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => playRandomReciterSurah(currentSurahNum)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs border border-amber-400/25 bg-amber-500/10 text-amber-100 hover:bg-amber-500/20 cursor-pointer transition-colors"
            >
              <Shuffle className="w-3.5 h-3.5" />
              {isAr ? 'قارئ عشوائي' : 'Random Reciter'}
            </button>
            <button
              type="button"
              onClick={() => openIslandMode('media')}
              className="px-3 py-2 rounded-xl text-xs border border-white/15 bg-white/5 text-white/85 hover:text-white cursor-pointer"
            >
              {isAr ? 'الجزيرة' : 'Show in Island'}
            </button>
          </div>
        </div>

        {/* Buffering / Error Banner */}
        {audio.error && isQuranActive && (
          <div className="mt-3 rounded-xl px-3 py-2 text-xs border border-amber-500/35 bg-amber-500/15 text-amber-200">
            {audio.error}
          </div>
        )}

        {/* Seek Bar */}
        <div className="mt-4 flex items-center gap-3 text-[11px] font-mono-num text-white/65">
          <span>{isQuranActive ? formatDuration(audio.currentTime) : '00:00'}</span>
          <input
            type="range"
            min={0}
            max={isQuranActive && audio.duration > 0 ? audio.duration : 100}
            value={isQuranActive ? audio.currentTime : 0}
            disabled={!isQuranActive || audio.duration <= 0}
            onChange={(e) => audioEngine.seek(Number(e.target.value))}
            className="redora-range flex-1 disabled:opacity-40"
            aria-label="Seek Quran playback"
          />
          <span>{isQuranActive ? formatDuration(audio.duration) : '00:00'}</span>
        </div>

        {/* Transport Bar */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => stepQuranSurah(-1)}
              className="p-2 rounded-xl border border-white/15 text-white/85 hover:bg-white/5 cursor-pointer"
              title={isAr ? 'السورة السابقة' : 'Previous Surah'}
              aria-label="Previous Surah"
            >
              <SkipBack className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                if (isQuranActive) {
                  audioEngine.togglePlay();
                } else {
                  playQuranSurah({
                    reciter: activeReciter,
                    moshafId: activeMoshaf?.id ?? null,
                    surahNumber: currentSurahNum,
                    startAtSec:
                      quran.lastPlayed?.reciterId === activeReciter.id &&
                      quran.lastPlayed?.surahNumber === currentSurahNum
                        ? quran.lastPlayed.positionSec
                        : undefined,
                  });
                }
              }}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold cursor-pointer transition-transform active:scale-95"
              style={{ backgroundColor: '#10b981', color: '#052e16' }}
            >
              {isQuranActive && audio.loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : isQuranActive && audio.playing ? (
                <Pause className="w-4 h-4 fill-current" />
              ) : (
                <Play className="w-4 h-4 fill-current" />
              )}
              <span>
                {isQuranActive && audio.loading
                  ? isAr
                    ? 'جاري التحميل…'
                    : 'Buffering…'
                  : isQuranActive && audio.playing
                    ? isAr
                      ? 'إيقاف مؤقت'
                      : 'Pause'
                    : isAr
                      ? 'تشغيل السورة'
                      : 'Play Surah'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => stepQuranSurah(1)}
              className="p-2 rounded-xl border border-white/15 text-white/85 hover:bg-white/5 cursor-pointer"
              title={isAr ? 'السورة التالية' : 'Next Surah'}
              aria-label="Next Surah"
            >
              <SkipForward className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={cycleRepeat}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-[11px] border cursor-pointer transition-colors"
              style={{
                borderColor: quran.repeatMode === 'none' ? 'rgba(255,255,255,0.14)' : 'rgba(16,185,129,0.55)',
                backgroundColor: quran.repeatMode === 'none' ? 'transparent' : 'rgba(16,185,129,0.16)',
                color: quran.repeatMode === 'none' ? 'rgba(255,255,255,0.65)' : '#a7f3d0',
              }}
              title={repeatLabel}
            >
              {quran.repeatMode === 'surah' ? <Repeat1 className="w-3.5 h-3.5" /> : <Repeat className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{repeatLabel}</span>
            </button>
          </div>

          <div className="flex items-center gap-3">
            <label className="hidden md:flex items-center gap-1.5 text-[11px] text-white/65 cursor-pointer">
              <input
                type="checkbox"
                checked={quran.autoExpandIsland}
                onChange={(e) => updateQuran({ autoExpandIsland: e.target.checked })}
                className="accent-emerald-500"
              />
              {isAr ? 'فتح الجزيرة تلقائيًا' : 'Auto-expand Island'}
            </label>
            <div className="flex items-center gap-2 min-w-[130px]">
              <button
                type="button"
                onClick={() => audioEngine.toggleMute()}
                className="p-1 text-white/75 cursor-pointer"
                aria-label="Toggle mute"
              >
                {audio.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={audio.muted ? 0 : audio.volume}
                onChange={(e) => audioEngine.setVolume(Number(e.target.value))}
                className="redora-range flex-1"
                aria-label="Volume"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Continue Listening & Daily Quran Strip */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => {
            if (!resumeLastQuran()) {
              playQuranSurah({ reciter: activeReciter, surahNumber: 1 });
            }
          }}
          className="redora-panel rounded-2xl p-4 flex items-center justify-between gap-3 text-start cursor-pointer hover:border-emerald-500/40 transition-colors"
        >
          <div className="flex items-center gap-3 min-w-0">
            <Clock className="w-5 h-5 shrink-0 text-emerald-400" />
            <div className="min-w-0">
              <div className="text-[11px] uppercase tracking-wider text-emerald-400/90 font-semibold">
                {isAr ? 'متابعة الاستماع' : 'Continue Listening'}
              </div>
              {quran.lastPlayed ? (
                <div className="text-xs font-semibold truncate mt-0.5" style={{ color: 'var(--text-primary)' }}>
                  {isAr
                    ? `سورة ${SURAH_BY_NUMBER.get(quran.lastPlayed.surahNumber)?.nameAr ?? quran.lastPlayed.surahNumber} · ${resolveReciterById(quran.lastPlayed.reciterId).nameAr}`
                    : `Surah ${SURAH_BY_NUMBER.get(quran.lastPlayed.surahNumber)?.nameEn ?? quran.lastPlayed.surahNumber} · ${resolveReciterById(quran.lastPlayed.reciterId).nameEn}`}
                  <span className="font-mono-num text-[11px] ms-2 opacity-65">
                    {formatDuration(quran.lastPlayed.positionSec)}
                  </span>
                </div>
              ) : (
                <div className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                  {isAr ? 'ابدأ رحلتك بسورة الفاتحة' : 'Start listening with Surah Al-Fatihah'}
                </div>
              )}
            </div>
          </div>
          <Play className="w-4 h-4 shrink-0 text-emerald-400" />
        </button>

        <button
          type="button"
          onClick={() =>
            playQuranSurah({
              reciter: dailyReciter,
              surahNumber: dailySurah.number,
            })
          }
          className="redora-panel rounded-2xl p-4 flex items-center justify-between gap-3 text-start cursor-pointer hover:border-amber-400/40 transition-colors"
        >
          <div className="flex items-center gap-3 min-w-0">
            <Sparkles className="w-5 h-5 shrink-0 text-amber-400" />
            <div className="min-w-0">
              <div className="text-[11px] uppercase tracking-wider text-amber-400/90 font-semibold">
                {new Date().getDay() === 5
                  ? isAr
                    ? 'سورة الجمعة المباركة'
                    : 'Friday Sunnah · Al-Kahf'
                  : isAr
                    ? 'ورد اليوم المقترح'
                    : 'Daily Quran Pick'}
              </div>
              <div className="text-xs font-semibold truncate mt-0.5" style={{ color: 'var(--text-primary)' }}>
                {isAr
                  ? `سورة ${dailySurah.nameAr} · ${dailyReciter.nameAr}`
                  : `Surah ${dailySurah.nameEn} · ${dailyReciter.nameEn}`}
              </div>
            </div>
          </div>
          <ReciterPortrait
            src={dailyReciter.portrait?.url}
            name={dailyReciter.nameEn}
            monogram={dailyReciter.monogram}
            tone={dailyReciter.accentTone}
            size="sm"
          />
        </button>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto redora-scroll pb-1">
        {(
          [
            ['reciters', `${isAr ? 'القراء الموثقون' : 'Reciters'} (${CURATED_QURAN_RECITERS.length})`],
            ['surahs', `${isAr ? 'السور' : '114 Surahs'}`],
            ['favorites', `${isAr ? 'المفضلة' : 'Favorites'} (${quran.favoriteReciters.length + quran.favoriteSurahs.length})`],
            ['recent', `${isAr ? 'الأخيرة' : 'Recent'} (${quran.recentlyPlayed.length})`],
            ['directory', isAr ? 'الدليل الكامل (٢٤٦)' : 'Full Directory (246)'],
            ['reader', isAr ? 'قارئ المصحف' : 'Mushaf Reader'],
          ] as [QuranSubTab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSubTab(id)}
            className="px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer border transition-colors"
            style={{
              backgroundColor: subTab === id ? 'rgba(16,185,129,0.2)' : 'transparent',
              borderColor: subTab === id ? '#10b981' : 'var(--border-subtle)',
              color: subTab === id ? '#6ee7b7' : 'var(--text-secondary)',
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {/* 1. VERIFIED RECITERS GRID */}
      {subTab === 'reciters' && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2.5">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="flex-1 flex items-center gap-2 px-3.5 py-2 rounded-xl redora-panel">
                <Search className="w-4 h-4 text-emerald-400/80" />
                <input
                  value={reciterSearch}
                  onChange={(e) => setReciterSearch(e.target.value)}
                  placeholder={isAr ? 'ابحث باسم القارئ أو الدولة أو الرواية…' : 'Search reciters by name, Arabic, country, or riwayah…'}
                  className="flex-1 bg-transparent outline-none text-xs"
                  style={{ color: 'var(--text-primary)' }}
                />
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <select
                  value={riwayahFilter}
                  onChange={(e) => setRiwayahFilter(e.target.value as RiwayahFilterKey)}
                  aria-label={isAr ? 'تصفية حسب الرواية' : 'Filter by Riwayah'}
                  className="px-3 py-2 rounded-xl text-[11px] border outline-none cursor-pointer"
                  style={{
                    backgroundColor: 'rgba(10, 18, 16, 0.92)',
                    borderColor: riwayahFilter !== 'all' ? '#10b981' : 'var(--border-subtle)',
                    color: riwayahFilter !== 'all' ? '#6ee7b7' : 'var(--text-secondary)',
                  }}
                >
                  {RIWAYAH_OPTIONS.map((opt) => (
                    <option key={opt.key} value={opt.key}>
                      {isAr ? opt.labelAr : opt.labelEn}
                    </option>
                  ))}
                </select>
                <select
                  value={styleFilter}
                  onChange={(e) => setStyleFilter(e.target.value as StyleFilterKey)}
                  aria-label={isAr ? 'تصفية حسب الأسلوب' : 'Filter by Style'}
                  className="px-3 py-2 rounded-xl text-[11px] border outline-none cursor-pointer"
                  style={{
                    backgroundColor: 'rgba(10, 18, 16, 0.92)',
                    borderColor: styleFilter !== 'all' ? '#d4af37' : 'var(--border-subtle)',
                    color: styleFilter !== 'all' ? '#f3e5ab' : 'var(--text-secondary)',
                  }}
                >
                  {STYLE_OPTIONS.map((opt) => (
                    <option key={opt.key} value={opt.key}>
                      {isAr ? opt.labelAr : opt.labelEn}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto redora-scroll">
              {(
                [
                  ['all', `${isAr ? 'الكل' : 'All'} (${CURATED_QURAN_RECITERS.length})`],
                  ['complete', isAr ? 'كامل ١١٤' : 'Complete 114'],
                  ['partial', isAr ? 'جزئي (<١١٤)' : 'Partial (<114)'],
                  ['multi', isAr ? 'متعدد الروايات' : 'Multi-Riwayah'],
                  ['portrait', isAr ? 'بصورة حقيقية' : 'Verified Photo'],
                  ['favorites', isAr ? 'المفضلة' : 'Favorites'],
                ] as [ReciterFilter, string][]
              ).map(([fid, label]) => (
                <button
                  key={fid}
                  type="button"
                  onClick={() => setReciterFilter(fid)}
                  className="px-3 py-1.5 rounded-lg text-[11px] whitespace-nowrap border cursor-pointer"
                  style={{
                    backgroundColor: reciterFilter === fid ? 'rgba(212,175,55,0.16)' : 'transparent',
                    borderColor: reciterFilter === fid ? '#d4af37' : 'var(--border-subtle)',
                    color: reciterFilter === fid ? '#f3e5ab' : 'var(--text-secondary)',
                  }}
                >
                  {label}
                </button>
              ))}
              {(riwayahFilter !== 'all' || styleFilter !== 'all' || reciterFilter !== 'all' || reciterSearch.trim()) && (
                <button
                  type="button"
                  onClick={() => {
                    setReciterFilter('all');
                    setRiwayahFilter('all');
                    setStyleFilter('all');
                    setReciterSearch('');
                  }}
                  className="px-2.5 py-1.5 rounded-lg text-[11px] text-emerald-300/85 hover:text-emerald-200 whitespace-nowrap cursor-pointer"
                >
                  {isAr ? 'إعادة تعيين' : 'Reset'}
                </button>
              )}
              <span className="ms-auto text-[11px] font-mono-num shrink-0" style={{ color: 'var(--text-muted)' }}>
                {filteredReciters.length} / {CURATED_QURAN_RECITERS.length}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filteredReciters.map((r) => {
              const moshafs = getReciterMoshafs(r);
              const primary = moshafs[0];
              const isFav = quran.favoriteReciters.includes(r.id);
              const isPlayingThis = audio.playing && audio.track?.quranMeta?.reciterId === r.id;

              return (
                <div
                  key={r.id}
                  className="redora-panel rounded-2xl p-4 flex flex-col gap-3 transition-colors hover:border-emerald-500/35"
                  style={{
                    borderColor: isPlayingThis ? '#10b981' : undefined,
                  }}
                >
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() => setProfileReciter(r)}
                      className="cursor-pointer shrink-0"
                    >
                      <ReciterPortrait
                        src={r.portrait?.url}
                        name={isAr ? r.nameAr : r.nameEn}
                        monogram={r.monogram}
                        tone={r.accentTone}
                        size="md"
                        ringActive={isPlayingThis}
                      />
                    </button>
                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => setProfileReciter(r)}
                        className="text-start cursor-pointer w-full"
                      >
                        <div className="font-display text-sm font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                          {isAr ? r.nameAr : r.nameEn}
                        </div>
                        <div className="text-[11px] truncate mt-0.5 text-amber-200/75" style={{ fontFamily: "'Cairo', sans-serif" }}>
                          {isAr ? r.nameEn : r.nameAr}
                        </div>
                      </button>
                      <div className="text-[10px] mt-1 flex flex-wrap items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
                        <span>{isAr ? r.countryAr : r.countryEn}</span>
                        <span>·</span>
                        <span
                          className={`font-mono-num ${
                            (primary?.surahTotal ?? 0) >= 114 ? 'text-emerald-400/90' : 'text-amber-300/90'
                          }`}
                        >
                          {primary?.surahTotal ?? 0}/114
                          {(primary?.surahTotal ?? 0) >= 114
                            ? ''
                            : ` ${isAr ? 'جزئي' : 'partial'}`}
                        </span>
                        {primary && extractRiwayah(primary) !== 'hafs' && (
                          <>
                            <span>·</span>
                            <span className="text-teal-300/90">
                              {(() => {
                                const rk = extractRiwayah(primary);
                                const ro = RIWAYAH_OPTIONS.find((o) => o.key === rk);
                                return isAr ? ro?.labelAr : ro?.labelEn;
                              })()}
                            </span>
                          </>
                        )}
                        {moshafs.length > 1 && (
                          <>
                            <span>·</span>
                            <span className="text-amber-300/80">
                              {moshafs.length} {isAr ? 'مصحف' : 'mushafs'}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleFavoriteReciter(r.id)}
                      className="p-1.5 rounded-lg hover:bg-white/5 cursor-pointer shrink-0"
                      aria-label="Favorite reciter"
                    >
                      <Heart className={`w-4 h-4 ${isFav ? 'fill-amber-400 text-amber-400' : 'text-white/35'}`} />
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                    <button
                      type="button"
                      onClick={() => setProfileReciter(r)}
                      className="text-[11px] text-white/65 hover:text-emerald-300 cursor-pointer"
                    >
                      {isAr ? 'عرض الملف والسور →' : 'Profile & Surahs →'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (isPlayingThis) {
                          audioEngine.togglePlay();
                        } else {
                          const target =
                            primary && isSurahAvailableInMoshaf(primary, currentSurahNum)
                              ? currentSurahNum
                              : (primary?.surahList?.[0] ?? 1);
                          playQuranSurah({ reciter: r, moshafId: primary?.id ?? null, surahNumber: target });
                        }
                      }}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer"
                      style={{
                        backgroundColor: isPlayingThis ? 'rgba(16,185,129,0.22)' : '#10b981',
                        color: isPlayingThis ? '#6ee7b7' : '#052e16',
                      }}
                    >
                      {isPlayingThis ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3 fill-current" />}
                      {isPlayingThis ? (isAr ? 'إيقاف' : 'Pause') : isAr ? 'استماع' : 'Listen'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          {filteredReciters.length === 0 && (
            <p className="text-xs text-center py-8" style={{ color: 'var(--text-muted)' }}>
              {isAr ? 'لا يوجد قراء مطابقون للبحث.' : 'No reciters match your filter.'}
            </p>
          )}
        </div>
      )}

      {/* 2. ALL 114 SURAHS */}
      {subTab === 'surahs' && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 flex items-center gap-2 px-3.5 py-2 rounded-xl redora-panel">
              <Search className="w-4 h-4 text-emerald-400/80" />
              <input
                value={surahSearch}
                onChange={(e) => setSurahSearch(e.target.value)}
                placeholder={isAr ? 'ابحث عن سورة (مثال: الكهف، يس، 18)…' : 'Search all 114 surahs (Arabic, English, meaning, or number)…'}
                className="flex-1 bg-transparent outline-none text-xs"
                style={{ color: 'var(--text-primary)' }}
              />
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto redora-scroll">
              {(
                [
                  ['all', isAr ? 'الكل (١١٤)' : 'All (114)'],
                  ['Meccan', isAr ? 'مكية' : 'Meccan'],
                  ['Medinan', isAr ? 'مدنية' : 'Medinan'],
                  ['available', isAr ? 'متوفرة للقارئ' : 'Available'],
                ] as [SurahFilter, string][]
              ).map(([fid, label]) => (
                <button
                  key={fid}
                  type="button"
                  onClick={() => setSurahFilter(fid)}
                  className="px-3 py-1.5 rounded-lg text-[11px] whitespace-nowrap border cursor-pointer"
                  style={{
                    backgroundColor: surahFilter === fid ? 'rgba(16,185,129,0.2)' : 'transparent',
                    borderColor: surahFilter === fid ? '#10b981' : 'var(--border-subtle)',
                    color: surahFilter === fid ? '#6ee7b7' : 'var(--text-secondary)',
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {filteredSurahs.map((s) => {
              const available = activeMoshaf ? isSurahAvailableInMoshaf(activeMoshaf, s.number) : false;
              const isPlayingThis =
                audio.playing &&
                audio.track?.quranMeta?.reciterId === activeReciter.id &&
                audio.track?.quranMeta?.surahNumber === s.number;
              const isFav = quran.favoriteSurahs.includes(s.number);

              return (
                <div
                  key={s.number}
                  className="redora-panel rounded-2xl p-3.5 flex items-center justify-between gap-2 transition-colors"
                  style={{
                    borderColor: isPlayingThis ? '#10b981' : undefined,
                    opacity: available ? 1 : 0.48,
                  }}
                >
                  <button
                    type="button"
                    disabled={!available}
                    onClick={() => {
                      if (isPlayingThis) audioEngine.togglePlay();
                      else playQuranSurah({ reciter: activeReciter, moshafId: activeMoshaf?.id ?? null, surahNumber: s.number });
                    }}
                    className="flex items-center gap-3 flex-1 min-w-0 text-start cursor-pointer disabled:cursor-not-allowed"
                  >
                    <span className="w-9 h-9 rounded-xl flex items-center justify-center font-mono-num text-xs font-bold shrink-0 bg-emerald-500/15 text-emerald-300 border border-emerald-500/20">
                      {isPlayingThis ? <Pause className="w-4 h-4" /> : s.number}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                          {isAr ? `سورة ${s.nameAr}` : s.nameEn}
                        </span>
                      </div>
                      <div className="text-[10px] truncate mt-0.5" style={{ color: 'var(--text-muted)' }}>
                        {isAr ? s.nameEn : `${s.nameAr} · ${s.meaningEn}`}
                      </div>
                      <div className="text-[10px] mt-0.5 text-amber-300/75">
                        {s.ayahs} {isAr ? 'آية' : 'ayahs'} ·{' '}
                        {s.revelationType === 'Meccan' ? (isAr ? 'مكية' : 'Meccan') : isAr ? 'مدنية' : 'Medinan'}
                        {!available && ` · ${isAr ? 'غير متوفرة' : 'Not in mushaf'}`}
                      </div>
                    </div>
                  </button>

                  <div className="flex flex-col items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleFavoriteSurah(s.number)}
                      className="p-1.5 rounded-lg hover:bg-white/5 cursor-pointer"
                      aria-label="Favorite surah"
                    >
                      <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-amber-400 text-amber-400' : 'text-white/35'}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => openReaderFor(s.number)}
                      className="p-1.5 rounded-lg hover:bg-white/5 text-white/50 hover:text-emerald-300 cursor-pointer"
                      title={isAr ? 'اقرأ السورة' : 'Read Surah text'}
                      aria-label="Read Surah text"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. FAVORITES */}
      {subTab === 'favorites' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="redora-panel rounded-2xl p-5 flex flex-col gap-3">
            <h3 className="font-display text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
              {isAr ? 'القراء المفضلون' : 'Favorite Reciters'} ({favoriteReciterItems.length})
            </h3>
            {favoriteReciterItems.length === 0 ? (
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {isAr ? 'أضف قراءك المفضلين باستخدام أيقونة القلب.' : 'Tap the heart on any reciter card to pin them here.'}
              </p>
            ) : (
              favoriteReciterItems.map((r) => (
                <div
                  key={r.id}
                  className="redora-surface-elevated rounded-xl p-3 flex items-center justify-between gap-3"
                >
                  <button
                    type="button"
                    onClick={() => setProfileReciter(r)}
                    className="flex items-center gap-3 min-w-0 flex-1 text-start cursor-pointer"
                  >
                    <ReciterPortrait src={r.portrait?.url} name={r.nameEn} monogram={r.monogram} tone={r.accentTone} size="sm" />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                        {isAr ? r.nameAr : r.nameEn}
                      </div>
                      <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                        {isAr ? r.styleTagAr : r.styleTagEn}
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => playQuranSurah({ reciter: r, surahNumber: 1 })}
                    className="p-2 rounded-lg bg-emerald-500/20 text-emerald-300 cursor-pointer"
                    aria-label="Play reciter"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="redora-panel rounded-2xl p-5 flex flex-col gap-3">
            <h3 className="font-display text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
              {isAr ? 'السور المفضلة' : 'Favorite Surahs'} ({favoriteSurahItems.length})
            </h3>
            {favoriteSurahItems.length === 0 ? (
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {isAr ? 'أضف السور المفضلة للوصول السريع.' : 'Tap the heart on any surah to save quick access here.'}
              </p>
            ) : (
              favoriteSurahItems.map((s) => (
                <div
                  key={s.number}
                  className="redora-surface-elevated rounded-xl p-3 flex items-center justify-between gap-3"
                >
                  <button
                    type="button"
                    onClick={() => playQuranSurah({ reciter: activeReciter, surahNumber: s.number })}
                    className="flex items-center gap-3 min-w-0 flex-1 text-start cursor-pointer"
                  >
                    <span className="w-8 h-8 rounded-lg flex items-center justify-center font-mono-num text-[11px] font-bold bg-emerald-500/15 text-emerald-300">
                      {s.number}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                        {isAr ? `سورة ${s.nameAr}` : `${s.nameEn} (${s.nameAr})`}
                      </div>
                      <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                        {s.ayahs} {isAr ? 'آية' : 'ayahs'} · {s.revelationType}
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleFavoriteSurah(s.number)}
                    className="p-1.5 cursor-pointer"
                    aria-label="Remove favorite"
                  >
                    <Heart className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* 4. RECENTLY PLAYED */}
      {subTab === 'recent' && (
        <div className="redora-panel rounded-2xl p-5 flex flex-col gap-3">
          <h3 className="font-display text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
            {isAr ? 'آخر التلاوات المستمع إليها' : 'Recently Played Recitations'}
          </h3>
          {quran.recentlyPlayed.length === 0 ? (
            <p className="text-xs py-6 text-center" style={{ color: 'var(--text-muted)' }}>
              {isAr ? 'لم تستمع إلى أي سورة بعد.' : 'Your listening history will appear here automatically.'}
            </p>
          ) : (
            quran.recentlyPlayed.map((item) => {
              const rec = resolveReciterById(item.reciterId);
              const sur = SURAH_BY_NUMBER.get(item.surahNumber);
              const pct = item.durationSec > 0 ? Math.min(100, Math.round((item.positionSec / item.durationSec) * 100)) : 0;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() =>
                    playQuranSurah({
                      reciterId: item.reciterId,
                      moshafId: item.moshafId,
                      surahNumber: item.surahNumber,
                      startAtSec: item.positionSec,
                    })
                  }
                  className="redora-surface-elevated rounded-xl p-3.5 flex items-center gap-3 text-start cursor-pointer hover:border-emerald-500/40"
                >
                  <ReciterPortrait src={rec.portrait?.url} name={rec.nameEn} monogram={rec.monogram} tone={rec.accentTone} size="sm" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                      <span className="truncate">
                        {isAr ? `سورة ${sur?.nameAr ?? item.surahNumber}` : `Surah ${sur?.nameEn ?? item.surahNumber}`}
                      </span>
                      <span className="font-mono-num text-[11px] text-emerald-300">
                        {formatDuration(item.positionSec)}
                        {item.durationSec > 0 ? ` / ${formatDuration(item.durationSec)}` : ''}
                      </span>
                    </div>
                    <div className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                      {isAr ? rec.nameAr : rec.nameEn}
                    </div>
                    {pct > 0 && (
                      <div className="mt-1.5 h-1 rounded-full overflow-hidden bg-white/10">
                        <div className="h-full bg-emerald-400" style={{ width: `${pct}%` }} />
                      </div>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>
      )}

      {/* 5. FULL MP3QURAN API V3 DIRECTORY (246 Reciters) */}
      {subTab === 'directory' && (
        <div className="flex flex-col gap-4">
          <div className="redora-panel rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-col gap-0.5">
              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-emerald-400" />
                <span style={{ color: 'var(--text-primary)' }}>
                  {isAr
                    ? `الدليل الرسمي المباشر من MP3Quran.net v3 (${directory.length || '…'} قارئ)`
                    : `Live MP3Quran.net v3 Directory (${directory.length || '…'} verified reciters)`}
                </span>
              </div>
              {dirStats && (
                <span className="text-[10px] ps-6" style={{ color: 'var(--text-muted)' }}>
                  {isAr
                    ? `${dirStats.curatedMatched} معتمد · ${dirStats.newlyMerged} إضافي · ${dirStats.partialCount} جزئي · ${dirStats.source === 'live' ? 'مزامنة مباشرة' : dirStats.source === 'offline-cache' ? 'نسخة غير متصلة' : 'مخزن مؤقتًا'}`
                    : `${dirStats.curatedMatched} curated matched · ${dirStats.newlyMerged} additional · ${dirStats.partialCount} partial · ${dirStats.duplicatesSkipped > 0 ? `${dirStats.duplicatesSkipped} duplicates skipped · ` : ''}${dirStats.source === 'live' ? 'Synced live' : dirStats.source === 'offline-cache' ? 'Offline cache' : 'Cached 7d'}`}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => loadDirectory(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/15 cursor-pointer"
              style={{ color: 'var(--text-secondary)' }}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${dirLoading ? 'animate-spin' : ''}`} />
              {isAr ? 'تحديث القائمة' : 'Sync Live'}
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="flex-1 flex items-center gap-2 px-3.5 py-2 rounded-xl redora-panel">
              <Search className="w-4 h-4 text-emerald-400/80" />
              <input
                value={dirSearch}
                onChange={(e) => setDirSearch(e.target.value)}
                placeholder={isAr ? 'ابحث في جميع القراء الـ ٢٤٦…' : 'Search all 246 verified reciters (Arabic or English)…'}
                className="flex-1 bg-transparent outline-none text-xs"
                style={{ color: 'var(--text-primary)' }}
              />
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <select
                value={riwayahFilter}
                onChange={(e) => setRiwayahFilter(e.target.value as RiwayahFilterKey)}
                aria-label={isAr ? 'تصفية الدليل حسب الرواية' : 'Filter directory by Riwayah'}
                className="px-3 py-2 rounded-xl text-[11px] border outline-none cursor-pointer"
                style={{
                  backgroundColor: 'rgba(10, 18, 16, 0.92)',
                  borderColor: riwayahFilter !== 'all' ? '#10b981' : 'var(--border-subtle)',
                  color: riwayahFilter !== 'all' ? '#6ee7b7' : 'var(--text-secondary)',
                }}
              >
                {RIWAYAH_OPTIONS.map((opt) => (
                  <option key={opt.key} value={opt.key}>
                    {isAr ? opt.labelAr : opt.labelEn}
                  </option>
                ))}
              </select>
              <select
                value={styleFilter}
                onChange={(e) => setStyleFilter(e.target.value as StyleFilterKey)}
                aria-label={isAr ? 'تصفية الدليل حسب الأسلوب' : 'Filter directory by Style'}
                className="px-3 py-2 rounded-xl text-[11px] border outline-none cursor-pointer"
                style={{
                  backgroundColor: 'rgba(10, 18, 16, 0.92)',
                  borderColor: styleFilter !== 'all' ? '#d4af37' : 'var(--border-subtle)',
                  color: styleFilter !== 'all' ? '#f3e5ab' : 'var(--text-secondary)',
                }}
              >
                {STYLE_OPTIONS.map((opt) => (
                  <option key={opt.key} value={opt.key}>
                    {isAr ? opt.labelAr : opt.labelEn}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {dirLoading && (
            <p className="text-xs py-6 text-center" style={{ color: 'var(--text-muted)' }}>
              {isAr ? 'جاري تحميل قائمة القراء…' : 'Loading verified reciter directory…'}
            </p>
          )}
          {dirError && <p className="text-xs py-4 text-center text-amber-300">{dirError}</p>}

          {!dirLoading && directory.length > 0 && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {filteredDirectory.map((r) => {
                  const primary = getReciterMoshafs(r)[0];
                  const isComplete = (primary?.surahTotal ?? 0) >= 114;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setProfileReciter(r)}
                      className="redora-panel rounded-2xl p-3 flex items-center gap-3 text-start cursor-pointer hover:border-emerald-500/40"
                    >
                      <ReciterPortrait
                        src={r.portrait?.url}
                        name={isAr ? r.nameAr : r.nameEn}
                        monogram={r.monogram}
                        tone={r.accentTone}
                        size="sm"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                          {isAr ? r.nameAr : r.nameEn}
                        </div>
                        <div className="text-[10px] truncate" style={{ color: 'var(--text-muted)' }}>
                          <span className={isComplete ? 'text-emerald-400/90 font-mono-num' : 'text-amber-300/90 font-mono-num'}>
                            {primary?.surahTotal ?? 0}/114
                          </span>
                          {' '}
                          {isComplete ? (isAr ? 'كامل' : 'complete') : isAr ? 'جزئي' : 'partial'} ·{' '}
                          {r.isVerifiedCurated ? (isAr ? 'معتمد' : 'Curated') : isAr ? 'دليل' : 'API'}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
              {filteredDirectoryAll.length > filteredDirectory.length && (
                <p className="text-[11px] text-center" style={{ color: 'var(--text-muted)' }}>
                  {isAr
                    ? `يُعرض ${filteredDirectory.length} من أصل ${filteredDirectoryAll.length} قارئ مطابق — استخدم البحث أو الفلاتر للتضييق.`
                    : `Showing ${filteredDirectory.length} of ${filteredDirectoryAll.length} matching reciters — narrow with search or filters.`}
                </p>
              )}
              {filteredDirectory.length === 0 && (
                <p className="text-xs text-center py-6" style={{ color: 'var(--text-muted)' }}>
                  {isAr ? 'لا توجد نتائج مطابقة في الدليل.' : 'No directory reciters match your search or filters.'}
                </p>
              )}
            </>
          )}
        </div>
      )}

      {/* 6. MUSHAF TEXT READER */}
      {subTab === 'reader' && (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
          <div className="redora-panel rounded-2xl p-3 flex flex-col gap-1.5 max-h-[540px] overflow-y-auto redora-scroll">
            {ALL_SURAHS.map((s) => (
              <button
                key={s.number}
                type="button"
                onClick={() => loadReaderSurah(s.number)}
                className="rounded-xl px-3 py-2 text-start flex items-center justify-between text-xs cursor-pointer transition-colors"
                style={{
                  backgroundColor: readerSurahNum === s.number ? 'rgba(16,185,129,0.2)' : 'transparent',
                  color: readerSurahNum === s.number ? '#6ee7b7' : 'var(--text-primary)',
                }}
              >
                <span className="truncate">
                  {s.number}. {isAr ? s.nameAr : s.nameEn}
                </span>
                <span className="font-mono-num text-[10px]" style={{ color: 'var(--text-muted)' }}>
                  {s.ayahs}
                </span>
              </button>
            ))}
          </div>

          <div className="lg:col-span-3 redora-panel rounded-2xl p-6 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-emerald-400" />
                <h3 className="font-display text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
                  {readerTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => playQuranSurah({ reciter: activeReciter, surahNumber: readerSurahNum })}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer"
                style={{ backgroundColor: '#10b981', color: '#052e16' }}
              >
                {audio.playing && audio.track?.quranMeta?.surahNumber === readerSurahNum ? (
                  <>
                    <Pause className="w-3.5 h-3.5" /> {isAr ? 'جاري التلاوة' : 'Playing'}
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />{' '}
                    {isAr ? `استمع بصوت ${activeReciter.nameAr}` : `Listen · ${activeReciter.nameEn}`}
                  </>
                )}
              </button>
            </div>

            {readerLoading ? (
              <p className="text-xs py-10 text-center" style={{ color: 'var(--text-muted)' }}>
                Loading verses from api.alquran.cloud…
              </p>
            ) : readerError ? (
              <p className="text-xs py-10 text-center text-amber-300">{readerError}</p>
            ) : (
              <div className="flex flex-col gap-5 max-h-[500px] overflow-y-auto redora-scroll pe-2">
                {ayahs.map((a) => (
                  <div key={a.numberInSurah} className="pb-4 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
                    <p
                      dir="rtl"
                      className="text-xl leading-[2.3] text-right"
                      style={{ color: 'var(--text-primary)', fontFamily: "'Cairo', serif" }}
                    >
                      {a.text}{' '}
                      <span
                        className="font-mono-num text-xs px-1.5 py-0.5 rounded-full"
                        style={{ backgroundColor: 'rgba(16,185,129,0.18)', color: '#6ee7b7' }}
                      >
                        {a.numberInSurah}
                      </span>
                    </p>
                    {a.translation && (
                      <p className="text-xs leading-relaxed mt-2" style={{ color: 'var(--text-secondary)' }}>
                        {a.translation}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Attribution Footnote */}
      <div className="text-[11px] flex flex-wrap items-center justify-between gap-2 px-1" style={{ color: 'var(--text-muted)' }}>
        <span>
          {isAr
            ? 'الصوتيات: MP3Quran.net API v3 · النص القرآني: api.alquran.cloud · الصور: Wikimedia Commons (تراخيص حرة).'
            : 'Audio: MP3Quran.net API v3 · Quran Text: api.alquran.cloud · Verified Portraits: Wikimedia Commons (PD / CC0 / CC BY / CC BY-SA / GODL).'}
        </span>
      </div>

      <QuranReciterProfileModal
        reciter={profileReciter}
        audio={audio}
        onClose={() => setProfileReciter(null)}
        onOpenMushafReader={openReaderFor}
      />
    </div>
  );
}

