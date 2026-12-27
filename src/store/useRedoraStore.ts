import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  CalendarEventItem,
  CustomThemeConfig,
  DashboardWidgetConfig,
  DownloadItem,
  IslandConfig,
  IslandMode,
  IslandPosition,
  IslandTimerState,
  Language,
  NavSection,
  NoteItem,
  PerPrayerAlertPref,
  PomodoroState,
  PrayerNameKey,
  PrayerSettings,
  RedoraNotification,
  TaskItem,
  ThemeId,
} from '../types/redora';
import { playChime } from '../services/soundEffects';
import { QuranHistoryEntry, QuranPreferences, QuranRepeatMode } from '../types/quran';
import { LocationMode, UserLocationPreference } from '../types/location';
import {
  buildEgyptLocationPreference,
  createDefaultEgyptLocation,
  getCityById,
  getGovernorateById,
  getTimezoneOffsetHours,
  isValidEgyptLocation,
} from '../services/locationService';
import { broadcastSyncMessage, normalizeShortcut } from '../services/islandSync';
import { invokeTauri, isTauriRuntime } from '../services/tauriBridge';

export interface NotificationSettings {
  soundEnabled: boolean;
  soundVolume: number;
  mutedApps: string[];
  desktopApiEnabled: boolean;
}

export interface PrivacySettings {
  weatherEnabled: boolean;
  startWithWindows: boolean;
  minimizeToTray: boolean;
}

export interface RedoraStoreState {
  language: Language;
  onboardingDone: boolean;
  activeNav: NavSection;
  searchOpen: boolean;
  themeId: ThemeId;
  customTheme: CustomThemeConfig;
  island: IslandConfig;
  notifications: RedoraNotification[];
  notificationSettings: NotificationSettings;
  downloads: DownloadItem[];
  prayer: PrayerSettings;
  location: UserLocationPreference;
  quran: QuranPreferences;
  tasks: TaskItem[];
  notes: NoteItem[];
  events: CalendarEventItem[];
  pomodoro: PomodoroState;
  islandTimer: IslandTimerState;
  waterCount: number;
  waterGoal: number;
  waterReminderMinutes: number;
  waterLastResetDate: string;
  azkarProgress: Record<string, number>;
  azkarDate: string;
  widgets: DashboardWidgetConfig[];
  privacy: PrivacySettings;
  contactCollapsed: boolean;

  // Actions
  setLanguage: (lang: Language) => void;
  setOnboardingDone: (done: boolean) => void;
  setActiveNav: (nav: NavSection) => void;
  setSearchOpen: (open: boolean) => void;
  setThemeId: (id: ThemeId) => void;
  updateCustomTheme: (patch: Partial<CustomThemeConfig>) => void;
  updateIsland: (patch: Partial<IslandConfig>) => void;
  setIslandVisible: (visible: boolean) => void;
  toggleIslandVisible: () => void;
  resetIslandPosition: () => void;
  toggleIslandExpanded: () => void;
  openIslandMode: (mode: IslandMode) => void;
  updateIslandTimer: (patch: Partial<IslandTimerState>) => void;
  tickIslandTimer: () => boolean;
  startIslandTimerPreset: (minutes: number, label: string) => void;
  applySyncedState: (patch: Partial<RedoraStoreState>) => void;

  // Notifications
  addNotification: (n: Omit<RedoraNotification, 'id' | 'timestamp' | 'read'>) => void;
  markAllNotificationsRead: () => void;
  deleteNotification: (id: string) => void;
  clearNotifications: () => void;
  updateNotificationSettings: (patch: Partial<NotificationSettings>) => void;
  toggleAppMute: (app: string) => void;

  // Downloads
  addDownload: (d: DownloadItem) => void;
  updateDownload: (id: string, patch: Partial<DownloadItem>) => void;
  removeDownload: (id: string) => void;
  clearFinishedDownloads: () => void;

  // Prayer, Location & Quran
  updatePrayer: (patch: Partial<PrayerSettings>) => void;
  updatePrayerPref: (prayerKey: PrayerNameKey, patch: Partial<PerPrayerAlertPref>) => void;
  toggleReminderMinute: (minutes: number) => void;
  setEgyptLocation: (
    governorateId: string,
    cityId: string,
    mode?: Extract<LocationMode, 'egypt-manual' | 'egypt-gps'>,
  ) => boolean;
  setCustomLocation: (params: {
    labelEn: string;
    labelAr?: string;
    latitude: number;
    longitude: number;
    timezoneOffset: number;
    timezone?: string;
    mode?: Extract<LocationMode, 'international' | 'custom'>;
    method?: PrayerSettings['method'];
  }) => void;
  updateQuran: (patch: Partial<QuranPreferences>) => void;
  toggleFavoriteReciter: (reciterId: string) => void;
  toggleFavoriteSurah: (surahNumber: number) => void;
  setQuranRepeatMode: (mode: QuranRepeatMode) => void;
  recordQuranPlay: (entry: QuranHistoryEntry) => void;
  updateQuranProgress: (key: string, positionSec: number, durationSec: number) => void;

  // Azkar
  incrementAzkar: (id: string, targetCount: number) => boolean;
  resetAzkarItem: (id: string) => void;
  resetAzkarPeriod: (ids: string[]) => void;

  // Productivity
  addTask: (title: string, priority: TaskItem['priority'], dueDate?: string) => void;
  toggleTask: (id: string) => void;
  deleteTask: (id: string) => void;
  addNote: (title: string, content: string) => void;
  updateNote: (id: string, patch: Partial<NoteItem>) => void;
  deleteNote: (id: string) => void;
  addEvent: (title: string, dateIso: string, category: string) => void;
  deleteEvent: (id: string) => void;
  updatePomodoro: (patch: Partial<PomodoroState>) => void;
  tickPomodoro: () => boolean;
  resetPomodoroPhase: (phase?: PomodoroState['phase']) => void;
  adjustWater: (delta: number) => void;
  setWaterGoal: (goal: number) => void;
  setWaterReminderMinutes: (mins: number) => void;

  // Widgets & Privacy
  toggleWidget: (id: DashboardWidgetConfig['id']) => void;
  moveWidget: (id: DashboardWidgetConfig['id'], direction: 'up' | 'down') => void;
  updatePrivacy: (patch: Partial<PrivacySettings>) => void;
  setContactCollapsed: (collapsed: boolean) => void;
  toggleContactCollapsed: () => void;

  // Config Backup / Reset
  exportConfig: () => string;
  importConfig: (jsonStr: string) => boolean;
  resetAllSettings: () => void;
}

const uid = (prefix: string) => `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

/** Local calendar date YYYY-MM-DD (avoids UTC drift around midnight for Egypt & other timezones). */
export const localTodayStr = (now = new Date()): string => {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

let suppressSync = false;
function emitSync(patch: Partial<RedoraStoreState>) {
  if (suppressSync) return;
  broadcastSyncMessage('state-patch', patch);
}

const DEFAULT_ISLAND: IslandConfig = {
  visible: true,
  toggleShortcut: 'Ctrl+Alt+I',
  position: 'top-center',
  customX: 320,
  customY: 16,
  expanded: false,
  activeMode: 'overview',
  alwaysOnTop: true,
  autoHide: false,
  autoExpand: true,
  clickThrough: false,
  autoCollapseSec: 8,
  brightnessLevel: 1,
  transparency: 0.9,
  blur: 24,
  cornerRadius: 28,
  width: 720,
  height: 310,
  animationSpeed: 240,
  expansionSpeed: 300,
  fontSize: 14,
  showWallpaper: true,
};

const DEFAULT_CUSTOM_THEME: CustomThemeConfig = {
  mode: 'dark',
  primaryBg: '#0a0b0e',
  surfaceBg: '#12141a',
  accent: '#d94c3f',
  accentSecondary: '#c98a4b',
};

const DEFAULT_LOCATION: UserLocationPreference = createDefaultEgyptLocation();

const DEFAULT_PRAYER_PREF: PerPrayerAlertPref = {
  enabled: true,
  soundEnabled: true,
  adhanEnabled: true,
};

const DEFAULT_PRAYER_PREFS: Record<PrayerNameKey, PerPrayerAlertPref> = {
  fajr: { ...DEFAULT_PRAYER_PREF },
  dhuhr: { ...DEFAULT_PRAYER_PREF },
  asr: { ...DEFAULT_PRAYER_PREF },
  maghrib: { ...DEFAULT_PRAYER_PREF },
  isha: { ...DEFAULT_PRAYER_PREF },
};

const DEFAULT_PRAYER: PrayerSettings = {
  city: 'Downtown Cairo',
  latitude: 30.0444,
  longitude: 31.2357,
  timezoneOffset: getTimezoneOffsetHours('Africa/Cairo'),
  method: 'EGYPT',
  asrSchool: 'standard',
  notificationsEnabled: true,
  autoPauseMedia: false,
  remindMinutesBefore: 10,
  reminderMinutes: [15, 5],
  perPrayerPrefs: DEFAULT_PRAYER_PREFS,
  adhanVolume: 0.8,
  adhanCustomFileName: null,
  adhanCustomFileSize: null,
  selectedReciter: 'ar.alafasy',
};

const DEFAULT_QURAN: QuranPreferences = {
  selectedReciterId: 'mishary-alafasy',
  selectedMoshafId: null,
  favoriteReciters: ['mishary-alafasy', 'abdulbasit-abdulsamad'],
  favoriteSurahs: [1, 18, 36, 55, 67],
  recentlyPlayed: [],
  lastPlayed: null,
  repeatMode: 'continuous',
  autoExpandIsland: true,
};

const VALID_ISLAND_MODES: ReadonlySet<IslandMode> = new Set<IslandMode>([
  'compact',
  'overview',
  'media',
  'notifications',
  'downloads',
  'volume',
  'brightness',
  'microphone',
  'camera',
  'focus',
  'system',
  'actions',
  'battery',
  'timer',
  'prayer',
]);

const VALID_WIDGET_IDS: ReadonlySet<DashboardWidgetConfig['id']> = new Set<DashboardWidgetConfig['id']>([
  'prayer',
  'media',
  'focus',
  'tasks',
  'system',
  'weather',
  'adhkar',
]);

const sanitizeIslandMode = (mode: unknown): IslandMode =>
  typeof mode === 'string' && VALID_ISLAND_MODES.has(mode as IslandMode)
    ? (mode as IslandMode)
    : 'overview';

const sanitizeWidgets = (input: unknown, fallback: DashboardWidgetConfig[]): DashboardWidgetConfig[] => {
  if (!Array.isArray(input)) return fallback;
  const filtered = input.filter(
    (w): w is DashboardWidgetConfig =>
      Boolean(w) &&
      typeof w === 'object' &&
      VALID_WIDGET_IDS.has((w as DashboardWidgetConfig).id) &&
      typeof (w as DashboardWidgetConfig).enabled === 'boolean',
  );
  return filtered.length > 0 ? filtered : fallback;
};

const mergePrayerSettings = (raw: Partial<PrayerSettings> | undefined): PrayerSettings => {
  const incomingPrefs = raw?.perPrayerPrefs;
  const perPrayerPrefs: Record<PrayerNameKey, PerPrayerAlertPref> = {
    fajr: { ...DEFAULT_PRAYER_PREF, ...(incomingPrefs?.fajr ?? {}) },
    dhuhr: { ...DEFAULT_PRAYER_PREF, ...(incomingPrefs?.dhuhr ?? {}) },
    asr: { ...DEFAULT_PRAYER_PREF, ...(incomingPrefs?.asr ?? {}) },
    maghrib: { ...DEFAULT_PRAYER_PREF, ...(incomingPrefs?.maghrib ?? {}) },
    isha: { ...DEFAULT_PRAYER_PREF, ...(incomingPrefs?.isha ?? {}) },
  };
  const reminderMinutes = Array.isArray(raw?.reminderMinutes)
    ? Array.from(
        new Set(
          raw.reminderMinutes
            .map((n) => Math.round(Number(n)))
            .filter((n) => Number.isFinite(n) && n > 0 && n <= 120),
        ),
      ).sort((a, b) => b - a)
    : typeof raw?.remindMinutesBefore === 'number' && raw.remindMinutesBefore > 0
      ? [raw.remindMinutesBefore]
      : DEFAULT_PRAYER.reminderMinutes;

  return {
    ...DEFAULT_PRAYER,
    ...(raw || {}),
    asrSchool: raw?.asrSchool === 'hanafi' ? 'hanafi' : 'standard',
    reminderMinutes,
    perPrayerPrefs,
    adhanVolume:
      typeof raw?.adhanVolume === 'number'
        ? Math.max(0, Math.min(1, raw.adhanVolume))
        : DEFAULT_PRAYER.adhanVolume,
  };
};

const DEFAULT_WIDGETS: DashboardWidgetConfig[] = [
  { id: 'prayer', enabled: true },
  { id: 'focus', enabled: true },
  { id: 'media', enabled: true },
  { id: 'tasks', enabled: true },
  { id: 'system', enabled: true },
  { id: 'weather', enabled: true },
  { id: 'adhkar', enabled: true },
];

const DEFAULT_PRIVACY: PrivacySettings = {
  weatherEnabled: false,
  startWithWindows: true,
  minimizeToTray: true,
};

const DEFAULT_NOTIF_SETTINGS: NotificationSettings = {
  soundEnabled: true,
  soundVolume: 0.25,
  mutedApps: [],
  desktopApiEnabled: false,
};

export const useRedoraStore = create<RedoraStoreState>()(
  persist(
    (set, get) => ({
      language: 'en',
      onboardingDone: false,
      activeNav: 'dashboard',
      searchOpen: false,
      themeId: 'redora-original',
      customTheme: DEFAULT_CUSTOM_THEME,
      island: DEFAULT_ISLAND,
      notifications: [
        {
          id: 'welcome_notif',
          app: 'REDORA',
          title: 'Welcome to REDORA',
          body: 'Press Ctrl + Alt + I to toggle the floating island, or Ctrl + K for Smart Search.',
          timestamp: Date.now(),
          priority: 'normal',
          read: false,
        },
      ],
      notificationSettings: DEFAULT_NOTIF_SETTINGS,
      downloads: [],
      prayer: DEFAULT_PRAYER,
      location: DEFAULT_LOCATION,
      quran: DEFAULT_QURAN,
      tasks: [],
      notes: [],
      events: [],
      pomodoro: {
        phase: 'focus',
        focusMinutes: 25,
        shortBreakMinutes: 5,
        longBreakMinutes: 15,
        secondsLeft: 25 * 60,
        running: false,
        completedToday: 0,
        autoStartNext: false,
      },
      islandTimer: {
        label: 'Quick Timer',
        totalSeconds: 300,
        secondsLeft: 300,
        running: false,
      },
      waterCount: 0,
      waterGoal: 8,
      waterReminderMinutes: 60,
      waterLastResetDate: localTodayStr(),
      azkarProgress: {},
      azkarDate: localTodayStr(),
      widgets: DEFAULT_WIDGETS,
      privacy: DEFAULT_PRIVACY,
      contactCollapsed: false,

      setContactCollapsed: (collapsed) => set({ contactCollapsed: Boolean(collapsed) }),
      toggleContactCollapsed: () => set((s) => ({ contactCollapsed: !s.contactCollapsed })),

      applySyncedState: (patch) => {
        suppressSync = true;
        try {
          set((s) => ({
            ...s,
            ...patch,
            island: patch.island ? { ...s.island, ...patch.island } : s.island,
            customTheme: patch.customTheme ? { ...s.customTheme, ...patch.customTheme } : s.customTheme,
            islandTimer: patch.islandTimer ? { ...s.islandTimer, ...patch.islandTimer } : s.islandTimer,
            pomodoro: patch.pomodoro ? { ...s.pomodoro, ...patch.pomodoro } : s.pomodoro,
            prayer: patch.prayer ? mergePrayerSettings({ ...s.prayer, ...patch.prayer }) : s.prayer,
            notificationSettings: patch.notificationSettings
              ? { ...s.notificationSettings, ...patch.notificationSettings }
              : s.notificationSettings,
          }));
        } finally {
          suppressSync = false;
        }
      },

      setLanguage: (language) => {
        set({ language });
        emitSync({ language });
      },
      setOnboardingDone: (onboardingDone) => set({ onboardingDone }),
      setActiveNav: (activeNav) => set({ activeNav }),
      setSearchOpen: (searchOpen) => set({ searchOpen }),
      setThemeId: (themeId) => {
        set({ themeId });
        emitSync({ themeId });
      },
      updateCustomTheme: (patch) => {
        const customTheme = { ...get().customTheme, ...patch };
        set({ customTheme });
        emitSync({ customTheme });
      },
      updateIsland: (patch) => {
        const normalizedPatch =
          patch.toggleShortcut !== undefined
            ? { ...patch, toggleShortcut: normalizeShortcut(patch.toggleShortcut) }
            : patch;
        const island = { ...get().island, ...normalizedPatch };
        set({ island });
        emitSync({ island });
      },
      setIslandVisible: (visible) => {
        const island = {
          ...get().island,
          visible,
          expanded: visible ? get().island.expanded : false,
        };
        set({ island });
        emitSync({ island });
        if (isTauriRuntime()) {
          void invokeTauri('set_island_visible', { visible });
        }
      },
      toggleIslandVisible: () => {
        get().setIslandVisible(!get().island.visible);
      },
      resetIslandPosition: () => {
        const island: IslandConfig = {
          ...get().island,
          position: 'top-center',
          customX: 320,
          customY: 16,
        };
        set({ island });
        emitSync({ island });
        if (isTauriRuntime()) {
          void invokeTauri('reset_island_position');
        }
      },
      toggleIslandExpanded: () => {
        const s = get();
        if (!s.island.visible) {
          s.setIslandVisible(true);
          return;
        }
        const island = { ...s.island, expanded: !s.island.expanded };
        set({ island });
        emitSync({ island });
      },
      openIslandMode: (activeMode) => {
        const island = { ...get().island, visible: true, expanded: true, activeMode };
        set({ island });
        emitSync({ island });
        if (isTauriRuntime()) {
          void invokeTauri('set_island_visible', { visible: true });
        }
      },
      updateIslandTimer: (patch) => {
        const islandTimer = { ...get().islandTimer, ...patch };
        set({ islandTimer });
        emitSync({ islandTimer });
      },
      tickIslandTimer: () => {
        const tm = get().islandTimer;
        if (!tm.running) return false;
        const next: IslandTimerState =
          tm.secondsLeft > 1
            ? { ...tm, secondsLeft: tm.secondsLeft - 1 }
            : { ...tm, secondsLeft: 0, running: false };
        set({ islandTimer: next });
        emitSync({ islandTimer: next });
        return tm.secondsLeft <= 1;
      },
      startIslandTimerPreset: (minutes, label) => {
        const secs = Math.max(10, Math.round(minutes * 60));
        const islandTimer: IslandTimerState = {
          label,
          totalSeconds: secs,
          secondsLeft: secs,
          running: true,
        };
        set({ islandTimer });
        emitSync({ islandTimer });
      },

      addNotification: (n) => {
        const { notificationSettings, island } = get();
        if (notificationSettings.mutedApps.includes(n.app)) return;
        const entry: RedoraNotification = {
          ...n,
          id: uid('notif'),
          timestamp: Date.now(),
          read: false,
        };
        const notifications = [entry, ...get().notifications].slice(0, 100);
        const nextIsland =
          island.visible && island.autoExpand && n.priority === 'urgent'
            ? { ...island, expanded: true, activeMode: 'notifications' as IslandMode }
            : island;
        set({ notifications, island: nextIsland });
        emitSync({ notifications, island: nextIsland });
        if (notificationSettings.soundEnabled) {
          playChime('notification', notificationSettings.soundVolume);
        }
        if (
          notificationSettings.desktopApiEnabled &&
          typeof Notification !== 'undefined' &&
          Notification.permission === 'granted'
        ) {
          try {
            new Notification(`${n.app} — ${n.title}`, { body: n.body });
          } catch {
            // iframe may restrict Notification constructor
          }
        }
      },
      markAllNotificationsRead: () => {
        const notifications = get().notifications.map((n) => ({ ...n, read: true }));
        set({ notifications });
        emitSync({ notifications });
      },
      deleteNotification: (id) => {
        const notifications = get().notifications.filter((n) => n.id !== id);
        set({ notifications });
        emitSync({ notifications });
      },
      clearNotifications: () => {
        set({ notifications: [] });
        emitSync({ notifications: [] });
      },
      updateNotificationSettings: (patch) => {
        const notificationSettings = { ...get().notificationSettings, ...patch };
        set({ notificationSettings });
        emitSync({ notificationSettings });
      },
      toggleAppMute: (app) => {
        const muted = get().notificationSettings.mutedApps;
        const next = muted.includes(app) ? muted.filter((a) => a !== app) : [...muted, app];
        const notificationSettings = { ...get().notificationSettings, mutedApps: next };
        set({ notificationSettings });
        emitSync({ notificationSettings });
      },

      addDownload: (d) => set((s) => ({ downloads: [d, ...s.downloads] })),
      updateDownload: (id, patch) =>
        set((s) => ({ downloads: s.downloads.map((d) => (d.id === id ? { ...d, ...patch } : d)) })),
      removeDownload: (id) => set((s) => ({ downloads: s.downloads.filter((d) => d.id !== id) })),
      clearFinishedDownloads: () =>
        set((s) => ({ downloads: s.downloads.filter((d) => d.status === 'active' || d.status === 'paused') })),

      updatePrayer: (patch) => {
        const prayer = mergePrayerSettings({ ...get().prayer, ...patch });
        set({ prayer });
        emitSync({ prayer });
      },
      updatePrayerPref: (prayerKey, patch) => {
        const cur = get().prayer;
        const prayer: PrayerSettings = {
          ...cur,
          perPrayerPrefs: {
            ...cur.perPrayerPrefs,
            [prayerKey]: { ...cur.perPrayerPrefs[prayerKey], ...patch },
          },
        };
        set({ prayer });
        emitSync({ prayer });
      },
      toggleReminderMinute: (minutes) => {
        const cur = get().prayer;
        const exists = cur.reminderMinutes.includes(minutes);
        const reminderMinutes = exists
          ? cur.reminderMinutes.filter((m) => m !== minutes)
          : [...cur.reminderMinutes, minutes].sort((a, b) => b - a);
        const prayer: PrayerSettings = {
          ...cur,
          reminderMinutes,
          remindMinutesBefore: reminderMinutes[0] ?? 0,
        };
        set({ prayer });
        emitSync({ prayer });
      },
      setEgyptLocation: (governorateId, cityId, mode = 'egypt-manual') => {
        const gov = getGovernorateById(governorateId);
        const city = getCityById(governorateId, cityId);
        if (!gov || !city) return false;
        const nextLoc = buildEgyptLocationPreference(gov, city, mode);
        const tzOffset = getTimezoneOffsetHours('Africa/Cairo');
        const prayer: PrayerSettings = {
          ...get().prayer,
          city: city.nameEn,
          latitude: city.latitude,
          longitude: city.longitude,
          timezoneOffset: tzOffset,
          method: get().prayer.method === 'EGYPT' ? 'EGYPT' : get().prayer.method,
        };
        set({ location: nextLoc, prayer });
        emitSync({ location: nextLoc, prayer });
        return true;
      },
      setCustomLocation: ({
        labelEn,
        labelAr,
        latitude,
        longitude,
        timezoneOffset,
        timezone = 'UTC',
        mode = 'custom',
        method,
      }) => {
        if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return;
        const location: UserLocationPreference = {
          mode,
          governorateId: null,
          cityId: null,
          labelEn,
          labelAr: labelAr ?? labelEn,
          governorateNameEn: null,
          governorateNameAr: null,
          cityNameEn: labelEn,
          cityNameAr: labelAr ?? labelEn,
          latitude,
          longitude,
          timezone,
          updatedAt: Date.now(),
        };
        const prayer: PrayerSettings = {
          ...get().prayer,
          city: labelEn,
          latitude,
          longitude,
          timezoneOffset,
          ...(method ? { method } : {}),
        };
        set({ location, prayer });
        emitSync({ location, prayer });
      },
      updateQuran: (patch) => set((s) => ({ quran: { ...s.quran, ...patch } })),
      toggleFavoriteReciter: (reciterId) =>
        set((s) => {
          const exists = s.quran.favoriteReciters.includes(reciterId);
          return {
            quran: {
              ...s.quran,
              favoriteReciters: exists
                ? s.quran.favoriteReciters.filter((id) => id !== reciterId)
                : [reciterId, ...s.quran.favoriteReciters],
            },
          };
        }),
      toggleFavoriteSurah: (surahNumber) =>
        set((s) => {
          const exists = s.quran.favoriteSurahs.includes(surahNumber);
          return {
            quran: {
              ...s.quran,
              favoriteSurahs: exists
                ? s.quran.favoriteSurahs.filter((n) => n !== surahNumber)
                : [...s.quran.favoriteSurahs, surahNumber].sort((a, b) => a - b),
            },
          };
        }),
      setQuranRepeatMode: (repeatMode) =>
        set((s) => ({ quran: { ...s.quran, repeatMode } })),
      recordQuranPlay: (entry) =>
        set((s) => {
          const rest = s.quran.recentlyPlayed.filter((r) => r.key !== entry.key);
          return {
            quran: {
              ...s.quran,
              lastPlayed: entry,
              selectedReciterId: entry.reciterId,
              selectedMoshafId: entry.moshafId,
              recentlyPlayed: [entry, ...rest].slice(0, 24),
            },
          };
        }),
      updateQuranProgress: (key, positionSec, durationSec) =>
        set((s) => {
          const last =
            s.quran.lastPlayed && s.quran.lastPlayed.key === key
              ? { ...s.quran.lastPlayed, positionSec, durationSec }
              : s.quran.lastPlayed;
          const recent = s.quran.recentlyPlayed.map((item) =>
            item.key === key ? { ...item, positionSec, durationSec } : item,
          );
          return {
            quran: {
              ...s.quran,
              lastPlayed: last,
              recentlyPlayed: recent,
            },
          };
        }),

      incrementAzkar: (id, targetCount) => {
        const curToday = localTodayStr();
        const baseMap = get().azkarDate === curToday ? get().azkarProgress : {};
        const prev = baseMap[id] ?? 0;
        const nextVal = Math.min(targetCount, prev + 1);
        set({
          azkarDate: curToday,
          azkarProgress: { ...baseMap, [id]: nextVal },
        });
        return prev < targetCount && nextVal >= targetCount;
      },
      resetAzkarItem: (id) => {
        const curToday = localTodayStr();
        const baseMap = get().azkarDate === curToday ? get().azkarProgress : {};
        const copy = { ...baseMap };
        delete copy[id];
        set({ azkarDate: curToday, azkarProgress: copy });
      },
      resetAzkarPeriod: (ids) => {
        const curToday = localTodayStr();
        const baseMap = get().azkarDate === curToday ? get().azkarProgress : {};
        const copy = { ...baseMap };
        ids.forEach((id) => delete copy[id]);
        set({ azkarDate: curToday, azkarProgress: copy });
      },

      addTask: (title, priority, dueDate) => {
        if (!title.trim()) return;
        set((s) => ({
          tasks: [
            { id: uid('task'), title: title.trim(), completed: false, priority, dueDate, createdAt: Date.now() },
            ...s.tasks,
          ],
        }));
      },
      toggleTask: (id) =>
        set((s) => ({
          tasks: s.tasks.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)),
        })),
      deleteTask: (id) => set((s) => ({ tasks: s.tasks.filter((t) => t.id !== id) })),

      addNote: (title, content) =>
        set((s) => ({
          notes: [
            { id: uid('note'), title: title.trim() || 'Untitled Note', content, pinned: false, updatedAt: Date.now() },
            ...s.notes,
          ],
        })),
      updateNote: (id, patch) =>
        set((s) => ({
          notes: s.notes.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: Date.now() } : n)),
        })),
      deleteNote: (id) => set((s) => ({ notes: s.notes.filter((n) => n.id !== id) })),

      addEvent: (title, dateIso, category) => {
        if (!title.trim() || !dateIso) return;
        set((s) => ({
          events: [{ id: uid('evt'), title: title.trim(), dateIso, category }, ...s.events].sort(
            (a, b) => a.dateIso.localeCompare(b.dateIso),
          ),
        }));
      },
      deleteEvent: (id) => set((s) => ({ events: s.events.filter((e) => e.id !== id) })),

      updatePomodoro: (patch) => {
        const pomodoro = { ...get().pomodoro, ...patch };
        set({ pomodoro });
        emitSync({ pomodoro });
      },
      tickPomodoro: () => {
        const p = get().pomodoro;
        if (!p.running) return false;
        if (p.secondsLeft > 1) {
          const pomodoro = { ...p, secondsLeft: p.secondsLeft - 1 };
          set({ pomodoro });
          emitSync({ pomodoro });
          return false;
        }
        const nextPhase = p.phase === 'focus' ? 'short-break' : 'focus';
        const nextMinutes = nextPhase === 'focus' ? p.focusMinutes : p.shortBreakMinutes;
        const pomodoro: PomodoroState = {
          ...p,
          phase: nextPhase,
          secondsLeft: nextMinutes * 60,
          running: p.autoStartNext,
          completedToday: p.phase === 'focus' ? p.completedToday + 1 : p.completedToday,
        };
        set({ pomodoro });
        emitSync({ pomodoro });
        return true;
      },
      resetPomodoroPhase: (phase) => {
        const s = get();
        const target = phase ?? s.pomodoro.phase;
        const mins =
          target === 'focus'
            ? s.pomodoro.focusMinutes
            : target === 'short-break'
              ? s.pomodoro.shortBreakMinutes
              : s.pomodoro.longBreakMinutes;
        const pomodoro: PomodoroState = { ...s.pomodoro, phase: target, secondsLeft: mins * 60, running: false };
        set({ pomodoro });
        emitSync({ pomodoro });
      },

      adjustWater: (delta) =>
        set((s) => {
          const curToday = localTodayStr();
          const base = s.waterLastResetDate === curToday ? s.waterCount : 0;
          return {
            waterCount: Math.max(0, Math.min(30, base + delta)),
            waterLastResetDate: curToday,
          };
        }),
      setWaterGoal: (waterGoal) => set({ waterGoal: Math.max(1, Math.min(20, waterGoal)) }),
      setWaterReminderMinutes: (waterReminderMinutes) =>
        set({ waterReminderMinutes: Math.max(15, Math.min(240, waterReminderMinutes)) }),

      toggleWidget: (id) =>
        set((s) => ({
          widgets: s.widgets.map((w) => (w.id === id ? { ...w, enabled: !w.enabled } : w)),
        })),
      moveWidget: (id, direction) =>
        set((s) => {
          const idx = s.widgets.findIndex((w) => w.id === id);
          if (idx === -1) return s;
          const target = direction === 'up' ? idx - 1 : idx + 1;
          if (target < 0 || target >= s.widgets.length) return s;
          const copy = [...s.widgets];
          const [moved] = copy.splice(idx, 1);
          copy.splice(target, 0, moved);
          return { widgets: copy };
        }),
      updatePrivacy: (patch) => set((s) => ({ privacy: { ...s.privacy, ...patch } })),

      exportConfig: () => {
        const s = get();
        return JSON.stringify(
          {
            exportedAt: new Date().toISOString(),
            version: '1.1.0',
            language: s.language,
            themeId: s.themeId,
            customTheme: s.customTheme,
            island: s.island,
            islandTimer: s.islandTimer,
            prayer: s.prayer,
            location: s.location,
            quran: s.quran,
            notificationSettings: s.notificationSettings,
            privacy: s.privacy,
            widgets: s.widgets,
          },
          null,
          2,
        );
      },
      importConfig: (jsonStr) => {
        try {
          const parsed = JSON.parse(jsonStr);
          if (!parsed || typeof parsed !== 'object') return false;
          set((s) => ({
            language: parsed.language === 'ar' || parsed.language === 'en' ? parsed.language : s.language,
            themeId: typeof parsed.themeId === 'string' ? (parsed.themeId as ThemeId) : s.themeId,
            customTheme: parsed.customTheme ? { ...s.customTheme, ...parsed.customTheme } : s.customTheme,
            island: parsed.island
              ? {
                  ...DEFAULT_ISLAND,
                  ...s.island,
                  ...parsed.island,
                  expanded: false,
                  toggleShortcut: normalizeShortcut(parsed.island.toggleShortcut ?? s.island.toggleShortcut),
                  activeMode: sanitizeIslandMode(parsed.island.activeMode ?? s.island.activeMode),
                }
              : s.island,
            islandTimer: parsed.islandTimer
              ? { ...s.islandTimer, ...parsed.islandTimer, running: false }
              : s.islandTimer,
            prayer: parsed.prayer ? mergePrayerSettings({ ...s.prayer, ...parsed.prayer }) : s.prayer,
            location:
              parsed.location && isValidEgyptLocation(parsed.location)
                ? { ...s.location, ...parsed.location }
                : s.location,
            quran: parsed.quran ? { ...DEFAULT_QURAN, ...s.quran, ...parsed.quran } : s.quran,
            notificationSettings: parsed.notificationSettings
              ? { ...s.notificationSettings, ...parsed.notificationSettings }
              : s.notificationSettings,
            privacy: parsed.privacy
              ? {
                  weatherEnabled:
                    typeof parsed.privacy.weatherEnabled === 'boolean'
                      ? parsed.privacy.weatherEnabled
                      : s.privacy.weatherEnabled,
                  startWithWindows:
                    typeof parsed.privacy.startWithWindows === 'boolean'
                      ? parsed.privacy.startWithWindows
                      : s.privacy.startWithWindows,
                  minimizeToTray:
                    typeof parsed.privacy.minimizeToTray === 'boolean'
                      ? parsed.privacy.minimizeToTray
                      : s.privacy.minimizeToTray,
                }
              : s.privacy,
            widgets: sanitizeWidgets(parsed.widgets, s.widgets),
          }));
          return true;
        } catch {
          return false;
        }
      },
      resetAllSettings: () => {
        set({
          language: 'en',
          themeId: 'redora-original',
          customTheme: DEFAULT_CUSTOM_THEME,
          island: DEFAULT_ISLAND,
          islandTimer: {
            label: 'Quick Timer',
            totalSeconds: 300,
            secondsLeft: 300,
            running: false,
          },
          prayer: DEFAULT_PRAYER,
          location: DEFAULT_LOCATION,
          notificationSettings: DEFAULT_NOTIF_SETTINGS,
          privacy: DEFAULT_PRIVACY,
          widgets: DEFAULT_WIDGETS,
        });
        emitSync({
          language: 'en',
          themeId: 'redora-original',
          customTheme: DEFAULT_CUSTOM_THEME,
          island: DEFAULT_ISLAND,
          prayer: DEFAULT_PRAYER,
          location: DEFAULT_LOCATION,
          notificationSettings: DEFAULT_NOTIF_SETTINGS,
        });
      },
    }),
    {
      name: 'redora-desktop-store-v1',
      partialize: (s) => ({
        language: s.language,
        onboardingDone: s.onboardingDone,
        themeId: s.themeId,
        customTheme: s.customTheme,
        island: { ...s.island, expanded: false },
        notifications: s.notifications,
        notificationSettings: s.notificationSettings,
        downloads: s.downloads,
        prayer: s.prayer,
        location: s.location,
        quran: s.quran,
        tasks: s.tasks,
        notes: s.notes,
        events: s.events,
        pomodoro: { ...s.pomodoro, running: false },
        islandTimer: { ...s.islandTimer, running: false },
        waterCount: s.waterCount,
        waterGoal: s.waterGoal,
        waterReminderMinutes: s.waterReminderMinutes,
        waterLastResetDate: s.waterLastResetDate,
        azkarProgress: s.azkarProgress,
        azkarDate: s.azkarDate,
        widgets: s.widgets,
        privacy: s.privacy,
        contactCollapsed: s.contactCollapsed,
      }),
      merge: (persistedState, currentState) => {
        const persisted = (persistedState as Partial<RedoraStoreState>) || {};
        const curToday = localTodayStr();
        return {
          ...currentState,
          ...persisted,
          island: {
            ...DEFAULT_ISLAND,
            ...(persisted.island || {}),
            // Never auto-expand the island on page load.
            expanded: false,
            visible: typeof persisted.island?.visible === 'boolean' ? persisted.island.visible : true,
            toggleShortcut: normalizeShortcut(persisted.island?.toggleShortcut),
            activeMode: sanitizeIslandMode(persisted.island?.activeMode),
          },
          customTheme: {
            ...DEFAULT_CUSTOM_THEME,
            ...(persisted.customTheme || {}),
          },
          prayer: mergePrayerSettings(persisted.prayer),
          location:
            persisted.location && isValidEgyptLocation(persisted.location)
              ? {
                  ...DEFAULT_LOCATION,
                  ...persisted.location,
                }
              : persisted.prayer && typeof persisted.prayer.latitude === 'number' && typeof persisted.prayer.longitude === 'number'
                ? {
                    mode: persisted.prayer.city === 'Cairo' ? 'egypt-manual' : 'custom',
                    governorateId: persisted.prayer.city === 'Cairo' ? 'cairo' : null,
                    cityId: persisted.prayer.city === 'Cairo' ? 'cairo-downtown' : null,
                    labelEn: persisted.prayer.city,
                    labelAr: persisted.prayer.city,
                    governorateNameEn: persisted.prayer.city === 'Cairo' ? 'Cairo' : null,
                    governorateNameAr: persisted.prayer.city === 'Cairo' ? 'القاهرة' : null,
                    cityNameEn: persisted.prayer.city,
                    cityNameAr: persisted.prayer.city,
                    latitude: persisted.prayer.latitude,
                    longitude: persisted.prayer.longitude,
                    timezone: 'Africa/Cairo',
                    updatedAt: Date.now(),
                  }
                : DEFAULT_LOCATION,
          quran: {
            ...DEFAULT_QURAN,
            ...(persisted.quran || {}),
          },
          azkarDate: persisted.azkarDate === curToday ? curToday : curToday,
          azkarProgress: persisted.azkarDate === curToday ? persisted.azkarProgress || {} : {},
          widgets: sanitizeWidgets(persisted.widgets, DEFAULT_WIDGETS),
          privacy: {
            weatherEnabled:
              typeof persisted.privacy?.weatherEnabled === 'boolean'
                ? persisted.privacy.weatherEnabled
                : DEFAULT_PRIVACY.weatherEnabled,
            startWithWindows:
              typeof persisted.privacy?.startWithWindows === 'boolean'
                ? persisted.privacy.startWithWindows
                : DEFAULT_PRIVACY.startWithWindows,
            minimizeToTray:
              typeof persisted.privacy?.minimizeToTray === 'boolean'
                ? persisted.privacy.minimizeToTray
                : DEFAULT_PRIVACY.minimizeToTray,
          },
          contactCollapsed:
            typeof persisted.contactCollapsed === 'boolean'
              ? persisted.contactCollapsed
              : false,
          notificationSettings: {
            ...DEFAULT_NOTIF_SETTINGS,
            ...(persisted.notificationSettings || {}),
          },
          islandTimer: {
            ...currentState.islandTimer,
            ...(persisted.islandTimer || {}),
            running: false,
          },
        };
      },
    },
  ),
);

export type { IslandPosition };
