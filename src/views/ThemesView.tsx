import { Palette } from 'lucide-react';
import { resolveTheme, THEME_LIST } from '../data/themes';
import { useRedoraStore } from '../store/useRedoraStore';
import { IslandMode, IslandPosition } from '../types/redora';

const POSITIONS: { id: IslandPosition; label: string }[] = [
  { id: 'top-center', label: 'Top Center' },
  { id: 'top-left', label: 'Top Left' },
  { id: 'top-right', label: 'Top Right' },
  { id: 'left-vertical', label: 'Left Vertical' },
  { id: 'right-vertical', label: 'Right Vertical' },
  { id: 'custom', label: 'Custom Drag' },
];

const PREVIEW_STATES: IslandMode[] = [
  'overview',
  'media',
  'notifications',
  'actions',
  'downloads',
  'focus',
  'timer',
  'prayer',
  'volume',
  'brightness',
  'microphone',
  'camera',
  'battery',
  'system',
];

export function ThemesView() {
  const { language, themeId, setThemeId, customTheme, updateCustomTheme, island, updateIsland, openIslandMode } =
    useRedoraStore();
  const activeTheme = resolveTheme(themeId, customTheme);
  const now = new Date();
  const clockStr = now.toLocaleTimeString(language === 'ar' ? 'ar-EG' : 'en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
  const dateStr = now.toLocaleDateString(language === 'ar' ? 'ar-EG' : 'en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  return (
    <div className="flex flex-col gap-6 animate-redora-enter">
      <div className="pb-4 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
        <h1 className="font-display text-2xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
          {language === 'ar' ? 'الثيمات والزجاج السائل' : 'Themes & Liquid Glass'}
        </h1>
        <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
          {language === 'ar'
            ? '١٣ ثيمًا متنوعًا تشمل الداكن والفاتح و AMOLED والزجاج السائل، مع معاينة فورية على الجزيرة.'
            : '13 original themes including light, dark, AMOLED, Liquid Glass, and a live Custom Theme builder. Every change previews immediately.'}
        </p>
      </div>

      {/* Live Theme Preview Island Stage */}
      <div className="redora-panel rounded-3xl p-6 flex flex-col items-center gap-3">
        <div
          className="px-6 py-3.5 rounded-full border flex items-center justify-between gap-8 w-full max-w-[390px] transition-all duration-300"
          style={{
            backgroundColor: activeTheme.bgIsland,
            borderColor: activeTheme.borderStrong,
            borderRadius: `${island.cornerRadius}px`,
            color: activeTheme.textPrimary,
            boxShadow: `0 20px 48px -16px ${activeTheme.accent}55`,
          }}
        >
          <span className="font-mono-num text-sm font-bold">{clockStr}</span>
          <span className="text-xs" style={{ color: activeTheme.textSecondary }}>
            {dateStr}
          </span>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold capitalize" style={{ color: activeTheme.accent }}>
            <Palette className="w-4 h-4" />
            <span>{activeTheme.mode}</span>
          </span>
        </div>
        <span className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
          {language === 'ar'
            ? `معاينة الثيم النشط: ${activeTheme.nameAr}`
            : `Live preview: ${activeTheme.nameEn}`}
        </span>
      </div>

      {/* 12 Preset Themes + Custom */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
        {THEME_LIST.map((th) => {
          const active = themeId === th.id;
          return (
            <button
              key={th.id}
              type="button"
              onClick={() => setThemeId(th.id)}
              className="redora-panel rounded-2xl p-3 text-start flex flex-col gap-3 cursor-pointer transition-transform active:scale-[0.98]"
              style={{ borderColor: active ? 'var(--accent)' : 'var(--border-subtle)' }}
            >
              <div
                className="h-14 rounded-xl border p-2 flex items-end justify-between"
                style={{ backgroundColor: th.bgCanvas, borderColor: th.borderStrong }}
              >
                <span className="w-8 h-3 rounded-full" style={{ backgroundColor: th.bgSurface, border: `1px solid ${th.borderStrong}` }} />
                <span className="w-4 h-4 rounded-full" style={{ backgroundColor: th.accent }} />
              </div>
              <div>
                <div className="text-xs font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                  {language === 'ar' ? th.nameAr : th.nameEn}
                </div>
                <div className="text-[10px] capitalize" style={{ color: 'var(--text-muted)' }}>
                  {th.mode} {active ? '· Active' : ''}
                </div>
              </div>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setThemeId('custom')}
          className="redora-panel rounded-2xl p-3 text-start flex flex-col gap-3 cursor-pointer"
          style={{ borderColor: themeId === 'custom' ? 'var(--accent)' : 'var(--border-subtle)' }}
        >
          <div
            className="h-14 rounded-xl border flex items-center justify-center"
            style={{ backgroundColor: customTheme.primaryBg, borderColor: 'var(--border-strong)' }}
          >
            <Palette className="w-5 h-5" style={{ color: customTheme.accent }} />
          </div>
          <div>
            <div className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
              {language === 'ar' ? 'ثيم مخصص' : 'Custom Theme'}
            </div>
            <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
              {customTheme.mode} {themeId === 'custom' ? '· Active' : ''}
            </div>
          </div>
        </button>
      </div>

      {/* Custom Theme Builder & Island Geometry */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="redora-panel rounded-2xl p-5 flex flex-col gap-4 text-xs">
          <h3 className="font-display text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
            Custom Color Tokens
          </h3>
          <div className="flex items-center gap-2">
            {(['dark', 'light'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setThemeId('custom');
                  updateCustomTheme({
                    mode: m,
                    primaryBg: m === 'light' ? '#f4f5f7' : '#090a0d',
                    surfaceBg: m === 'light' ? '#ffffff' : '#12141a',
                  });
                }}
                className="px-3.5 py-1.5 rounded-lg border capitalize cursor-pointer"
                style={{
                  borderColor: customTheme.mode === m && themeId === 'custom' ? 'var(--accent)' : 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              >
                {m} Appearance
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            {(
              [
                ['primaryBg', 'Canvas Background'],
                ['surfaceBg', 'Surface Panel'],
                ['accent', 'Primary Accent'],
                ['accentSecondary', 'Secondary Accent'],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="flex items-center justify-between gap-2 redora-surface-elevated rounded-xl px-3 py-2 cursor-pointer">
                <span style={{ color: 'var(--text-secondary)' }}>{label}</span>
                <input
                  type="color"
                  value={customTheme[key]}
                  onChange={(e) => {
                    setThemeId('custom');
                    updateCustomTheme({ [key]: e.target.value });
                  }}
                  className="w-7 h-7 rounded cursor-pointer bg-transparent border-0"
                />
              </label>
            ))}
          </div>

          <div className="pt-2 border-t flex flex-col gap-2" style={{ borderColor: 'var(--border-subtle)' }}>
            <span style={{ color: 'var(--text-muted)' }}>Island Position</span>
            <div className="flex flex-wrap gap-1.5">
              {POSITIONS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => updateIsland({ position: p.id })}
                  className="px-3 py-1.5 rounded-lg border text-xs cursor-pointer"
                  style={{
                    borderColor: island.position === p.id ? 'var(--accent)' : 'var(--border-subtle)',
                    backgroundColor: island.position === p.id ? 'var(--accent-soft)' : 'transparent',
                    color: island.position === p.id ? 'var(--accent)' : 'var(--text-primary)',
                  }}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Sliders */}
        <div className="redora-panel rounded-2xl p-5 flex flex-col gap-3.5 text-xs">
          <h3 className="font-display text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
            Liquid Glass & Dimensions
          </h3>
          {(
            [
              ['transparency', 'Background Opacity', 0.4, 1, 0.02, `${Math.round(island.transparency * 100)}%`],
              ['blur', 'Blur Intensity', 0, 40, 1, `${island.blur}px`],
              ['cornerRadius', 'Corner Radius', 12, 36, 1, `${island.cornerRadius}px`],
              ['width', 'Expanded Island Width', 480, 860, 10, `${island.width}px`],
              ['height', 'Expanded Island Height', 200, 380, 10, `${island.height}px`],
              ['animationSpeed', 'Animation Speed', 120, 600, 20, `${island.animationSpeed}ms`],
              ['expansionSpeed', 'Expansion Spring Speed', 180, 650, 20, `${island.expansionSpeed}ms`],
              ['autoCollapseSec', 'Auto-Collapse Delay (0=off)', 0, 60, 5, island.autoCollapseSec === 0 ? 'Off' : `${island.autoCollapseSec}s`],
              ['fontSize', 'Base Font Size', 12, 16, 1, `${island.fontSize}px`],
            ] as const
          ).map(([key, label, min, max, step, display]) => (
            <label key={key} className="flex flex-col gap-1">
              <div className="flex justify-between">
                <span style={{ color: 'var(--text-secondary)' }}>{label}</span>
                <span className="font-mono-num" style={{ color: 'var(--text-primary)' }}>{display}</span>
              </div>
              <input
                type="range"
                min={min}
                max={max}
                step={step}
                value={island[key]}
                onChange={(e) => updateIsland({ [key]: Number(e.target.value) })}
                className="redora-range"
              />
            </label>
          ))}
          <label className="flex items-center justify-between pt-2 border-t cursor-pointer" style={{ borderColor: 'var(--border-subtle)' }}>
            <span style={{ color: 'var(--text-primary)' }}>Click-Through When Collapsed</span>
            <input
              type="checkbox"
              checked={island.clickThrough}
              onChange={(e) => updateIsland({ clickThrough: e.target.checked })}
              className="accent-[var(--accent)]"
            />
          </label>
          <label className="flex items-center justify-between cursor-pointer">
            <span style={{ color: 'var(--text-primary)' }}>Show Desktop Wallpaper Layer</span>
            <input
              type="checkbox"
              checked={island.showWallpaper}
              onChange={(e) => updateIsland({ showWallpaper: e.target.checked })}
              className="accent-[var(--accent)]"
            />
          </label>
        </div>
      </div>

      {/* Launch Any of the 14 Dynamic Island States */}
      <div className="redora-panel rounded-2xl p-5 flex flex-col gap-3">
        <h3 className="font-display text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
          Dynamic Island State Launcher (14 States)
        </h3>
        <div className="flex flex-wrap gap-1.5">
          {PREVIEW_STATES.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => openIslandMode(st)}
              className="px-3 py-1.5 rounded-lg border text-xs capitalize cursor-pointer"
              style={{
                borderColor: island.expanded && island.activeMode === st ? 'var(--accent)' : 'var(--border-subtle)',
                backgroundColor: island.expanded && island.activeMode === st ? 'var(--accent-soft)' : 'var(--bg-elevated)',
                color: island.expanded && island.activeMode === st ? 'var(--accent)' : 'var(--text-primary)',
              }}
            >
              {st}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

