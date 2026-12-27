import { useEffect, useRef, useState } from 'react';
import {
  BatteryCharging,
  Bell,
  Camera,
  ChevronUp,
  CloudSun,
  Command,
  Compass,
  Cpu,
  Download,
  GripHorizontal,
  LayoutDashboard,
  Mic,
  MoonStar,
  Music,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Sun,
  Timer,
  Volume2,
  X,
} from 'lucide-react';
import { useRedoraStore } from '../store/useRedoraStore';
import { getTranslations } from '../data/i18n';
import { IslandMode } from '../types/redora';
import { audioEngine, AudioEngineState } from '../services/audioEngine';
import { islandActivity, LiveDeviceActivity } from '../services/islandEngine';
import { formatCountdown, getNextPrayer, getShiftedWallClock } from '../services/prayerTimes';
import { calculateQiblaDirection, formatLocationShort } from '../services/locationService';
import { CURATED_QURAN_RECITERS } from '../data/quranReciters';
import { getTauriWindowLabel, invokeTauri, startNativeWindowDrag } from '../services/tauriBridge';
import { AudioVisualizer } from './AudioVisualizer';
import { resumeLastQuran, playQuranSurah } from '../services/quranPlayer';
import { IslandMediaPanel } from './island/IslandMediaPanel';
import { IslandTodayHub } from './island/IslandTodayHub';
import {
  getLocalAdhkarItems,
  getSpiritualKindMeta,
  loadSpiritualFeed,
  SpiritualFeedItem,
} from '../services/spiritualFeed';
import {
  IslandBatteryPanel,
  IslandBrightnessPanel,
  IslandCameraPanel,
  IslandMicrophonePanel,
  IslandQuickActionsPanel,
  IslandTimerPanel,
  IslandVolumePanel,
} from './island/IslandSystemStates';

const DRAG_THRESHOLD_PX = 6;

export function DynamicIsland() {
  const {
    language,
    island,
    updateIsland,
    setIslandVisible,
    toggleIslandExpanded,
    setActiveNav,
    prayer,
    location,
    pomodoro,
    updatePomodoro,
    resetPomodoroPhase,
    islandTimer,
    notifications,
    markAllNotificationsRead,
    deleteNotification,
    downloads,
  } = useRedoraStore();

  const t = getTranslations(language);
  const isAr = language === 'ar';
  const isNativeIslandWindow = getTauriWindowLabel() === 'island';

  const [now, setNow] = useState(() => new Date());
  const [audio, setAudio] = useState<AudioEngineState>(() => audioEngine.getState());
  const [deviceActivity, setDeviceActivity] = useState<LiveDeviceActivity>(() => islandActivity.getState());
  const [batteryPct, setBatteryPct] = useState<number | null>(null);
  const [batteryCharging, setBatteryCharging] = useState<boolean | null>(null);
  const [hovered, setHovered] = useState(false);
  const [interactionTick, setInteractionTick] = useState(0);
  const [cachedTempC, setCachedTempC] = useState<number | null>(() => {
    try {
      const raw = JSON.parse(localStorage.getItem('redora-last-weather-v1') || 'null') as { tempC?: number } | null;
      return typeof raw?.tempC === 'number' ? raw.tempC : null;
    } catch {
      return null;
    }
  });

  // Dragging state: supports mouse + touch with click-suppression threshold
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    moved: boolean;
  } | null>(null);
  const suppressNextClickRef = useRef(false);
  const [dragging, setDragging] = useState(false);
  const [spiritualItems, setSpiritualItems] = useState<SpiritualFeedItem[]>(() =>
    getLocalAdhkarItems(language),
  );
  const [spiritualIdx, setSpiritualIdx] = useState(0);
  const [capsuleView, setCapsuleView] = useState<'prayer' | 'spiritual'>('prayer');
  const shellRef = useRef<HTMLDivElement>(null);
  const nativeDragStartedRef = useRef(false);

  // Load interleaved Adhkar + verified Quranic Duas + verified Sahaba narrations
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

  // Gently rotate between the Prayer Progress capsule (default) and Dhikr/Dua/Sahaba snippet
  useEffect(() => {
    if (island.expanded || hovered || audio.isAdhanPlaying) return;
    const delayMs = capsuleView === 'prayer' ? 9000 : 7500;
    const id = window.setTimeout(() => {
      if (capsuleView === 'prayer') {
        setCapsuleView('spiritual');
      } else {
        setCapsuleView('prayer');
        setSpiritualIdx((prev) => (prev + 1) % Math.max(1, spiritualItems.length));
      }
    }, delayMs);
    return () => window.clearTimeout(id);
  }, [island.expanded, hovered, audio.isAdhanPlaying, capsuleView, spiritualItems.length]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => audioEngine.subscribe(setAudio), []);
  useEffect(() => islandActivity.subscribe(setDeviceActivity), []);

  // Keep cached real weather temperature synced across tabs/windows without extra API calls
  useEffect(() => {
    const readWeather = () => {
      try {
        const raw = JSON.parse(localStorage.getItem('redora-last-weather-v1') || 'null') as { tempC?: number } | null;
        setCachedTempC(typeof raw?.tempC === 'number' ? raw.tempC : null);
      } catch {
        setCachedTempC(null);
      }
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'redora-last-weather-v1') readWeather();
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener('redora:weather-updated', readWeather);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('redora:weather-updated', readWeather);
    };
  }, []);

  // Real battery status listener
  useEffect(() => {
    const navAny = navigator as Navigator & {
      getBattery?: () => Promise<{
        level: number;
        charging: boolean;
        addEventListener: (e: string, cb: () => void) => void;
      }>;
    };
    if (!navAny.getBattery) return;
    navAny
      .getBattery()
      .then((bat) => {
        const sync = () => {
          setBatteryPct(Math.round(bat.level * 100));
          setBatteryCharging(bat.charging);
        };
        sync();
        bat.addEventListener('levelchange', sync);
        bat.addEventListener('chargingchange', sync);
      })
      .catch(() => {});
  }, []);

  // Keyboard accessibility: Escape collapses the expanded island
  useEffect(() => {
    if (!island.expanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        updateIsland({ expanded: false });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [island.expanded, updateIsland]);

  // Clamp custom position inside viewport on resize or reload (web/PWA mode only)
  useEffect(() => {
    if (isNativeIslandWindow) return;
    const clampPosition = () => {
      if (island.position !== 'custom') return;
      const elW = island.expanded ? Math.min(island.width, window.innerWidth - 24) : 340;
      const maxX = Math.max(8, window.innerWidth - Math.min(elW, window.innerWidth - 16));
      const maxY = Math.max(8, window.innerHeight - 64);
      const safeX = Math.max(8, Math.min(maxX, island.customX));
      const safeY = Math.max(8, Math.min(maxY, island.customY));
      if (safeX !== island.customX || safeY !== island.customY) {
        updateIsland({ customX: Math.round(safeX), customY: Math.round(safeY) });
      }
    };
    clampPosition();
    window.addEventListener('resize', clampPosition);
    return () => window.removeEventListener('resize', clampPosition);
  }, [isNativeIslandWindow, island.position, island.customX, island.customY, island.expanded, island.width, updateIsland]);

  // Auto-collapse timer (pauses while hovered and resets on clicks/interactions)
  useEffect(() => {
    if (!island.expanded || island.autoCollapseSec <= 0 || hovered) return;
    const id = window.setTimeout(() => {
      updateIsland({ expanded: false });
    }, island.autoCollapseSec * 1000);
    return () => window.clearTimeout(id);
  }, [island.expanded, island.autoCollapseSec, island.activeMode, hovered, interactionTick, updateIsland]);

  // Free dragging handlers (mouse + touch) — works from ANYWHERE on the sleek capsule on both Web and Tauri Desktop
  useEffect(() => {
    if (!dragging) return;
    const onMove = (e: PointerEvent) => {
      const dr = dragRef.current;
      if (!dr || e.pointerId !== dr.pointerId) return;
      const dx = e.clientX - dr.startX;
      const dy = e.clientY - dr.startY;
      if (!dr.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;

      if (isNativeIslandWindow) {
        if (nativeDragStartedRef.current) return;
        nativeDragStartedRef.current = true;
        dr.moved = true;
        suppressNextClickRef.current = true;
        dragRef.current = null;
        setDragging(false);
        updateIsland({ position: 'custom' });
        void startNativeWindowDrag().finally(() => {
          void invokeTauri('save_current_island_position');
          nativeDragStartedRef.current = false;
          window.setTimeout(() => {
            suppressNextClickRef.current = false;
          }, 140);
        });
        return;
      }

      dr.moved = true;
      suppressNextClickRef.current = true;
      const shellW = shellRef.current?.offsetWidth ?? 352;
      const shellH = shellRef.current?.offsetHeight ?? 48;
      const maxX = Math.max(8, window.innerWidth - Math.min(shellW, window.innerWidth - 16));
      const maxY = Math.max(8, window.innerHeight - Math.min(shellH, window.innerHeight - 16));
      const nextX = Math.max(8, Math.min(maxX, dr.origX + dx));
      const nextY = Math.max(8, Math.min(maxY, dr.origY + dy));
      updateIsland({ position: 'custom', customX: Math.round(nextX), customY: Math.round(nextY) });
    };
    const onUp = (e: PointerEvent) => {
      const dr = dragRef.current;
      if (!dr || e.pointerId !== dr.pointerId) return;
      const didMove = dr.moved;
      dragRef.current = null;
      setDragging(false);
      if (didMove) {
        window.setTimeout(() => {
          suppressNextClickRef.current = false;
        }, 80);
      }
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [dragging, isNativeIslandWindow, updateIsland]);

  const beginDrag = (e: React.PointerEvent, fromHandle = false) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    // Ignore drags starting on explicit interactive buttons (except the grip handle).
    if (!fromHandle && (e.target as HTMLElement).closest('button[data-island-action="true"], input, select, a')) {
      return;
    }

    if (isNativeIslandWindow && fromHandle) {
      e.stopPropagation();
      suppressNextClickRef.current = true;
      updateIsland({ position: 'custom' });
      void startNativeWindowDrag().finally(() => {
        void invokeTauri('save_current_island_position');
        window.setTimeout(() => {
          suppressNextClickRef.current = false;
        }, 140);
      });
      return;
    }

    const rect = shellRef.current?.closest('[data-redora-island]')?.getBoundingClientRect();
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origX: island.position === 'custom' ? island.customX : (rect?.left ?? 16),
      origY: island.position === 'custom' ? island.customY : (rect?.top ?? 12),
      moved: false,
    };
    setDragging(true);
  };

  const handlePillActivate = () => {
    if (suppressNextClickRef.current) return;
    if (!island.expanded) {
      updateIsland({ expanded: true, activeMode: 'overview' });
    } else {
      toggleIslandExpanded();
    }
  };

  // Hide completely in browser/PWA when closed so it never covers page content.
  if (!island.visible && !isNativeIslandWindow) {
    return null;
  }

  const nextPrayerInfo = getNextPrayer(now, prayer);
  const { nowHours } = getShiftedWallClock(now, prayer.timezoneOffset);
  const prayerProgressPct = (() => {
    const actual = nextPrayerInfo.schedule.filter((p) => p.isActualPrayer);
    if (actual.length < 5) return 0;
    const nextIdx = actual.findIndex((p) => p.key === nextPrayerInfo.next.key);
    let prevHours = actual[4].hours;
    let targetHours = actual[0].hours;
    if (nextIdx > 0) {
      prevHours = actual[nextIdx - 1].hours;
      targetHours = actual[nextIdx].hours;
    } else if (nowHours >= actual[4].hours) {
      prevHours = actual[4].hours;
      targetHours = actual[0].hours + 24;
    } else {
      prevHours = actual[4].hours - 24;
      targetHours = actual[0].hours;
    }
    const span = Math.max(0.01, targetHours - prevHours);
    return Math.max(4, Math.min(100, ((nowHours - prevHours) / span) * 100));
  })();
  const compactRemaining = (() => {
    const s = Math.max(0, Math.floor(nextPrayerInfo.remainingSeconds));
    const hh = Math.floor(s / 3600);
    const mm = Math.floor((s % 3600) / 60);
    const ss = s % 60;
    if (hh > 0) return `${hh}:${String(mm).padStart(2, '0')}`;
    return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
  })();
  const currentSpiritual = spiritualItems[spiritualIdx % Math.max(1, spiritualItems.length)] ?? null;
  const currentSpiritualMeta = currentSpiritual ? getSpiritualKindMeta(currentSpiritual.kind, isAr) : null;
  const unreadCount = notifications.filter((n) => !n.read).length;
  const activeDownloads = downloads.filter((d) => d.status === 'active');
  const isVertical = !isNativeIslandWindow && (island.position === 'left-vertical' || island.position === 'right-vertical');

  const positionClasses = (() => {
    if (isNativeIslandWindow) {
      return 'inset-0 items-center justify-start pt-1.5 px-1.5';
    }
    switch (island.position) {
      case 'custom':
        return 'items-start';
      case 'top-left':
        return 'top-3 left-4 items-start';
      case 'top-right':
        return 'top-3 right-4 items-end';
      case 'left-vertical':
        return 'top-1/2 -translate-y-1/2 left-3 items-start';
      case 'right-vertical':
        return 'top-1/2 -translate-y-1/2 right-3 items-end';
      case 'top-center':
      default:
        return 'top-3 left-1/2 -translate-x-1/2 items-center';
    }
  })();

  const formattedClock = now.toLocaleTimeString(isAr ? 'ar-EG' : 'en-GB', {
      hour12: true,
    hour: '2-digit',
    minute: '2-digit',
  });
  const pomodoroLabel = `${String(Math.floor(pomodoro.secondsLeft / 60)).padStart(2, '0')}:${String(pomodoro.secondsLeft % 60).padStart(2, '0')}`;
  const timerLabel = `${String(Math.floor(islandTimer.secondsLeft / 60)).padStart(2, '0')}:${String(islandTimer.secondsLeft % 60).padStart(2, '0')}`;

  const modes: { id: IslandMode; label: string; icon: typeof Compass }[] = [
    { id: 'overview', label: isAr ? 'لوحة اليوم' : 'Today', icon: LayoutDashboard },
    { id: 'media', label: t.islandModes.media, icon: Music },
    { id: 'notifications', label: t.islandModes.notifications, icon: Bell },
    { id: 'actions', label: t.islandModes.actions, icon: Command },
    { id: 'downloads', label: t.islandModes.downloads, icon: Download },
    { id: 'focus', label: t.islandModes.focus, icon: Timer },
    { id: 'timer', label: isAr ? 'مؤقت' : 'Timer', icon: Timer },
    { id: 'prayer', label: t.islandModes.prayer, icon: MoonStar },
    { id: 'volume', label: isAr ? 'الصوت' : 'Volume', icon: Volume2 },
    { id: 'brightness', label: isAr ? 'الإضاءة' : 'Light', icon: Sun },
    { id: 'microphone', label: isAr ? 'المايك' : 'Mic', icon: Mic },
    { id: 'camera', label: isAr ? 'الكاميرا' : 'Cam', icon: Camera },
    { id: 'battery', label: isAr ? 'البطارية' : 'Battery', icon: BatteryCharging },
    { id: 'system', label: t.islandModes.system, icon: Cpu },
  ];

  const hiddenOpacity = island.autoHide && !island.expanded && !hovered ? 0.34 : 1;

  return (
    <div
      data-redora-island="true"
      className={`fixed z-50 flex flex-col pointer-events-none ${positionClasses}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onPointerDown={() => setInteractionTick((v) => v + 1)}
      style={{
        maxWidth: isNativeIslandWindow ? '100vw' : 'calc(100vw - 16px)',
        ...(!isNativeIslandWindow && island.position === 'custom'
          ? { left: `${island.customX}px`, top: `${island.customY}px` }
          : {}),
      }}
    >
      {audio.pendingAdhan && (
        <div
          className="pointer-events-auto mb-1.5 flex items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] shadow-lg backdrop-blur-xl"
          style={{
            backgroundColor: 'rgba(16, 185, 129, 0.18)',
            borderColor: 'rgba(52, 211, 153, 0.5)',
            color: 'var(--text-primary)',
          }}
        >
          <span className="font-semibold truncate max-w-[180px]">{audio.pendingAdhan.title}</span>
          <button
            type="button"
            onClick={() => void audioEngine.playPendingAdhan()}
            className="flex items-center gap-1 rounded-full px-2.5 py-0.5 font-semibold cursor-pointer"
            style={{ backgroundColor: '#10b981', color: '#052e16' }}
          >
            <Play className="w-2.5 h-2.5 fill-current" />
            {isAr ? 'تشغيل الأذان' : 'Play Adhan'}
          </button>
          <button
            type="button"
            onClick={() => audioEngine.clearPendingAdhan()}
            className="p-0.5 rounded-full cursor-pointer opacity-70 hover:opacity-100"
            aria-label={isAr ? 'إغلاق' : 'Dismiss'}
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}
      <div
        ref={shellRef}
        className={`${island.clickThrough && !island.expanded ? 'pointer-events-none opacity-60' : 'pointer-events-auto'} ${
          island.expanded ? 'redora-island-shell animate-island-spring' : 'redora-prayer-capsule group animate-island-idle'
        } overflow-hidden ${dragging ? 'select-none cursor-grabbing' : ''}`}
        style={{
          opacity: hiddenOpacity,
          width: island.expanded
            ? isNativeIslandWindow
              ? '100%'
              : `min(${island.width}px, calc(100vw - 24px))`
            : isVertical
              ? undefined
              : isNativeIslandWindow
                ? '356px'
                : 'min(356px, calc(100vw - 24px))',
          maxWidth: isNativeIslandWindow ? 'calc(100vw - 12px)' : 'calc(100vw - 20px)',
          minHeight: island.expanded ? `${Math.min(island.height, 420)}px` : undefined,
          maxHeight: island.expanded ? 'calc(100vh - 28px)' : undefined,
        }}
      >
        {/* Minimal Sleek Resting Capsule (matches attached screenshot + rotating Adhkar/Duas/Sahaba) */}
        {!island.expanded ? (
          <div
            onPointerDown={(e) => beginDrag(e, false)}
            className={`relative flex ${
              isVertical ? 'flex-col py-3 px-2 gap-2.5' : 'flex-row items-center px-4 h-[44px] gap-2.5'
            } text-xs touch-none cursor-grab active:cursor-grabbing`}
            title={
              isAr
                ? 'اسحب من أي مكان لنقل الشريط · اضغط لفتح لوحة اليوم'
                : 'Drag anywhere to move · Click to open Daily Dashboard'
            }
          >
            {capsuleView === 'spiritual' && currentSpiritual && currentSpiritualMeta && !audio.isAdhanPlaying && !isVertical ? (
              <button
                key={currentSpiritual.id}
                type="button"
                onClick={handlePillActivate}
                className="redora-capsule-fade flex items-center gap-2 flex-1 min-w-0 cursor-pointer focus-visible:outline-none text-start"
                aria-expanded={false}
                aria-label={isAr ? 'فتح الذكر أو الدعاء في لوحة اليوم' : 'Open Dhikr/Dua in Today Hub'}
              >
                <span
                  className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold shrink-0 whitespace-nowrap"
                  style={{
                    backgroundColor: `color-mix(in srgb, ${currentSpiritualMeta.color} 16%, transparent)`,
                    color: currentSpiritualMeta.color,
                  }}
                >
                  <Sparkles className="w-2.5 h-2.5" />
                  <span>{currentSpiritualMeta.label}</span>
                </span>
                <span className="truncate text-[12px] font-medium flex-1 min-w-0 leading-none">
                  {currentSpiritual.shortText}
                </span>
              </button>
            ) : (
              <button
                key="prayer-bar"
                type="button"
                onClick={handlePillActivate}
                className={`redora-capsule-fade flex ${
                  isVertical ? 'flex-col gap-2' : 'flex-row items-center gap-3'
                } flex-1 min-w-0 cursor-pointer focus-visible:outline-none`}
                aria-expanded={false}
                aria-label={isAr ? 'فتح لوحة اليوم العائمة' : 'Open Daily Dashboard island'}
              >
                {/* Prayer Name (Right side in RTL, matches screenshot) */}
                <span
                  className="font-display font-bold text-[13px] whitespace-nowrap shrink-0 leading-none"
                  style={{ color: audio.isAdhanPlaying ? '#34d399' : undefined }}
                >
                  {audio.isAdhanPlaying
                    ? isAr
                      ? 'الأذان'
                      : 'Adhan'
                    : isAr
                      ? nextPrayerInfo.next.nameAr
                      : nextPrayerInfo.next.nameEn}
                </span>

                {/* Slim Horizontal Progress Bar (real elapsed time from previous prayer to next prayer) */}
                {!isVertical && (
                  <span
                    className="flex-1 h-[5px] rounded-full overflow-hidden min-w-[68px]"
                    style={{ backgroundColor: 'rgba(255, 255, 255, 0.14)' }}
                    aria-hidden="true"
                  >
                    <span
                      className="block h-full rounded-full transition-[width] duration-700 ease-out"
                      style={{
                        width: `${audio.isAdhanPlaying ? 100 : prayerProgressPct}%`,
                        background: audio.isAdhanPlaying
                          ? 'linear-gradient(90deg, #10b981, #34d399)'
                          : 'linear-gradient(90deg, #a78bfa, #c4b5fd)',
                        boxShadow: audio.isAdhanPlaying
                          ? '0 0 10px rgba(52, 211, 153, 0.65)'
                          : '0 0 10px rgba(180, 162, 255, 0.55)',
                      }}
                    />
                  </span>
                )}

                {/* Countdown + subtle status glyph (exact screenshot vibe) */}
                <span className="flex items-center gap-1.5 whitespace-nowrap shrink-0 leading-none">
                  {islandTimer.running ? (
                    <span className="font-mono-num text-[12px] font-semibold" style={{ color: '#c4b5fd' }}>
                      {timerLabel}
                    </span>
                  ) : pomodoro.running ? (
                    <span className="font-mono-num text-[12px] font-semibold" style={{ color: '#c4b5fd' }}>
                      {pomodoroLabel}
                    </span>
                  ) : (
                    <>
                      <span className="text-[11px] opacity-65">{isAr ? 'بعد' : 'in'}</span>
                      <span className="font-mono-num text-[12.5px] font-semibold tracking-tight">
                        {compactRemaining}
                      </span>
                    </>
                  )}

                  {/* Resting sleep glyph when idle, or live equalizer / activity dot when active */}
                  {audio.playing || audio.loading ? (
                    <AudioVisualizer playing={audio.playing} bars={3} height={10} />
                  ) : activeDownloads.length > 0 ? (
                    <span className="w-2 h-2 rounded-full bg-emerald-400" title={isAr ? 'تحميل نشط' : 'Active download'} />
                  ) : deviceActivity.micActive ? (
                    <span className="w-2 h-2 rounded-full bg-amber-400" title={isAr ? 'الميكروفون نشط' : 'Mic active'} />
                  ) : deviceActivity.cameraActive ? (
                    <span className="w-2 h-2 rounded-full bg-emerald-400" title={isAr ? 'الكاميرا نشطة' : 'Camera active'} />
                  ) : (
                    <span className="inline-flex items-end gap-[2px] opacity-75 ps-0.5" aria-hidden="true">
                      <span className="block w-[4px] h-[1.5px] rounded-full bg-current" />
                      <span className="block w-[4px] h-[1.5px] rounded-full bg-current" />
                      <span className="text-[8px] leading-none font-bold -mt-2 -ms-1 opacity-75">z</span>
                    </span>
                  )}
                </span>
              </button>
            )}

            {/* Tiny hover controls: float cleanly over the edge so resting capsule stays symmetrical */}
            {!isVertical && (
              <div
                className="absolute end-1.5 top-1/2 -translate-y-1/2 flex items-center gap-0.5 rounded-full px-1 py-0.5 opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto focus-within:opacity-100 focus-within:pointer-events-auto transition-opacity shrink-0"
                style={{
                  backgroundColor: 'rgba(10, 10, 16, 0.92)',
                  border: '1px solid rgba(255, 255, 255, 0.12)',
                }}
              >
                <button
                  type="button"
                  data-island-action="true"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (capsuleView === 'prayer') {
                      setCapsuleView('spiritual');
                    } else {
                      setSpiritualIdx((prev) => (prev + 1) % Math.max(1, spiritualItems.length));
                    }
                  }}
                  className="p-1 rounded-full cursor-pointer hover:bg-white/10 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent)]"
                  style={{ color: '#c4b5fd' }}
                  title={isAr ? 'عرض ذكر / دعاء / قصة عن الصحابة' : 'Next Dhikr / Dua / Sahaba'}
                  aria-label={isAr ? 'عرض الذكر التالي' : 'Show next spiritual snippet'}
                >
                  <Sparkles className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  data-island-action="true"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIslandVisible(false);
                  }}
                  className="p-1 rounded-full cursor-pointer hover:bg-white/10 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent)] text-white/80 hover:text-white"
                  title={isAr ? 'إخفاء الشريط (يمكنك إعادته من الإعدادات)' : 'Hide island (re-enable in Settings)'}
                  aria-label={isAr ? 'إخفاء الجزيرة' : 'Hide island'}
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>
        ) : (
          /* Expanded 14-State Interactive Island (Nova-style segmented topbar) */
          <div className="flex flex-col h-full">
            <div
              className="flex items-center justify-between gap-2 px-3 py-2 border-b"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              {/* Left: Drag Handle + Active Source Chip */}
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  data-tauri-drag-region={isNativeIslandWindow ? '' : undefined}
                  data-island-action="true"
                  onPointerDown={(e) => beginDrag(e, true)}
                  className="p-1.5 rounded-lg cursor-grab active:cursor-grabbing shrink-0 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] touch-none"
                  style={{ color: 'var(--text-muted)' }}
                  title={isAr ? 'اسحب لنقل الجزيرة' : 'Drag island anywhere'}
                  aria-label={isAr ? 'اسحب لنقل الجزيرة' : 'Drag island'}
                >
                  <GripHorizontal className="w-4 h-4 pointer-events-none" />
                </button>
                <span
                  className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-semibold whitespace-nowrap"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <span
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                    style={{
                      backgroundColor: audio.playing
                        ? audio.track?.source === 'quran-cdn'
                          ? '#34d399'
                          : 'var(--accent)'
                        : 'var(--accent)',
                    }}
                  />
                  <span>
                    {audio.playing && audio.track
                      ? audio.track.source === 'quran-cdn'
                        ? isAr ? 'القرآن' : 'Quran'
                        : isAr ? 'المشغّل' : 'Player'
                      : 'REDORA'}
                  </span>
                </span>
              </div>

              {/* Center: Frosted Segmented Tab Bar (icon-first, label on active tab) */}
              <div
                className="flex items-center gap-0.5 p-0.5 rounded-full border overflow-x-auto redora-scroll flex-1 min-w-0"
                style={{
                  backgroundColor: 'color-mix(in srgb, var(--bg-elevated) 70%, transparent)',
                  borderColor: 'var(--border-subtle)',
                }}
                role="tablist"
                aria-label={isAr ? 'أوضاع الجزيرة' : 'Island modes'}
              >
                {modes.map((m) => {
                  const Icon = m.icon;
                  const active = island.activeMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      aria-label={m.label}
                      title={m.label}
                      onClick={() => updateIsland({ activeMode: m.id })}
                      className={`flex items-center gap-1.5 ${
                        active ? 'px-2.5' : 'px-2'
                      } py-1 rounded-full text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]`}
                      style={{
                        backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                        color: active ? 'var(--accent)' : 'var(--text-secondary)',
                      }}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      {active && <span>{m.label}</span>}
                    </button>
                  );
                })}
              </div>

              {/* Right: Time + Quick Bell / Collapse / Hide */}
              <div className="flex items-center gap-0.5 shrink-0">
                <span className="hidden md:flex flex-col items-end me-1.5 leading-tight">
                  <span className="font-mono-num text-[11px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {formattedClock}
                  </span>
                  <span className="text-[9px]" style={{ color: 'var(--text-muted)' }}>
                    {now.toLocaleDateString(isAr ? 'ar-EG' : 'en-US', { weekday: 'short', day: 'numeric', month: 'short' })}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => updateIsland({ activeMode: 'notifications' })}
                  className="relative p-1.5 rounded-full cursor-pointer hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                  style={{ color: unreadCount > 0 ? 'var(--accent)' : 'var(--text-secondary)' }}
                  title={t.islandModes.notifications}
                  aria-label={t.islandModes.notifications}
                >
                  <Bell className="w-3.5 h-3.5" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1 end-1 w-1.5 h-1.5 rounded-full" style={{ backgroundColor: 'var(--accent)' }} />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => updateIsland({ expanded: false })}
                  className="p-1.5 rounded-full cursor-pointer hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                  style={{ color: 'var(--text-secondary)' }}
                  title={isAr ? 'تصغير (Esc)' : 'Collapse (Esc)'}
                  aria-label={t.collapseIsland}
                >
                  <ChevronUp className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setIslandVisible(false)}
                  className="p-1.5 rounded-full cursor-pointer hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                  style={{ color: 'var(--text-secondary)' }}
                  title={isAr ? 'إخفاء الجزيرة' : 'Hide island'}
                  aria-label={isAr ? 'إخفاء الجزيرة' : 'Hide island'}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* State Content Body */}
            <div key={island.activeMode} className="p-4 flex-1 overflow-y-auto redora-scroll text-xs animate-island-spring">
              {island.activeMode === 'overview' && (
                <IslandTodayHub
                  now={now}
                  audio={audio}
                  weatherTempC={cachedTempC}
                  onSelectMode={(mode) => updateIsland({ activeMode: mode })}
                  onOpenDashboard={() => {
                    setActiveNav('dashboard');
                    updateIsland({ expanded: false });
                  }}
                />
              )}

              {island.activeMode === 'media' && <IslandMediaPanel />}
              {island.activeMode === 'volume' && <IslandVolumePanel />}
              {island.activeMode === 'brightness' && <IslandBrightnessPanel />}
              {island.activeMode === 'microphone' && <IslandMicrophonePanel />}
              {island.activeMode === 'camera' && <IslandCameraPanel />}
              {island.activeMode === 'battery' && (
                <IslandBatteryPanel batteryPct={batteryPct} charging={batteryCharging} />
              )}
              {island.activeMode === 'timer' && <IslandTimerPanel />}
              {island.activeMode === 'actions' && <IslandQuickActionsPanel />}

              {island.activeMode === 'notifications' && (
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                      {notifications.length} {isAr ? 'تنبيهات' : 'Notifications'}
                    </span>
                    <div className="flex items-center gap-3">
                      <button type="button" onClick={markAllNotificationsRead} className="text-[11px] cursor-pointer" style={{ color: 'var(--accent)' }}>
                        {isAr ? 'تعليم الكل كمقروء' : 'Mark all read'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveNav('notifications');
                          updateIsland({ expanded: false });
                        }}
                        className="text-[11px] cursor-pointer"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {isAr ? 'عرض الكل' : 'Open all'}
                      </button>
                    </div>
                  </div>
                  {notifications.length === 0 ? (
                    <p style={{ color: 'var(--text-muted)' }}>{t.common.empty}</p>
                  ) : (
                    notifications.slice(0, 4).map((n) => (
                      <div key={n.id} className="redora-surface-elevated rounded-xl p-2.5 flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 text-[11px]">
                            <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>{n.app}</span>
                            <span style={{ color: 'var(--text-muted)' }}>·</span>
                            <span className="truncate" style={{ color: 'var(--text-secondary)' }}>{n.title}</span>
                          </div>
                          <p className="text-[11px] mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>{n.body}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => deleteNotification(n.id)}
                          className="p-1 rounded-md cursor-pointer opacity-60 hover:opacity-100 shrink-0"
                          style={{ color: 'var(--text-muted)' }}
                          aria-label={isAr ? 'حذف التنبيه' : 'Dismiss notification'}
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              )}

              {island.activeMode === 'downloads' && (
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                      {downloads.length} {isAr ? 'تحميلات' : 'Downloads'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveNav('downloads');
                        updateIsland({ expanded: false });
                      }}
                      className="text-[11px] cursor-pointer"
                      style={{ color: 'var(--accent)' }}
                    >
                      {isAr ? 'فتح المدير' : 'Open Manager'}
                    </button>
                  </div>
                  {downloads.length === 0 ? (
                    <p style={{ color: 'var(--text-muted)' }}>{isAr ? 'لا توجد تحميلات نشطة.' : 'No active downloads.'}</p>
                  ) : (
                    downloads.slice(0, 3).map((d) => {
                      const pct = d.totalBytes ? Math.min(100, Math.round((d.receivedBytes / d.totalBytes) * 100)) : null;
                      return (
                        <div key={d.id} className="redora-surface-elevated rounded-xl p-2.5">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="truncate font-medium" style={{ color: 'var(--text-primary)' }}>{d.filename}</span>
                            <span className="font-mono-num" style={{ color: 'var(--text-secondary)' }}>{pct !== null ? `${pct}%` : d.status}</span>
                          </div>
                          {pct !== null && (
                            <div className="mt-1.5 h-1 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--border-subtle)' }}>
                              <div className="h-full" style={{ width: `${pct}%`, backgroundColor: 'var(--accent)' }} />
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {island.activeMode === 'prayer' && (
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="font-display text-base font-bold" style={{ color: 'var(--text-primary)' }}>
                        {isAr ? nextPrayerInfo.next.nameAr : nextPrayerInfo.next.nameEn}
                      </div>
                      <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                        {formatLocationShort(location, language, prayer.city)} · {prayer.method} ·{' '}
                        {(() => {
                          const q = calculateQiblaDirection(location.latitude, location.longitude);
                          return isAr
                            ? `القبلة ${q.bearingDeg.toFixed(0)}° ${q.cardinalAr}`
                            : `Qibla ${q.bearingDeg.toFixed(0)}° ${q.cardinalEn}`;
                        })()}
                      </div>
                    </div>
                    <div className="font-mono-num text-lg font-bold" style={{ color: 'var(--accent)' }}>
                      {formatCountdown(nextPrayerInfo.remainingSeconds)}
                    </div>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                    {nextPrayerInfo.schedule.map((item) => (
                      <div
                        key={item.key}
                        className="rounded-lg p-2 text-center border"
                        style={{
                          backgroundColor: item.key === nextPrayerInfo.next.key ? 'var(--accent-soft)' : 'var(--bg-elevated)',
                          borderColor: item.key === nextPrayerInfo.next.key ? 'var(--accent)' : 'var(--border-subtle)',
                        }}
                      >
                        <div className="text-[10px]" style={{ color: 'var(--text-secondary)' }}>
                          {isAr ? item.nameAr : item.nameEn}
                        </div>
                        <div className="font-mono-num text-[11px] font-semibold mt-0.5" style={{ color: 'var(--text-primary)' }}>
                          {item.timeStr}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {audio.isAdhanPlaying ? (
                        <button
                          type="button"
                          onClick={() => audioEngine.stopAdhan()}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer"
                          style={{ backgroundColor: 'var(--accent)', color: '#fff' }}
                        >
                          {isAr ? 'إيقاف الأذان' : 'Stop Adhan'}
                        </button>
                      ) : audio.pendingAdhan ? (
                        <button
                          type="button"
                          onClick={() => void audioEngine.playPendingAdhan()}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer"
                          style={{ backgroundColor: '#f59e0b', color: '#1c1917' }}
                        >
                          <Play className="w-3 h-3 fill-current" />
                          {isAr ? 'تشغيل الأذان الآن' : 'Play Adhan Now'}
                        </button>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => {
                          if (!resumeLastQuran()) {
                            playQuranSurah({ surahNumber: 1 });
                          }
                        }}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer"
                        style={{ backgroundColor: '#10b981', color: '#052e16' }}
                      >
                        <Play className="w-3 h-3 fill-current" />
                        {isAr ? 'استماع للقرآن الكريم' : 'Listen to Quran'}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveNav('prayer');
                        updateIsland({ expanded: false });
                      }}
                      className="text-[11px] cursor-pointer hover:underline"
                      style={{ color: 'var(--accent)' }}
                    >
                      {isAr
                        ? `مكتبة ${CURATED_QURAN_RECITERS.length} قارئ و ١١٤ سورة →`
                        : `${CURATED_QURAN_RECITERS.length} Reciters & 114 Surahs →`}
                    </button>
                  </div>
                </div>
              )}

              {island.activeMode === 'focus' && (
                <div className="flex items-center justify-between gap-4 py-2">
                  <div>
                    <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      {pomodoro.phase === 'focus' ? (isAr ? 'جلسة تركيز' : 'Focus Session') : (isAr ? 'استراحة' : 'Break Time')}
                    </div>
                    <div className="font-mono-num text-3xl font-bold mt-1" style={{ color: 'var(--text-primary)' }}>
                      {pomodoroLabel}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => updatePomodoro({ running: !pomodoro.running })}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium redora-accent-btn cursor-pointer"
                    >
                      {pomodoro.running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                      {pomodoro.running ? t.actions.pause : t.actions.start}
                    </button>
                    <button
                      type="button"
                      onClick={() => resetPomodoroPhase()}
                      className="p-2 rounded-lg border cursor-pointer"
                      style={{ borderColor: 'var(--border-strong)', color: 'var(--text-secondary)' }}
                      aria-label={t.actions.reset}
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {island.activeMode === 'system' && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div className="redora-surface-elevated rounded-lg p-2.5">
                    <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{isAr ? 'الأنوية' : 'CPU Threads'}</div>
                    <div className="font-mono-num text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                      {navigator.hardwareConcurrency || '—'}
                    </div>
                  </div>
                  <div className="redora-surface-elevated rounded-lg p-2.5">
                    <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{isAr ? 'الدقة' : 'Resolution'}</div>
                    <div className="font-mono-num text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                      {window.screen.width}×{window.screen.height}
                    </div>
                  </div>
                  <div className="redora-surface-elevated rounded-lg p-2.5">
                    <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{isAr ? 'الشبكة' : 'Network'}</div>
                    <div className="font-mono-num text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                      {navigator.onLine ? (isAr ? 'متصل' : 'Online') : (isAr ? 'غير متصل' : 'Offline')}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveNav('system');
                      updateIsland({ expanded: false });
                    }}
                    className="redora-surface-elevated rounded-lg p-2.5 text-start cursor-pointer"
                    style={{ color: 'var(--accent)' }}
                  >
                    <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{isAr ? 'المراقب' : 'Monitor'}</div>
                    <div className="text-xs font-semibold">{isAr ? 'عرض كامل →' : 'Full View →'}</div>
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
