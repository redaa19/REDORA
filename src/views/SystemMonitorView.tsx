import { useEffect, useState } from 'react';
import { Activity, Battery, Cpu, HardDrive, Info, Monitor, Wifi } from 'lucide-react';
import { useRedoraStore } from '../store/useRedoraStore';

interface BatteryState {
  supported: boolean;
  level: number | null;
  charging: boolean | null;
}

interface NetworkState {
  online: boolean;
  effectiveType: string | null;
  downlinkMbps: number | null;
  rttMs: number | null;
}

export function SystemMonitorView() {
  const { language } = useRedoraStore();
  const [battery, setBattery] = useState<BatteryState>({ supported: false, level: null, charging: null });
  const [network, setNetwork] = useState<NetworkState>(() => {
    const conn = (navigator as Navigator & { connection?: { effectiveType?: string; downlink?: number; rtt?: number } }).connection;
    return {
      online: navigator.onLine,
      effectiveType: conn?.effectiveType ?? null,
      downlinkMbps: conn?.downlink ?? null,
      rttMs: conn?.rtt ?? null,
    };
  });
  const [fps, setFps] = useState<number>(60);
  const [jsHeapMb, setJsHeapMb] = useState<{ used: number; total: number } | null>(null);

  useEffect(() => {
    const navAny = navigator as Navigator & {
      getBattery?: () => Promise<{
        level: number;
        charging: boolean;
        addEventListener: (name: string, fn: () => void) => void;
        removeEventListener: (name: string, fn: () => void) => void;
      }>;
    };

    if (navAny.getBattery) {
      navAny
        .getBattery()
        .then((bat) => {
          const update = () => {
            setBattery({
              supported: true,
              level: Math.round(bat.level * 100),
              charging: bat.charging,
            });
          };
          update();
          bat.addEventListener('levelchange', update);
          bat.addEventListener('chargingchange', update);
        })
        .catch(() => {});
    }

    const updateOnline = () => {
      const conn = (navigator as Navigator & { connection?: { effectiveType?: string; downlink?: number; rtt?: number } }).connection;
      setNetwork({
        online: navigator.onLine,
        effectiveType: conn?.effectiveType ?? null,
        downlinkMbps: conn?.downlink ?? null,
        rttMs: conn?.rtt ?? null,
      });
    };
    window.addEventListener('online', updateOnline);
    window.addEventListener('offline', updateOnline);

    // Real requestAnimationFrame FPS monitor
    let frames = 0;
    let lastTime = performance.now();
    let rafId = 0;
    const loop = (now: number) => {
      frames += 1;
      if (now - lastTime >= 1000) {
        setFps(Math.round((frames * 1000) / (now - lastTime)));
        frames = 0;
        lastTime = now;
        const mem = (performance as Performance & { memory?: { usedJSHeapSize: number; jsHeapSizeLimit: number } }).memory;
        if (mem) {
          setJsHeapMb({
            used: Math.round(mem.usedJSHeapSize / (1024 * 1024)),
            total: Math.round(mem.jsHeapSizeLimit / (1024 * 1024)),
          });
        }
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    return () => {
      window.removeEventListener('online', updateOnline);
      window.removeEventListener('offline', updateOnline);
      cancelAnimationFrame(rafId);
    };
  }, []);

  const deviceMem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;

  return (
    <div className="flex flex-col gap-6 animate-redora-enter">
      <div className="pb-4 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
        <h1 className="font-display text-2xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
          {language === 'ar' ? 'مراقب النظام' : 'System Monitor'}
        </h1>
        <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
          Only genuine hardware & browser readings are displayed — REDORA never fabricates CPU, GPU, or temperature numbers.
        </p>
      </div>

      {/* Real Browser-Accessible Readings */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        <div className="redora-panel rounded-2xl p-5 flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs" style={{ color: 'var(--text-secondary)' }}>
            <span>Logical CPU Threads</span>
            <Cpu className="w-4 h-4" style={{ color: 'var(--accent)' }} />
          </div>
          <div className="font-mono-num text-3xl font-bold" style={{ color: 'var(--text-primary)' }}>
            {navigator.hardwareConcurrency || 'N/A'}
          </div>
          <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>From navigator.hardwareConcurrency</div>
        </div>

        <div className="redora-panel rounded-2xl p-5 flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs" style={{ color: 'var(--text-secondary)' }}>
            <span>Battery Status</span>
            <Battery className="w-4 h-4" style={{ color: 'var(--accent-secondary)' }} />
          </div>
          <div className="font-mono-num text-3xl font-bold" style={{ color: 'var(--text-primary)' }}>
            {battery.supported && battery.level !== null ? `${battery.level}%` : 'Unavailable'}
          </div>
          <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
            {battery.supported
              ? battery.charging
                ? 'Charging via AC adapter'
                : 'Running on battery power'
              : 'Battery API not exposed by this browser'}
          </div>
        </div>

        <div className="redora-panel rounded-2xl p-5 flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs" style={{ color: 'var(--text-secondary)' }}>
            <span>Network Connection</span>
            <Wifi className="w-4 h-4" style={{ color: 'var(--accent)' }} />
          </div>
          <div className="font-mono-num text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
            {network.online ? 'Connected' : 'Offline'}
          </div>
          <div className="text-[11px] font-mono-num" style={{ color: 'var(--text-muted)' }}>
            {network.effectiveType ? `Type ${network.effectiveType.toUpperCase()}` : 'Type unavailable'}
            {network.downlinkMbps !== null ? ` · ~${network.downlinkMbps} Mbps` : ''}
            {network.rttMs !== null ? ` · ${network.rttMs} ms RTT` : ''}
          </div>
        </div>

        <div className="redora-panel rounded-2xl p-5 flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs" style={{ color: 'var(--text-secondary)' }}>
            <span>Display & Viewport</span>
            <Monitor className="w-4 h-4" style={{ color: 'var(--accent-secondary)' }} />
          </div>
          <div className="font-mono-num text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
            {window.screen.width} × {window.screen.height}
          </div>
          <div className="text-[11px] font-mono-num" style={{ color: 'var(--text-muted)' }}>
            DPR {window.devicePixelRatio.toFixed(2)}× · Viewport {window.innerWidth}×{window.innerHeight}
          </div>
        </div>

        <div className="redora-panel rounded-2xl p-5 flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs" style={{ color: 'var(--text-secondary)' }}>
            <span>UI Frame Rate (Live)</span>
            <Activity className="w-4 h-4" style={{ color: 'var(--accent)' }} />
          </div>
          <div className="font-mono-num text-3xl font-bold" style={{ color: 'var(--text-primary)' }}>
            {fps} FPS
          </div>
          <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Measured via requestAnimationFrame</div>
        </div>

        <div className="redora-panel rounded-2xl p-5 flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs" style={{ color: 'var(--text-secondary)' }}>
            <span>Memory (Browser Exposed)</span>
            <HardDrive className="w-4 h-4" style={{ color: 'var(--accent-secondary)' }} />
          </div>
          <div className="font-mono-num text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
            {jsHeapMb ? `${jsHeapMb.used} MB` : deviceMem ? `~${deviceMem} GB RAM` : 'Unavailable'}
          </div>
          <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
            {jsHeapMb ? `JS Heap limit ${jsHeapMb.total} MB` : 'Approx. device memory class'}
          </div>
        </div>
      </div>

      {/* Native-Only Sensor Matrix */}
      <div className="redora-panel rounded-2xl p-5 flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <Info className="w-4 h-4" style={{ color: 'var(--accent-secondary)' }} />
          <h3 className="font-display text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
            Native Windows Hardware Sensors (Tauri 2 Runtime)
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start">
            <thead>
              <tr className="border-b" style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}>
                <th className="py-2 text-start font-medium">Sensor Metric</th>
                <th className="py-2 text-start font-medium">Web Preview</th>
                <th className="py-2 text-start font-medium">Windows Desktop Implementation</th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}>
              <tr><td className="py-2.5 text-[var(--text-primary)]">Real-Time CPU %</td><td>Requires Desktop</td><td className="font-mono-num">src-tauri/src/system.rs (sysinfo)</td></tr>
              <tr><td className="py-2.5 text-[var(--text-primary)]">RAM Used / Total</td><td>Requires Desktop</td><td className="font-mono-num">src-tauri/src/system.rs (sysinfo)</td></tr>
              <tr><td className="py-2.5 text-[var(--text-primary)]">Disk Usage & I/O</td><td>Requires Desktop</td><td className="font-mono-num">src-tauri/src/system.rs (sysinfo::Disks)</td></tr>
              <tr><td className="py-2.5 text-[var(--text-primary)]">Live Net Upload / Download B/s</td><td>Requires Desktop</td><td className="font-mono-num">src-tauri/src/system.rs (sysinfo::Networks)</td></tr>
              <tr><td className="py-2.5 text-[var(--text-primary)]">GPU % & CPU Temperature</td><td>Requires Desktop</td><td className="font-mono-num">Windows WMI / LibreHardwareMonitor bridge</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

