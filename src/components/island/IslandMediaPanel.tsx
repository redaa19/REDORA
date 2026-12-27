import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Film,
  FolderOpen,
  Loader2,
  Maximize2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  SkipBack,
  SkipForward,
  Square,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { audioEngine, AudioEngineState } from '../../services/audioEngine';
import { stepQuranSurah } from '../../services/quranPlayer';
import { QURAN_RADIOS } from '../../data/islamicData';
import { REDORA_ASSETS } from '../../data/themes';
import { AudioVisualizer } from '../AudioVisualizer';
import { ReciterPortrait } from '../quran/ReciterPortrait';
import { formatDuration } from '../../utils/openSafe';
import { useRedoraStore } from '../../store/useRedoraStore';

export function IslandMediaPanel() {
  const { language, quran, setQuranRepeatMode, setActiveNav, toggleIslandExpanded } = useRedoraStore();
  const [audio, setAudio] = useState<AudioEngineState>(() => audioEngine.getState());
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoName, setVideoName] = useState('');
  const audioFileRef = useRef<HTMLInputElement>(null);
  const videoFileRef = useRef<HTMLInputElement>(null);
  const isAr = language === 'ar';

  useEffect(() => audioEngine.subscribe(setAudio), []);

  useEffect(() => {
    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
    };
  }, [videoUrl]);

  const isQuran = audio.track?.source === 'quran-cdn' && Boolean(audio.track.quranMeta);
  const qMeta = audio.track?.quranMeta;
  const remainingSec = audio.duration > 0 ? Math.max(0, audio.duration - audio.currentTime) : 0;
  const artworkSrc = audio.track?.artwork || REDORA_ASSETS.mediaFallback;
  const volPct = Math.round((audio.muted ? 0 : audio.volume) * 100);

  const handleStep = (dir: -1 | 1) => {
    if (isQuran) {
      stepQuranSurah(dir);
      return;
    }
    const idx = QURAN_RADIOS.findIndex((r) => r.id === audio.track?.id);
    const next = QURAN_RADIOS[idx === -1 ? 0 : (idx + dir + QURAN_RADIOS.length) % QURAN_RADIOS.length];
    audioEngine.playTrack(next);
  };

  const cycleRepeat = () => {
    const order = ['none', 'surah', 'continuous'] as const;
    setQuranRepeatMode(order[(order.indexOf(quran.repeatMode) + 1) % order.length]);
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Main Media Row with Nova-inspired artwork halo & equalizer */}
      <div className="flex items-center gap-4">
        <div className="relative shrink-0">
          {audio.playing && (
            <div
              aria-hidden="true"
              className="absolute -inset-1.5 rounded-2xl blur-xl opacity-55 pointer-events-none"
              style={{
                background: isQuran
                  ? 'linear-gradient(135deg, #10b981, #06b6d4)'
                  : 'linear-gradient(135deg, var(--accent), var(--accent-secondary))',
              }}
            />
          )}
          <div className="relative">
            {isQuran && qMeta ? (
              <ReciterPortrait
                src={qMeta.reciterPortrait}
                name={isAr ? qMeta.reciterNameAr : qMeta.reciterNameEn}
                monogram={qMeta.reciterMonogram}
                size="lg"
                ringActive={audio.playing}
              />
            ) : (
              <img
                src={artworkSrc}
                alt="Media artwork"
                referrerPolicy="no-referrer"
                className="w-16 h-16 rounded-2xl object-cover border"
                style={{ borderColor: 'var(--border-strong)' }}
              />
            )}
          </div>
        </div>

        <div className="flex-1 min-w-0 flex flex-col gap-2">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div
                className="text-[10px] font-medium truncate"
                style={{ color: isQuran ? '#34d399' : 'var(--text-muted)' }}
              >
                {isQuran && qMeta
                  ? `${isAr ? 'القرآن الكريم' : 'Quran Recitation'} · ${qMeta.surahNumber}/114 · ${isAr ? qMeta.moshafNameAr : qMeta.moshafNameEn}`
                  : audio.track
                    ? audio.track.isLive
                      ? isAr ? 'بث مباشر · إذاعة' : 'Live Broadcast · Radio'
                      : isAr ? 'ملف صوتي محلي' : 'Local Audio File'
                    : isAr ? 'جاهز لتشغيل القرآن أو البث المباشر' : 'Ready · Media & Live Radio'}
              </div>
              <div className="font-display text-base font-bold truncate leading-tight mt-0.5" style={{ color: 'var(--text-primary)' }}>
                {isQuran && qMeta
                  ? isAr
                    ? `سورة ${qMeta.surahNameAr}`
                    : `Surah ${qMeta.surahNameEn} (${qMeta.surahNameAr})`
                  : audio.track
                    ? audio.track.title
                    : isAr
                      ? 'لا يوجد وسائط قيد التشغيل'
                      : 'Nothing Playing'}
              </div>
              <div className="text-[11px] truncate" style={{ color: 'var(--text-secondary)' }}>
                {isQuran && qMeta
                  ? isAr
                    ? qMeta.reciterNameAr
                    : qMeta.reciterNameEn
                  : audio.track
                    ? audio.track.artist
                    : isAr
                      ? 'شغّل إذاعة القرآن أو اختر ملفًا محليًا'
                      : 'Start live Quran radio or pick a local file'}
              </div>
            </div>
            <div className="pt-0.5 shrink-0">
              <AudioVisualizer playing={audio.playing} bars={5} height={22} />
            </div>
          </div>

          {/* Sleek Elapsed / -Remaining Scrub Bar */}
          <div className="flex items-center gap-2 text-[10px] font-mono-num" style={{ color: 'var(--text-muted)' }}>
            <span>{audio.track?.isLive ? (isAr ? 'مباشر' : 'LIVE') : formatDuration(audio.currentTime)}</span>
            <input
              type="range"
              min={0}
              max={audio.duration > 0 ? audio.duration : 100}
              value={audio.track?.isLive ? 100 : audio.currentTime}
              disabled={!audio.track || audio.track.isLive || audio.duration <= 0}
              onChange={(e) => audioEngine.seek(Number(e.target.value))}
              className="redora-range flex-1 disabled:opacity-40"
              aria-label="Seek playback"
            />
            <span>{audio.track?.isLive ? '∞' : audio.duration > 0 ? `-${formatDuration(remainingSec)}` : '0:00'}</span>
          </div>
        </div>
      </div>

      {/* Optional Floating Video Mini-Player */}
      {videoUrl && (
        <div className="relative rounded-xl overflow-hidden border bg-black" style={{ borderColor: 'var(--border-strong)' }}>
          <video src={videoUrl} controls className="w-full max-h-36 object-contain" />
          <div className="absolute top-1.5 end-1.5 flex items-center gap-1">
            <span className="px-2 py-0.5 rounded bg-black/70 text-[10px] text-white truncate max-w-[160px]">{videoName}</span>
            <button
              type="button"
              onClick={() => {
                URL.revokeObjectURL(videoUrl);
                setVideoUrl(null);
              }}
              className="p-1 rounded bg-black/70 text-white cursor-pointer"
              aria-label="Close video mini-player"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        </div>
      )}

      {audio.error && (
        <div
          className="rounded-xl px-3 py-2 border flex items-start justify-between gap-2 text-[11px]"
          style={{
            borderColor: 'color-mix(in srgb, #f59e0b 40%, transparent)',
            backgroundColor: 'color-mix(in srgb, #f59e0b 10%, transparent)',
            color: 'var(--text-primary)',
          }}
          role="alert"
        >
          <span className="leading-relaxed">{isAr ? audio.errorAr || audio.error : audio.error}</span>
          <button
            type="button"
            onClick={() => void audioEngine.retry()}
            className="px-2.5 py-1 rounded-lg border shrink-0 font-medium cursor-pointer"
            style={{ borderColor: 'var(--border-strong)', color: 'var(--accent)' }}
          >
            {isAr ? 'إعادة المحاولة' : 'Retry'}
          </button>
        </div>
      )}

      {/* Nova-style Transport + Volume Row + Utility Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => handleStep(-1)}
            className="w-8 h-8 rounded-full flex items-center justify-center border cursor-pointer transition-colors hover:bg-[var(--bg-elevated)]"
            style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
            aria-label={isQuran ? 'Previous Surah' : 'Previous'}
            title={isQuran ? (isAr ? 'السورة السابقة' : 'Previous Surah') : isAr ? 'السابق' : 'Previous'}
          >
            <SkipBack className="w-3.5 h-3.5" />
          </button>

          {audio.isAdhanPlaying ? (
            <button
              type="button"
              onClick={() => audioEngine.stopAdhan()}
              className="flex items-center gap-1.5 px-3.5 h-8 rounded-full text-[11px] font-semibold cursor-pointer redora-accent-btn"
            >
              <Square className="w-3 h-3 fill-current" />
              {isAr ? 'إيقاف الأذان' : 'Stop Adhan'}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => (audio.track ? audioEngine.togglePlay() : audioEngine.playTrack(QURAN_RADIOS[0]))}
              className="h-9 min-w-[36px] px-3.5 rounded-full flex items-center justify-center gap-1.5 text-[11px] font-semibold cursor-pointer transition-transform active:scale-95"
              style={
                isQuran
                  ? { backgroundColor: '#10b981', color: '#052e16' }
                  : { backgroundColor: 'var(--accent)', color: '#ffffff' }
              }
              aria-label={audio.playing ? (isAr ? 'إيقاف مؤقت' : 'Pause') : isAr ? 'تشغيل' : 'Play'}
            >
              {audio.loading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : audio.playing ? (
                <Pause className="w-3.5 h-3.5 fill-current" />
              ) : (
                <Play className="w-3.5 h-3.5 fill-current" />
              )}
              {!audio.track && (
                <span>{isAr ? 'إذاعة القرآن' : 'Quran Radio'}</span>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => handleStep(1)}
            className="w-8 h-8 rounded-full flex items-center justify-center border cursor-pointer transition-colors hover:bg-[var(--bg-elevated)]"
            style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
            aria-label={isQuran ? 'Next Surah' : 'Next'}
            title={isQuran ? (isAr ? 'السورة التالية' : 'Next Surah') : isAr ? 'التالي' : 'Next'}
          >
            <SkipForward className="w-3.5 h-3.5" />
          </button>

          {isQuran && (
            <button
              type="button"
              onClick={cycleRepeat}
              className="w-8 h-8 rounded-full flex items-center justify-center border cursor-pointer"
              style={{
                borderColor: quran.repeatMode === 'none' ? 'var(--border-subtle)' : '#10b981',
                color: quran.repeatMode === 'none' ? 'var(--text-muted)' : '#34d399',
              }}
              title={quran.repeatMode}
              aria-label="Toggle repeat mode"
            >
              {quran.repeatMode === 'surah' ? <Repeat1 className="w-3.5 h-3.5" /> : <Repeat className="w-3.5 h-3.5" />}
            </button>
          )}
        </div>

        {/* Inline Volume Slider with % Readout */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => audioEngine.toggleMute()}
            className="p-1 cursor-pointer"
            style={{ color: 'var(--text-secondary)' }}
            aria-label="Toggle mute"
          >
            {audio.muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={audio.muted ? 0 : audio.volume}
            onChange={(e) => audioEngine.setVolume(Number(e.target.value))}
            className="redora-range w-20"
            aria-label="Volume"
          />
          <span className="font-mono-num text-[10px] w-7 text-end" style={{ color: 'var(--text-muted)' }}>
            {volPct}%
          </span>
        </div>

        {/* Utility Buttons */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              setActiveNav('prayer');
              toggleIslandExpanded();
            }}
            className="p-1.5 rounded-lg border cursor-pointer"
            style={{ borderColor: 'rgba(16,185,129,0.35)', color: '#34d399' }}
            title={isAr ? 'مكتبة القرآن والقراء' : 'Open Quran Library'}
            aria-label={isAr ? 'مكتبة القرآن والقراء' : 'Open Quran Library'}
          >
            <BookOpen className="w-3.5 h-3.5" />
          </button>
          <input
            ref={audioFileRef}
            type="file"
            accept="audio/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              audioEngine.playTrack({
                id: `island_audio_${Date.now()}`,
                title: f.name.replace(/\.[^/.]+$/, ''),
                artist: 'Local Audio File',
                source: 'local-file',
                url: URL.createObjectURL(f),
                artwork: REDORA_ASSETS.mediaFallback,
                isObjectUrl: true,
              });
            }}
          />
          <button
            type="button"
            onClick={() => audioFileRef.current?.click()}
            className="p-1.5 rounded-lg border cursor-pointer"
            style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
            title={isAr ? 'فتح ملف صوتي محلي' : 'Open local audio file'}
            aria-label={isAr ? 'فتح ملف صوتي محلي' : 'Open local audio file'}
          >
            <FolderOpen className="w-3.5 h-3.5" />
          </button>
          <input
            ref={videoFileRef}
            type="file"
            accept="video/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              if (videoUrl) URL.revokeObjectURL(videoUrl);
              setVideoUrl(URL.createObjectURL(f));
              setVideoName(f.name);
            }}
          />
          <button
            type="button"
            onClick={() => videoFileRef.current?.click()}
            className="p-1.5 rounded-lg border cursor-pointer"
            style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
            title={isAr ? 'مشغل فيديو مصغر' : 'Open local video mini-player'}
            aria-label={isAr ? 'مشغل فيديو مصغر' : 'Open local video mini-player'}
          >
            <Film className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveNav('media');
              toggleIslandExpanded();
            }}
            className="p-1.5 rounded-lg border cursor-pointer"
            style={{ borderColor: 'var(--border-subtle)', color: 'var(--accent)' }}
            title={isAr ? 'فتح مركز الوسائط الكامل' : 'Open full Media Center'}
            aria-label={isAr ? 'فتح مركز الوسائط الكامل' : 'Open full Media Center'}
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
