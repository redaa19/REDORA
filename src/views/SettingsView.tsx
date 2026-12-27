import { useEffect, useRef, useState } from 'react';
import {
  Crosshair,
  Download,
  Eye,
  EyeOff,
  Globe,
  Keyboard,
  MapPin,
  RotateCcw,
  Shield,
  Terminal,
  Upload,
} from 'lucide-react';
import { useRedoraStore } from '../store/useRedoraStore';
import { triggerDownloadFile } from '../utils/openSafe';
import { EgyptLocationSelector } from '../components/location/EgyptLocationSelector';
import { RedoraLogo } from '../components/RedoraLogo';
import { formatShortcutEvent } from '../services/islandSync';

type SettingsTab =
  | 'general'
  | 'location'
  | 'island'
  | 'privacy'
  | 'shortcuts'
  | 'desktop'
  | 'about';

export function SettingsView() {
  const {
    language,
    setLanguage,
    island,
    updateIsland,
    setIslandVisible,
    resetIslandPosition,
    privacy,
    updatePrivacy,
    exportConfig,
    importConfig,
    resetAllSettings,
    setActiveNav,
  } = useRedoraStore();

  const isAr = language === 'ar';
  const [tab, setTab] = useState<SettingsTab>('general');
  const [confirmReset, setConfirmReset] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [recordingShortcut, setRecordingShortcut] = useState(false);
  const importRef = useRef<HTMLInputElement>(null);

  // Capture custom keyboard shortcut when recording is active
  useEffect(() => {
    if (!recordingShortcut) return;
    const onKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.key === 'Escape') {
        setRecordingShortcut(false);
        return;
      }
      const combo = formatShortcutEvent(e);
      if (combo) {
        updateIsland({ toggleShortcut: combo });
        setRecordingShortcut(false);
        setFeedback(
          isAr ? `تم حفظ الاختصار الجديد: ${combo}` : `Shortcut updated to ${combo}.`,
        );
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [recordingShortcut, updateIsland, isAr]);

  const handleImportFile = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ok = importConfig(String(reader.result ?? ''));
      setFeedback(
        ok
          ? isAr
            ? 'تم استيراد الإعدادات بنجاح.'
            : 'Configuration imported successfully.'
          : isAr
            ? 'ملف الإعدادات غير صالح.'
            : 'Invalid configuration JSON file.',
      );
    };
    reader.readAsText(file);
  };

  const tabs: { id: SettingsTab; label: string }[] = [
    { id: 'general', label: isAr ? 'عام' : 'General' },
    { id: 'location', label: isAr ? 'الموقع ومصر' : 'Location (Egypt)' },
    { id: 'island', label: isAr ? 'سلوك الجزيرة' : 'Island Behavior' },
    { id: 'privacy', label: isAr ? 'الخصوصية والبيانات' : 'Privacy & Data' },
    { id: 'shortcuts', label: isAr ? 'اختصارات لوحة المفاتيح' : 'Keyboard Shortcuts' },
    { id: 'desktop', label: isAr ? 'نسخة ويندوز Tauri' : 'Windows Tauri Build' },
    { id: 'about', label: isAr ? 'حول ريدُورا' : 'About REDORA' },
  ];

  return (
    <div className="flex flex-col gap-6 animate-redora-enter">
      <div className="pb-4 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
        <h1 className="font-display text-2xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
          {isAr ? 'الإعدادات ومركز التحكم' : 'Settings & Control Center'}
        </h1>
        <p className="text-xs mt-1.5" style={{ color: 'var(--text-secondary)' }}>
          {isAr
            ? 'تحكم في لغة الواجهة، إظهار وموضع الجزيرة، الاختصارات، الخصوصية، والنسخ الاحتياطي.'
            : 'Configure REDORA language, island visibility and positioning, shortcuts, privacy, and backups.'}
        </p>
      </div>

      {feedback && (
        <div className="redora-panel rounded-xl px-4 py-3 text-xs" style={{ color: 'var(--accent)' }} role="status">
          {feedback}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
        {/* Sub-sidebar */}
        <div className="redora-panel rounded-2xl p-2 flex lg:flex-col gap-1 overflow-x-auto h-fit">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className="px-3.5 py-2.5 rounded-xl text-xs font-medium text-start whitespace-nowrap cursor-pointer transition-colors"
              style={{
                backgroundColor: tab === t.id ? 'var(--accent-soft)' : 'transparent',
                color: tab === t.id ? 'var(--accent)' : 'var(--text-secondary)',
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Content Pane */}
        <div className="lg:col-span-3 redora-panel rounded-2xl p-6 flex flex-col gap-5 text-xs">
          {tab === 'general' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
                <div>
                  <div className="font-semibold text-sm flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                    <Globe className="w-4 h-4" style={{ color: 'var(--accent)' }} />
                    {isAr ? 'اللغة واتجاه الواجهة' : 'Language & Layout Direction'}
                  </div>
                  <p className="text-[11px] mt-1" style={{ color: 'var(--text-muted)' }}>
                    {isAr ? 'تبديل فوري بين العربية (RTL) والإنجليزية (LTR).' : 'Instantly switches full UI labels and RTL/LTR layout mirroring.'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setLanguage('en')}
                    className="px-4 py-2.5 rounded-xl border cursor-pointer font-medium"
                    style={{
                      borderColor: language === 'en' ? 'var(--accent)' : 'var(--border-subtle)',
                      color: language === 'en' ? 'var(--accent)' : 'var(--text-primary)',
                    }}
                  >
                    English (LTR)
                  </button>
                  <button
                    type="button"
                    onClick={() => setLanguage('ar')}
                    className="px-4 py-2.5 rounded-xl border cursor-pointer font-medium"
                    style={{
                      borderColor: language === 'ar' ? 'var(--accent)' : 'var(--border-subtle)',
                      color: language === 'ar' ? 'var(--accent)' : 'var(--text-primary)',
                    }}
                  >
                    العربية (RTL)
                  </button>
                </div>
              </div>

              <label className="flex items-center justify-between gap-4 py-1 cursor-pointer">
                <div>
                  <div className="font-medium" style={{ color: 'var(--text-primary)' }}>
                    {isAr ? 'التشغيل مع بداية ويندوز (Tauri)' : 'Start with Windows (Tauri)'}
                  </div>
                  <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {isAr ? 'يشغّل التطبيق تلقائيًا في نسخة سطح المكتب' : 'Registers auto-launch entry on Windows desktop builds'}
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={privacy.startWithWindows}
                  onChange={(e) => updatePrivacy({ startWithWindows: e.target.checked })}
                  className="accent-[var(--accent)] w-4 h-4"
                />
              </label>

              <label className="flex items-center justify-between gap-4 py-1 cursor-pointer">
                <div>
                  <div className="font-medium" style={{ color: 'var(--text-primary)' }}>
                    {isAr ? 'التصغير إلى شريط النظام' : 'Minimize to System Tray'}
                  </div>
                  <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {isAr ? 'يُبقي قائمة ريدُورا السريعة متاحة في شريط المهام' : 'Keeps REDORA quick menu accessible in the Windows notification area'}
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={privacy.minimizeToTray}
                  onChange={(e) => updatePrivacy({ minimizeToTray: e.target.checked })}
                  className="accent-[var(--accent)] w-4 h-4"
                />
              </label>

              <div className="flex flex-wrap items-center gap-2.5 pt-4 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                <button
                  type="button"
                  onClick={() => {
                    triggerDownloadFile(`redora-config-${new Date().toISOString().slice(0, 10)}.json`, exportConfig());
                    setFeedback(isAr ? 'تم تصدير ملف الإعدادات.' : 'Exported REDORA configuration JSON.');
                  }}
                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border cursor-pointer"
                  style={{ borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
                >
                  <Download className="w-3.5 h-3.5" />
                  {isAr ? 'تصدير الإعدادات' : 'Export Configuration'}
                </button>
                <input ref={importRef} type="file" accept="application/json" className="hidden" onChange={(e) => handleImportFile(e.target.files?.[0])} />
                <button
                  type="button"
                  onClick={() => importRef.current?.click()}
                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border cursor-pointer"
                  style={{ borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
                >
                  <Upload className="w-3.5 h-3.5" />
                  {isAr ? 'استيراد الإعدادات' : 'Import Configuration'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border cursor-pointer ms-auto"
                  style={{ borderColor: 'var(--border-strong)', color: 'var(--accent)' }}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {isAr ? 'إعادة ضبط الإعدادات' : 'Reset Settings'}
                </button>
              </div>

              {confirmReset && (
                <div className="redora-surface-elevated rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
                  <span style={{ color: 'var(--text-primary)' }}>
                    {isAr ? 'هل تريد إعادة المظهر والجزيرة والتفضيلات للوضع الافتراضي؟' : 'Reset appearance, island, and preferences to defaults?'}
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="px-3.5 py-2 rounded-xl border cursor-pointer"
                      style={{ borderColor: 'var(--border-strong)', color: 'var(--text-secondary)' }}
                    >
                      {isAr ? 'إلغاء' : 'Cancel'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        resetAllSettings();
                        setConfirmReset(false);
                        setFeedback(isAr ? 'تمت إعادة الضبط الافتراضي.' : 'Settings reset to defaults.');
                      }}
                      className="px-3.5 py-2 rounded-xl font-medium redora-accent-btn cursor-pointer"
                    >
                      {isAr ? 'تأكيد إعادة الضبط' : 'Confirm Reset'}
                    </button>
                  </div>
                </div>
              )}
            </>
          )}

          {tab === 'location' && (
            <div className="flex flex-col gap-4">
              <div>
                <div className="font-semibold text-sm flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                  <MapPin className="w-4 h-4" style={{ color: 'var(--accent)' }} />
                  {isAr ? 'تخصيص الموقع والمدينة (مصر)' : 'Egypt Location & City Personalization'}
                </div>
                <p className="text-[11px] mt-1 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  {isAr
                    ? 'اختر محافظتك ومدينتك في مصر لتحديث مواقيت الصلاة، تنبيهات الأذان، اتجاه القبلة، الطقس المحلي، والوقت بدقة.'
                    : 'Choose your governorate and city in Egypt to power accurate Prayer Times, Adhan notifications, Qibla direction, local weather, and time.'}
                </p>
              </div>
              <EgyptLocationSelector />
            </div>
          )}

          {tab === 'island' && (
            <div className="flex flex-col gap-4">
              {/* Show / Hide toggle */}
              <label className="flex items-center justify-between gap-4 pb-3 border-b cursor-pointer" style={{ borderColor: 'var(--border-subtle)' }}>
                <div className="flex items-start gap-2.5">
                  {island.visible ? (
                    <Eye className="w-4 h-4 mt-0.5 shrink-0" style={{ color: 'var(--accent)' }} />
                  ) : (
                    <EyeOff className="w-4 h-4 mt-0.5 shrink-0" style={{ color: 'var(--text-muted)' }} />
                  )}
                  <div>
                    <div className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>
                      {isAr ? 'إظهار الجزيرة العائمة' : 'Show Dynamic Island'}
                    </div>
                    <div className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                      {isAr
                        ? 'عند الإخفاء لن تغطي الجزيرة أي محتوى وتبقى مخفية في الزيارات القادمة حتى تفعيلها هنا.'
                        : 'When hidden, the island stays closed across visits until you turn it back on here or via shortcut.'}
                    </div>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={island.visible}
                  onChange={(e) => setIslandVisible(e.target.checked)}
                  className="accent-[var(--accent)] w-4 h-4"
                />
              </label>

              <label className="flex items-center justify-between gap-4 cursor-pointer">
                <div>
                  <div className="font-medium" style={{ color: 'var(--text-primary)' }}>
                    {isAr ? 'دائمًا في المقدمة (سطح المكتب)' : 'Always on Top (Desktop)'}
                  </div>
                  <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {isAr ? 'إبقاء نافذة الجزيرة فوق باقي نوافذ ويندوز' : 'Keep the floating island above open desktop windows'}
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={island.alwaysOnTop}
                  onChange={(e) => updateIsland({ alwaysOnTop: e.target.checked })}
                  className="accent-[var(--accent)] w-4 h-4"
                />
              </label>

              <label className="flex items-center justify-between gap-4 cursor-pointer">
                <div>
                  <div className="font-medium" style={{ color: 'var(--text-primary)' }}>
                    {isAr ? 'تجاهل النقرات (Click-through)' : 'Click-through when collapsed'}
                  </div>
                  <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {isAr ? 'تمرير نقرات الفأرة خلف الجزيرة وهي مصغرة' : 'Let mouse clicks pass through the compact pill'}
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={island.clickThrough}
                  onChange={(e) => updateIsland({ clickThrough: e.target.checked })}
                  className="accent-[var(--accent)] w-4 h-4"
                />
              </label>

              <label className="flex items-center justify-between gap-4 cursor-pointer">
                <div>
                  <div className="font-medium" style={{ color: 'var(--text-primary)' }}>
                    {isAr ? 'تعتيم تلقائي عند الخمول' : 'Auto-Dim When Idle'}
                  </div>
                  <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {isAr ? 'تخفيف سطوع الكبسولة المصغرة حتى تحويم المؤشر' : 'Softly dims the collapsed pill until you hover over it'}
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={island.autoHide}
                  onChange={(e) => updateIsland({ autoHide: e.target.checked })}
                  className="accent-[var(--accent)] w-4 h-4"
                />
              </label>

              <label className="flex items-center justify-between gap-4 cursor-pointer">
                <div>
                  <div className="font-medium" style={{ color: 'var(--text-primary)' }}>
                    {isAr ? 'التوسيع التلقائي عند الأحداث العاجلة' : 'Auto-Expand on Real Events'}
                  </div>
                  <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {isAr ? 'تتوسع تلقائيًا للتنبيهات العاجلة وأوقات الصلاة وانتهاء المؤقت ثم تعود للتصغير' : 'Expands briefly for urgent alerts, prayer reminders, and finished timers, then collapses'}
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={island.autoExpand}
                  onChange={(e) => updateIsland({ autoExpand: e.target.checked })}
                  className="accent-[var(--accent)] w-4 h-4"
                />
              </label>

              <div className="flex flex-col gap-2 pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                <div className="flex items-center justify-between">
                  <span style={{ color: 'var(--text-primary)' }}>
                    {isAr ? 'التصغير التلقائي بعد' : 'Auto-collapse after'}
                  </span>
                  <span className="font-mono-num" style={{ color: 'var(--accent)' }}>
                    {island.autoCollapseSec === 0 ? (isAr ? 'معطّل' : 'Off') : `${island.autoCollapseSec}s`}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={30}
                  step={1}
                  value={island.autoCollapseSec}
                  onChange={(e) => updateIsland({ autoCollapseSec: Number(e.target.value) })}
                  className="redora-range w-full"
                  aria-label="Auto-collapse delay"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                <button
                  type="button"
                  onClick={() => {
                    resetIslandPosition();
                    setFeedback(isAr ? 'تمت إعادة موضع الجزيرة للأعلى في المنتصف.' : 'Island position reset to top-center.');
                  }}
                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border cursor-pointer font-medium"
                  style={{ borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
                >
                  <Crosshair className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                  {isAr ? 'إعادة ضبط الموضع' : 'Reset position'}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveNav('themes')}
                  className="px-4 py-2.5 rounded-xl border cursor-pointer"
                  style={{ borderColor: 'var(--border-strong)', color: 'var(--accent)' }}
                >
                  {isAr ? 'تخصيص الشفافية والمظهر ←' : 'Customize Position, Transparency & Glass →'}
                </button>
              </div>
            </div>
          )}

          {tab === 'privacy' && (
            <div className="flex flex-col gap-4">
              <div className="flex items-start gap-2.5">
                <Shield className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--accent)' }} />
                <p className="leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {isAr
                    ? 'الملاحظات والمهام والتفضيلات وملف الأذان المحلي تُحفظ محليًا على جهازك فقط (localStorage / IndexedDB / SQLite) ولا تُرفع إلى أي خادم خارجي.'
                    : 'Notes, tasks, preferences, and your custom local Adhan audio are stored strictly on your device (localStorage / IndexedDB / SQLite). REDORA never uploads your personal data.'}
                </p>
              </div>
              <label className="flex items-center justify-between gap-4 cursor-pointer">
                <span style={{ color: 'var(--text-primary)' }}>
                  {isAr ? 'السماح بجلب حالة الطقس من Open-Meteo' : 'Allow Open-Meteo Weather Fetch'}
                </span>
                <input
                  type="checkbox"
                  checked={privacy.weatherEnabled}
                  onChange={(e) => updatePrivacy({ weatherEnabled: e.target.checked })}
                  className="accent-[var(--accent)] w-4 h-4"
                />
              </label>
            </div>
          )}

          {tab === 'shortcuts' && (
            <div className="flex flex-col divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
              <div className="py-3.5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="font-medium flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                    <Keyboard className="w-4 h-4" style={{ color: 'var(--accent)' }} />
                    {isAr ? 'إظهار / إخفاء الجزيرة العائمة' : 'Show / Hide Dynamic Island'}
                  </div>
                  <div className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    {isAr ? 'اضغط تسجيل ثم اختر الاختصار المطلوب (مع Ctrl أو Alt أو Shift).' : 'Click Record and press any modifier + key combination.'}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <kbd className="font-mono-num px-3 py-2 rounded-xl border text-[11px]" style={{ borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}>
                    {recordingShortcut ? (isAr ? 'اضغط المفاتيح…' : 'Press keys…') : island.toggleShortcut}
                  </kbd>
                  <button
                    type="button"
                    onClick={() => setRecordingShortcut((v) => !v)}
                    className="px-3.5 py-2 rounded-xl text-[11px] font-medium redora-accent-btn cursor-pointer"
                  >
                    {recordingShortcut ? (isAr ? 'إلغاء' : 'Cancel') : (isAr ? 'تغيير' : 'Record')}
                  </button>
                  {island.toggleShortcut !== 'Ctrl+Alt+I' && (
                    <button
                      type="button"
                      onClick={() => updateIsland({ toggleShortcut: 'Ctrl+Alt+I' })}
                      className="px-3 py-2 rounded-xl border text-[11px] cursor-pointer"
                      style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
                    >
                      {isAr ? 'افتراضي' : 'Reset'}
                    </button>
                  )}
                </div>
              </div>

              {[
                ['Ctrl + K', isAr ? 'فتح البحث الذكي والأوامر السريعة' : 'Open Smart Search & Quick Command Center'],
                ['Esc', isAr ? 'تصغير الجزيرة أو إغلاق النافذة الحالية' : 'Collapse expanded island or close active dialog'],
              ].map(([keys, desc]) => (
                <div key={keys} className="py-3.5 flex items-center justify-between gap-4">
                  <span style={{ color: 'var(--text-secondary)' }}>{desc}</span>
                  <kbd className="font-mono-num px-3 py-1.5 rounded-xl border text-[11px] shrink-0" style={{ borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}>
                    {keys}
                  </kbd>
                </div>
              ))}
            </div>
          )}

          {tab === 'desktop' && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4" style={{ color: 'var(--accent)' }} />
                <h3 className="font-display text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {isAr ? 'ملفات تطبيق ويندوز Tauri 2 جاهزة' : 'Tauri 2 Windows Desktop Source Included'}
                </h3>
              </div>
              <p className="leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {isAr
                  ? 'لا يمكن تجميع ملف .exe أو مثبّت NSIS داخل بيئة المعاينة الحالية على لينكس. لتجميع التطبيق على جهاز ويندوز:'
                  : 'Because this preview runs in a Linux web container, a Windows .exe / NSIS installer cannot be compiled here. Build locally on Windows 10/11:'}
              </p>
              <pre className="redora-surface-elevated rounded-xl p-4 font-mono-num text-[11px] overflow-x-auto m-0" style={{ color: 'var(--text-primary)' }}>
{`# On Windows 10/11 with Rust + Node.js installed:
npm install
npx tauri build

# Produces Windows MSI & NSIS setup installers in:
# src-tauri/target/release/bundle/`}
              </pre>
            </div>
          )}

          {tab === 'about' && (
            <div className="flex flex-col gap-5">
              <div className="flex flex-col sm:flex-row items-center gap-6 py-2">
                <RedoraLogo size={88} />
                <div className="flex flex-col gap-1 text-center sm:text-start">
                  <h2 className="font-display text-2xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
                    REDORA
                  </h2>
                  <p className="text-sm font-medium" style={{ color: 'var(--accent)' }}>Your World. One Island.</p>
                  <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                    Designed & Developed by Reda Hassan.
                  </p>
                  <p className="text-[11px] mt-1 font-mono-num" style={{ color: 'var(--text-muted)' }}>
                    Version 1.0.0 · Tauri 2 + React + TypeScript + Rust + SQLite
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
