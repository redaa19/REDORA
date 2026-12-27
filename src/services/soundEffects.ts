let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

/** Resume/initialize the chime AudioContext on the first user gesture so scheduled chimes never get blocked. */
export function unlockChimeAudio() {
  getCtx();
}

export function playChime(type: 'notification' | 'focus' | 'prayer' = 'notification', volume = 0.25) {
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  const gain = ctx.createGain();
  gain.connect(ctx.destination);
  gain.gain.setValueAtTime(0.001, now);

  const freqs =
    type === 'prayer'
      ? [392.0, 523.25, 659.25]
      : type === 'focus'
        ? [523.25, 659.25]
        : [587.33, 880.0];

  freqs.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    osc.type = type === 'prayer' ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(freq, now + idx * 0.14);
    osc.connect(gain);
    osc.start(now + idx * 0.14);
    osc.stop(now + idx * 0.14 + 0.48);
  });

  gain.gain.exponentialRampToValueAtTime(Math.max(0.01, volume), now + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + freqs.length * 0.14 + 0.55);
}

