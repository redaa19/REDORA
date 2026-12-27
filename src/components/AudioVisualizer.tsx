import { useEffect, useState } from 'react';
import { audioEngine } from '../services/audioEngine';

interface AudioVisualizerProps {
  playing: boolean;
  bars?: number;
  height?: number;
}

export function AudioVisualizer({ playing, bars = 16, height = 28 }: AudioVisualizerProps) {
  const [levels, setLevels] = useState<number[]>(() => Array(bars).fill(0.14));
  const [hasRealData, setHasRealData] = useState(false);

  useEffect(() => {
    if (!playing) {
      setLevels(Array(bars).fill(0.12));
      setHasRealData(false);
      return;
    }

    let raf = 0;
    let tick = 0;

    const frame = () => {
      const freqs = audioEngine.getFrequencies();
      if (freqs.length > 0 && freqs.some((v) => v > 0.01)) {
        setHasRealData(true);
        const mapped = Array.from({ length: bars }, (_, i) => {
          const idx = Math.floor((i / bars) * freqs.length);
          return Math.max(0.14, freqs[idx] ?? 0.14);
        });
        setLevels(mapped);
      } else {
        // Live cross-origin radio streams without CORS headers cannot expose PCM samples to Web Audio API.
        // Render a calm symmetric playback indicator driven by the real playing flag (never pretending to be FFT).
        setHasRealData(false);
        tick += 0.09;
        setLevels(
          Array.from({ length: bars }, (_, i) => {
            const centerDist = Math.abs(i - (bars - 1) / 2) / (bars / 2);
            const wave = Math.sin(tick + i * 0.55) * 0.2 + 0.48;
            return Math.max(0.18, wave * (1 - centerDist * 0.45));
          }),
        );
      }
      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [playing, bars]);

  return (
    <div
      className="flex items-end gap-[3px]"
      style={{ height }}
      aria-label={hasRealData ? 'Live audio frequency spectrum' : playing ? 'Audio playing indicator' : 'Audio idle'}
    >
      {levels.map((val, idx) => (
        <span
          key={idx}
          className="w-[3px] rounded-full transition-[height] duration-75 ease-out"
          style={{
            height: `${Math.round(val * height)}px`,
            backgroundColor: playing ? 'var(--accent)' : 'var(--border-strong)',
            opacity: playing ? 0.55 + val * 0.45 : 0.45,
          }}
        />
      ))}
    </div>
  );
}

