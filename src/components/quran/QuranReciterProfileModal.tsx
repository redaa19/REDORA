import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Heart,
  MapPin,
  Pause,
  Play,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { QuranMoshaf, QuranReciter } from '../../types/quran';
import { ALL_SURAHS } from '../../data/surahs';
import { getReciterMoshafs, isSurahAvailableInMoshaf } from '../../data/quranAudioSources';
import { useRedoraStore } from '../../store/useRedoraStore';
import { AudioEngineState, audioEngine } from '../../services/audioEngine';
import { playQuranSurah } from '../../services/quranPlayer';
import { ReciterPortrait } from './ReciterPortrait';

interface QuranReciterProfileModalProps {
  reciter: QuranReciter | null;
  audio: AudioEngineState;
  onClose: () => void;
  onOpenMushafReader: (surahNumber: number) => void;
}

export function QuranReciterProfileModal({
  reciter,
  audio,
  onClose,
  onOpenMushafReader,
}: QuranReciterProfileModalProps) {
  const { language, quran, toggleFavoriteReciter, toggleFavoriteSurah } = useRedoraStore();
  const [selectedMoshafId, setSelectedMoshafId] = useState<number | null>(null);
  const [surahQuery, setSurahQuery] = useState('');

  useEffect(() => {
    setSelectedMoshafId(null);
    setSurahQuery('');
  }, [reciter?.id]);

  const moshafs = useMemo<QuranMoshaf[]>(() => (reciter ? getReciterMoshafs(reciter) : []), [reciter]);

  const activeMoshaf = useMemo<QuranMoshaf | null>(() => {
    if (!moshafs.length) return null;
    if (selectedMoshafId !== null) {
      const hit = moshafs.find((m) => m.id === selectedMoshafId);
      if (hit) return hit;
    }
    if (reciter && quran.selectedReciterId === reciter.id && quran.selectedMoshafId !== null) {
      const hit = moshafs.find((m) => m.id === quran.selectedMoshafId);
      if (hit) return hit;
    }
    return moshafs[0];
  }, [moshafs, selectedMoshafId, reciter, quran.selectedReciterId, quran.selectedMoshafId]);

  const filteredSurahs = useMemo(() => {
    const q = surahQuery.trim().toLowerCase();
    return ALL_SURAHS.filter((s) => {
      if (!q) return true;
      return (
        String(s.number) === q ||
        s.nameEn.toLowerCase().includes(q) ||
        s.meaningEn.toLowerCase().includes(q) ||
        s.nameAr.includes(q)
      );
    });
  }, [surahQuery]);

  if (!reciter) return null;

  const isFavReciter = quran.favoriteReciters.includes(reciter.id);
  const isAr = language === 'ar';

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/70 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-3xl overflow-hidden border shadow-2xl animate-island-spring"
        style={{
          background: 'linear-gradient(165deg, rgba(11, 22, 19, 0.96), rgba(9, 13, 15, 0.98))',
          borderColor: 'rgba(212, 175, 55, 0.25)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Profile Banner */}
        <div
          className="p-6 flex flex-col sm:flex-row sm:items-center gap-5 border-b"
          style={{
            borderColor: 'rgba(255,255,255,0.08)',
            background: 'radial-gradient(circle at top right, rgba(16,185,129,0.16), transparent 55%)',
          }}
        >
          <ReciterPortrait
            src={reciter.portrait?.url}
            name={isAr ? reciter.nameAr : reciter.nameEn}
            monogram={reciter.monogram}
            tone={reciter.accentTone}
            size="xl"
            ringActive={audio.playing && audio.track?.quranMeta?.reciterId === reciter.id}
          />
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-emerald-300/90">
                  <span className="inline-flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-amber-400" />
                    {isAr ? reciter.styleTagAr : reciter.styleTagEn}
                  </span>
                  <span className="opacity-40">·</span>
                  <span className="inline-flex items-center gap-1 text-white/65">
                    <MapPin className="w-3 h-3" />
                    {isAr ? reciter.countryAr : reciter.countryEn}
                  </span>
                </div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-white mt-1 truncate">
                  {isAr ? reciter.nameAr : reciter.nameEn}
                </h2>
                <p
                  className="text-sm mt-0.5 text-amber-200/80"
                  style={{ fontFamily: "'Cairo', sans-serif" }}
                >
                  {isAr ? reciter.nameEn : reciter.nameAr}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-xl border border-white/10 text-white/70 hover:text-white cursor-pointer shrink-0"
                aria-label="Close profile"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs leading-relaxed text-white/70 mt-3">{isAr ? reciter.bioAr : reciter.bioEn}</p>

            <div className="flex flex-wrap items-center gap-2 mt-4">
              <button
                type="button"
                onClick={() => {
                  if (!activeMoshaf) return;
                  const firstAvail =
                    activeMoshaf.surahList === null ? 1 : (activeMoshaf.surahList[0] ?? 1);
                  playQuranSurah({
                    reciter,
                    moshafId: activeMoshaf.id,
                    surahNumber: firstAvail,
                  });
                }}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
                style={{ backgroundColor: '#10b981', color: '#052e16' }}
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                {isAr ? 'بدء الاستماع' : 'Play Recitation'}
              </button>
              <button
                type="button"
                onClick={() => toggleFavoriteReciter(reciter.id)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs border cursor-pointer"
                style={{
                  borderColor: isFavReciter ? '#d4af37' : 'rgba(255,255,255,0.16)',
                  color: isFavReciter ? '#f3e5ab' : '#fff',
                  backgroundColor: isFavReciter ? 'rgba(212,175,55,0.14)' : 'transparent',
                }}
              >
                <Heart className={`w-3.5 h-3.5 ${isFavReciter ? 'fill-amber-400 text-amber-400' : ''}`} />
                {isFavReciter ? (isAr ? 'في المفضلة' : 'Favorited') : isAr ? 'أضف للمفضلة' : 'Favorite'}
              </button>
              {reciter.portrait && (
                <span className="text-[10px] text-white/45 ms-auto">
                  {reciter.portrait.sourceLabel} · {reciter.portrait.license}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Narration / Moshaf Selector */}
        {moshafs.length > 0 && (
          <div className="px-6 py-3 flex flex-wrap items-center gap-2 border-b border-white/10 bg-black/25">
            <span className="text-[11px] text-white/55 me-1">
              {isAr ? 'الرواية / المصحف:' : 'Narration / Mushaf:'}
            </span>
            {moshafs.map((m) => {
              const selected = activeMoshaf?.id === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedMoshafId(m.id)}
                  className="px-3 py-1.5 rounded-lg text-[11px] border cursor-pointer transition-colors"
                  style={{
                    backgroundColor: selected ? 'rgba(16,185,129,0.2)' : 'transparent',
                    borderColor: selected ? '#10b981' : 'rgba(255,255,255,0.14)',
                    color: selected ? '#a7f3d0' : 'rgba(255,255,255,0.75)',
                  }}
                >
                  <span>{isAr ? m.nameAr : m.nameEn}</span>
                  <span className="font-mono-num ms-1.5 text-[10px] opacity-75">
                    ({m.surahTotal}/114)
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Search + Surah List */}
        <div className="p-5 flex flex-col gap-3 flex-1 min-h-0">
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl border border-white/10 bg-white/5">
            <Search className="w-4 h-4 text-emerald-400/80" />
            <input
              value={surahQuery}
              onChange={(e) => setSurahQuery(e.target.value)}
              placeholder={isAr ? 'ابحث في السور بالاسم أو الرقم…' : 'Search 114 surahs by English, Arabic, or number…'}
              className="flex-1 bg-transparent outline-none text-xs text-white placeholder:text-white/40"
            />
            {activeMoshaf && (
              <span
                className={`text-[11px] font-mono-num inline-flex items-center gap-1 whitespace-nowrap ${
                  activeMoshaf.surahTotal >= 114 ? 'text-emerald-300/90' : 'text-amber-300/90'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {activeMoshaf.surahTotal}/114{' '}
                <span className="font-sans text-[10px]">
                  {activeMoshaf.surahTotal >= 114
                    ? isAr
                      ? 'كامل'
                      : 'Complete'
                    : isAr
                      ? 'جزئي'
                      : 'Partial'}
                </span>
              </span>
            )}
          </div>

          <div className="flex-1 overflow-y-auto redora-scroll grid grid-cols-1 sm:grid-cols-2 gap-2 pe-1">
            {filteredSurahs.map((s) => {
              const available = activeMoshaf ? isSurahAvailableInMoshaf(activeMoshaf, s.number) : false;
              const isPlayingThis =
                audio.playing &&
                audio.track?.quranMeta?.reciterId === reciter.id &&
                audio.track?.quranMeta?.moshafId === activeMoshaf?.id &&
                audio.track?.quranMeta?.surahNumber === s.number;
              const isFavSurah = quran.favoriteSurahs.includes(s.number);

              return (
                <div
                  key={s.number}
                  className="rounded-xl p-3 flex items-center justify-between gap-2 border transition-colors"
                  style={{
                    backgroundColor: isPlayingThis ? 'rgba(16,185,129,0.16)' : 'rgba(255,255,255,0.03)',
                    borderColor: isPlayingThis ? '#10b981' : 'rgba(255,255,255,0.08)',
                    opacity: available ? 1 : 0.45,
                  }}
                >
                  <button
                    type="button"
                    disabled={!available || !activeMoshaf}
                    onClick={() => {
                      if (!activeMoshaf) return;
                      if (isPlayingThis) {
                        audioEngine.togglePlay();
                      } else {
                        playQuranSurah({
                          reciter,
                          moshafId: activeMoshaf.id,
                          surahNumber: s.number,
                        });
                      }
                    }}
                    className="flex items-center gap-3 min-w-0 flex-1 text-start cursor-pointer disabled:cursor-not-allowed"
                  >
                    <span className="w-8 h-8 rounded-lg flex items-center justify-center font-mono-num text-[11px] font-semibold shrink-0 bg-emerald-500/15 text-emerald-300 border border-emerald-500/20">
                      {isPlayingThis ? <Pause className="w-3.5 h-3.5" /> : s.number}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white truncate">
                        {isAr ? `سورة ${s.nameAr}` : s.nameEn}
                      </div>
                      <div className="text-[10px] text-white/55 truncate">
                        {isAr ? s.nameEn : s.nameAr} · {s.ayahs} {isAr ? 'آية' : 'v'} ·{' '}
                        {available ? (s.revelationType === 'Meccan' ? (isAr ? 'مكية' : 'Meccan') : isAr ? 'مدنية' : 'Medinan') : isAr ? 'غير متوفرة' : 'Unavailable'}
                      </div>
                    </div>
                  </button>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleFavoriteSurah(s.number)}
                      className="p-1.5 rounded-lg hover:bg-white/5 cursor-pointer"
                      aria-label="Toggle favorite surah"
                    >
                      <Heart className={`w-3.5 h-3.5 ${isFavSurah ? 'fill-amber-400 text-amber-400' : 'text-white/35'}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onOpenMushafReader(s.number);
                        onClose();
                      }}
                      className="p-1.5 rounded-lg hover:bg-white/5 text-white/45 hover:text-emerald-300 cursor-pointer"
                      title={isAr ? 'اقرأ السورة' : 'Read Surah text'}
                      aria-label="Read surah"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

