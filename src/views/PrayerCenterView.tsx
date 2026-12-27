import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  Bell,
  CheckCircle2,
  Clock,
  LocateFixed,
  Play,
  Radio,
  RotateCcw,
  Square,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import { useRedoraStore } from '../store/useRedoraStore';
import {
  CITY_PRESETS,
  formatCountdown,
  getNextPrayer,
  METHOD_PARAMS,
} from '../services/prayerTimes';
import {
  formatLocationFull,
  formatLocationShort,
  getLocationTimeAndDate,
} from '../services/locationService';
import { ADHKAR_LIST, AzkarCategory, QURAN_RADIOS } from '../data/islamicData';
import { audioEngine, AudioEngineState } from '../services/audioEngine';
import {
  DEFAULT_ADHAN_URL,
  deleteCustomAdhanFile,
  loadCustomAdhanBlob,
  saveCustomAdhanFile,
} from '../services/adhanStorage';
import { AsrSchool, PrayerMethod, PrayerNameKey } from '../types/redora';
import { QuranExperience } from '../components/quran/QuranExperience';
import { EgyptLocationSelector } from '../components/location/EgyptLocationSelector';
import { QiblaCompassCard } from '../components/location/QiblaCompassCard';

const REMINDER_OPTIONS = [30, 15, 10, 5] as const;

type PrayerLogStatus = 'on-time' | 'qada' | 'missed';
type PrayerLog = Record<string, Partial<Record<PrayerNameKey, PrayerLogStatus>>>;
const PRAYER_LOG_KEY = 'redora-prayer-log-v1';
function localDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const PRAYER_ROWS: { key: PrayerNameKey; labelEn: string; labelAr: string }[] = [
  { key: 'fajr', labelEn: 'Fajr', labelAr: 'الفجر' },
  { key: 'dhuhr', labelEn: 'Dhuhr', labelAr: 'الظهر' },
  { key: 'asr', labelEn: 'Asr', labelAr: 'العصر' },
  { key: 'maghrib', labelEn: 'Maghrib', labelAr: 'المغرب' },
  { key: 'isha', labelEn: 'Isha', labelAr: 'العشاء' },
];

const AZKAR_TABS: { id: AzkarCategory; labelEn: string; labelAr: string }[] = [
  { id: 'morning', labelEn: 'Morning', labelAr: 'الصباح' },
  { id: 'evening', labelEn: 'Evening', labelAr: 'المساء' },
  { id: 'after-prayer', labelEn: 'After Prayer', labelAr: 'بعد الصلاة' },
  { id: 'before-sleep', labelEn: 'Before Sleep', labelAr: 'قبل النوم' },
  { id: 'waking-up', labelEn: 'Waking Up', labelAr: 'الاستيقاظ' },
];

function formatBytes(bytes: number | null | undefined): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function PrayerCenterView() {
  const {
    language,
    prayer,
    location,
    azkarProgress,
    updatePrayer,
    updatePrayerPref,
    toggleReminderMinute,
    setCustomLocation,
    incrementAzkar,
    resetAzkarItem,
    resetAzkarPeriod,
  } = useRedoraStore();
  const isAr = language === 'ar';
  const [now, setNow] = useState(() => new Date());
  const [tab, setTab] = useState<'times' | 'quran' | 'adhkar' | 'tracker'>('times');
  const [prayerLog, setPrayerLog] = useState<PrayerLog>(() => {
    try { return typeof window === 'undefined' ? {} : JSON.parse(window.localStorage.getItem(PRAYER_LOG_KEY) || '{}') as PrayerLog; }
    catch { return {}; }
  });
  const [selectedLogDate, setSelectedLogDate] = useState(() => localDateKey(new Date()));
  useEffect(() => {
    try { if (typeof window !== 'undefined') window.localStorage.setItem(PRAYER_LOG_KEY, JSON.stringify(prayerLog)); } catch { /* storage may be unavailable */ }
  }, [prayerLog]);
  const setPrayerLogStatus = (key: PrayerNameKey, status: PrayerLogStatus) => {
    setPrayerLog((prev) => {
      const day = { ...(prev[selectedLogDate] || {}) };
      if (day[key] === status) delete day[key]; else day[key] = status;
      const next = { ...prev };
      if (Object.keys(day).length) next[selectedLogDate] = day; else delete next[selectedLogDate];
      return next;
    });
  };
  const [audio, setAudio] = useState<AudioEngineState>(() => audioEngine.getState());
  const [adhkarPeriod, setAdhkarPeriod] = useState<AzkarCategory>('morning');
  const [geoStatus, setGeoStatus] = useState<string | null>(null);
  const [adhanStatus, setAdhanStatus] = useState<string | null>(null);
  const adhanInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => audioEngine.subscribe(setAudio), []);

  const handleLocate = () => {
    if (!navigator.geolocation) {
      setGeoStatus(isAr ? 'المتصفح لا يدعم تحديد الموقع.' : 'Geolocation is not supported in this browser.');
      return;
    }
    setGeoStatus(isAr ? 'جاري طلب إذن الموقع…' : 'Requesting location…');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const tz = -Math.round(new Date().getTimezoneOffset() / 60);
        setCustomLocation({
          labelEn: 'Current Location',
          labelAr: 'الموقع الحالي',
          latitude: Number(pos.coords.latitude.toFixed(4)),
          longitude: Number(pos.coords.longitude.toFixed(4)),
          timezoneOffset: tz,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
          mode: 'custom',
        });
        setGeoStatus(isAr ? 'تم تحديث الإحداثيات.' : 'Coordinates updated.');
      },
      () => {
        setGeoStatus(
          isAr
            ? 'تم رفض إذن الموقع. اختر محافظة ومدينة يدويًا.'
            : 'Location permission denied. Choose a city manually.',
        );
      },
    );
  };

  const handleAdhanUpload = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('audio/') && !/\.(mp3|wav|m4a|ogg|aac|flac|webm)$/i.test(file.name)) {
      setAdhanStatus(isAr ? 'يرجى اختيار ملف صوتي صالح.' : 'Please choose a valid audio file.');
      return;
    }
    try {
      const meta = await saveCustomAdhanFile(file);
      updatePrayer({
        adhanCustomFileName: meta.name,
        adhanCustomFileSize: meta.size,
      });
      setAdhanStatus(isAr ? 'تم حفظ ملف الأذان محليًا على جهازك.' : 'Adhan audio saved locally on your device.');
    } catch {
      setAdhanStatus(isAr ? 'تعذّر حفظ الملف في المتصفح.' : 'Could not save the file in browser storage.');
    }
  };

  const handleAdhanRemove = async () => {
    try {
      if (audio.isAdhanPlaying) audioEngine.stopAdhan();
      await deleteCustomAdhanFile();
      updatePrayer({
        adhanCustomFileName: null,
        adhanCustomFileSize: null,
      });
      setAdhanStatus(isAr ? 'تم حذف ملف الأذان المحفوظ.' : 'Saved Adhan file removed.');
    } catch {
      setAdhanStatus(isAr ? 'تعذّر حذف الملف.' : 'Could not delete saved file.');
    }
  };

  const handleAdhanPreview = async () => {
    if (audio.isAdhanPlaying) {
      audioEngine.stopAdhan();
      return;
    }
    const blob = await loadCustomAdhanBlob();
    setAdhanStatus(null);
    if (blob) {
      const url = URL.createObjectURL(blob);
      await audioEngine.playAdhan(url, prayer.adhanVolume, {
        title: prayer.adhanCustomFileName || (isAr ? 'الأذان' : 'Adhan'),
        artist: isAr ? 'معاينة الأذان المحلي' : 'Local Adhan Preview',
        isObjectUrl: true,
      });
    } else {
      await audioEngine.playAdhan(DEFAULT_ADHAN_URL, prayer.adhanVolume, {
        title: isAr ? 'الأذان الافتراضي' : 'Default Adhan',
        artist: isAr ? 'معاينة الأذان التلقائي' : 'Built-in Adhan Preview',
      });
    }
  };

  const nextPrayerInfo = getNextPrayer(now, prayer);
  const localTimeInfo = getLocationTimeAndDate(now, location.timezone, language, prayer.timezoneOffset);
  const locationFullLabel = formatLocationFull(location, language, prayer.city);
  const locationShortLabel = formatLocationShort(location, language, prayer.city);

  const filteredAdhkar = useMemo(
    () => ADHKAR_LIST.filter((a) => a.period === adhkarPeriod),
    [adhkarPeriod],
  );
  const categoryStats = useMemo(() => {
    const total = filteredAdhkar.length;
    const completed = filteredAdhkar.filter((d) => (azkarProgress[d.id] ?? 0) >= d.count).length;
    const firstIncomplete = filteredAdhkar.find((d) => (azkarProgress[d.id] ?? 0) < d.count);
    return {
      total,
      completed,
      pct: total > 0 ? Math.round((completed / total) * 100) : 0,
      firstIncompleteId: firstIncomplete?.id ?? null,
    };
  }, [filteredAdhkar, azkarProgress]);

  const jumpToNextIncomplete = () => {
    if (!categoryStats.firstIncompleteId) return;
    const el = document.getElementById(`dhikr-card-${categoryStats.firstIncompleteId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  // Show 2 verified HTTPS+CORS quick radio presets (Mix + Al-Husary)
  const quickRadios = useMemo(
    () => QURAN_RADIOS.filter((r) => r.verifiedHttpsCors).slice(0, 2),
    [],
  );

  const reminderList = Array.isArray(prayer.reminderMinutes) ? prayer.reminderMinutes : [15];

  return (
    <div className="flex flex-col gap-6 animate-redora-enter">
      {/* Calm Editorial Prayer Header (high-contrast plain surface) */}
      <div
        className="rounded-2xl border p-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            {localTimeInfo.hijriDateStr} · {locationFullLabel}
          </p>
          <p className="text-xs font-mono-num mt-1 flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
            <Clock className="w-3.5 h-3.5" style={{ color: 'var(--accent-secondary)' }} />
            <span>{localTimeInfo.timeStr}</span>
            <span>·</span>
            <span>{localTimeInfo.offsetLabel}</span>
            <span>·</span>
            <span>{prayer.asrSchool === 'hanafi' ? (isAr ? 'العصر: حنفي' : 'Asr: Hanafi') : (isAr ? 'العصر: جمهور' : 'Asr: Standard')}</span>
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold mt-2 tracking-tight" style={{ color: 'var(--text-primary)' }}>
            {isAr ? nextPrayerInfo.next.nameAr : nextPrayerInfo.next.nameEn}
            <span className="ms-3 font-mono-num text-base font-medium" style={{ color: 'var(--text-secondary)' }}>
              {nextPrayerInfo.next.timeStr}
            </span>
          </h1>
        </div>
        <div className="text-start sm:text-end">
          <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
            {isAr ? 'الوقت المتبقي على الأذان' : 'Time Remaining'}
          </div>
          <div className="font-mono-num text-4xl font-bold tracking-tight mt-0.5" style={{ color: 'var(--accent)' }}>
            {formatCountdown(nextPrayerInfo.remainingSeconds)}
          </div>
        </div>
      </div>

      {/* Sub Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-xl redora-panel">
          {(
            [
              ['times', isAr ? 'مواقيت الصلاة' : 'Prayer Times'],
              ['quran', isAr ? 'القرآن والقراء' : 'Quran Library'],
              ['adhkar', isAr ? 'الأذكار' : 'Daily Adhkar'],
              ['tracker', isAr ? 'متابعة صلواتي' : 'Prayer Tracker'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className="px-4 py-2 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer transition-colors"
              style={{
                backgroundColor: tab === id ? 'var(--accent)' : 'transparent',
                color: tab === id ? '#fff' : 'var(--text-secondary)',
              }}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {quickRadios.map((st) => {
            const active = audio.track?.id === st.id && audio.playing;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => (active ? audioEngine.pause() : audioEngine.playTrack(st))}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs border cursor-pointer"
                style={{
                  borderColor: active ? 'var(--accent)' : 'var(--border-strong)',
                  color: active ? 'var(--accent)' : 'var(--text-primary)',
                }}
              >
                <Radio className="w-3.5 h-3.5" />
                {isAr ? st.titleAr : st.title}
              </button>
            );
          })}
        </div>
      </div>

      {/* PRAYER TRACKER TAB */}
      {tab === 'tracker' && (() => {
        const selected = prayerLog[selectedLogDate] || {};
        const todayKey = localDateKey(new Date());
        const countFor = (predicate: (key: string) => boolean) => Object.entries(prayerLog)
          .filter(([date]) => predicate(date))
          .reduce((sum, [, entries]) => sum + Object.values(entries).filter((v) => v === 'on-time' || v === 'qada').length, 0);
        const todayCount = Object.values(prayerLog[todayKey] || {}).filter((v) => v === 'on-time' || v === 'qada').length;
        const weekStart = new Date(); weekStart.setHours(0, 0, 0, 0); weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));
        const weekKey = localDateKey(weekStart);
        const monthPrefix = todayKey.slice(0, 7);
        const weekCount = countFor((date) => date >= weekKey && date <= todayKey);
        const monthCount = countFor((date) => date.startsWith(monthPrefix));
        return (
          <div className="flex flex-col gap-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { label: isAr ? 'صلوات اليوم' : 'Today', value: `${todayCount}/5` },
                { label: isAr ? 'هذا الأسبوع' : 'This week', value: `${weekCount}` },
                { label: isAr ? 'هذا الشهر' : 'This month', value: `${monthCount}` },
              ].map((item) => (
                <div key={item.label} className="redora-panel rounded-2xl p-4">
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{item.label}</p>
                  <p className="text-2xl font-bold mt-1 font-mono-num" style={{ color: 'var(--accent)' }}>{item.value}</p>
                </div>
              ))}
            </div>
            <div className="redora-panel rounded-2xl p-5 flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-base font-semibold" style={{ color: 'var(--text-primary)' }}>{isAr ? 'سجل الصلوات' : 'Prayer log'}</h3>
                  <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>{isAr ? 'سجّل حالة كل صلاة، وتقدر ترجع لأي يوم.' : 'Record each prayer and review any previous day.'}</p>
                </div>
                <input type="date" value={selectedLogDate} max={todayKey} onChange={(e) => setSelectedLogDate(e.target.value)} className="rounded-lg border px-3 py-2 text-sm bg-transparent" style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }} />
              </div>
              <div className="flex flex-col gap-3">
                {PRAYER_ROWS.map((row) => {
                  const status = selected[row.key];
                  return (
                    <div key={row.key} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border p-3" style={{ borderColor: 'var(--border-subtle)' }}>
                      <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>{isAr ? row.labelAr : row.labelEn}</span>
                      <div className="flex flex-wrap gap-2">
                        {([
                          ['on-time', isAr ? 'في الوقت' : 'On time'],
                          ['qada', isAr ? 'قضاء' : 'Qada'],
                          ['missed', isAr ? 'لم أصلِّ' : 'Not prayed'],
                        ] as [PrayerLogStatus, string][]).map(([value, label]) => (
                          <button key={value} type="button" onClick={() => setPrayerLogStatus(row.key, value)} className="rounded-lg border px-3 py-2 text-xs font-medium transition-colors" style={{ borderColor: status === value ? 'var(--accent)' : 'var(--border-subtle)', background: status === value ? 'var(--accent-soft)' : 'transparent', color: status === value ? 'var(--accent)' : 'var(--text-secondary)' }}>{label}</button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
              <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{isAr ? 'البيانات محفوظة محليًا على جهازك. التسجيل اختياري وتقدر تعدّله في أي وقت.' : 'Your log is saved locally on this device. Entries are optional and editable anytime.'}</p>
            </div>
          </div>
        );
      })()}

      {/* TIMES TAB */}
      {tab === 'times' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
          <div className="lg:col-span-2 flex flex-col gap-5">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {nextPrayerInfo.schedule.map((item) => {
                const isNext = item.key === nextPrayerInfo.next.key;
                return (
                  <div
                    key={item.key}
                    className="redora-panel rounded-2xl p-5 flex flex-col justify-between gap-2"
                    style={{
                      borderColor: isNext ? 'var(--accent)' : 'var(--border-subtle)',
                      backgroundColor: isNext ? 'var(--accent-soft)' : undefined,
                    }}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span style={{ color: isNext ? 'var(--accent)' : 'var(--text-secondary)' }}>
                        {isAr ? item.nameAr : item.nameEn}
                      </span>
                      {isNext && (
                        <span className="text-[11px] font-semibold" style={{ color: 'var(--accent)' }}>
                          {isAr ? 'القادمة' : 'Next'}
                        </span>
                      )}
                    </div>
                    <div className="font-mono-num text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
                      {item.timeStr}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Per-prayer alert matrix */}
            <div className="redora-panel rounded-2xl p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {isAr ? 'تنبيهات كل صلاة على حدة' : 'Per-Prayer Alerts'}
                </h3>
                <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  {isAr ? 'تفعيل · صوت تنبيه · أذان' : 'Enable · Chime · Adhan'}
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b" style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}>
                      <th className="py-2 text-start font-medium">{isAr ? 'الصلاة' : 'Prayer'}</th>
                      <th className="py-2 text-center font-medium">{isAr ? 'التنبيه' : 'Notify'}</th>
                      <th className="py-2 text-center font-medium">{isAr ? 'نغمة' : 'Chime'}</th>
                      <th className="py-2 text-center font-medium">{isAr ? 'أذان' : 'Adhan'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {PRAYER_ROWS.map((row) => {
                      const pref = prayer.perPrayerPrefs?.[row.key] ?? {
                        enabled: true,
                        soundEnabled: true,
                        adhanEnabled: false,
                      };
                      return (
                        <tr key={row.key} className="border-b last:border-b-0" style={{ borderColor: 'var(--border-subtle)' }}>
                          <td className="py-2.5 font-medium" style={{ color: 'var(--text-primary)' }}>
                            {isAr ? row.labelAr : row.labelEn}
                          </td>
                          <td className="py-2.5 text-center">
                            <input
                              type="checkbox"
                              checked={pref.enabled}
                              aria-label={`${row.labelEn} notify`}
                              onChange={(e) => updatePrayerPref(row.key, { enabled: e.target.checked })}
                              className="w-4 h-4 accent-[var(--accent)] cursor-pointer"
                            />
                          </td>
                          <td className="py-2.5 text-center">
                            <input
                              type="checkbox"
                              checked={pref.soundEnabled}
                              disabled={!pref.enabled}
                              aria-label={`${row.labelEn} chime`}
                              onChange={(e) => updatePrayerPref(row.key, { soundEnabled: e.target.checked })}
                              className="w-4 h-4 accent-[var(--accent)] cursor-pointer disabled:opacity-40"
                            />
                          </td>
                          <td className="py-2.5 text-center">
                            <input
                              type="checkbox"
                              checked={pref.adhanEnabled}
                              disabled={!pref.enabled}
                              aria-label={`${row.labelEn} adhan`}
                              onChange={(e) => updatePrayerPref(row.key, { adhanEnabled: e.target.checked })}
                              className="w-4 h-4 accent-[var(--accent)] cursor-pointer disabled:opacity-40"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Qibla Compass calculated from exact selected city coordinates */}
            <QiblaCompassCard location={location} language={language} />

            {/* Full Egypt Governorate & City Selector */}
            <div className="redora-panel rounded-2xl p-5 flex flex-col gap-3">
              <h3 className="font-display text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                {isAr ? 'موقعك في مصر (٢٧ محافظة)' : 'Egypt Location & City Personalization'}
              </h3>
              <EgyptLocationSelector />
            </div>
          </div>

          {/* Right Settings Column */}
          <div className="flex flex-col gap-4">
            <div className="redora-panel rounded-2xl p-5 flex flex-col gap-3.5 text-xs">
              <h3 className="font-display text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                {isAr ? 'إعدادات الحساب والتنبيه' : 'Calculation & Reminders'}
              </h3>

              <div className="rounded-xl p-3 border text-[11px]" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}>
                <div style={{ color: 'var(--text-muted)' }}>
                  {isAr ? 'الإحداثيات المستخدمة للمواقيت' : 'Active prayer coordinates'}
                </div>
                <div className="font-medium mt-0.5" style={{ color: 'var(--text-primary)' }}>
                  {locationShortLabel}
                </div>
                <div className="font-mono-num text-[10px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                  {prayer.latitude.toFixed(4)}°N, {prayer.longitude.toFixed(4)}°E · UTC{prayer.timezoneOffset >= 0 ? `+${prayer.timezoneOffset}` : prayer.timezoneOffset}
                </div>
              </div>

              <label className="flex flex-col gap-1">
                <span style={{ color: 'var(--text-muted)' }}>
                  {isAr ? 'طريقة الحساب' : 'Calculation Method'}
                </span>
                <select
                  value={prayer.method}
                  onChange={(e) => updatePrayer({ method: e.target.value as PrayerMethod })}
                  className="rounded-lg px-2.5 py-2 border outline-none"
                  style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
                >
                  {(Object.keys(METHOD_PARAMS) as PrayerMethod[]).map((m) => (
                    <option key={m} value={m}>
                      {isAr ? METHOD_PARAMS[m].labelAr : METHOD_PARAMS[m].label}
                    </option>
                  ))}
                </select>
              </label>

              {/* Asr School (Standard / Shafi'i vs Hanafi) */}
              <div className="flex flex-col gap-1.5">
                <span style={{ color: 'var(--text-muted)' }}>
                  {isAr ? 'مذهب حساب العصر' : 'Asr Calculation School'}
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      ['standard', isAr ? 'الجمهور (شافعي)' : 'Standard / Shafi\'i'],
                      ['hanafi', isAr ? 'الحنفي' : 'Hanafi'],
                    ] as [AsrSchool, string][]
                  ).map(([id, label]) => {
                    const active = (prayer.asrSchool ?? 'standard') === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => updatePrayer({ asrSchool: id })}
                        className="px-2.5 py-2 rounded-lg border text-xs font-medium cursor-pointer transition-colors"
                        style={{
                          borderColor: active ? 'var(--accent)' : 'var(--border-subtle)',
                          backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-elevated)',
                          color: active ? 'var(--accent)' : 'var(--text-secondary)',
                        }}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="flex items-center justify-between gap-2 pt-2 border-t cursor-pointer" style={{ borderColor: 'var(--border-subtle)' }}>
                <span className="flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
                  <Bell className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                  {isAr ? 'تفعيل تنبيهات الصلاة' : 'Prayer notifications'}
                </span>
                <input
                  type="checkbox"
                  checked={prayer.notificationsEnabled}
                  onChange={(e) => updatePrayer({ notificationsEnabled: e.target.checked })}
                  className="w-4 h-4 accent-[var(--accent)]"
                />
              </label>

              {/* Multi-reminder chips */}
              <div className="flex flex-col gap-1.5">
                <span style={{ color: 'var(--text-muted)' }}>
                  {isAr ? 'التذكير قبل الأذان (دقائق)' : 'Pre-prayer reminders (minutes before)'}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {REMINDER_OPTIONS.map((mins) => {
                    const active = reminderList.includes(mins);
                    return (
                      <button
                        key={mins}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleReminderMinute(mins)}
                        className="px-3 py-1.5 rounded-lg border font-mono-num text-xs font-medium cursor-pointer transition-colors"
                        style={{
                          borderColor: active ? 'var(--accent)' : 'var(--border-subtle)',
                          backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-elevated)',
                          color: active ? 'var(--accent)' : 'var(--text-secondary)',
                        }}
                      >
                        {mins}m
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="flex items-center justify-between gap-2 cursor-pointer">
                <span style={{ color: 'var(--text-secondary)' }}>
                  {isAr ? 'إيقاف الوسائط تلقائيًا وقت الصلاة' : 'Auto-pause media at prayer time'}
                </span>
                <input
                  type="checkbox"
                  checked={prayer.autoPauseMedia}
                  onChange={(e) => updatePrayer({ autoPauseMedia: e.target.checked })}
                  className="w-4 h-4 accent-[var(--accent)]"
                />
              </label>

              {/* Collapsible International Cities & Manual Coordinates Fallback */}
              <details className="pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                <summary className="cursor-pointer font-medium select-none py-1" style={{ color: 'var(--text-secondary)' }}>
                  {isAr ? 'مدن عالمية / إحداثيات مخصصة' : 'International / Custom Coordinates'}
                </summary>
                <div className="flex flex-col gap-2.5 pt-2">
                  <label className="flex flex-col gap-1">
                    <span style={{ color: 'var(--text-muted)' }}>
                      {isAr ? 'مدينة عالمية' : 'International Preset'}
                    </span>
                    <select
                      value={CITY_PRESETS.some((c) => c.name === prayer.city) ? prayer.city : ''}
                      onChange={(e) => {
                        const found = CITY_PRESETS.find((c) => c.name === e.target.value);
                        if (found) {
                          setCustomLocation({
                            labelEn: found.name,
                            labelAr: found.nameAr,
                            latitude: found.latitude,
                            longitude: found.longitude,
                            timezoneOffset: found.timezoneOffset,
                            timezone: found.country === 'Egypt' ? 'Africa/Cairo' : 'UTC',
                            mode: found.country === 'Egypt' ? 'custom' : 'international',
                            method: found.defaultMethod,
                          });
                        }
                      }}
                      className="rounded-lg px-2.5 py-2 border outline-none"
                      style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
                    >
                      <option value="">{isAr ? 'مخصص / مصر' : 'Custom / Egypt'}</option>
                      {CITY_PRESETS.map((c) => (
                        <option key={c.name} value={c.name}>
                          {isAr ? `${c.nameAr} (${c.country})` : `${c.name} (${c.country})`}
                        </option>
                      ))}
                    </select>
                  </label>

                  <div className="grid grid-cols-3 gap-2">
                    <label className="flex flex-col gap-1">
                      <span style={{ color: 'var(--text-muted)' }}>Lat</span>
                      <input
                        type="number"
                        step="0.01"
                        value={prayer.latitude}
                        onChange={(e) =>
                          setCustomLocation({
                            labelEn: 'Custom',
                            labelAr: 'مخصص',
                            latitude: Number(e.target.value),
                            longitude: prayer.longitude,
                            timezoneOffset: prayer.timezoneOffset,
                            mode: 'custom',
                          })
                        }
                        className="rounded-lg px-2 py-1.5 border font-mono-num outline-none"
                        style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span style={{ color: 'var(--text-muted)' }}>Lon</span>
                      <input
                        type="number"
                        step="0.01"
                        value={prayer.longitude}
                        onChange={(e) =>
                          setCustomLocation({
                            labelEn: 'Custom',
                            labelAr: 'مخصص',
                            latitude: prayer.latitude,
                            longitude: Number(e.target.value),
                            timezoneOffset: prayer.timezoneOffset,
                            mode: 'custom',
                          })
                        }
                        className="rounded-lg px-2 py-1.5 border font-mono-num outline-none"
                        style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span style={{ color: 'var(--text-muted)' }}>UTC</span>
                      <input
                        type="number"
                        step="0.5"
                        value={prayer.timezoneOffset}
                        onChange={(e) => updatePrayer({ timezoneOffset: Number(e.target.value) })}
                        className="rounded-lg px-2 py-1.5 border font-mono-num outline-none"
                        style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
                      />
                    </label>
                  </div>

                  <button
                    type="button"
                    onClick={handleLocate}
                    className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border cursor-pointer"
                    style={{ borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
                  >
                    <LocateFixed className="w-3.5 h-3.5" />
                    {isAr ? 'إحداثيات المتصفح المباشرة' : 'Raw Browser Coordinates'}
                  </button>
                  {geoStatus && <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{geoStatus}</p>}
                </div>
              </details>
            </div>

            {/* Adhan Audio Card (User's own local audio file stored in IndexedDB) */}
            <div className="redora-panel rounded-2xl p-5 flex flex-col gap-3.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {isAr ? 'صوت الأذان (ملف محلي)' : 'Adhan Audio (Local File)'}
                </h3>
                <Volume2 className="w-4 h-4" style={{ color: 'var(--accent-secondary)' }} />
              </div>

              <input
                ref={adhanInputRef}
                type="file"
                accept="audio/*"
                className="hidden"
                onChange={(e) => {
                  void handleAdhanUpload(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />

              {prayer.adhanCustomFileName ? (
                <div
                  className="rounded-xl p-3 border flex items-center justify-between gap-2"
                  style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
                >
                  <div className="min-w-0">
                    <div className="font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                      {prayer.adhanCustomFileName}
                    </div>
                    <div className="text-[11px] font-mono-num" style={{ color: 'var(--text-muted)' }}>
                      {formatBytes(prayer.adhanCustomFileSize)} · {isAr ? 'محفوظ على جهازك' : 'Stored locally'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleAdhanRemove()}
                    className="p-2 rounded-lg border cursor-pointer shrink-0"
                    style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
                    aria-label={isAr ? 'حذف ملف الأذان' : 'Remove Adhan file'}
                    title={isAr ? 'حذف' : 'Remove'}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  {isAr
                    ? 'يعمل الأذان الافتراضي تلقائيًا عند دخول وقت الصلاة، أو يمكنك اختيار تسجيل أذان من جهازك (MP3 أو WAV أو M4A) يُحفظ محليًا فقط.'
                    : 'The built-in Adhan plays automatically at prayer time, or you can pick a local recording (MP3, WAV, or M4A) stored strictly on your device.'}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => adhanInputRef.current?.click()}
                  className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border cursor-pointer font-medium"
                  style={{ borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
                >
                  <Upload className="w-3.5 h-3.5" />
                  {prayer.adhanCustomFileName
                    ? isAr ? 'استبدال الملف' : 'Replace file'
                    : isAr ? 'اختيار ملف أذان' : 'Choose audio file'}
                </button>
                <button
                  type="button"
                  onClick={() => void handleAdhanPreview()}
                  className="flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg cursor-pointer font-medium redora-accent-btn"
                >
                  {audio.isAdhanPlaying ? (
                    <>
                      <Square className="w-3.5 h-3.5 fill-current" />
                      {isAr ? 'إيقاف' : 'Stop'}
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 fill-current" />
                      {isAr ? 'معاينة' : 'Preview'}
                    </>
                  )}
                </button>
              </div>

              <label className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                  <span>{isAr ? 'مستوى صوت الأذان' : 'Adhan volume'}</span>
                  <span className="font-mono-num">{Math.round((prayer.adhanVolume ?? 0.85) * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={prayer.adhanVolume ?? 0.85}
                  onChange={(e) => updatePrayer({ adhanVolume: Number(e.target.value) })}
                  className="redora-range w-full"
                  aria-label={isAr ? 'مستوى صوت الأذان' : 'Adhan volume'}
                />
              </label>

              {adhanStatus && (
                <p className="text-[11px]" style={{ color: 'var(--accent)' }} role="status">
                  {adhanStatus}
                </p>
              )}

              <p
                className="text-[11px] leading-relaxed pt-2 border-t"
                style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
              >
                {isAr
                  ? 'يعمل الأذان تلقائيًا في تطبيق ويندوز دون الحاجة للضغط على أي زر. وفي المتصفح يتم تفعيل الصوت تلقائيًا بعد أول ضغطة في أي مكان داخل الصفحة، ولا يعمل إذا كان التبويب أو التطبيق مغلقًا.'
                  : 'Adhan autoplays without clicking in the Windows desktop app. In browsers, audio unlocks automatically after your first click anywhere in the app, and cannot play if the tab or app is closed.'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* QURAN LIBRARY & READER TAB */}
      {tab === 'quran' && <QuranExperience />}

      {/* ADHKAR TAB */}
      {tab === 'adhkar' && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl redora-panel">
              {AZKAR_TABS.map((item) => {
                const active = adhkarPeriod === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setAdhkarPeriod(item.id)}
                    className="px-3.5 py-2 rounded-lg text-xs font-medium cursor-pointer transition-colors"
                    style={{
                      backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                      color: active ? 'var(--accent)' : 'var(--text-secondary)',
                    }}
                  >
                    {isAr ? item.labelAr : item.labelEn}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              {categoryStats.firstIncompleteId && (
                <button
                  type="button"
                  onClick={jumpToNextIncomplete}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border cursor-pointer"
                  style={{ borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                  {isAr ? 'الذكر التالي غير المكتمل' : 'Next incomplete'}
                </button>
              )}
              <button
                type="button"
                onClick={() => resetAzkarPeriod(filteredAdhkar.map((d) => d.id))}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border cursor-pointer"
                style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {isAr ? 'إعادة ضبط القسم' : 'Reset category'}
              </button>
            </div>
          </div>

          {/* Progress Summary Bar */}
          <div className="redora-panel rounded-2xl p-4 flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium flex items-center gap-1.5" style={{ color: 'var(--text-primary)' }}>
                {categoryStats.completed === categoryStats.total && categoryStats.total > 0 && (
                  <CheckCircle2 className="w-4 h-4" style={{ color: 'var(--accent)' }} />
                )}
                {categoryStats.completed === categoryStats.total && categoryStats.total > 0
                  ? isAr ? 'أتممت أذكار هذا القسم لليوم — تقبل الله منك' : 'All items completed for today'
                  : isAr ? 'تقدّمك اليومي (محفوظ تلقائيًا)' : 'Daily progress (saved automatically)'}
              </span>
              <span className="font-mono-num" style={{ color: 'var(--accent)' }}>
                {categoryStats.completed} / {categoryStats.total} ({categoryStats.pct}%)
              </span>
            </div>
            <div
              className="h-2 w-full rounded-full overflow-hidden"
              style={{ backgroundColor: 'var(--border-subtle)' }}
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={categoryStats.pct}
            >
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{ width: `${categoryStats.pct}%`, backgroundColor: 'var(--accent)' }}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredAdhkar.map((d) => {
              const cur = azkarProgress[d.id] ?? 0;
              const done = cur >= d.count;
              return (
                <article
                  key={d.id}
                  id={`dhikr-card-${d.id}`}
                  className="redora-scripture-surface rounded-2xl p-6 flex flex-col justify-between gap-4 border transition-colors"
                  style={{ borderColor: done ? 'var(--accent)' : 'var(--border-subtle)' }}
                >
                  <p
                    dir="rtl"
                    lang="ar"
                    className="font-scripture text-[1.45rem] leading-[2.2] text-right"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {d.arabic}
                  </p>
                  <div className="flex flex-col gap-1.5 text-xs leading-relaxed">
                    {!isAr && (
                      <p style={{ color: 'var(--text-secondary)' }}>{d.translation}</p>
                    )}
                    <p className="font-medium" style={{ color: 'var(--accent-secondary)' }}>
                      {d.reference}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                    <button
                      type="button"
                      onClick={() => incrementAzkar(d.id, d.count)}
                      className="min-w-[132px] px-5 py-2.5 rounded-xl text-xs font-semibold font-mono-num cursor-pointer redora-accent-btn inline-flex items-center justify-center gap-1.5"
                    >
                      {done ? (
                        <>
                          <CheckCircle2 className="w-4 h-4" />
                          {isAr ? 'مكتمل' : 'Completed'}
                        </>
                      ) : (
                        `${cur} / ${d.count}`
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => resetAzkarItem(d.id)}
                      className="p-2.5 rounded-xl border cursor-pointer"
                      style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
                      aria-label={isAr ? 'إعادة تعيين العداد' : 'Reset counter'}
                      title={isAr ? 'إعادة تعيين' : 'Reset'}
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
