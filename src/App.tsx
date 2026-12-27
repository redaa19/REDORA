import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Cpu,
  Download,
  Eye,
  EyeOff,
  Globe,
  LayoutDashboard,
  Menu,
  MoonStar,
  Music,
  Palette,
  Search,
  Settings,
  Sparkles,
  Timer,
  X,
} from 'lucide-react';
import { localTodayStr, RedoraStoreState, useRedoraStore } from './store/useRedoraStore';
import { resolveTheme } from './data/themes';
import { getTranslations } from './data/i18n';
import { NavSection, PrayerNameKey } from './types/redora';
import { DynamicIsland } from './components/DynamicIsland';
import { CommandPalette } from './components/CommandPalette';
import { OnboardingModal } from './components/OnboardingModal';
import { RedoraLogo } from './components/RedoraLogo';
import { ContactSection } from './components/ContactSection';
import { playChime } from './services/soundEffects';
import { getNextPrayer, getShiftedWallClock } from './services/prayerTimes';
import { formatLocationShort, getTimezoneOffsetHours } from './services/locationService';
import { audioEngine } from './services/audioEngine';
import { initQuranAudioCoordinator } from './services/quranPlayer';
import { getTauriWindowLabel, invokeTauri, isTauriRuntime, listenTauriEvent } from './services/tauriBridge';
import { matchesShortcut, subscribeSyncMessages } from './services/islandSync';
import { DEFAULT_ADHAN_URL, loadCustomAdhanBlob } from './services/adhanStorage';

import { DailyCompanionView } from './views/DailyCompanionView';
import { DashboardView } from './views/DashboardView';
import { MediaCenterView } from './views/MediaCenterView';
import { NotificationsView } from './views/NotificationsView';
import { DownloadsView } from './views/DownloadsView';
import { PrayerCenterView } from './views/PrayerCenterView';
import { ProductivityView } from './views/ProductivityView';
import { SystemMonitorView } from './views/SystemMonitorView';
import { ThemesView } from './views/ThemesView';
import { SettingsView } from './views/SettingsView';

const COMPACT_ISLAND_SIZE = { width: 380, height: 76 };
const FIRED_ALERTS_STORAGE_KEY = 'redora-fired-prayer-alerts-v1';

function loadFiredPrayerAlerts(): Set<string> {
  try {
    const raw = window.localStorage.getItem(FIRED_ALERTS_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.filter((x): x is string => typeof x === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

function saveFiredPrayerAlerts(set: Set<string>, dayKey: string) {
  try {
    const kept = Array.from(set).filter((k) => k.includes(dayKey)).slice(-32);
    window.localStorage.setItem(FIRED_ALERTS_STORAGE_KEY, JSON.stringify(kept));
  } catch {
    // ignore storage errors
  }
}

function applyThemeTokens(
  theme: ReturnType<typeof resolveTheme>,
  language: 'en' | 'ar',
  island: RedoraStoreState['island'],
  isIslandWindow: boolean,
) {
  const root = document.documentElement;
  if (isIslandWindow) root.classList.add('island-window');
  root.dir = language === 'ar' ? 'rtl' : 'ltr';
  root.lang = language;
  root.classList.toggle('dark', theme.mode === 'dark');
  root.classList.toggle('light', theme.mode === 'light');
  root.style.setProperty('--bg-canvas', theme.bgCanvas);
  root.style.setProperty('--bg-surface', theme.bgSurface);
  root.style.setProperty('--bg-elevated', theme.bgElevated);
  root.style.setProperty('--bg-island', theme.bgIsland);
  root.style.setProperty('--border-subtle', theme.borderSubtle);
  root.style.setProperty('--border-strong', theme.borderStrong);
  root.style.setProperty('--text-primary', theme.textPrimary);
  root.style.setProperty('--text-secondary', theme.textSecondary);
  root.style.setProperty('--text-muted', theme.textMuted);
  root.style.setProperty('--accent', theme.accent);
  root.style.setProperty('--accent-secondary', theme.accentSecondary);
  root.style.setProperty('--accent-soft', `color-mix(in srgb, ${theme.accent} 14%, transparent)`);
  root.style.setProperty('--island-opacity', String(island.transparency));
  root.style.setProperty('--island-blur', `${island.blur}px`);
  root.style.setProperty('--island-radius', `${island.cornerRadius}px`);
  root.style.setProperty('--island-width', `${island.width}px`);
  root.style.setProperty('--island-height', `${island.height}px`);
  root.style.setProperty('--anim-speed', `${island.animationSpeed}ms`);
  root.style.setProperty('--expansion-speed', `${island.expansionSpeed}ms`);
  root.style.setProperty('--font-size-base', `${island.fontSize}px`);
}

function useCrossWindowSync() {
  const applySyncedState = useRedoraStore((s) => s.applySyncedState);

  useEffect(() => {
    const unsubBc = subscribeSyncMessages((msg) => {
      if (msg.type === 'state-patch' && msg.payload && typeof msg.payload === 'object') {
        applySyncedState(msg.payload as Partial<RedoraStoreState>);
      }
    });

    const onStorage = (e: StorageEvent) => {
      if (e.key === 'redora-desktop-store-v1') void useRedoraStore.persist.rehydrate();
    };
    window.addEventListener('storage', onStorage);

    let unlistenVis: (() => void) | null = null;
    let disposed = false;
    if (isTauriRuntime()) {
      void listenTauriEvent<boolean>('redora:island-visibility', (visible) => {
        const cur = useRedoraStore.getState().island;
        applySyncedState({
          island: {
            ...cur,
            visible: Boolean(visible),
            expanded: visible ? cur.expanded : false,
          },
        });
      }).then((fn) => {
        if (disposed) fn();
        else unlistenVis = fn;
      });
    }

    return () => {
      disposed = true;
      unsubBc();
      window.removeEventListener('storage', onStorage);
      unlistenVis?.();
    };
  }, [applySyncedState]);
}

function IslandWindowShell() {
  const { language, themeId, customTheme, island } = useRedoraStore();
  const theme = resolveTheme(themeId, customTheme);

  useCrossWindowSync();

  useEffect(() => {
    applyThemeTokens(theme, language, island, true);
  }, [language, theme, island]);

  // Shrink transparent native window to quiet pill size; grow only when expanded.
  useEffect(() => {
    const width = island.expanded ? Math.min(island.width, 760) + 24 : COMPACT_ISLAND_SIZE.width;
    const height = island.expanded ? Math.min(island.height, 420) + 56 : COMPACT_ISLAND_SIZE.height;
    void invokeTauri('set_island_size', {
      width,
      height,
      preservePosition: island.position === 'custom',
    });
  }, [island.expanded, island.width, island.height, island.position]);

  useEffect(() => {
    if (!isTauriRuntime()) return;
    void invokeTauri('set_island_always_on_top', { enabled: island.alwaysOnTop });
  }, [island.alwaysOnTop]);

  useEffect(() => {
    if (!isTauriRuntime()) return;
    void invokeTauri('set_island_click_through', { ignore: island.clickThrough && !island.expanded });
  }, [island.clickThrough, island.expanded]);

  return <DynamicIsland />;
}

export function App() {
  if (getTauriWindowLabel() === 'island') return <IslandWindowShell />;
  return <DashboardApp />;
}

function DashboardApp() {
  const {
    language,
    setLanguage,
    activeNav,
    setActiveNav,
    setSearchOpen,
    themeId,
    customTheme,
    island,
    toggleIslandVisible,
    notifications,
    addNotification,
    notificationSettings,
    pomodoro,
    tickPomodoro,
    islandTimer,
    tickIslandTimer,
    openIslandMode,
    prayer,
    location,
    updatePrayer,
    waterReminderMinutes,
  } = useRedoraStore();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const firedPrayerAlertsRef = useRef<Set<string>>(loadFiredPrayerAlerts());
  const t = getTranslations(language);
  const isAr = language === 'ar';
  const theme = resolveTheme(themeId, customTheme);
  const unreadCount = notifications.filter((n) => !n.read).length;

  useCrossWindowSync();

  useEffect(() => {
    applyThemeTokens(theme, language, island, false);
  }, [language, theme, island]);

  // Sync island window flags to Tauri 2 desktop runtime when present
  useEffect(() => {
    if (!isTauriRuntime()) return;
    void invokeTauri('set_island_always_on_top', { enabled: island.alwaysOnTop });
  }, [island.alwaysOnTop]);

  useEffect(() => {
    if (!isTauriRuntime()) return;
    void invokeTauri('set_island_click_through', { ignore: island.clickThrough && !island.expanded });
  }, [island.clickThrough, island.expanded]);

  // Attach unified Quran audio lifecycle hooks & auto-unlock audio on first user gesture
  useEffect(() => {
    audioEngine.installAutoplayUnlock();
    return initQuranAudioCoordinator();
  }, []);

  // Configurable global shortcut (default Ctrl+Alt+I) to show/hide island & Ctrl+K for Smart Search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typingInInput =
        target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);

      if (matchesShortcut(e, island.toggleShortcut)) {
        e.preventDefault();
        toggleIslandVisible();
      } else if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        setSearchOpen(true);
      } else if (e.key === 'Escape' && !typingInInput) {
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [island.toggleShortcut, toggleIslandVisible, setSearchOpen]);

  // Live Pomodoro Tick (syncs across windows via store broadcast)
  useEffect(() => {
    if (!pomodoro.running) return;
    const id = window.setInterval(() => {
      const completed = tickPomodoro();
      if (completed) {
        if (notificationSettings.soundEnabled) {
          playChime('focus', notificationSettings.soundVolume);
        }
        addNotification({
          app: 'REDORA',
          title: pomodoro.phase === 'focus' ? 'Focus session complete' : 'Break finished',
          body: pomodoro.phase === 'focus' ? 'Great work. Take a short breather.' : 'Ready for the next focus block?',
          priority: 'high',
        });
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [pomodoro.running, pomodoro.phase, tickPomodoro, notificationSettings.soundEnabled, notificationSettings.soundVolume, addNotification]);

  // Independent Island Countdown Timer Tick (syncs across windows via store broadcast)
  useEffect(() => {
    if (!islandTimer.running) return;
    const id = window.setInterval(() => {
      const done = tickIslandTimer();
      if (done) {
        if (notificationSettings.soundEnabled) {
          playChime('notification', notificationSettings.soundVolume);
        }
        addNotification({
          app: 'REDORA Timer',
          title: `${islandTimer.label} finished`,
          body: 'Your countdown timer reached 00:00.',
          priority: 'urgent',
        });
        if (island.visible) openIslandMode('timer');
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [
    islandTimer.running,
    islandTimer.label,
    island.visible,
    tickIslandTimer,
    notificationSettings.soundEnabled,
    notificationSettings.soundVolume,
    addNotification,
    openIslandMode,
  ]);

  // Keep Africa/Cairo DST offset accurate without ever overwriting user's saved city
  useEffect(() => {
    if (location.timezone !== 'Africa/Cairo') return;
    const expectedOffset = getTimezoneOffsetHours('Africa/Cairo');
    if (prayer.timezoneOffset !== expectedOffset) {
      updatePrayer({ timezoneOffset: expectedOffset });
    }
  }, [location.timezone, prayer.timezoneOffset, updatePrayer]);

  // Multi-reminder prayer notifications, automatic exact-time Adhan, catch-up window against throttling,
  // per-prayer mute, persistent local-date deduplication & media ducking
  useEffect(() => {
    const hasAnyAdhanEnabled = (['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as PrayerNameKey[]).some((k) => {
      const pref = prayer.perPrayerPrefs?.[k];
      return !pref || (pref.enabled && pref.adhanEnabled);
    });
    if (!prayer.notificationsEnabled && !prayer.autoPauseMedia && !hasAnyAdhanEnabled) return;

    const triggerAdhanForPrayer = async (
      prayerTitle: string,
      prayerTimeStr: string,
      cityLabel: string,
      pref: { enabled: boolean; soundEnabled: boolean; adhanEnabled: boolean } | undefined,
    ) => {
      // Optional native OS notification if permission was already granted by the user
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        try {
          new Notification(isAr ? `حان الآن وقت ${prayerTitle}` : `Time for ${prayerTitle}`, {
            body: `${cityLabel} · ${prayerTimeStr}`,
            tag: `redora-adhan-${prayerTimeStr}`,
          });
        } catch {
          // ignore unsupported Notification constructor environments
        }
      }

      if (pref && !pref.adhanEnabled) {
        if (prayer.autoPauseMedia) audioEngine.pause();
        return;
      }

      const fallbackChime = () => {
        if (notificationSettings.soundEnabled && (!pref || pref.soundEnabled)) {
          playChime('prayer', notificationSettings.soundVolume);
        }
      };

      const customBlob = await loadCustomAdhanBlob();
      const title = isAr ? `أذان ${prayerTitle}` : `${prayerTitle} Adhan`;
      if (customBlob) {
        const url = URL.createObjectURL(customBlob);
        await audioEngine.playAdhan(
          url,
          prayer.adhanVolume,
          { title, artist: cityLabel, isObjectUrl: true },
          fallbackChime,
        );
      } else {
        // Play verified built-in Adhan MP3 automatically even if user never uploaded a custom file
        await audioEngine.playAdhan(
          DEFAULT_ADHAN_URL,
          prayer.adhanVolume,
          { title, artist: `${cityLabel} · ${prayerTimeStr}` },
          fallbackChime,
        );
      }
    };

    const checkSchedule = () => {
      const now = new Date();
      const info = getNextPrayer(now, prayer);
      const { nowHours } = getShiftedWallClock(now, prayer.timezoneOffset);
      const dayKey = localTodayStr(now);
      const cityLabel = formatLocationShort(location, language, prayer.city);

      // 1) Pre-prayer reminders (widened to 60s window so background throttling doesn't skip them)
      const nextKey = info.next.key as PrayerNameKey;
      const nextPref = prayer.perPrayerPrefs?.[nextKey];
      const nextTitle = isAr ? info.next.nameAr : info.next.nameEn;
      const reminderList = prayer.reminderMinutes?.length ? prayer.reminderMinutes : [];
      if (prayer.notificationsEnabled && (!nextPref || nextPref.enabled)) {
        for (const mins of reminderList) {
          const remindSec = mins * 60;
          const key = `rem_${dayKey}_${nextKey}_${mins}`;
          if (
            info.remainingSeconds <= remindSec &&
            info.remainingSeconds > Math.max(0, remindSec - 60) &&
            !firedPrayerAlertsRef.current.has(key)
          ) {
            firedPrayerAlertsRef.current.add(key);
            saveFiredPrayerAlerts(firedPrayerAlertsRef.current, dayKey);
            if (notificationSettings.soundEnabled && (!nextPref || nextPref.soundEnabled)) {
              playChime('notification', notificationSettings.soundVolume);
            }
            addNotification({
              app: 'REDORA Prayer',
              title: isAr ? `تبقّى ${mins} دقيقة على ${nextTitle}` : `${mins} min until ${nextTitle}`,
              body: `${cityLabel} · ${info.next.timeStr}`,
              priority: 'high',
            });
          }
        }
      }

      // 2) Exact Adhan time check across today's full schedule with a 2-minute catch-up window
      //    so minimized windows / throttled browser tabs / brief sleep never miss the Adhan.
      for (const item of info.schedule) {
        if (!item.isActualPrayer) continue;
        const prayerKey = item.key as PrayerNameKey;
        const pref = prayer.perPrayerPrefs?.[prayerKey];
        if (pref && !pref.enabled) continue;

        const diffSec = (nowHours - item.hours) * 3600;
        const exactKey = `exact_${dayKey}_${prayerKey}`;
        if (diffSec >= -2 && diffSec <= 120 && !firedPrayerAlertsRef.current.has(exactKey)) {
          firedPrayerAlertsRef.current.add(exactKey);
          saveFiredPrayerAlerts(firedPrayerAlertsRef.current, dayKey);

          const prayerTitle = isAr ? item.nameAr : item.nameEn;
          void triggerAdhanForPrayer(prayerTitle, item.timeStr, cityLabel, pref);

          addNotification({
            app: 'REDORA Adhan',
            title: isAr ? `حان الآن وقت ${prayerTitle}` : `Time for ${prayerTitle}`,
            body: `${cityLabel} · ${item.timeStr}`,
            priority: 'urgent',
          });
          if (island.visible && island.autoExpand) {
            openIslandMode('prayer');
          }
        }
      }

      // Prune stale alert keys from previous days
      if (firedPrayerAlertsRef.current.size > 48) {
        for (const k of Array.from(firedPrayerAlertsRef.current)) {
          if (!k.includes(dayKey)) firedPrayerAlertsRef.current.delete(k);
        }
        saveFiredPrayerAlerts(firedPrayerAlertsRef.current, dayKey);
      }
    };

    // Check immediately on mount & whenever tab/window regains visibility/focus, plus every 1s
    checkSchedule();
    const id = window.setInterval(checkSchedule, 1000);
    const onWake = () => checkSchedule();
    document.addEventListener('visibilitychange', onWake);
    window.addEventListener('focus', onWake);

    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onWake);
      window.removeEventListener('focus', onWake);
    };
  }, [
    prayer,
    location,
    language,
    isAr,
    island.visible,
    island.autoExpand,
    notificationSettings.soundEnabled,
    notificationSettings.soundVolume,
    addNotification,
    openIslandMode,
  ]);

  // Hydration reminder interval
  useEffect(() => {
    if (!waterReminderMinutes || waterReminderMinutes <= 0) return;
    const id = window.setInterval(() => {
      addNotification({
        app: 'REDORA Hydration',
        title: isAr ? 'تذكير شرب الماء' : 'Hydration reminder',
        body: isAr ? 'تذكير لطيف: اشرب كوبًا من الماء.' : 'Gentle reminder: drink a glass of water.',
        priority: 'normal',
      });
    }, Math.max(15, waterReminderMinutes) * 60 * 1000);
    return () => window.clearInterval(id);
  }, [waterReminderMinutes, addNotification, isAr]);

  const navItems: { id: NavSection; label: string; icon: typeof LayoutDashboard; badge?: number }[] = [
    { id: 'companion', label: t.nav.companion, icon: Sparkles },
    { id: 'dashboard', label: t.nav.dashboard, icon: LayoutDashboard },
    { id: 'media', label: t.nav.media, icon: Music },
    { id: 'notifications', label: t.nav.notifications, icon: Bell, badge: unreadCount || undefined },
    { id: 'downloads', label: t.nav.downloads, icon: Download },
    { id: 'prayer', label: t.nav.prayer, icon: MoonStar },
    { id: 'productivity', label: t.nav.productivity, icon: Timer },
    { id: 'system', label: t.nav.system, icon: Cpu },
    { id: 'themes', label: t.nav.themes, icon: Palette },
    { id: 'settings', label: t.nav.settings, icon: Settings },
  ];

  const showAmbientBackdrop = island.showWallpaper && theme.wallpaper !== 'none';

  const renderView = () => {
    switch (activeNav) {
      case 'companion':
        return <DailyCompanionView />;
      case 'media':
        return <MediaCenterView />;
      case 'notifications':
        return <NotificationsView />;
      case 'downloads':
        return <DownloadsView />;
      case 'prayer':
        return <PrayerCenterView />;
      case 'productivity':
        return <ProductivityView />;
      case 'system':
        return <SystemMonitorView />;
      case 'themes':
        return <ThemesView />;
      case 'settings':
        return <SettingsView />;
      case 'dashboard':
      default:
        return <DashboardView />;
    }
  };

  return (
    <div className="relative min-h-screen flex" style={{ backgroundColor: 'var(--bg-canvas)' }}>
      {/* Pure CSS ambient surface glow — zero missing wallpaper files, calm editorial depth */}
      {showAmbientBackdrop && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-0 pointer-events-none"
          style={{
            background:
              theme.mode === 'light'
                ? 'radial-gradient(60% 45% at 18% 0%, color-mix(in srgb, var(--accent) 8%, transparent), transparent 70%), radial-gradient(50% 40% at 88% 12%, color-mix(in srgb, var(--accent-secondary) 8%, transparent), transparent 70%)'
                : 'radial-gradient(65% 48% at 16% -4%, color-mix(in srgb, var(--accent) 11%, transparent), transparent 70%), radial-gradient(55% 42% at 88% 10%, color-mix(in srgb, var(--accent-secondary) 9%, transparent), transparent 72%)',
          }}
        />
      )}

      {/* Floating Dynamic Island Engine (in Tauri desktop, the island lives in its own native window) */}
      {getTauriWindowLabel() !== 'main' && <DynamicIsland />}

      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar Navigation */}
      <aside
        className={`fixed lg:sticky top-0 z-40 h-screen w-[256px] shrink-0 redora-glass flex flex-col border-e transition-transform duration-200 ${
          mobileMenuOpen ? 'translate-x-0' : isAr ? 'translate-x-full lg:translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        {/* Brand Header */}
        <div className="px-5 pt-5 pb-4 flex items-center justify-between gap-2 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="flex items-center gap-2.5">
            <RedoraLogo size={32} />
            <div>
              <div className="font-display font-extrabold text-base tracking-tight leading-none" style={{ color: 'var(--text-primary)' }}>
                {t.brand}
              </div>
              <div className="text-[11px] mt-1" style={{ color: 'var(--text-muted)' }}>
                {t.tagline}
              </div>
            </div>
          </div>
          <button
            type="button"
            className="lg:hidden p-2 rounded-lg cursor-pointer"
            style={{ color: 'var(--text-muted)' }}
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search Trigger */}
        <div className="px-3 pt-3 pb-2 flex flex-col gap-2">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-xs cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
          >
            <span className="flex items-center gap-2 truncate">
              <Search className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{isAr ? 'بحث ذكي…' : 'Smart Search…'}</span>
            </span>
            <kbd className="font-mono-num text-[10px] shrink-0">Ctrl K</kbd>
          </button>

          {/* Direct Show / Hide Island Toggle */}
          <button
            type="button"
            onClick={toggleIslandVisible}
            aria-pressed={island.visible}
            className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs font-medium cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            style={{
              backgroundColor: island.visible ? 'var(--accent-soft)' : 'transparent',
              borderColor: island.visible ? 'color-mix(in srgb, var(--accent) 35%, transparent)' : 'var(--border-subtle)',
              color: island.visible ? 'var(--accent)' : 'var(--text-secondary)',
            }}
          >
            <span className="flex items-center gap-2 truncate">
              {island.visible ? <Eye className="w-3.5 h-3.5 shrink-0" /> : <EyeOff className="w-3.5 h-3.5 shrink-0" />}
              <span className="truncate">
                {island.visible
                  ? isAr
                    ? 'إخفاء الجزيرة'
                    : 'Hide Island'
                  : isAr
                    ? 'إظهار الجزيرة'
                    : 'Show Island'}
              </span>
            </span>
            <kbd className="font-mono-num text-[10px] shrink-0 opacity-75">{island.toggleShortcut}</kbd>
          </button>
        </div>

        {/* Nav Links */}
        <nav className="flex-1 overflow-y-auto redora-scroll px-3 py-1 flex flex-col gap-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveNav(item.id);
                  setMobileMenuOpen(false);
                }}
                className="w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                style={{
                  backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                  color: active ? 'var(--accent)' : 'var(--text-secondary)',
                }}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span
                    className="font-mono-num text-[10px] px-1.5 py-0.5 rounded-full font-semibold shrink-0"
                    style={{ backgroundColor: 'var(--accent)', color: '#fff' }}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Contact Card, Language Switch & Credit */}
        <div className="p-3.5 border-t flex flex-col gap-2" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="hidden lg:block">
            <ContactSection variant="sidebar" />
          </div>
          <button
            type="button"
            onClick={() => setLanguage(language === 'en' ? 'ar' : 'en')}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl border text-xs cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            style={{ borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
          >
            <Globe className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
            <span>{language === 'en' ? 'العربية (RTL)' : 'English (LTR)'}</span>
          </button>
          <p className="text-[11px] text-center" style={{ color: 'var(--text-muted)' }}>
            {t.credit}
          </p>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="relative z-10 flex-1 min-w-0 flex flex-col">
        {/* Mobile Header Trigger */}
        <div
          className={`lg:hidden flex items-center justify-between gap-2 px-4 pb-2 ${
            island.visible ? 'pt-16' : 'pt-4'
          }`}
        >
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl redora-panel text-xs font-medium cursor-pointer"
            style={{ color: 'var(--text-primary)' }}
          >
            <Menu className="w-4 h-4" />
            <span>{t.brand}</span>
          </button>
          <div className="flex items-center gap-2">
            <ContactSection variant="mobile-trigger" />
            <button
              type="button"
              onClick={toggleIslandVisible}
              className="p-2 rounded-xl redora-panel cursor-pointer"
              style={{ color: island.visible ? 'var(--accent)' : 'var(--text-secondary)' }}
              aria-label={island.visible ? (isAr ? 'إخفاء الجزيرة' : 'Hide island') : (isAr ? 'إظهار الجزيرة' : 'Show island')}
            >
              {island.visible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="p-2 rounded-xl redora-panel cursor-pointer"
              style={{ color: 'var(--text-primary)' }}
              aria-label="Search"
            >
              <Search className="w-4 h-4" />
            </button>
          </div>
        </div>

        <main
          className={`flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-8 pb-20 ${
            island.visible ? 'pt-4 lg:pt-20' : 'pt-4 lg:pt-8'
          }`}
        >
          {renderView()}
        </main>
      </div>

      {/* Global Overlays */}
      <CommandPalette />
      <OnboardingModal />

      {/* Live Workspace Brightness Dim Overlay */}
      {island.brightnessLevel < 0.99 && (
        <div
          className="fixed inset-0 z-[60] pointer-events-none transition-opacity duration-200"
          style={{
            backgroundColor: '#000000',
            opacity: Math.max(0, Math.min(0.65, 1 - island.brightnessLevel)),
          }}
        />
      )}
    </div>
  );
}

export default App;
