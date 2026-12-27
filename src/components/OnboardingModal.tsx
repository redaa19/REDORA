import { useState } from 'react';
import { Globe, Palette, ShieldCheck, Sparkles } from 'lucide-react';
import { useRedoraStore } from '../store/useRedoraStore';
import { THEMES } from '../data/themes';
import { ThemeId } from '../types/redora';
import { isTauriRuntime } from '../services/tauriBridge';
import { RedoraLogo } from './RedoraLogo';

const STARTER_THEMES: ThemeId[] = ['redora-original', 'liquid-glass', 'midnight', 'minimal-white'];

export function OnboardingModal() {
  const {
    onboardingDone,
    setOnboardingDone,
    language,
    setLanguage,
    themeId,
    setThemeId,
    privacy,
    updatePrivacy,
  } = useRedoraStore();

  const [step, setStep] = useState(0);

  if (onboardingDone) return null;

  const isAr = language === 'ar';
  const desktop = isTauriRuntime();

  const finish = () => {
    setOnboardingDone(true);
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.68)', backdropFilter: 'blur(10px)' }}
    >
      <div className="w-full max-w-lg redora-island-shell p-6 flex flex-col gap-5 animate-island-spring">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <RedoraLogo size={42} />
            <div>
              <h2 className="font-display text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
                {isAr ? 'مرحبًا بك في ريدُورا' : 'Welcome to REDORA'}
              </h2>
              <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                {isAr ? 'عالمك في جزيرة واحدة · الإصدار التجريبي الأول' : 'Your World. One Island. · Beta 1.0'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setOnboardingDone(true)}
            className="text-xs cursor-pointer"
            style={{ color: 'var(--text-muted)' }}
          >
            {isAr ? 'تخطي' : 'Skip'}
          </button>
        </div>

        {/* Step 0: Language */}
        {step === 0 && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2 text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
              <Globe className="w-4 h-4" style={{ color: 'var(--accent)' }} />
              {isAr ? 'اختر لغتك واتجاه الواجهة' : 'Choose your language & layout direction'}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className="p-4 rounded-xl border text-start cursor-pointer"
                style={{
                  borderColor: language === 'en' ? 'var(--accent)' : 'var(--border-subtle)',
                  backgroundColor: language === 'en' ? 'var(--accent-soft)' : 'var(--bg-elevated)',
                }}
              >
                <div className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>English</div>
                <div className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>Left-to-Right (LTR)</div>
              </button>
              <button
                type="button"
                onClick={() => setLanguage('ar')}
                className="p-4 rounded-xl border text-start cursor-pointer"
                style={{
                  borderColor: language === 'ar' ? 'var(--accent)' : 'var(--border-subtle)',
                  backgroundColor: language === 'ar' ? 'var(--accent-soft)' : 'var(--bg-elevated)',
                }}
              >
                <div className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>العربية</div>
                <div className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>من اليمين لليسار (RTL)</div>
              </button>
            </div>
          </div>
        )}

        {/* Step 1: Theme */}
        {step === 1 && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2 text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
              <Palette className="w-4 h-4" style={{ color: 'var(--accent)' }} />
              {isAr ? 'اختر المظهر المفضل' : 'Select your starting theme'}
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {STARTER_THEMES.map((id) => {
                const th = THEMES[id as Exclude<ThemeId, 'custom'>];
                const active = themeId === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setThemeId(id)}
                    className="p-3 rounded-xl border text-start flex items-center gap-3 cursor-pointer"
                    style={{
                      borderColor: active ? 'var(--accent)' : 'var(--border-subtle)',
                      backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-elevated)',
                    }}
                  >
                    <span className="w-7 h-7 rounded-lg border shrink-0" style={{ backgroundColor: th.bgCanvas, borderColor: th.accent }} />
                    <span className="min-w-0">
                      <span className="block text-xs font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                        {isAr ? th.nameAr : th.nameEn}
                      </span>
                      <span className="block text-[10px] capitalize" style={{ color: 'var(--text-muted)' }}>{th.mode}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Step 2: Startup & Permissions */}
        {step === 2 && (
          <div className="flex flex-col gap-3 text-xs">
            <div className="flex items-center gap-2 font-semibold" style={{ color: 'var(--text-primary)' }}>
              <ShieldCheck className="w-4 h-4" style={{ color: 'var(--accent)' }} />
              {isAr ? 'التشغيل والأذونات والخصوصية' : 'Startup, Permissions & Privacy'}
            </div>
            <label className="redora-surface-elevated rounded-xl p-3 flex items-center justify-between cursor-pointer">
              <span style={{ color: 'var(--text-primary)' }}>
                {isAr ? 'تشغيل ريدُورا مع بداية Windows' : 'Launch REDORA at Windows startup'}
              </span>
              <input
                type="checkbox"
                checked={privacy.startWithWindows}
                onChange={(e) => updatePrivacy({ startWithWindows: e.target.checked })}
                className="accent-[var(--accent)]"
              />
            </label>
            <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              {desktop
                ? 'Running on Tauri Desktop: Press Ctrl + Alt + I globally anytime to show or expand the island. Windows notification access can be enabled in Windows Settings -> Privacy -> Notifications.'
                : 'Preview mode detected: Core island features run live in your browser. Native Windows tray, SMTC media, ConsentStore mic/cam detection, and auto-start activate when packaged via Tauri 2 on Windows.'}
            </p>
          </div>
        )}

        <div className="flex items-center justify-between pt-3 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="flex items-center gap-1.5">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className="h-1.5 rounded-full transition-all"
                style={{
                  width: step === i ? '20px' : '6px',
                  backgroundColor: step === i ? 'var(--accent)' : 'var(--border-strong)',
                }}
              />
            ))}
          </div>
          <div className="flex items-center gap-2">
            {step > 0 && (
              <button
                type="button"
                onClick={() => setStep((s) => s - 1)}
                className="px-3.5 py-2 rounded-lg text-xs border cursor-pointer"
                style={{ borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
              >
                {isAr ? 'السابق' : 'Back'}
              </button>
            )}
            {step < 2 ? (
              <button
                type="button"
                onClick={() => setStep((s) => s + 1)}
                className="px-4 py-2 rounded-lg text-xs font-medium redora-accent-btn cursor-pointer"
              >
                {isAr ? 'التالي' : 'Next'}
              </button>
            ) : (
              <button
                type="button"
                onClick={finish}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium redora-accent-btn cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {isAr ? 'افتح الجزيرة' : 'Open Floating Island'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

