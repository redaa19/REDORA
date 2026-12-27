import { QuranTrackContext } from './quran';

export type Language = 'en' | 'ar';

export type IslandPosition =
  | 'top-center'
  | 'top-left'
  | 'top-right'
  | 'left-vertical'
  | 'right-vertical'
  | 'custom';

export type IslandMode =
  | 'compact'
  | 'overview'
  | 'media'
  | 'notifications'
  | 'downloads'
  | 'volume'
  | 'brightness'
  | 'microphone'
  | 'camera'
  | 'focus'
  | 'system'
  | 'actions'
  | 'battery'
  | 'timer'
  | 'prayer';

export interface IslandTimerState {
  label: string;
  totalSeconds: number;
  secondsLeft: number;
  running: boolean;
}

export type NavSection =
  | 'companion'
  | 'dashboard'
  | 'media'
  | 'notifications'
  | 'downloads'
  | 'prayer'
  | 'productivity'
  | 'system'
  | 'themes'
  | 'settings';

export type ThemeId =
  | 'redora-original'
  | 'midnight'
  | 'aurora'
  | 'galaxy'
  | 'ocean'
  | 'forest'
  | 'sakura'
  | 'cyberpunk'
  | 'minimal-white'
  | 'liquid-glass'
  | 'amoled-black'
  | 'retro'
  | 'custom';

export interface ThemeTokens {
  id: ThemeId;
  nameEn: string;
  nameAr: string;
  mode: 'dark' | 'light';
  bgCanvas: string;
  bgSurface: string;
  bgElevated: string;
  bgIsland: string;
  borderSubtle: string;
  borderStrong: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentSecondary: string;
  wallpaper: 'obsidian' | 'dawn' | 'none';
}

export interface CustomThemeConfig {
  mode: 'dark' | 'light';
  primaryBg: string;
  surfaceBg: string;
  accent: string;
  accentSecondary: string;
}

export interface IslandConfig {
  visible: boolean;
  toggleShortcut: string;
  position: IslandPosition;
  customX: number; // px from left when position === 'custom'
  customY: number; // px from top when position === 'custom'
  expanded: boolean;
  activeMode: IslandMode;
  alwaysOnTop: boolean;
  autoHide: boolean;
  autoExpand: boolean;
  clickThrough: boolean;
  autoCollapseSec: number; // 0 = disabled
  brightnessLevel: number; // 0.35 - 1.0 (workspace visual dim control)
  transparency: number; // 0.35 - 1.0
  blur: number; // 0 - 40
  cornerRadius: number; // 12 - 36
  width: number; // 460 - 840
  height: number; // 210 - 380
  animationSpeed: number; // 120 - 600 ms
  expansionSpeed: number; // 160 - 600 ms
  fontSize: number; // 12 - 16 px
  showWallpaper: boolean;
}

export type NotificationPriority = 'normal' | 'high' | 'urgent';

export interface RedoraNotification {
  id: string;
  app: string;
  title: string;
  body: string;
  timestamp: number;
  priority: NotificationPriority;
  read: boolean;
  actionUrl?: string;
}

export type DownloadStatus = 'active' | 'paused' | 'completed' | 'failed' | 'browser';

export interface DownloadItem {
  id: string;
  filename: string;
  url: string;
  status: DownloadStatus;
  receivedBytes: number;
  totalBytes: number | null;
  speedBps: number;
  startedAt: number;
  completedAt?: number;
  error?: string;
  note?: string;
}

export type PrayerMethod = 'EGYPT' | 'MAKKAH' | 'MWL' | 'ISNA' | 'KARACHI' | 'GULF';
export type AsrSchool = 'standard' | 'hanafi';
export type PrayerNameKey = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export interface PerPrayerAlertPref {
  enabled: boolean;
  soundEnabled: boolean;
  adhanEnabled: boolean;
}

export interface PrayerSettings {
  city: string;
  latitude: number;
  longitude: number;
  timezoneOffset: number; // hours from UTC
  method: PrayerMethod;
  asrSchool: AsrSchool;
  notificationsEnabled: boolean;
  autoPauseMedia: boolean;
  remindMinutesBefore: number; // kept for backward compatibility
  reminderMinutes: number[]; // multiple pre-prayer reminders, e.g. [30, 15, 10, 5]
  perPrayerPrefs: Record<PrayerNameKey, PerPrayerAlertPref>;
  adhanVolume: number; // 0..1
  adhanCustomFileName: string | null;
  adhanCustomFileSize: number | null;
  selectedReciter: string;
}

export interface TaskItem {
  id: string;
  title: string;
  completed: boolean;
  priority: 'low' | 'medium' | 'high';
  dueDate?: string;
  createdAt: number;
}

export interface NoteItem {
  id: string;
  title: string;
  content: string;
  pinned: boolean;
  updatedAt: number;
}

export interface CalendarEventItem {
  id: string;
  title: string;
  dateIso: string; // YYYY-MM-DDTHH:mm
  category: string;
}

export interface PomodoroState {
  phase: 'focus' | 'short-break' | 'long-break';
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  secondsLeft: number;
  running: boolean;
  completedToday: number;
  autoStartNext: boolean;
}

export interface DashboardWidgetConfig {
  id: 'prayer' | 'media' | 'focus' | 'tasks' | 'system' | 'weather' | 'adhkar';
  enabled: boolean;
}

export interface MediaTrackMeta {
  id: string;
  title: string;
  artist: string;
  source: 'radio' | 'local-file' | 'quran-cdn' | 'adhan';
  url: string;
  artwork?: string;
  isLive?: boolean;
  isObjectUrl?: boolean;
  /** Whether this radio stream can be played from a secure browser page without mixed-content blocking. */
  verifiedHttpsCors?: boolean;
  quranMeta?: QuranTrackContext;
}
