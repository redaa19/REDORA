import { useEffect, useRef, useState } from 'react';
import { FolderOpen, Pause, Play, Radio, Square, Volume2, VolumeX, Info } from 'lucide-react';
import { useRedoraStore } from '../store/useRedoraStore';
import { audioEngine, AudioEngineState } from '../services/audioEngine';
import { stepQuranSurah } from '../services/quranPlayer';
import { QURAN_RADIOS } from '../data/islamicData';
import { REDORA_ASSETS } from '../data/themes';
import { AudioVisualizer } from '../components/AudioVisualizer';
import { ReciterPortrait } from '../components/quran/ReciterPortrait';
import { formatDuration } from '../utils/openSafe';
import { MediaTrackMeta } from '../types/redora';

export function MediaCenterView() {
  const { language, openIslandMode } = useRedoraStore();
  const [audio, setAudio] = useState<AudioEngineState>(() => audioEngine.getState());
  const [localQueue, setLocalQueue] = useState<MediaTrackMeta[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => audioEngine.subscribe(setAudio), []);

  const handleFilesSelected = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const added: MediaTrackMeta[] = Array.from(files).map((file) => ({
      id: `local_${Date.now()}_${file.name}`,
      title: file.name.replace(/\.[^/.]+$/, ''),
      artist: 'Local Audio File',
      source: 'local-file',
      url: URL.createObjectURL(file),
      artwork: REDORA_ASSETS.mediaFallback,
      isLive: false,
      isObjectUrl: true,
    }));
    setLocalQueue((prev) => [...added, ...prev]);
    audioEngine.playTrack(added[0]);
  };

  const handlePrevNext = (dir: -1 | 1) => {
    if (audio.track?.source === 'quran-cdn') {
      stepQuranSurah(dir);
      return;
    }
    const all = [...localQueue, ...QURAN_RADIOS];
    if (all.length === 0) return;
    const idx = all.findIndex((t) => t.id === audio.track?.id);
    const nextIdx = idx === -1 ? 0 : (idx + dir + all.length) % all.length;
    audioEngine.playTrack(all[nextIdx]);
  };

  return (
    <div className="flex flex-col gap-6 animate-redora-enter">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            {language === 'ar' ? 'مركز الوسائط' : 'Media Center'}
          </h1>
          <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
            {language === 'ar'
              ? 'تشغيل حقيقي للملفات الصوتية المحلية وإذاعات القرآن المباشرة مع محلل طيفي فعلي.'
              : 'Real HTML5 Audio, Web Audio frequency visualizer, MediaSession keys, local audio files, and live Quran radio.'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            ref={fileRef}
            type="file"
            accept="audio/*"
            multiple
            className="hidden"
            onChange={(e) => handleFilesSelected(e.target.files)}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium redora-accent-btn cursor-pointer"
          >
            <FolderOpen className="w-4 h-4" />
            {language === 'ar' ? 'فتح ملف صوتي محلي' : 'Open Local Audio'}
          </button>
          <button
            type="button"
            onClick={() => openIslandMode('media')}
            className="px-3.5 py-2 rounded-lg text-xs border cursor-pointer"
            style={{ borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
          >
            {language === 'ar' ? 'إظهار في الجزيرة' : 'Show in Island'}
          </button>
        </div>
      </div>

      {/* Main Player Surface */}
      <div className="redora-panel rounded-2xl p-6 flex flex-col md:flex-row items-center gap-6">
        {audio.track?.source === 'quran-cdn' && audio.track.quranMeta ? (
          <ReciterPortrait
            src={audio.track.quranMeta.reciterPortrait}
            name={audio.track.quranMeta.reciterNameEn}
            monogram={audio.track.quranMeta.reciterMonogram}
            size="xl"
            ringActive={audio.playing}
            className="w-36 h-36"
          />
        ) : (
          <img
            src={audio.track?.artwork || REDORA_ASSETS.mediaFallback}
            alt="Media artwork"
            referrerPolicy="no-referrer"
            className="w-36 h-36 rounded-2xl object-cover shrink-0 border"
            style={{ borderColor: 'var(--border-subtle)' }}
          />
        )}

        <div className="flex-1 w-full flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {audio.track
                  ? audio.track.isLive
                    ? 'Live Broadcast'
                    : audio.track.source === 'quran-cdn'
                      ? 'Quran Recitation'
                      : 'Local Audio File'
                  : 'Idle'}
              </div>
              <h2 className="font-display text-xl font-bold truncate mt-0.5" style={{ color: 'var(--text-primary)' }}>
                {audio.track ? audio.track.title : language === 'ar' ? 'لا يوجد وسائط قيد التشغيل' : 'No Media Playing'}
              </h2>
              <p className="text-xs truncate mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                {audio.track
                  ? audio.track.artist
                  : language === 'ar'
                    ? 'اختر إذاعة مباشرة بالأسفل أو افتح ملفًا من جهازك.'
                    : 'Choose a live broadcast below or load an audio file from your computer.'}
              </p>
            </div>
            <AudioVisualizer playing={audio.playing} bars={20} height={38} />
          </div>

          {audio.error && (
            <div
              className="text-xs rounded-xl px-3.5 py-2.5 border flex flex-wrap items-center justify-between gap-2"
              style={{
                borderColor: 'color-mix(in srgb, #f59e0b 40%, transparent)',
                backgroundColor: 'color-mix(in srgb, #f59e0b 10%, transparent)',
                color: 'var(--text-primary)',
              }}
              role="alert"
            >
              <span className="leading-relaxed">{language === 'ar' ? audio.errorAr || audio.error : audio.error}</span>
              <button
                type="button"
                onClick={() => void audioEngine.retry()}
                className="px-3 py-1.5 rounded-lg text-xs font-medium redora-accent-btn cursor-pointer shrink-0"
              >
                {language === 'ar' ? 'إعادة المحاولة' : 'Retry'}
              </button>
            </div>
          )}

          {/* Seek Bar for non-live tracks */}
          <div className="flex items-center gap-3 text-[11px] font-mono-num" style={{ color: 'var(--text-muted)' }}>
            <span>{audio.track?.isLive ? (language === 'ar' ? 'مباشر' : 'LIVE') : formatDuration(audio.currentTime)}</span>
            <input
              type="range"
              min={0}
              max={audio.duration > 0 ? audio.duration : 100}
              value={audio.track?.isLive ? 100 : audio.currentTime}
              disabled={!audio.track || audio.track.isLive || audio.duration <= 0}
              onChange={(e) => audioEngine.seek(Number(e.target.value))}
              className="redora-range flex-1 disabled:opacity-40"
              aria-label="Playback progress"
            />
            <span>{audio.track?.isLive ? '∞' : formatDuration(audio.duration)}</span>
          </div>

          {/* Controls */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handlePrevNext(-1)}
                className="px-3.5 py-2.5 rounded-xl text-xs border cursor-pointer"
                style={{ borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
              >
                {language === 'ar' ? 'السابق' : 'Prev'}
              </button>
              <button
                type="button"
                onClick={() => (audio.track ? audioEngine.togglePlay() : audioEngine.playTrack(QURAN_RADIOS[0]))}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-medium redora-accent-btn cursor-pointer"
              >
                {audio.loading ? (
                  language === 'ar' ? 'جارٍ الاتصال…' : 'Loading…'
                ) : audio.playing ? (
                  <>
                    <Pause className="w-4 h-4" /> {language === 'ar' ? 'إيقاف مؤقت' : 'Pause'}
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" /> {language === 'ar' ? 'تشغيل' : 'Play'}
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => audioEngine.stop()}
                className="p-2.5 rounded-xl border cursor-pointer"
                style={{ borderColor: 'var(--border-strong)', color: 'var(--text-secondary)' }}
                aria-label="Stop"
              >
                <Square className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handlePrevNext(1)}
                className="px-3.5 py-2.5 rounded-xl text-xs border cursor-pointer"
                style={{ borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
              >
                {language === 'ar' ? 'التالي' : 'Next'}
              </button>
            </div>

            <div className="flex items-center gap-2 min-w-[160px]">
              <button
                type="button"
                onClick={() => audioEngine.toggleMute()}
                className="p-2 cursor-pointer"
                style={{ color: 'var(--text-secondary)' }}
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
              <span className="font-mono-num text-[11px] w-9 text-end" style={{ color: 'var(--text-muted)' }}>
                {Math.round((audio.muted ? 0 : audio.volume) * 100)}%
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Live Radio & Local Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="redora-panel rounded-2xl p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Radio className="w-4 h-4" style={{ color: 'var(--accent)' }} />
              <h3 className="font-display text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                {language === 'ar' ? 'إذاعات القرآن المباشرة' : 'Live Quran Radio Streams'}
              </h3>
            </div>
            <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              {QURAN_RADIOS.filter((r) => r.verifiedHttpsCors).length} HTTPS
            </span>
          </div>
          {QURAN_RADIOS.map((st) => {
            const active = audio.track?.id === st.id;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => (active && audio.playing ? audioEngine.pause() : audioEngine.playTrack(st))}
                className="redora-surface-elevated rounded-xl p-3.5 flex items-center justify-between gap-3 text-start cursor-pointer hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                style={{ borderColor: active ? 'var(--accent)' : 'var(--border-subtle)' }}
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                    {language === 'ar' ? st.titleAr : st.title}
                  </div>
                  <div className="text-[11px] mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>
                    {language === 'ar' ? st.artistAr : st.artist}
                  </div>
                  {!st.verifiedHttpsCors && (
                    <div className="text-[10px] mt-1" style={{ color: 'var(--accent-secondary)' }}>
                      {language === 'ar' ? st.noteAr : st.noteEn}
                    </div>
                  )}
                </div>
                <span
                  className="text-xs font-medium shrink-0"
                  style={{ color: active ? 'var(--accent)' : 'var(--text-secondary)' }}
                >
                  {active && audio.loading
                    ? '…'
                    : active && audio.playing
                      ? language === 'ar'
                        ? 'إيقاف'
                        : 'Pause'
                      : language === 'ar'
                        ? 'استماع'
                        : 'Listen'}
                </span>
              </button>
            );
          })}
        </div>

        <div className="redora-panel rounded-2xl p-5 flex flex-col gap-3">
          <h3 className="font-display text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
            {language === 'ar' ? 'قائمة الملفات المحلية' : 'Local Audio Queue'} ({localQueue.length})
          </h3>
          {localQueue.length === 0 ? (
            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              {language === 'ar'
                ? 'لم تضف أي ملف صوتي محلي بعد. اضغط على "فتح ملف صوتي محلي" لتشغيل MP3/WAV/OGG مع تحليل طيفي فوري.'
                : 'No local files loaded yet. Click "Open Local Audio" to play MP3, WAV, M4A, or OGG files with real Web Audio FFT visualization.'}
            </p>
          ) : (
            localQueue.map((item) => {
              const active = audio.track?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => audioEngine.playTrack(item)}
                  className="redora-surface-elevated rounded-xl p-3 flex items-center justify-between text-start cursor-pointer"
                  style={{ borderColor: active ? 'var(--accent)' : 'var(--border-subtle)' }}
                >
                  <span className="text-xs truncate" style={{ color: 'var(--text-primary)' }}>{item.title}</span>
                  <span className="text-[11px]" style={{ color: active ? 'var(--accent)' : 'var(--text-muted)' }}>
                    {active && audio.playing ? 'Playing' : 'Play'}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Honest Native Integration Notice */}
      <div className="redora-panel rounded-2xl p-4 flex items-start gap-3 text-xs" style={{ color: 'var(--text-secondary)' }}>
        <Info className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--accent-secondary)' }} />
        <div>
          <strong style={{ color: 'var(--text-primary)' }}>Windows Media Sessions (Spotify, VLC, YouTube Tabs): </strong>
          Browser security sandboxes prevent reading tracks from other desktop apps. Native Windows SMTC (GlobalSystemMediaTransportControlsSessionManager) integration is implemented in{' '}
          <code className="font-mono-num">src-tauri/src/media.rs</code> for the Tauri 2 Windows build.
        </div>
      </div>
    </div>
  );
}

