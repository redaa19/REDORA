import { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Battery,
  Bell,
  BookOpen,
  CheckSquare,
  CloudSun,
  Download,
  Lock,
  MoonStar,
  Music,
  Palette,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Timer,
  Volume2,
  Wifi,
} from 'lucide-react';
import { useRedoraStore } from '../store/useRedoraStore';
import { getTranslations } from '../data/i18n';
import { formatCountdown, getNextPrayer } from '../services/prayerTimes';
import {
  calculateQiblaDirection,
  formatLocationFull,
  formatLocationShort,
  getLocationTimeAndDate,
} from '../services/locationService';
import { audioEngine, AudioEngineState } from '../services/audioEngine';
import { QURAN_RADIOS, ADHKAR_LIST } from '../data/islamicData';
import { REDORA_ASSETS, resolveTheme, THEME_LIST } from '../data/themes';
import { AudioVisualizer } from '../components/AudioVisualizer';
import { formatBytes, formatDuration } from '../utils/openSafe';

type StageState = 'music' | 'note' | 'prayer' | 'dl' | 'clock';

interface WeatherData {
  tempC: number;
  windKmh: number;
  code: number;
  fetchedAt: string;
}

const WEATHER_CODE_EN: Record<number, string> = {
  0: 'Clear sky',
  1: 'Mainly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Foggy',
  48: 'Rime fog',
  51: 'Light drizzle',
  61: 'Light rain',
  63: 'Moderate rain',
  65: 'Heavy rain',
  71: 'Light snow',
  80: 'Rain showers',
  95: 'Thunderstorm',
};

const ECOSYSTEM_APPS = [
  'Spotify',
  'YouTube',
  'VLC',
  'WhatsApp',
  'Telegram',
  'Chrome',
  'Edge',
  'Brave',
  'Apple Music',
  'IDM',
  'Outlook',
  'Google Calendar',
];

const STAGE_TABS: { id: StageState; labelEn: string; labelAr: string }[] = [
  { id: 'music', labelEn: 'Music', labelAr: 'الموسيقى' },
  { id: 'note', labelEn: 'Messages', labelAr: 'الرسائل' },
  { id: 'prayer', labelEn: 'Prayer', labelAr: 'الصلاة' },
  { id: 'dl', labelEn: 'Downloads', labelAr: 'التحميلات' },
  { id: 'clock', labelEn: 'Resting', labelAr: 'السكون' },
];

export function DashboardView() {
  const {
    language,
    themeId,
    customTheme,
    setThemeId,
    prayer,
    location,
    pomodoro,
    updatePomodoro,
    tasks,
    toggleTask,
    notifications,
    downloads,
    widgets,
    toggleWidget,
    moveWidget,
    privacy,
    updatePrivacy,
    setActiveNav,
    openIslandMode,
  } = useRedoraStore();

  const t = getTranslations(language);
  const isAr = language === 'ar';
  const activeTheme = resolveTheme(themeId, customTheme);

  const [now, setNow] = useState(() => new Date());
  const [audio, setAudio] = useState<AudioEngineState>(() => audioEngine.getState());
  const [stageState, setStageState] = useState<StageState>('music');
  const [stagePaused, setStagePaused] = useState(false);
  const [customizing, setCustomizing] = useState(false);
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);
  const [batteryPct, setBatteryPct] = useState<number | null>(null);
  const [batteryCharging, setBatteryCharging] = useState<boolean | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => audioEngine.subscribe(setAudio), []);

  // Gentle auto-cycle of the interactive stage preview unless user picked a tab manually
  useEffect(() => {
    if (stagePaused) return;
    const order: StageState[] = ['music', 'note', 'prayer', 'dl', 'clock'];
    const id = window.setInterval(() => {
      setStageState((prev) => order[(order.indexOf(prev) + 1) % order.length]);
    }, 5200);
    return () => window.clearInterval(id);
  }, [stagePaused]);

  useEffect(() => {
    const navAny = navigator as Navigator & {
      getBattery?: () => Promise<{ level: number; charging: boolean; addEventListener?: (e: string, cb: () => void) => void }>;
    };
    if (!navAny.getBattery) return;
    navAny
      .getBattery()
      .then((bat) => {
        setBatteryPct(Math.round(bat.level * 100));
        setBatteryCharging(bat.charging);
      })
      .catch(() => {});
  }, []);

  const fetchWeather = async () => {
    setWeatherLoading(true);
    setWeatherError(null);
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${location.latitude}&longitude=${location.longitude}&current=temperature_2m,wind_speed_10m,weather_code&timezone=${encodeURIComponent(location.timezone || 'auto')}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('Weather service returned an error.');
      const json = await res.json();
      const roundedTemp = Math.round(json.current.temperature_2m);
      setWeather({
        tempC: roundedTemp,
        windKmh: Math.round(json.current.wind_speed_10m),
        code: json.current.weather_code,
        fetchedAt: new Date().toLocaleTimeString(isAr ? 'ar-EG' : 'en-GB', {
      hour12: true,
          timeZone: location.timezone || undefined,
          hour: '2-digit',
          minute: '2-digit',
        }),
      });
      try {
        window.localStorage.setItem(
          'redora-last-weather-v1',
          JSON.stringify({
            tempC: roundedTemp,
            code: json.current.weather_code,
            updatedAt: Date.now(),
          })
        );
        window.dispatchEvent(new Event('redora:weather-updated'));
      } catch {
        // Ignore storage quota/privacy restrictions
      }
      updatePrivacy({ weatherEnabled: true });
    } catch {
      setWeatherError(isAr ? 'تعذر جلب حالة الطقس حاليًا.' : 'Unable to reach Open-Meteo weather service.');
    } finally {
      setWeatherLoading(false);
    }
  };

  useEffect(() => {
    setWeather(null);
    try {
      window.localStorage.removeItem('redora-last-weather-v1');
      window.dispatchEvent(new Event('redora:weather-updated'));
    } catch {
      // Ignore storage access errors
    }
    if (privacy.weatherEnabled) {
      void fetchWeather();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [privacy.weatherEnabled, location.latitude, location.longitude]);

  const nextPrayerInfo = getNextPrayer(now, prayer);
  const localTimeInfo = getLocationTimeAndDate(now, location.timezone, language, prayer.timezoneOffset);
  const cityShort = formatLocationShort(location, language, prayer.city);
  const cityFull = formatLocationFull(location, language, prayer.city);
  const qiblaInfo = calculateQiblaDirection(location.latitude, location.longitude);
  const hijriStr = localTimeInfo.hijriDateStr;
  const gregorianStr = localTimeInfo.gregorianDateStr;
  const pomodoroLabel = `${String(Math.floor(pomodoro.secondsLeft / 60)).padStart(2, '0')}:${String(pomodoro.secondsLeft % 60).padStart(2, '0')}`;
  const doneCount = tasks.filter((tk) => tk.completed).length;
  const morningDhikr = ADHKAR_LIST[0];

  const latestNotif = notifications[0] ?? null;
  const unreadCount = notifications.filter((n) => !n.read).length;
  const activeDownload = downloads.find((d) => d.status === 'active') ?? downloads[0] ?? null;
  const dlPct = activeDownload?.totalBytes
    ? Math.min(100, Math.round((activeDownload.receivedBytes / activeDownload.totalBytes) * 100))
    : activeDownload?.status === 'completed'
      ? 100
      : 0;
  const dlDashOffset = 94.2 - (94.2 * dlPct) / 100;

  const shortDate = now.toLocaleDateString(isAr ? 'ar-EG' : 'en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  const handleStageSelect = (next: StageState) => {
    setStagePaused(true);
    setStageState(next);
  };

  const widgetLabels: Record<string, string> = {
    prayer: t.dashboard.nextPrayer,
    focus: t.dashboard.focusTimer,
    media: t.nav.media,
    tasks: t.dashboard.tasksToday,
    system: t.dashboard.batteryNet,
    weather: t.dashboard.weather,
    adhkar: t.dashboard.adhkar,
  };

  const renderWidget = (id: string) => {
    switch (id) {
      case 'prayer':
        return (
          <section key={id} className="redora-panel rounded-2xl p-5 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium truncate" style={{ color: 'var(--text-secondary)' }}>
                {t.dashboard.nextPrayer} · {cityShort}
              </span>
              <MoonStar className="w-4 h-4 shrink-0" style={{ color: '#ffd479' }} />
            </div>
            <div>
              <div className="font-display text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
                {isAr ? nextPrayerInfo.next.nameAr : nextPrayerInfo.next.nameEn}
                <span className="ms-2 font-mono-num text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                  {nextPrayerInfo.next.timeStr}
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-2 mt-1">
                <div className="font-mono-num text-lg font-semibold" style={{ color: 'var(--accent)' }}>
                  {formatCountdown(nextPrayerInfo.remainingSeconds)}
                </div>
                <span className="text-[10px] font-mono-num" style={{ color: 'var(--text-muted)' }}>
                  {isAr ? `القبلة ${qiblaInfo.bearingDeg.toFixed(0)}° ${qiblaInfo.cardinalAr}` : `Qibla ${qiblaInfo.bearingDeg.toFixed(0)}° ${qiblaInfo.cardinalEn}`}
                </span>
              </div>
            </div>
            <div className="flex items-center justify-between text-[11px] pt-3 border-t" style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}>
              <span>{hijriStr}</span>
              <button type="button" onClick={() => setActiveNav('prayer')} className="cursor-pointer font-medium" style={{ color: 'var(--accent)' }}>
                {t.actions.open} →
              </button>
            </div>
          </section>
        );

      case 'focus':
        return (
          <section key={id} className="redora-panel rounded-2xl p-5 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                {t.dashboard.focusTimer} · {pomodoro.phase === 'focus' ? (isAr ? 'تركيز' : 'Focus') : (isAr ? 'استراحة' : 'Break')}
              </span>
              <Timer className="w-4 h-4" style={{ color: 'var(--accent-secondary)' }} />
            </div>
            <div className="flex items-end justify-between gap-3">
              <span className="font-mono-num text-3xl font-bold" style={{ color: 'var(--text-primary)' }}>
                {pomodoroLabel}
              </span>
              <button
                type="button"
                onClick={() => updatePomodoro({ running: !pomodoro.running })}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium redora-accent-btn cursor-pointer"
              >
                {pomodoro.running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {pomodoro.running ? t.actions.pause : t.actions.start}
              </button>
            </div>
            <div className="flex items-center justify-between text-[11px] pt-3 border-t" style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}>
              <span className="tabular-nums">{pomodoro.completedToday} {isAr ? 'جلسات مكتملة اليوم' : 'sessions completed today'}</span>
              <button type="button" onClick={() => setActiveNav('productivity')} className="cursor-pointer font-medium" style={{ color: 'var(--accent)' }}>
                {t.actions.open} →
              </button>
            </div>
          </section>
        );

      case 'media':
        return (
          <section key={id} className="redora-panel rounded-2xl p-5 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                {t.nav.media}
              </span>
              <Music className="w-4 h-4" style={{ color: 'var(--accent)' }} />
            </div>
            <div className="flex items-center gap-3">
              <img
                src={audio.track?.artwork || REDORA_ASSETS.mediaFallback}
                alt="Current audio artwork"
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-xl object-cover shrink-0 border"
                style={{ borderColor: 'var(--border-subtle)' }}
              />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                  {audio.track ? audio.track.title : isAr ? 'جاهز للتشغيل' : 'Ready to play'}
                </div>
                <div className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                  {audio.track ? audio.track.artist : isAr ? 'إذاعة القرآن أو ملف محلي' : 'Live Quran radio or local audio'}
                </div>
              </div>
              <AudioVisualizer playing={audio.playing} bars={5} height={22} />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => audioEngine.playTrack(QURAN_RADIOS[0])}
                  className="px-2.5 py-1 rounded-lg text-[11px] border cursor-pointer"
                  style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
                >
                  {isAr ? 'الإذاعة العامة' : 'Quran Mix'}
                </button>
                <button
                  type="button"
                  onClick={() => audioEngine.playTrack(QURAN_RADIOS[2])}
                  className="px-2.5 py-1 rounded-lg text-[11px] border cursor-pointer"
                  style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
                >
                  {isAr ? 'الحصري' : 'Al-Husary'}
                </button>
              </div>
              <button type="button" onClick={() => setActiveNav('media')} className="text-[11px] cursor-pointer font-medium" style={{ color: 'var(--accent)' }}>
                {t.actions.open} →
              </button>
            </div>
          </section>
        );

      case 'tasks':
        return (
          <section key={id} className="redora-panel rounded-2xl p-5 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                {t.dashboard.tasksToday}
              </span>
              <CheckSquare className="w-4 h-4" style={{ color: 'var(--accent)' }} />
            </div>
            {tasks.length === 0 ? (
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {isAr ? 'لا توجد مهام بعد. أضف مهامك من قسم الإنتاجية.' : 'No tasks yet. Add today’s tasks in Productivity.'}
              </p>
            ) : (
              <div className="flex flex-col gap-1.5">
                {tasks.slice(0, 3).map((tk) => (
                  <label key={tk.id} className="flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={tk.completed}
                      onChange={() => toggleTask(tk.id)}
                      className="accent-[var(--accent)]"
                    />
                    <span
                      className={tk.completed ? 'line-through opacity-50 truncate' : 'truncate'}
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {tk.title}
                    </span>
                  </label>
                ))}
              </div>
            )}
            <div className="flex items-center justify-between text-[11px] pt-2 border-t" style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}>
              <span className="tabular-nums">{doneCount} / {tasks.length} {isAr ? 'مكتملة' : 'completed'}</span>
              <button type="button" onClick={() => setActiveNav('productivity')} className="cursor-pointer font-medium" style={{ color: 'var(--accent)' }}>
                {t.actions.open} →
              </button>
            </div>
          </section>
        );

      case 'system':
        return (
          <section key={id} className="redora-panel rounded-2xl p-5 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                {t.dashboard.batteryNet}
              </span>
              <div className="flex items-center gap-2">
                <Wifi className="w-3.5 h-3.5" style={{ color: navigator.onLine ? '#10b981' : '#f59e0b' }} />
                <Battery className="w-4 h-4" style={{ color: 'var(--text-secondary)' }} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{isAr ? 'البطارية' : 'Battery'}</div>
                <div className="font-mono-num text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {batteryPct !== null ? `${batteryPct}%${batteryCharging ? ' ⚡' : ''}` : 'N/A'}
                </div>
              </div>
              <div>
                <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{isAr ? 'الأنوية' : 'CPU Threads'}</div>
                <div className="font-mono-num text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {navigator.hardwareConcurrency || '—'}
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between text-[11px] pt-2 border-t" style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}>
              <span>{navigator.onLine ? (isAr ? 'متصل' : 'Online') : (isAr ? 'غير متصل' : 'Offline')}</span>
              <button type="button" onClick={() => setActiveNav('system')} className="cursor-pointer font-medium" style={{ color: 'var(--accent)' }}>
                {t.actions.open} →
              </button>
            </div>
          </section>
        );

      case 'weather':
        return (
          <section key={id} className="redora-panel rounded-2xl p-5 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                {t.dashboard.weather} · {cityShort}
              </span>
              <CloudSun className="w-4 h-4" style={{ color: '#ffd479' }} />
            </div>
            {weather ? (
              <div>
                <div className="flex items-baseline gap-2">
                  <span className="font-mono-num text-3xl font-bold" style={{ color: 'var(--text-primary)' }}>
                    {weather.tempC}°C
                  </span>
                  <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    {WEATHER_CODE_EN[weather.code] ?? 'Conditions updated'}
                  </span>
                </div>
                <p className="text-[11px] mt-1 font-mono-num" style={{ color: 'var(--text-muted)' }}>
                  Wind {weather.windKmh} km/h · Open-Meteo · {weather.fetchedAt}
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  {weatherError || t.dashboard.noWeather}
                </p>
                <button
                  type="button"
                  disabled={weatherLoading}
                  onClick={() => void fetchWeather()}
                  className="self-start px-3 py-1.5 rounded-lg text-[11px] font-medium redora-accent-btn cursor-pointer disabled:opacity-60"
                >
                  {weatherLoading ? '…' : t.dashboard.loadWeather}
                </button>
              </div>
            )}
          </section>
        );

      case 'adhkar':
        return (
          <section key={id} className="redora-scripture-surface border rounded-2xl p-5 flex flex-col justify-between gap-3" style={{ borderColor: 'var(--border-subtle)' }}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                {t.dashboard.adhkar}
              </span>
              <BookOpen className="w-4 h-4" style={{ color: 'var(--accent-secondary)' }} />
            </div>
            <p className="font-scripture text-lg leading-[2.1] text-right" dir="rtl" style={{ color: 'var(--text-primary)' }}>
              {morningDhikr.arabic}
            </p>
            <div className="flex items-center justify-between text-[11px] pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
              <span style={{ color: 'var(--accent-secondary)' }}>{morningDhikr.reference}</span>
              <button type="button" onClick={() => setActiveNav('prayer')} className="cursor-pointer font-medium shrink-0 ms-2" style={{ color: 'var(--accent)' }}>
                {t.actions.open} →
              </button>
            </div>
          </section>
        );

      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col gap-8 animate-redora-enter">
      {/* Header Strip */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
        <div>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            {gregorianStr} · {hijriStr} · <span className="font-mono-num">{localTimeInfo.timeStr}</span> · {cityFull}
          </p>
          <h1 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight mt-1.5" style={{ color: 'var(--text-primary)', textWrap: 'balance' }}>
            {isAr ? 'جزيرة واحدة. كل يومك أمامك.' : 'Small island. Big day.'}
          </h1>
          <p className="text-sm mt-1.5 max-w-2xl" style={{ color: 'var(--text-secondary)' }}>
            {isAr
              ? 'الوسائط، الرسائل، مواقيت الصلاة، التحميلات وأدواتك اليومية داخل كبسولة زجاجية واحدة.'
              : 'Music, messages, prayer times, downloads and quick actions in one living glass island.'}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => openIslandMode('overview')}
            className="px-4 py-2 rounded-xl text-xs font-semibold redora-accent-btn whitespace-nowrap cursor-pointer"
          >
            {t.expandIsland}
          </button>
          <button
            type="button"
            onClick={() => setCustomizing((v) => !v)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium border whitespace-nowrap cursor-pointer"
            style={{ borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            {t.dashboard.customizeWidgets}
          </button>
        </div>
      </header>

      {/* Customize Widgets Drawer */}
      {customizing && (
        <div className="redora-panel rounded-2xl p-4 flex flex-col gap-2.5 text-xs animate-redora-enter">
          <div className="font-semibold" style={{ color: 'var(--text-primary)' }}>
            {t.dashboard.customizeWidgets}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {widgets.map((w, idx) => (
              <div
                key={w.id}
                className="redora-surface-elevated rounded-xl px-3 py-2 flex items-center justify-between gap-2"
              >
                <label className="flex items-center gap-2 cursor-pointer flex-1 min-w-0">
                  <input
                    type="checkbox"
                    checked={w.enabled}
                    onChange={() => toggleWidget(w.id)}
                    className="accent-[var(--accent)]"
                  />
                  <span className="truncate" style={{ color: 'var(--text-primary)' }}>
                    {widgetLabels[w.id] ?? w.id}
                  </span>
                </label>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveWidget(w.id, 'up')}
                    className="p-1 rounded hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                    aria-label={`Move ${w.id} up`}
                  >
                    <ArrowUp className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === widgets.length - 1}
                    onClick={() => moveWidget(w.id, 'down')}
                    className="p-1 rounded hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                    aria-label={`Move ${w.id} down`}
                  >
                    <ArrowDown className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Nova Island-Inspired Interactive Live Desktop Stage */}
      <section className="flex flex-col items-center gap-4">
        <div
          className="relative w-full max-w-[920px] rounded-3xl overflow-hidden border shadow-2xl min-h-[300px] sm:min-h-[360px] flex flex-col justify-between"
          style={{ borderColor: 'var(--border-strong)' }}
        >
          <div className="nova-stage-wall absolute inset-0" aria-hidden="true" />

          {/* Simulated Floating REDORA Island */}
          <div className="relative z-10 flex justify-center pt-5 px-3 sm:px-6">
            <div
              className="nova-stage-island text-white overflow-hidden"
              style={{
                width:
                  stageState === 'music'
                    ? 'min(560px, 100%)'
                    : stageState === 'note'
                      ? 'min(520px, 100%)'
                      : stageState === 'dl'
                        ? 'min(440px, 100%)'
                        : stageState === 'prayer'
                          ? 'min(360px, 100%)'
                          : 'min(320px, 100%)',
                borderRadius: stageState === 'music' ? '26px' : '999px',
              }}
            >
              {/* MUSIC EXPANDED STATE */}
              {stageState === 'music' && (
                <div className="flex flex-col gap-3 p-4 animate-redora-enter">
                  {/* Nova Topbar */}
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 border border-white/15 font-medium whitespace-nowrap">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                      {audio.track ? (audio.track.source === 'quran-cdn' ? (isAr ? 'القرآن' : 'Quran') : (isAr ? 'المشغّل' : 'Player')) : 'REDORA Player'}
                    </span>
                    <div className="hidden sm:flex items-center gap-1 p-0.5 rounded-full bg-white/10 border border-white/10">
                      <span className="px-2.5 py-0.5 rounded-full bg-white/15 text-white inline-flex items-center gap-1 font-medium">
                        <Music className="w-3 h-3" />
                        {isAr ? 'الوسائط' : 'Media'}
                      </span>
                      <button type="button" onClick={() => setActiveNav('notifications')} className="p-1.5 text-white/70 hover:text-white cursor-pointer" aria-label={t.nav.notifications}>
                        <Bell className="w-3 h-3" />
                      </button>
                      <button type="button" onClick={() => setActiveNav('downloads')} className="p-1.5 text-white/70 hover:text-white cursor-pointer" aria-label={t.nav.downloads}>
                        <Download className="w-3 h-3" />
                      </button>
                      <button type="button" onClick={() => setActiveNav('prayer')} className="p-1.5 text-white/70 hover:text-white cursor-pointer" aria-label={t.nav.prayer}>
                        <MoonStar className="w-3 h-3" />
                      </button>
                      <button type="button" onClick={() => setActiveNav('productivity')} className="p-1.5 text-white/70 hover:text-white cursor-pointer" aria-label={t.nav.productivity}>
                        <Timer className="w-3 h-3" />
                      </button>
                    </div>
                    <span className="font-mono-num text-[11px] text-white/80 whitespace-nowrap">{localTimeInfo.timeStr}</span>
                  </div>

                  {/* Artwork + Track Meta + Live Equalizer + Controls */}
                  <div className="flex items-center gap-4">
                    <div className="relative w-16 h-16 shrink-0">
                      <div
                        className="absolute -inset-1 rounded-2xl blur-lg opacity-70"
                        style={{ background: 'conic-gradient(from 200deg, #f97316, #ec4899, #8b5cf6, #3b82f6, #f97316)' }}
                        aria-hidden="true"
                      />
                      <img
                        src={audio.track?.artwork || REDORA_ASSETS.mediaFallback}
                        alt="Preview artwork"
                        className="relative w-16 h-16 rounded-2xl object-cover border border-white/20"
                      />
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col gap-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-display text-sm sm:text-base font-bold truncate">
                            {audio.track ? audio.track.title : (isAr ? 'إذاعة القرآن الكريم العامة' : 'Quran Radio — Live')}
                          </div>
                          <div className="text-[11px] text-white/70 truncate">
                            {audio.track ? audio.track.artist : (isAr ? 'اضغط تشغيل للبث المباشر' : 'Tap play for live HTTPS broadcast')}
                          </div>
                        </div>
                        <div className="flex items-end gap-0.5 h-5 pt-1 shrink-0" aria-hidden="true">
                          {[0.9, 0.7, 1.1, 0.8, 0.95].map((dur, i) => (
                            <span
                              key={i}
                              className="w-1 h-full rounded-full bg-pink-400 nova-eq-bar"
                              style={{
                                animationDuration: `${dur}s`,
                                animationPlayState: audio.playing ? 'running' : 'paused',
                              }}
                            />
                          ))}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 text-[10px] font-mono-num text-white/65">
                        <span>{audio.track?.isLive ? (isAr ? 'مباشر' : 'LIVE') : formatDuration(audio.currentTime)}</span>
                        <div className="flex-1 h-1 rounded-full bg-white/15 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-white"
                            style={{
                              width: audio.track?.isLive
                                ? '100%'
                                : audio.duration > 0
                                  ? `${Math.min(100, (audio.currentTime / audio.duration) * 100)}%`
                                  : '32%',
                            }}
                          />
                        </div>
                        <span>{audio.track?.isLive ? '∞' : formatDuration(audio.duration)}</span>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => audioEngine.playTrack(QURAN_RADIOS[2])}
                            className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                            aria-label="Previous"
                          >
                            <SkipBack className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => (audio.track ? audioEngine.togglePlay() : audioEngine.playTrack(QURAN_RADIOS[0]))}
                            className="w-8 h-8 rounded-full bg-white text-slate-900 hover:brightness-95 flex items-center justify-center cursor-pointer"
                            aria-label={audio.playing ? 'Pause' : 'Play'}
                          >
                            {audio.playing ? <Pause className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => audioEngine.playTrack(QURAN_RADIOS[1])}
                            className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                            aria-label="Next"
                          >
                            <SkipForward className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="flex items-center gap-1.5 text-[10px] font-mono-num text-white/75">
                          <Volume2 className="w-3.5 h-3.5" />
                          <div className="w-16 h-1 rounded-full bg-white/20 overflow-hidden">
                            <div className="h-full bg-white rounded-full" style={{ width: `${Math.round((audio.muted ? 0 : audio.volume) * 100)}%` }} />
                          </div>
                          <span>{Math.round((audio.muted ? 0 : audio.volume) * 100)}%</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* MESSAGES TOAST STATE */}
              {stageState === 'note' && (
                <div className="px-4 py-2.5 flex items-center justify-between gap-3 animate-redora-enter" style={{ background: 'radial-gradient(130% 220% at 0% 50%, rgba(42,171,238,0.36), transparent 64%)' }}>
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-7 h-7 rounded-lg bg-sky-500 flex items-center justify-center shrink-0">
                      <Bell className="w-3.5 h-3.5 text-white" />
                    </span>
                    <span className="text-xs truncate">
                      <strong className="font-semibold text-white">{latestNotif?.app ?? 'REDORA'}:</strong>{' '}
                      <span className="text-white/85">
                        {latestNotif?.title ?? (isAr ? 'لا توجد رسائل غير مقروءة الآن' : 'You are all caught up')}
                      </span>
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveNav('notifications')}
                    className="px-3 py-1 rounded-full bg-sky-500 hover:bg-sky-400 text-white text-[11px] font-semibold shrink-0 cursor-pointer"
                  >
                    {t.actions.open}
                  </button>
                </div>
              )}

              {/* PRAYER RESTING STATE */}
              {stageState === 'prayer' && (
                <div className="px-5 py-2.5 flex items-center justify-between gap-4 animate-redora-enter text-xs">
                  <span className="inline-flex items-center gap-2">
                    <MoonStar className="w-4 h-4 text-[#ffd479]" />
                    <strong className="font-semibold">{isAr ? nextPrayerInfo.next.nameAr : nextPrayerInfo.next.nameEn}</strong>
                    <span className="font-mono-num text-white/70">{nextPrayerInfo.next.timeStr}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="text-white/65">{isAr ? 'متبقي' : 'in'}</span>
                    <strong className="font-mono-num text-[#ffd479]">{formatCountdown(nextPrayerInfo.remainingSeconds)}</strong>
                  </span>
                </div>
              )}

              {/* DOWNLOAD PROGRESS RING STATE */}
              {stageState === 'dl' && (
                <div className="px-4 py-2.5 flex items-center justify-between gap-3 animate-redora-enter text-xs">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <svg viewBox="0 0 36 36" className="w-6 h-6 -rotate-90 shrink-0" aria-hidden="true">
                      <circle cx="18" cy="18" r="15" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="4" />
                      <circle
                        cx="18"
                        cy="18"
                        r="15"
                        fill="none"
                        stroke="#30d158"
                        strokeWidth="4"
                        strokeDasharray="94.2"
                        strokeDashoffset={activeDownload ? dlDashOffset : 36}
                        strokeLinecap="round"
                      />
                    </svg>
                    <span className="truncate text-white/90">
                      {activeDownload ? activeDownload.filename : (isAr ? 'مدير التحميلات جاهز' : 'Download Monitor Ready')}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 font-mono-num text-[11px]">
                    {activeDownload && activeDownload.speedBps > 0 && (
                      <span className="text-white/65">{formatBytes(activeDownload.speedBps)}/s</span>
                    )}
                    <strong className="text-[#30d158]">{activeDownload ? `${dlPct}%` : '0%'}</strong>
                  </div>
                </div>
              )}

              {/* RESTING CLOCK / DATE / WEATHER STATE */}
              {stageState === 'clock' && (
                <div className="px-5 py-2.5 flex items-center justify-between gap-4 animate-redora-enter text-xs">
                  <span className="inline-flex items-center gap-2">
                    <strong className="font-mono-num font-bold text-white">{localTimeInfo.timeStr}</strong>
                    <span className="text-white/65">{shortDate}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[#ffd479] font-semibold">
                    <CloudSun className="w-4 h-4" />
                    <span className="font-mono-num">{weather ? `${weather.tempC}°` : '—°'}</span>
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Frosted Bottom Taskbar */}
          <div className="relative z-10 h-11 nova-stage-taskbar flex items-center justify-center gap-3 px-4" aria-hidden="true">
            <span className="w-6 h-6 rounded-md bg-gradient-to-br from-sky-400 to-blue-600" />
            <span className="w-6 h-6 rounded-md bg-white/20" />
            <span className="w-6 h-6 rounded-md bg-white/20" />
            <span className="w-6 h-6 rounded-md bg-white/20" />
            <span className="w-6 h-6 rounded-md bg-white/20" />
          </div>
        </div>

        {/* 5 Interactive Island State Tabs */}
        <div className="flex flex-wrap justify-center gap-2" role="tablist" aria-label={isAr ? 'حالات الجزيرة' : 'Island states'}>
          {STAGE_TABS.map((tab) => {
            const active = stageState === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleStageSelect(tab.id)}
                className="px-4 py-2 rounded-full text-xs font-semibold border cursor-pointer transition-colors"
                style={{
                  backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-surface)',
                  borderColor: active ? 'var(--accent)' : 'var(--border-subtle)',
                  color: active ? 'var(--accent)' : 'var(--text-secondary)',
                }}
              >
                {isAr ? tab.labelAr : tab.labelEn}
              </button>
            );
          })}
        </div>
      </section>

      {/* Supported Ecosystem Marquee Strip */}
      <section className="overflow-hidden py-2 nova-marquee-mask" aria-label={isAr ? 'يعمل مع' : 'Works with'}>
        <div className="nova-marquee-track text-sm font-semibold" style={{ color: 'var(--text-muted)' }}>
          {[...ECOSYSTEM_APPS, ...ECOSYSTEM_APPS].map((name, i) => (
            <span key={`${name}-${i}`} aria-hidden={i >= ECOSYSTEM_APPS.length} className="whitespace-nowrap">
              {name}
            </span>
          ))}
        </div>
      </section>

      {/* Live Customizable Widgets Grid */}
      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            {isAr ? 'كل شيء بنظرة واحدة' : 'Everything at a glance'}
          </h2>
          <span className="text-xs font-mono-num" style={{ color: 'var(--text-muted)' }}>
            {unreadCount} {isAr ? 'إشعار غير مقروء' : 'unread'} · {downloads.filter((d) => d.status === 'active').length} {isAr ? 'تحميل نشط' : 'active downloads'}
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {widgets.filter((w) => w.enabled).map((w) => renderWidget(w.id))}
        </div>
      </section>

      {/* Interactive 13-Theme Live Preview Stage (Nova-inspired) */}
      <section className="redora-panel rounded-3xl p-6 flex flex-col items-center gap-5">
        <div className="text-center flex flex-col gap-1">
          <span className="text-[11px] font-semibold uppercase tracking-widest" style={{ color: 'var(--accent)' }}>
            {THEME_LIST.length + 1} {isAr ? 'ثيم' : 'Themes'}
          </span>
          <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            {isAr ? 'اجعل الجزيرة بأسلوبك' : 'Make it yours.'}
          </h2>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            {isAr ? 'اضغط على أي لون لمعاينة الثيم مباشرة على الجزيرة.' : 'Pick any swatch to preview the theme live across REDORA.'}
          </p>
        </div>

        {/* Live Resting Island Preview */}
        <div
          className="px-6 py-3 rounded-full border flex items-center justify-between gap-6 w-full max-w-[360px] transition-colors duration-300"
          style={{
            backgroundColor: activeTheme.bgIsland,
            borderColor: activeTheme.borderStrong,
            color: activeTheme.textPrimary,
            boxShadow: `0 18px 42px -14px ${activeTheme.accent}44`,
          }}
        >
          <span className="font-mono-num text-sm font-bold">{localTimeInfo.timeStr}</span>
          <span className="text-xs" style={{ color: activeTheme.textSecondary }}>{shortDate}</span>
          <span className="inline-flex items-center gap-1 text-xs font-semibold" style={{ color: activeTheme.accent }}>
            <CloudSun className="w-4 h-4" />
            <span className="font-mono-num">{weather ? `${weather.tempC}°` : '—°'}</span>
          </span>
        </div>

        <div className="flex flex-wrap justify-center gap-2 max-w-[780px]" role="radiogroup" aria-label={t.nav.themes}>
          {THEME_LIST.map((th) => {
            const active = themeId === th.id;
            return (
              <button
                key={th.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setThemeId(th.id)}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-medium cursor-pointer transition-transform active:scale-95"
                style={{
                  borderColor: active ? th.accent : 'var(--border-subtle)',
                  backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-elevated)',
                  color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                }}
              >
                <span
                  className="w-3 h-3 rounded-full border border-white/25 shrink-0"
                  style={{ background: `linear-gradient(135deg, ${th.bgSurface}, ${th.accent})` }}
                />
                <span>{isAr ? th.nameAr : th.nameEn}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setActiveNav('themes')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-medium cursor-pointer"
            style={{ borderColor: 'var(--border-strong)', color: 'var(--accent)' }}
          >
            <Palette className="w-3.5 h-3.5" />
            {isAr ? 'مخصّص ←' : 'Customize →'}
          </button>
        </div>
      </section>

      {/* Private By Design Strip */}
      <section className="redora-panel rounded-2xl p-5 flex items-start gap-3.5">
        <span
          className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border"
          style={{ backgroundColor: 'var(--accent-soft)', borderColor: 'var(--border-strong)', color: 'var(--accent)' }}
        >
          <Lock className="w-4 h-4" />
        </span>
        <div>
          <h3 className="font-display text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
            {isAr ? 'الخصوصية أولًا' : 'Private by design'}
          </h3>
          <p className="text-xs mt-0.5 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            {isAr
              ? 'بدون حسابات، بدون إعلانات، وبدون تتبّع. كل إعداداتك وملاحظاتك ومفضلتك محفوظة محليًا على جهازك فقط.'
              : 'No account, no ads, no tracking. Your settings, notes, favorites, and preferences stay strictly on your device.'}
          </p>
        </div>
      </section>
    </div>
  );
}
