import { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  BookOpen,
  Check,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  CloudSun,
  Copy,
  Download,
  Droplets,
  ExternalLink,
  LayoutDashboard,
  Maximize2,
  MoonStar,
  Music,
  Pause,
  Play,
  Search,
  Sparkles,
  Timer,
} from 'lucide-react';
import { useRedoraStore } from '../../store/useRedoraStore';
import { getTranslations } from '../../data/i18n';
import { formatCountdown, getNextPrayer } from '../../services/prayerTimes';
import { formatLocationShort } from '../../services/locationService';
import { audioEngine, AudioEngineState } from '../../services/audioEngine';
import { QURAN_RADIOS } from '../../data/islamicData';
import { AudioVisualizer } from '../AudioVisualizer';
import { IslandMode } from '../../types/redora';
import {
  getLocalAdhkarItems,
  getSpiritualKindMeta,
  loadSpiritualFeed,
  SpiritualFeedItem,
  SpiritualKind,
} from '../../services/spiritualFeed';

interface SuggestionChip {
  id: string;
  label: string;
  sub?: string;
  icon: typeof Bell;
  accent: string;
  action: () => void;
}

export function IslandTodayHub({
  now,
  audio,
  weatherTempC,
  onSelectMode,
  onOpenDashboard,
}: {
  now: Date;
  audio: AudioEngineState;
  weatherTempC: number | null;
  onSelectMode: (mode: IslandMode) => void;
  onOpenDashboard: () => void;
}) {
  const {
    language,
    prayer,
    location,
    pomodoro,
    updatePomodoro,
    islandTimer,
    notifications,
    downloads,
    tasks,
    waterCount,
    waterGoal,
    adjustWater,
    setActiveNav,
    updateIsland,
    setSearchOpen,
  } = useRedoraStore();

  const isAr = language === 'ar';
  const t = getTranslations(language);
  const nextPrayerInfo = getNextPrayer(now, prayer);
  const cityLabel = formatLocationShort(location, language, prayer.city);
  const formattedClock = now.toLocaleTimeString(isAr ? 'ar-EG' : 'en-GB', {
      hour12: true,
    hour: '2-digit',
    minute: '2-digit',
  });
  const shortDate = now.toLocaleDateString(isAr ? 'ar-EG' : 'en-US', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });

  const pomodoroLabel = `${String(Math.floor(pomodoro.secondsLeft / 60)).padStart(2, '0')}:${String(pomodoro.secondsLeft % 60).padStart(2, '0')}`;
  const timerLabel = `${String(Math.floor(islandTimer.secondsLeft / 60)).padStart(2, '0')}:${String(islandTimer.secondsLeft % 60).padStart(2, '0')}`;

  const [spiritualItems, setSpiritualItems] = useState<SpiritualFeedItem[]>(() => getLocalAdhkarItems(language));
  const [spiritualFilter, setSpiritualFilter] = useState<'all' | SpiritualKind>('all');
  const [spiritualIdx, setSpiritualIdx] = useState(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setSpiritualItems(getLocalAdhkarItems(language));
    void loadSpiritualFeed(language).then((items) => {
      if (active && items.length > 0) setSpiritualItems(items);
    });
    return () => {
      active = false;
    };
  }, [language]);

  const filteredSpiritual = useMemo(
    () => (spiritualFilter === 'all' ? spiritualItems : spiritualItems.filter((item) => item.kind === spiritualFilter)),
    [spiritualItems, spiritualFilter],
  );
  const activeSpiritual = filteredSpiritual[spiritualIdx % Math.max(1, filteredSpiritual.length)] ?? null;
  const activeSpiritualMeta = activeSpiritual ? getSpiritualKindMeta(activeSpiritual.kind, isAr) : null;

  const handleCopySpiritual = async (item: SpiritualFeedItem) => {
    try {
      await navigator.clipboard.writeText(`${item.fullText}\n— ${item.reference}`);
      setCopiedId(item.id);
      window.setTimeout(() => setCopiedId((prev) => (prev === item.id ? null : prev)), 1600);
    } catch {
      // Clipboard blocked
    }
  };

  const unreadList = useMemo(() => notifications.filter((n) => !n.read), [notifications]);
  const activeDownload = useMemo(() => downloads.find((d) => d.status === 'active') ?? null, [downloads]);
  const remainingTasks = useMemo(() => tasks.filter((tk) => !tk.completed).length, [tasks]);

  // Build real, context-aware Nova-style suggestions strictly from live app state (no mock data).
  const suggestions = useMemo<SuggestionChip[]>(() => {
    const items: SuggestionChip[] = [];

    if (unreadList.length > 0) {
      const top = unreadList[0];
      items.push({
        id: 'notif',
        label: `${top.app}: ${top.title}`,
        sub: isAr ? 'فتح' : 'Open',
        icon: Bell,
        accent: '#38bdf8',
        action: () => onSelectMode('notifications'),
      });
    }

    if (activeDownload) {
      const pct = activeDownload.totalBytes
        ? `${Math.min(100, Math.round((activeDownload.receivedBytes / activeDownload.totalBytes) * 100))}%`
        : isAr ? 'جاري' : 'Active';
      items.push({
        id: 'dl',
        label: activeDownload.filename,
        sub: pct,
        icon: Download,
        accent: '#34d399',
        action: () => onSelectMode('downloads'),
      });
    }

    if (islandTimer.running) {
      items.push({
        id: 'timer',
        label: `${islandTimer.label}`,
        sub: timerLabel,
        icon: Timer,
        accent: 'var(--accent)',
        action: () => onSelectMode('timer'),
      });
    }

    if (nextPrayerInfo.remainingSeconds <= 3600) {
      items.push({
        id: 'prayer-soon',
        label: isAr
          ? `اقترب أذان ${nextPrayerInfo.next.nameAr}`
          : `${nextPrayerInfo.next.nameEn} coming up`,
        sub: formatCountdown(nextPrayerInfo.remainingSeconds),
        icon: MoonStar,
        accent: '#ffd479',
        action: () => onSelectMode('prayer'),
      });
    }

    if (audio.playing && audio.track) {
      items.push({
        id: 'media-pause',
        label: isAr ? `إيقاف مؤقت: ${audio.track.title}` : `Pause: ${audio.track.title}`,
        sub: isAr ? 'الوسائط' : 'Media',
        icon: Pause,
        accent: audio.track.source === 'quran-cdn' ? '#34d399' : '#f472b6',
        action: () => audioEngine.pause(),
      });
    } else {
      items.push({
        id: 'media-radio',
        label: isAr ? 'تشغيل إذاعة القرآن (مباشر)' : 'Play Live Quran Radio',
        sub: isAr ? 'تشغيل' : 'Play',
        icon: Music,
        accent: '#34d399',
        action: () => void audioEngine.playTrack(QURAN_RADIOS[0]),
      });
    }

    if (!pomodoro.running) {
      items.push({
        id: 'focus-start',
        label: isAr ? 'ابدأ جلسة تركيز' : 'Start focus session',
        sub: pomodoroLabel,
        icon: Play,
        accent: 'var(--accent-secondary)',
        action: () => updatePomodoro({ running: true }),
      });
    }

    if (remainingTasks > 0) {
      items.push({
        id: 'tasks',
        label: isAr ? `${remainingTasks} مهام متبقية اليوم` : `${remainingTasks} tasks left today`,
        sub: isAr ? 'فتح' : 'Open',
        icon: CheckSquare,
        accent: 'var(--accent)',
        action: () => {
          setActiveNav('productivity');
          updateIsland({ expanded: false });
        },
      });
    }

    if (waterCount < waterGoal) {
      items.push({
        id: 'water',
        label: isAr ? `اشرب كوب ماء` : 'Drink a glass of water',
        sub: `${waterCount}/${waterGoal} +1`,
        icon: Droplets,
        accent: '#38bdf8',
        action: () => adjustWater(1),
      });
    }

    const hour = now.getHours();
    if (hour >= 4 && hour < 12) {
      items.push({
        id: 'adhkar-am',
        label: isAr ? 'أذكار الصباح' : 'Morning Adhkar',
        sub: isAr ? 'فتح' : 'Open',
        icon: BookOpen,
        accent: '#ffd479',
        action: () => {
          setActiveNav('prayer');
          updateIsland({ expanded: false });
        },
      });
    } else if (hour >= 15 && hour < 21) {
      items.push({
        id: 'adhkar-pm',
        label: isAr ? 'أذكار المساء' : 'Evening Adhkar',
        sub: isAr ? 'فتح' : 'Open',
        icon: BookOpen,
        accent: '#ffd479',
        action: () => {
          setActiveNav('prayer');
          updateIsland({ expanded: false });
        },
      });
    }

    return items.slice(0, 6);
  }, [
    unreadList,
    activeDownload,
    islandTimer.running,
    islandTimer.label,
    timerLabel,
    nextPrayerInfo.remainingSeconds,
    nextPrayerInfo.next.nameAr,
    nextPrayerInfo.next.nameEn,
    audio.playing,
    audio.track,
    pomodoro.running,
    pomodoroLabel,
    remainingTasks,
    waterCount,
    waterGoal,
    now,
    isAr,
    onSelectMode,
    updatePomodoro,
    setActiveNav,
    updateIsland,
    adjustWater,
  ]);

  return (
    <div className="flex flex-col gap-3">
      {/* Mini Header Strip: Today's Date, Clock, Weather (when fetched) */}
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-2 min-w-0">
          <LayoutDashboard className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
          <span className="font-display font-bold truncate" style={{ color: 'var(--text-primary)' }}>
            {t.dashboard.title}
          </span>
          <span className="hidden sm:inline truncate" style={{ color: 'var(--text-muted)' }}>
            · {shortDate} · {cityLabel}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0 font-mono-num">
          {weatherTempC !== null && (
            <span className="inline-flex items-center gap-1" style={{ color: '#ffd479' }}>
              <CloudSun className="w-3.5 h-3.5" />
              <span>{weatherTempC}°</span>
            </span>
          )}
          <span style={{ color: 'var(--text-secondary)' }}>{formattedClock}</span>
        </div>
      </div>

      {/* Top 3 Live Today Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {/* Next Prayer */}
        <button
          type="button"
          onClick={() => onSelectMode('prayer')}
          className="redora-surface-elevated rounded-xl p-3 flex flex-col justify-between gap-1.5 text-start cursor-pointer hover:border-[var(--border-strong)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          <div className="flex items-center justify-between w-full text-[11px]" style={{ color: 'var(--text-secondary)' }}>
            <span>{isAr ? 'الصلاة القادمة' : 'Next Prayer'}</span>
            <MoonStar className="w-3.5 h-3.5" style={{ color: '#ffd479' }} />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-display text-sm font-bold truncate" style={{ color: 'var(--text-primary)' }}>
              {isAr ? nextPrayerInfo.next.nameAr : nextPrayerInfo.next.nameEn}
            </span>
            <span className="font-mono-num text-xs font-semibold shrink-0" style={{ color: '#ffd479' }}>
              {formatCountdown(nextPrayerInfo.remainingSeconds)}
            </span>
          </div>
        </button>

        {/* Live Media / Quick Radio */}
        <div className="redora-surface-elevated rounded-xl p-3 flex flex-col justify-between gap-1.5">
          <div className="flex items-center justify-between text-[11px]" style={{ color: 'var(--text-secondary)' }}>
            <button
              type="button"
              onClick={() => onSelectMode('media')}
              className="cursor-pointer hover:underline"
              style={{ color: 'var(--text-secondary)' }}
            >
              {isAr ? 'الوسائط' : 'Media'}
            </button>
            <AudioVisualizer playing={audio.playing} bars={4} height={12} />
          </div>
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onSelectMode('media')}
              className="text-xs font-semibold truncate text-start cursor-pointer min-w-0 flex-1"
              style={{ color: 'var(--text-primary)' }}
            >
              {audio.track ? audio.track.title : (isAr ? 'إذاعة القرآن' : 'Quran Radio')}
            </button>
            <button
              type="button"
              onClick={() => (audio.track ? void audioEngine.togglePlay() : void audioEngine.playTrack(QURAN_RADIOS[0]))}
              className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 cursor-pointer redora-accent-btn"
              aria-label={audio.playing ? t.actions.pause : t.actions.play}
            >
              {audio.playing ? <Pause className="w-3 h-3 fill-current" /> : <Play className="w-3 h-3 fill-current" />}
            </button>
          </div>
        </div>

        {/* Focus Timer & Water Quick Controls */}
        <div className="redora-surface-elevated rounded-xl p-3 flex flex-col justify-between gap-1.5">
          <div className="flex items-center justify-between text-[11px]" style={{ color: 'var(--text-secondary)' }}>
            <button
              type="button"
              onClick={() => onSelectMode('focus')}
              className="inline-flex items-center gap-1 cursor-pointer hover:underline"
            >
              <Timer className="w-3.5 h-3.5" style={{ color: 'var(--accent-secondary)' }} />
              <span>{pomodoroLabel}</span>
            </button>
            <button
              type="button"
              onClick={() => adjustWater(1)}
              className="inline-flex items-center gap-1 font-mono-num px-1.5 py-0.5 rounded-md border cursor-pointer"
              style={{ borderColor: 'var(--border-subtle)', color: '#38bdf8' }}
              title={isAr ? 'إضافة كوب ماء' : 'Add glass of water'}
            >
              <Droplets className="w-3 h-3" />
              <span>{waterCount}/{waterGoal}</span>
            </button>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
              {pomodoro.running
                ? isAr ? 'جلسة نشطة' : 'Session active'
                : isAr ? 'جلسة تركيز' : 'Focus timer'}
            </span>
            <button
              type="button"
              onClick={() => updatePomodoro({ running: !pomodoro.running })}
              className="px-2.5 py-1 rounded-lg text-[10px] font-semibold cursor-pointer border"
              style={{
                borderColor: pomodoro.running ? 'var(--accent)' : 'var(--border-strong)',
                backgroundColor: pomodoro.running ? 'var(--accent-soft)' : 'transparent',
                color: pomodoro.running ? 'var(--accent)' : 'var(--text-primary)',
              }}
            >
              {pomodoro.running ? t.actions.pause : t.actions.start}
            </button>
          </div>
        </div>
      </div>

      {/* Authenticated Adhkar · Quranic Duas · Sahaba Narrations */}
      {activeSpiritual && activeSpiritualMeta && (
        <div
          className="redora-surface-elevated rounded-xl p-3 flex flex-col gap-2"
          style={{ borderColor: `color-mix(in srgb, ${activeSpiritualMeta.color} 28%, var(--border-subtle))` }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              {(['all', 'dhikr', 'dua', 'sahaba'] as const).map((tab) => {
                const label =
                  tab === 'all'
                    ? isAr ? 'الكل' : 'All'
                    : getSpiritualKindMeta(tab, isAr).label;
                const active = spiritualFilter === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => {
                      setSpiritualFilter(tab);
                      setSpiritualIdx(0);
                    }}
                    className="px-2 py-0.5 rounded-full text-[10px] font-semibold cursor-pointer transition-colors"
                    style={{
                      backgroundColor: active
                        ? `color-mix(in srgb, ${activeSpiritualMeta.color} 20%, transparent)`
                        : 'transparent',
                      color: active ? activeSpiritualMeta.color : 'var(--text-muted)',
                    }}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => void handleCopySpiritual(activeSpiritual)}
                className="p-1 rounded-md cursor-pointer hover:bg-white/10"
                style={{ color: copiedId === activeSpiritual.id ? '#34d399' : 'var(--text-muted)' }}
                title={isAr ? 'نسخ' : 'Copy'}
                aria-label={isAr ? 'نسخ النص' : 'Copy text'}
              >
                {copiedId === activeSpiritual.id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              </button>
              <button
                type="button"
                onClick={() =>
                  setSpiritualIdx((prev) => (prev - 1 + filteredSpiritual.length) % Math.max(1, filteredSpiritual.length))
                }
                className="p-1 rounded-md cursor-pointer hover:bg-white/10"
                style={{ color: 'var(--text-muted)' }}
                aria-label={isAr ? 'السابق' : 'Previous'}
              >
                {isAr ? <ChevronRight className="w-3 h-3" /> : <ChevronLeft className="w-3 h-3" />}
              </button>
              <button
                type="button"
                onClick={() => setSpiritualIdx((prev) => (prev + 1) % Math.max(1, filteredSpiritual.length))}
                className="p-1 rounded-md cursor-pointer hover:bg-white/10"
                style={{ color: 'var(--text-muted)' }}
                aria-label={isAr ? 'التالي' : 'Next'}
              >
                {isAr ? <ChevronLeft className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
              </button>
            </div>
          </div>

          <p
            className={`${isAr ? 'font-scripture text-[13px] leading-relaxed' : 'text-[11.5px] leading-relaxed'}`}
            style={{ color: 'var(--text-primary)' }}
          >
            {activeSpiritual.fullText}
          </p>

          <div className="flex items-center justify-between gap-2 text-[10px]" style={{ color: 'var(--text-muted)' }}>
            <span className="truncate">{activeSpiritual.reference}</span>
            {activeSpiritual.sourceUrl && (
              <a
                href={activeSpiritual.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 shrink-0 hover:underline"
                style={{ color: activeSpiritualMeta.color }}
              >
                <span>{isAr ? 'المصدر' : 'Source'}</span>
                <ExternalLink className="w-2.5 h-2.5" />
              </a>
            )}
          </div>
        </div>
      )}

      {/* Nova-style Smart Live Suggestions */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
          <Sparkles className="w-3 h-3" style={{ color: 'var(--accent)' }} />
          <span>{isAr ? 'اقتراحات الآن' : 'Suggestions'}</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          {suggestions.map((chip) => {
            const Icon = chip.icon;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={chip.action}
                className="redora-surface-elevated rounded-xl px-2.5 py-2 flex items-center justify-between gap-2 text-start cursor-pointer transition-colors hover:border-[var(--border-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0 border"
                    style={{
                      backgroundColor: `color-mix(in srgb, ${chip.accent} 14%, transparent)`,
                      borderColor: `color-mix(in srgb, ${chip.accent} 32%, transparent)`,
                      color: chip.accent,
                    }}
                  >
                    <Icon className="w-3 h-3" />
                  </span>
                  <span className="text-[11px] font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                    {chip.label}
                  </span>
                </span>
                {chip.sub && (
                  <span
                    className="text-[10px] font-mono-num font-semibold px-1.5 py-0.5 rounded-md shrink-0"
                    style={{
                      backgroundColor: `color-mix(in srgb, ${chip.accent} 14%, transparent)`,
                      color: chip.accent,
                    }}
                  >
                    {chip.sub}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Footer Quick Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] border cursor-pointer"
          style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
        >
          <Search className="w-3 h-3" />
          <span>{isAr ? 'بحث سريع (Ctrl+K)' : 'Search (Ctrl+K)'}</span>
        </button>
        <button
          type="button"
          onClick={onOpenDashboard}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer redora-accent-btn"
        >
          <Maximize2 className="w-3 h-3" />
          <span>{isAr ? 'فتح لوحة اليوم الكاملة' : 'Open Full Dashboard'}</span>
        </button>
      </div>
    </div>
  );
}
