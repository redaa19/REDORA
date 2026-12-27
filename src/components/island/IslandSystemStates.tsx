import { useEffect, useRef, useState } from 'react';
import {
  BatteryCharging,
  BatteryLow,
  Bluetooth,
  Camera,
  CameraOff,
  Lock,
  Mic,
  MicOff,
  Pause,
  Play,
  RotateCcw,
  Search,
  Settings,
  Sliders,
  Sun,
  Timer,
  Volume2,
  VolumeX,
  Wifi,
  Globe,
  Crosshair,
  MoonStar,
} from 'lucide-react';
import { audioEngine, AudioEngineState } from '../../services/audioEngine';
import { islandActivity, LiveDeviceActivity, WINDOWS_SETTINGS_ACTIONS } from '../../services/islandEngine';
import { invokeTauri, isTauriRuntime } from '../../services/tauriBridge';
import { useRedoraStore } from '../../store/useRedoraStore';

export function IslandVolumePanel() {
  const [audio, setAudio] = useState<AudioEngineState>(() => audioEngine.getState());
  useEffect(() => audioEngine.subscribe(setAudio), []);
  const pct = Math.round((audio.muted ? 0 : audio.volume) * 100);

  return (
    <div className="flex flex-col gap-3 py-1">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => audioEngine.toggleMute()}
            className="p-2 rounded-xl redora-surface-elevated cursor-pointer"
            style={{ color: 'var(--accent)' }}
            aria-label="Mute toggle"
          >
            {audio.muted || pct === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <div>
            <div className="font-display text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
              Audio Volume
            </div>
            <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
              Live REDORA output · Windows master mixer in Tauri build
            </div>
          </div>
        </div>
        <span className="font-mono-num text-2xl font-bold" style={{ color: 'var(--accent)' }}>
          {pct}%
        </span>
      </div>
      <input
        type="range"
        min={0}
        max={1}
        step={0.01}
        value={audio.muted ? 0 : audio.volume}
        onChange={(e) => audioEngine.setVolume(Number(e.target.value))}
        className="redora-range w-full"
        aria-label="Volume level"
      />
      <div className="flex items-center gap-2">
        {[0, 25, 50, 75, 100].map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => audioEngine.setVolume(v / 100)}
            className="flex-1 py-1 rounded-lg border text-[11px] font-mono-num cursor-pointer"
            style={{
              borderColor: Math.abs(pct - v) <= 3 ? 'var(--accent)' : 'var(--border-subtle)',
              color: Math.abs(pct - v) <= 3 ? 'var(--accent)' : 'var(--text-secondary)',
            }}
          >
            {v}%
          </button>
        ))}
      </div>
    </div>
  );
}

export function IslandBrightnessPanel() {
  const { island, updateIsland } = useRedoraStore();
  const pct = Math.round(island.brightnessLevel * 100);

  return (
    <div className="flex flex-col gap-3 py-1">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="p-2 rounded-xl redora-surface-elevated" style={{ color: 'var(--accent-secondary)' }}>
            <Sun className="w-4 h-4" />
          </span>
          <div>
            <div className="font-display text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
              Workspace Brightness
            </div>
            <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
              Live display dimmer · DDC/CI monitor brightness in Tauri build
            </div>
          </div>
        </div>
        <span className="font-mono-num text-2xl font-bold" style={{ color: 'var(--accent-secondary)' }}>
          {pct}%
        </span>
      </div>
      <input
        type="range"
        min={0.35}
        max={1}
        step={0.01}
        value={island.brightnessLevel}
        onChange={(e) => updateIsland({ brightnessLevel: Number(e.target.value) })}
        className="redora-range w-full"
        aria-label="Brightness level"
      />
      <div className="flex items-center gap-2">
        {[40, 60, 80, 100].map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => updateIsland({ brightnessLevel: v / 100 })}
            className="flex-1 py-1 rounded-lg border text-[11px] font-mono-num cursor-pointer"
            style={{
              borderColor: Math.abs(pct - v) <= 3 ? 'var(--accent-secondary)' : 'var(--border-subtle)',
              color: Math.abs(pct - v) <= 3 ? 'var(--accent-secondary)' : 'var(--text-secondary)',
            }}
          >
            {v}%
          </button>
        ))}
      </div>
    </div>
  );
}

export function IslandMicrophonePanel() {
  const [activity, setActivity] = useState<LiveDeviceActivity>(() => islandActivity.getState());
  useEffect(() => islandActivity.subscribe(setActivity), []);
  const bars = Array.from({ length: 18 }, (_, i) => {
    const scale = Math.max(0.12, activity.micLevel * (0.6 + ((i % 5) * 0.14)));
    return Math.min(1, scale);
  });

  return (
    <div className="flex flex-col gap-3 py-1">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span
            className="p-2 rounded-xl redora-surface-elevated"
            style={{ color: activity.micActive ? '#f59e0b' : 'var(--text-muted)' }}
          >
            {activity.micActive ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
          </span>
          <div>
            <div className="font-display text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
              {activity.micActive ? 'Microphone Active (Live Input)' : 'Microphone Standby'}
            </div>
            <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
              Real WebRTC audio stream monitor · OS ConsentStore probe in Tauri
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => islandActivity.toggleMicrophone()}
          className="px-3.5 py-1.5 rounded-lg text-[11px] font-medium redora-accent-btn cursor-pointer shrink-0"
        >
          {activity.micActive ? 'Stop Mic' : 'Monitor Mic'}
        </button>
      </div>
      <div className="h-9 flex items-end justify-between gap-1 px-2 rounded-xl redora-surface-elevated py-1.5">
        {bars.map((v, idx) => (
          <span
            key={idx}
            className="flex-1 rounded-full transition-[height] duration-75"
            style={{
              height: `${Math.round((activity.micActive ? v : 0.12) * 24)}px`,
              backgroundColor: activity.micActive ? '#f59e0b' : 'var(--border-strong)',
            }}
          />
        ))}
      </div>
      {activity.micError && <p className="text-[11px] text-amber-400">{activity.micError}</p>}
    </div>
  );
}

export function IslandCameraPanel() {
  const [activity, setActivity] = useState<LiveDeviceActivity>(() => islandActivity.getState());
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => islandActivity.subscribe(setActivity), []);
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.srcObject = activity.cameraStream;
    }
  }, [activity.cameraStream]);

  return (
    <div className="flex flex-col gap-3 py-1">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span
            className="p-2 rounded-xl redora-surface-elevated"
            style={{ color: activity.cameraActive ? '#10b981' : 'var(--text-muted)' }}
          >
            {activity.cameraActive ? <Camera className="w-4 h-4" /> : <CameraOff className="w-4 h-4" />}
          </span>
          <div>
            <div className="font-display text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
              {activity.cameraActive ? 'Camera In Use (Live Preview)' : 'Camera Standby'}
            </div>
            <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
              Real local webcam stream (never recorded or uploaded)
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => islandActivity.toggleCamera()}
          className="px-3.5 py-1.5 rounded-lg text-[11px] font-medium redora-accent-btn cursor-pointer shrink-0"
        >
          {activity.cameraActive ? 'Stop Camera' : 'Test Camera'}
        </button>
      </div>
      {activity.cameraActive && (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="w-full max-h-36 object-cover rounded-xl border bg-black"
          style={{ borderColor: 'var(--border-strong)' }}
        />
      )}
      {activity.cameraError && <p className="text-[11px] text-amber-400">{activity.cameraError}</p>}
    </div>
  );
}

export function IslandBatteryPanel({ batteryPct, charging }: { batteryPct: number | null; charging: boolean | null }) {
  const isLow = batteryPct !== null && batteryPct <= 20 && !charging;
  return (
    <div className="flex flex-col gap-3 py-1">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span
            className="p-2 rounded-xl redora-surface-elevated"
            style={{ color: isLow ? '#ef4444' : charging ? '#10b981' : 'var(--accent)' }}
          >
            {isLow ? <BatteryLow className="w-5 h-5" /> : <BatteryCharging className="w-5 h-5" />}
          </span>
          <div>
            <div className="font-display text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
              {batteryPct === null
                ? 'Battery API Unavailable'
                : charging
                  ? 'Charging Power Source'
                  : isLow
                    ? 'Low Battery Alert'
                    : 'Running on Battery'}
            </div>
            <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
              {batteryPct === null
                ? 'Full battery telemetry runs via Windows Win32/WMI in Tauri build'
                : 'Live reading from navigator.getBattery()'}
            </div>
          </div>
        </div>
        <span className="font-mono-num text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
          {batteryPct !== null ? `${batteryPct}%` : '—'}
        </span>
      </div>
      {batteryPct !== null && (
        <div className="h-2.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--border-subtle)' }}>
          <div
            className="h-full transition-all duration-300"
            style={{
              width: `${batteryPct}%`,
              backgroundColor: isLow ? '#ef4444' : charging ? '#10b981' : 'var(--accent)',
            }}
          />
        </div>
      )}
    </div>
  );
}

export function IslandTimerPanel() {
  const { islandTimer, updateIslandTimer, startIslandTimerPreset } = useRedoraStore();
  const [customMin, setCustomMin] = useState('3');
  const mm = String(Math.floor(islandTimer.secondsLeft / 60)).padStart(2, '0');
  const ss = String(islandTimer.secondsLeft % 60).padStart(2, '0');
  const pct =
    islandTimer.totalSeconds > 0
      ? Math.max(0, Math.min(100, (islandTimer.secondsLeft / islandTimer.totalSeconds) * 100))
      : 0;

  return (
    <div className="flex flex-col gap-3 py-1">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <Timer className="w-5 h-5" style={{ color: 'var(--accent)' }} />
          <div>
            <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{islandTimer.label}</div>
            <div className="font-mono-num text-3xl font-bold leading-none mt-0.5" style={{ color: 'var(--text-primary)' }}>
              {mm}:{ss}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => updateIslandTimer({ running: !islandTimer.running })}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-[11px] font-medium redora-accent-btn cursor-pointer"
          >
            {islandTimer.running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {islandTimer.running ? 'Pause' : 'Start'}
          </button>
          <button
            type="button"
            onClick={() => updateIslandTimer({ secondsLeft: islandTimer.totalSeconds, running: false })}
            className="p-1.5 rounded-lg border cursor-pointer"
            style={{ borderColor: 'var(--border-strong)', color: 'var(--text-secondary)' }}
            aria-label="Reset timer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--border-subtle)' }}>
        <div className="h-full transition-all duration-300" style={{ width: `${pct}%`, backgroundColor: 'var(--accent)' }} />
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {[1, 5, 10, 15, 25].map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => startIslandTimerPreset(m, `${m}m Timer`)}
            className="px-2.5 py-1 rounded-lg border text-[11px] font-mono-num cursor-pointer"
            style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
          >
            {m}m
          </button>
        ))}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const val = Number(customMin);
            if (Number.isFinite(val) && val > 0) startIslandTimerPreset(val, `${val}m Custom`);
          }}
          className="flex items-center gap-1 ms-auto"
        >
          <input
            type="number"
            min="0.5"
            step="0.5"
            max="180"
            value={customMin}
            onChange={(e) => setCustomMin(e.target.value)}
            className="w-14 rounded-lg px-2 py-1 text-[11px] font-mono-num border outline-none"
            style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
          />
          <button type="submit" className="px-2.5 py-1 rounded-lg border text-[11px] cursor-pointer" style={{ borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}>
            Set
          </button>
        </form>
      </div>
    </div>
  );
}

export function IslandQuickActionsPanel() {
  const {
    language,
    setLanguage,
    setSearchOpen,
    setActiveNav,
    toggleIslandExpanded,
    themeId,
    setThemeId,
    island,
    updateIsland,
    openIslandMode,
  } = useRedoraStore();
  const [note, setNote] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <button
          type="button"
          onClick={() => openIslandMode('volume')}
          className="redora-surface-elevated rounded-xl p-2.5 flex items-center gap-2 text-start cursor-pointer"
          style={{ color: 'var(--text-primary)' }}
        >
          <Volume2 className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
          <span className="truncate">Volume</span>
        </button>
        <button
          type="button"
          onClick={() => openIslandMode('brightness')}
          className="redora-surface-elevated rounded-xl p-2.5 flex items-center gap-2 text-start cursor-pointer"
          style={{ color: 'var(--text-primary)' }}
        >
          <Sun className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-secondary)' }} />
          <span className="truncate">Brightness</span>
        </button>
        <button
          type="button"
          onClick={() => setThemeId(themeId === 'minimal-white' ? 'redora-original' : 'minimal-white')}
          className="redora-surface-elevated rounded-xl p-2.5 flex items-center gap-2 text-start cursor-pointer"
          style={{ color: 'var(--text-primary)' }}
        >
          <Sliders className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
          <span className="truncate">{themeId === 'minimal-white' ? 'Dark Mode' : 'Light Mode'}</span>
        </button>
        <button
          type="button"
          onClick={() => openIslandMode('focus')}
          className="redora-surface-elevated rounded-xl p-2.5 flex items-center gap-2 text-start cursor-pointer"
          style={{ color: 'var(--text-primary)' }}
        >
          <Timer className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-secondary)' }} />
          <span className="truncate">Focus Mode</span>
        </button>

        <button
          type="button"
          onClick={() => openIslandMode('prayer')}
          className="redora-surface-elevated rounded-xl p-2.5 flex items-center gap-2 text-start cursor-pointer"
          style={{ color: 'var(--text-primary)' }}
        >
          <MoonStar className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
          <span className="truncate">{language === 'ar' ? 'الصلاة' : 'Prayer'}</span>
        </button>
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="redora-surface-elevated rounded-xl p-2.5 flex items-center gap-2 text-start cursor-pointer"
          style={{ color: 'var(--text-primary)' }}
        >
          <Search className="w-4 h-4 shrink-0" style={{ color: 'var(--text-secondary)' }} />
          <span className="truncate">Smart Search</span>
        </button>
        <button
          type="button"
          onClick={() => setLanguage(language === 'en' ? 'ar' : 'en')}
          className="redora-surface-elevated rounded-xl p-2.5 flex items-center gap-2 text-start cursor-pointer"
          style={{ color: 'var(--text-primary)' }}
        >
          <Globe className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-secondary)' }} />
          <span className="truncate">{language === 'en' ? 'العربية' : 'English'}</span>
        </button>
        <button
          type="button"
          onClick={() => updateIsland({ position: island.position === 'custom' ? 'top-center' : 'custom' })}
          className="redora-surface-elevated rounded-xl p-2.5 flex items-center gap-2 text-start cursor-pointer"
          style={{ color: 'var(--text-primary)' }}
        >
          <Crosshair className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
          <span className="truncate">{island.position === 'custom' ? 'Snap Top' : 'Free Drag'}</span>
        </button>
      </div>

      {/* Windows-Native Actions (Clearly Distinguished) */}
      <div className="pt-2 border-t flex flex-wrap items-center gap-2 text-[11px]" style={{ borderColor: 'var(--border-subtle)' }}>
        <span style={{ color: 'var(--text-muted)' }}>Windows Settings / OS:</span>
        {WINDOWS_SETTINGS_ACTIONS.map((act) => {
          const Icon = act.id === 'wifi' ? Wifi : act.id === 'bluetooth' ? Bluetooth : Lock;
          return (
            <button
              key={act.id}
              type="button"
              onClick={async () => {
                if (!isTauriRuntime()) {
                  setNote(`${act.label}: Requires Tauri 2 Windows build (${act.detail}).`);
                  return;
                }
                const res =
                  act.id === 'lock'
                    ? await invokeTauri('lock_workstation')
                    : await invokeTauri('open_windows_settings', { uri: act.uri });
                setNote(res.ok ? `${act.label} executed.` : res.error);
              }}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg border cursor-pointer"
              style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
            >
              <Icon className="w-3 h-3" />
              {language === 'ar' ? act.labelAr : act.label}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => {
            setActiveNav('settings');
            toggleIslandExpanded();
          }}
          className="ms-auto flex items-center gap-1 px-2.5 py-1 rounded-lg cursor-pointer"
          style={{ color: 'var(--accent)' }}
        >
          <Settings className="w-3 h-3" />
          Settings
        </button>
      </div>
      {note && <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{note}</p>}
    </div>
  );
}

