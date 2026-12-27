import { MediaTrackMeta } from '../types/redora';
import { unlockChimeAudio } from './soundEffects';
import { isTauriRuntime } from './tauriBridge';

type AudioListener = (state: AudioEngineState) => void;

export interface PendingAdhanInfo {
  title: string;
  artist: string;
}

export interface AudioEngineState {
  track: MediaTrackMeta | null;
  playing: boolean;
  loading: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  muted: boolean;
  error: string | null;
  errorAr: string | null;
  isAdhanPlaying: boolean;
  pendingAdhan: PendingAdhanInfo | null;
}

export interface AudioTransportCallbacks {
  onEnded?: (track: MediaTrackMeta | null) => void;
  onNext?: () => void;
  onPrevious?: () => void;
}

interface InterruptedPlayback {
  track: MediaTrackMeta;
  currentTime: number;
  wasPlaying: boolean;
  volume: number;
}

interface PendingAdhanRequest {
  url: string;
  adhanVolume: number;
  meta: { title: string; artist: string; isObjectUrl?: boolean };
  onErrorFallback?: () => void;
}

const STREAM_TIMEOUT_MS = 12_000;
// Tiny valid silent PCM WAV (44 bytes + silence) used once to unlock HTMLAudioElement autoplay on first gesture.
const SILENT_PRIME_WAV =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

/**
 * Single unified audio engine for REDORA (Quran reciters, Live Radio, Local files, and Adhan).
 *
 * Root-cause fix for silent radio streams:
 * Once Web Audio's `createMediaElementSource()` binds to an <audio> element, playing any
 * cross-origin stream without Access-Control-Allow-Origin headers (such as RadioJar) outputs
 * silence per the W3C Web Audio spec. To keep ONE unified engine/state/transport while fixing
 * silence, CORS-enabled sources (Quran CDN, local files, HTTPS CORS radios, Adhan) use the
 * analyser-attached element, and non-CORS live streams transparently route to an internal
 * untainted <audio> element inside this same engine.
 */
class RedoraAudioEngine {
  private corsAudio: HTMLAudioElement | null = null;
  private directAudio: HTMLAudioElement | null = null;
  private activeElement: HTMLAudioElement | null = null;
  private ctx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private sourceNode: MediaElementAudioSourceNode | null = null;
  private listeners = new Set<AudioListener>();
  private callbacks: AudioTransportCallbacks = {};
  private pendingSeekSec: number | null = null;
  private timeoutId: number | null = null;
  private interrupted: InterruptedPlayback | null = null;
  private triedDirectFallback = false;
  private pendingAdhanRequest: PendingAdhanRequest | null = null;
  private isPriming = false;
  private audioUnlocked = false;
  private unlockInstalled = false;

  private state: AudioEngineState = {
    track: null,
    playing: false,
    loading: false,
    currentTime: 0,
    duration: 0,
    volume: 0.78,
    muted: false,
    error: null,
    errorAr: null,
    isAdhanPlaying: false,
    pendingAdhan: null,
  };
  private freqBuffer: Uint8Array<ArrayBuffer> = new Uint8Array(new ArrayBuffer(32));

  private clearTimeoutGuard() {
    if (this.timeoutId !== null) {
      window.clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }
  }

  private startTimeoutGuard(track: MediaTrackMeta) {
    this.clearTimeoutGuard();
    if (track.source === 'local-file') return;
    this.timeoutId = window.setTimeout(() => {
      if (this.state.loading && this.state.track?.id === track.id) {
        this.activeElement?.pause();
        this.patch({
          playing: false,
          loading: false,
          error: 'The connection timed out. Check your internet and press Retry.',
          errorAr: 'انتهت مهلة الاتصال. تأكد من الإنترنت واضغط إعادة المحاولة.',
        });
      }
    }, STREAM_TIMEOUT_MS);
  }

  private wireEvents(el: HTMLAudioElement, isDirect: boolean) {
    const isCurrent = () => !this.isPriming && this.activeElement === el;

    el.addEventListener('timeupdate', () => {
      if (!isCurrent() || this.pendingSeekSec !== null) return;
      const dur = Number.isFinite(el.duration) ? el.duration : 0;
      this.patch({ currentTime: el.currentTime, duration: dur });
      this.syncMediaSessionPosition(el.currentTime, dur);
    });
    el.addEventListener('loadedmetadata', () => {
      if (!isCurrent()) return;
      const dur = Number.isFinite(el.duration) ? el.duration : 0;
      if (this.pendingSeekSec !== null && dur > 0) {
        const clamped = Math.max(0, Math.min(dur - 1, this.pendingSeekSec));
        try {
          el.currentTime = clamped;
        } catch {
          // ignore if stream not yet seekable
        }
        this.pendingSeekSec = null;
      }
      this.patch({ duration: dur, currentTime: el.currentTime, loading: false });
    });
    el.addEventListener('canplay', () => {
      if (!isCurrent()) return;
      this.clearTimeoutGuard();
      this.patch({ loading: false, error: null, errorAr: null });
    });
    el.addEventListener('playing', () => {
      if (!isCurrent()) return;
      this.clearTimeoutGuard();
      this.patch({ playing: true, loading: false, error: null, errorAr: null });
      this.setMediaSessionPlaybackState('playing');
    });
    el.addEventListener('pause', () => {
      if (!isCurrent()) return;
      this.patch({ playing: false });
      this.setMediaSessionPlaybackState('paused');
    });
    el.addEventListener('waiting', () => {
      if (!isCurrent()) return;
      this.patch({ loading: true });
      if (this.state.track) this.startTimeoutGuard(this.state.track);
    });
    el.addEventListener('ended', () => {
      if (!isCurrent()) return;
      this.clearTimeoutGuard();
      if (this.state.isAdhanPlaying) {
        this.restoreAfterAdhan();
        return;
      }
      this.patch({ playing: false });
      this.callbacks.onEnded?.(this.state.track);
    });
    el.addEventListener('error', () => {
      if (!isCurrent()) return;
      this.clearTimeoutGuard();
      const track = this.state.track;

      // Auto-retry a CORS radio stream on the untainted direct element once before failing.
      if (!isDirect && track?.source === 'radio' && !this.triedDirectFallback) {
        this.triedDirectFallback = true;
        void this.playOnElement(track, true);
        return;
      }

      const code = el.error?.code;
      const isHttpsRadioRedirectIssue =
        track?.source === 'radio' && track.url.includes('stream.radiojar.com');

      const msg = isHttpsRadioRedirectIssue
        ? 'This station redirects from HTTPS to HTTP without CORS headers, which browsers block over HTTPS. Try one of the verified HTTPS stations or the Windows desktop app.'
        : code === 4
          ? 'Stream or audio format could not be loaded (network error, CORS/mixed-content block, or unavailable broadcast).'
          : 'Unable to play this audio source right now. Check your connection and press Retry.';

      const msgAr = isHttpsRadioRedirectIssue
        ? 'هذه الإذاعة تحوّل البث من HTTPS إلى HTTP بدون ترويسات CORS، وقد يحجبها المتصفح. جرّب إحدى الإذاعات المعتمدة عبر HTTPS أو استخدم تطبيق ويندوز.'
        : code === 4
          ? 'تعذر تحميل البث أو الملف الصوتي (مشكلة شبكة أو حجب CORS/محتوى مختلط أو توقف البث).'
          : 'تعذر تشغيل هذا المصدر الصوتي حاليًا. تحقق من الاتصال ثم اضغط إعادة المحاولة.';

      if (this.state.isAdhanPlaying) {
        this.patch({ isAdhanPlaying: false, playing: false, loading: false, error: msg, errorAr: msgAr });
        this.interrupted = null;
        return;
      }

      this.patch({ playing: false, loading: false, error: msg, errorAr: msgAr });
    });
  }

  private ensureCorsAudio(): HTMLAudioElement {
    if (this.corsAudio) return this.corsAudio;
    const el = new Audio();
    el.preload = 'metadata';
    el.volume = this.state.volume;
    el.muted = this.state.muted;
    el.crossOrigin = 'anonymous';
    this.wireEvents(el, false);
    this.corsAudio = el;
    return el;
  }

  private ensureDirectAudio(): HTMLAudioElement {
    if (this.directAudio) return this.directAudio;
    const el = new Audio();
    el.preload = 'none';
    el.volume = this.state.volume;
    el.muted = this.state.muted;
    // Intentionally NO crossOrigin attribute and NO createMediaElementSource binding.
    this.wireEvents(el, true);
    this.directAudio = el;
    return el;
  }

  private tryAttachAnalyser(el: HTMLAudioElement) {
    if (this.analyser || typeof window === 'undefined') return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 64;
      this.analyser.smoothingTimeConstant = 0.78;
      this.sourceNode = this.ctx.createMediaElementSource(el);
      this.sourceNode.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
      this.freqBuffer = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));
    } catch {
      this.analyser = null;
    }
  }

  private stopInactiveElements(keep: HTMLAudioElement) {
    for (const el of [this.corsAudio, this.directAudio]) {
      if (el && el !== keep && !el.paused) {
        el.pause();
      }
    }
  }

  private patch(partial: Partial<AudioEngineState>) {
    this.state = { ...this.state, ...partial };
    this.listeners.forEach((fn) => fn(this.state));
  }

  setCallbacks(callbacks: AudioTransportCallbacks) {
    this.callbacks = { ...this.callbacks, ...callbacks };
  }

  triggerNext() {
    this.callbacks.onNext?.();
  }

  triggerPrevious() {
    this.callbacks.onPrevious?.();
  }

  subscribe(fn: AudioListener): () => void {
    this.listeners.add(fn);
    fn(this.state);
    return () => this.listeners.delete(fn);
  }

  /**
   * Automatically unlock audio playback on the user's first interaction anywhere in the app.
   * Once unlocked, scheduled Adhan audio plays automatically with no extra click required.
   * If an Adhan was already blocked by browser autoplay policy, it plays immediately on that gesture.
   */
  installAutoplayUnlock() {
    if (this.unlockInstalled || typeof window === 'undefined') return;
    this.unlockInstalled = true;

    const cleanup = () => {
      window.removeEventListener('pointerdown', onGesture, true);
      window.removeEventListener('keydown', onGesture, true);
      window.removeEventListener('touchstart', onGesture, true);
      window.removeEventListener('click', onGesture, true);
    };

    const onGesture = () => {
      unlockChimeAudio();
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }

      // If an Adhan is waiting on autoplay permission, trigger it right inside this gesture!
      if (this.pendingAdhanRequest) {
        this.audioUnlocked = true;
        cleanup();
        void this.playPendingAdhan();
        return;
      }

      if (this.audioUnlocked) {
        cleanup();
        return;
      }

      const el = this.ensureDirectAudio();
      // If something is already playing, the element is already unlocked.
      if (this.state.playing || this.state.isAdhanPlaying || !el.paused) {
        this.audioUnlocked = true;
        cleanup();
        return;
      }

      this.isPriming = true;
      const prevMuted = el.muted;
      const prevSrc = el.getAttribute('src');
      el.muted = true;
      el.src = SILENT_PRIME_WAV;
      el.play()
        .then(() => {
          if (el.src === SILENT_PRIME_WAV) {
            el.pause();
            el.currentTime = 0;
          }
          this.audioUnlocked = true;
          cleanup();
        })
        .catch(() => {
          // Will retry on next gesture
        })
        .finally(() => {
          el.muted = prevMuted;
          if (el.src === SILENT_PRIME_WAV) {
            if (prevSrc) {
              el.src = prevSrc;
            } else {
              el.removeAttribute('src');
            }
          }
          this.isPriming = false;
        });
    };

    window.addEventListener('pointerdown', onGesture, true);
    window.addEventListener('keydown', onGesture, true);
    window.addEventListener('touchstart', onGesture, true);
    window.addEventListener('click', onGesture, true);
  }

  getState(): AudioEngineState {
    return this.state;
  }

  private shouldUseDirectElement(track: MediaTrackMeta): boolean {
    // Every online source (radio and recitations) skips Web Audio, which can stall or mute it.
    return track.source !== 'local-file';
  }

  private async playOnElement(track: MediaTrackMeta, useDirect: boolean, startAtSec?: number) {
    const el = useDirect ? this.ensureDirectAudio() : this.ensureCorsAudio();
    this.stopInactiveElements(el);
    this.activeElement = el;
    el.volume = this.state.isAdhanPlaying ? el.volume : this.state.volume;
    el.muted = this.state.muted;

    this.pendingSeekSec = typeof startAtSec === 'number' && startAtSec > 2 ? startAtSec : null;
    el.src = track.url;
    if (track.isLive) {
      el.load();
    }

    this.startTimeoutGuard(track);

    if (!useDirect && (track.source === 'local-file' || track.source === 'quran-cdn' || track.source === 'radio')) {
      this.tryAttachAnalyser(el);
    }
    if (!useDirect && this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }

    try {
      await el.play();
      this.updateMediaSession(track);
    } catch (err) {
      this.clearTimeoutGuard();
      const name = err instanceof Error ? err.name : '';
      if (name === 'AbortError') return; // superseded by a newer track selection
      const isAutoplayBlocked = name === 'NotAllowedError';
      const msg = isAutoplayBlocked
        ? 'Playback was blocked by browser autoplay policy. Click Play to start audio.'
        : err instanceof Error
          ? err.message
          : 'Unable to start audio playback.';
      const msgAr = isAutoplayBlocked
        ? 'تم حظر التشغيل التلقائي من المتصفح. اضغط تشغيل لبدء الصوت.'
        : 'تعذر بدء تشغيل الصوت. تحقق من الاتصال ثم أعد المحاولة.';
      this.patch({ playing: false, loading: false, error: msg, errorAr: msgAr });
    }
  }

  async playTrack(track: MediaTrackMeta, startAtSec?: number) {
    // Cancel any ongoing Adhan cleanly when user chooses another track
    if (this.state.isAdhanPlaying) {
      this.interrupted = null;
      this.patch({ isAdhanPlaying: false });
    }

    if (this.state.track?.isObjectUrl && this.state.track.url !== track.url) {
      URL.revokeObjectURL(this.state.track.url);
    }

    if (track.source === 'radio' && track.verifiedHttpsCors === false && !isTauriRuntime()) {
      this.clearTimeoutGuard();
      this.activeElement?.pause();
      this.activeElement = null;
      this.patch({
        track,
        playing: false,
        loading: false,
        currentTime: 0,
        duration: 0,
        error: 'This station redirects to an insecure HTTP stream that browsers block on HTTPS pages. Choose an HTTPS station instead.',
        errorAr: 'تحوّل هذه الإذاعة البث إلى HTTP غير آمن، فيحجبه المتصفح داخل صفحات HTTPS. اختر إذاعة تعمل عبر HTTPS.',
      });
      return;
    }

    this.triedDirectFallback = false;
    this.patch({
      track,
      loading: true,
      error: null,
      errorAr: null,
      currentTime: typeof startAtSec === 'number' && startAtSec > 2 ? startAtSec : 0,
      duration: 0,
    });

    const useDirect = this.shouldUseDirectElement(track);
    await this.playOnElement(track, useDirect, startAtSec);
  }

  /**
   * Play an Adhan audio source (custom local blob OR verified built-in HTTPS URL) through the unified engine.
   * Uses the untainted direct <audio> element so non-CORS HTTPS recordings never play silently and
   * never stall on a suspended Web AudioContext.
   */
  async playAdhan(
    url: string,
    adhanVolume: number,
    meta: { title: string; artist: string; isObjectUrl?: boolean },
    onErrorFallback?: () => void,
  ) {
    // Remember currently active track so we can restore after Adhan ends
    if (this.state.track && !this.state.isAdhanPlaying) {
      this.interrupted = {
        track: this.state.track,
        currentTime: this.state.currentTime,
        wasPlaying: this.state.playing,
        volume: this.state.volume,
      };
    }

    // Clear any stale pending object URL if replaced by a new Adhan
    if (
      this.pendingAdhanRequest?.meta.isObjectUrl &&
      this.pendingAdhanRequest.url !== url
    ) {
      URL.revokeObjectURL(this.pendingAdhanRequest.url);
    }
    this.pendingAdhanRequest = null;

    const adhanTrack: MediaTrackMeta = {
      id: `adhan_${Date.now()}`,
      title: meta.title,
      artist: meta.artist,
      source: 'adhan',
      url,
      isLive: false,
      isObjectUrl: meta.isObjectUrl,
    };

    const el = this.ensureDirectAudio();
    this.stopInactiveElements(el);
    this.activeElement = el;
    const clampedVol = Math.max(0, Math.min(1, adhanVolume));
    el.volume = clampedVol;
    el.muted = false;

    this.patch({
      track: adhanTrack,
      loading: true,
      error: null,
      errorAr: null,
      isAdhanPlaying: true,
      pendingAdhan: null,
      currentTime: 0,
      duration: 0,
    });

    el.src = url;
    el.load();
    try {
      await el.play();
      this.audioUnlocked = true;
      this.updateMediaSession(adhanTrack);
    } catch (err) {
      const name = err instanceof Error ? err.name : '';
      if (name === 'AbortError') return;

      if (name === 'NotAllowedError') {
        // Browser blocked autoplay because no gesture occurred yet.
        // Keep the Adhan queued so ANY click/keypress or the one-tap banner plays it immediately.
        this.pendingAdhanRequest = { url, adhanVolume, meta, onErrorFallback };
        // Re-arm gesture listener in case it was already removed
        this.unlockInstalled = false;
        this.installAutoplayUnlock();
        this.patch({
          playing: false,
          loading: false,
          isAdhanPlaying: false,
          pendingAdhan: { title: meta.title, artist: meta.artist },
          error: 'Autoplay was paused by your browser. Click anywhere or press Play Adhan.',
          errorAr: 'أوقف المتصفح الصوت مؤقتًا قبل التفاعل مع الصفحة. اضغط في أي مكان أو اضغط تشغيل الأذان.',
        });
        return;
      }

      // Network / codec error: clean up and fall back to prayer chime so user still hears an alert.
      this.patch({
        playing: false,
        loading: false,
        isAdhanPlaying: false,
        pendingAdhan: null,
        error: 'Could not load Adhan audio. Check your connection or upload a local file.',
        errorAr: 'تعذر تحميل ملف الأذان. تحقق من الاتصال أو اختر ملف أذان محليًا.',
      });
      this.restoreAfterAdhan();
      onErrorFallback?.();
    }
  }

  async playPendingAdhan() {
    const req = this.pendingAdhanRequest;
    if (!req) return;
    this.pendingAdhanRequest = null;
    await this.playAdhan(req.url, req.adhanVolume, req.meta, req.onErrorFallback);
  }

  clearPendingAdhan() {
    if (this.pendingAdhanRequest?.meta.isObjectUrl) {
      URL.revokeObjectURL(this.pendingAdhanRequest.url);
    }
    this.pendingAdhanRequest = null;
    if (this.state.pendingAdhan) {
      this.patch({ pendingAdhan: null });
    }
  }

  private restoreAfterAdhan() {
    const prevTrack = this.state.track;
    const saved = this.interrupted;
    this.interrupted = null;
    if (prevTrack?.isObjectUrl && prevTrack.url !== this.pendingAdhanRequest?.url) {
      URL.revokeObjectURL(prevTrack.url);
    }
    this.patch({ isAdhanPlaying: false, playing: false, loading: false });
    if (this.corsAudio) this.corsAudio.volume = this.state.volume;
    if (this.directAudio) this.directAudio.volume = this.state.volume;

    if (saved && saved.wasPlaying) {
      void this.playTrack(saved.track, saved.track.isLive ? undefined : saved.currentTime);
    } else if (saved) {
      this.patch({ track: saved.track, currentTime: saved.currentTime });
    }
  }

  stopAdhan() {
    this.clearPendingAdhan();
    if (!this.state.isAdhanPlaying) return;
    this.activeElement?.pause();
    this.restoreAfterAdhan();
  }

  async retry() {
    if (!this.state.track) return;
    await this.playTrack(this.state.track, this.state.track.isLive ? undefined : this.state.currentTime);
  }

  private setMediaSessionPlaybackState(state: MediaSessionPlaybackState) {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.playbackState = state;
    } catch {
      // ignore
    }
  }

  private syncMediaSessionPosition(position: number, duration: number) {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    if (!Number.isFinite(duration) || duration <= 0) return;
    try {
      navigator.mediaSession.setPositionState?.({
        duration,
        playbackRate: 1,
        position: Math.max(0, Math.min(duration, position)),
      });
    } catch {
      // ignore unsupported position updates
    }
  }

  private updateMediaSession(track: MediaTrackMeta) {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      const artType = track.artwork?.toLowerCase().includes('.png') ? 'image/png' : 'image/jpeg';
      const art =
        track.artwork && !track.artwork.startsWith('data:image/svg')
          ? [{ src: track.artwork, sizes: '512x512', type: artType }]
          : [];
      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.title,
        artist: track.artist,
        album: track.quranMeta ? track.quranMeta.moshafNameEn : 'REDORA Audio',
        artwork: art,
      });
      navigator.mediaSession.setActionHandler('play', () => this.togglePlay());
      navigator.mediaSession.setActionHandler('pause', () => this.pause());
      navigator.mediaSession.setActionHandler('nexttrack', () => this.callbacks.onNext?.());
      navigator.mediaSession.setActionHandler('previoustrack', () => this.callbacks.onPrevious?.());
      navigator.mediaSession.setActionHandler('seekto', (details) => {
        if (typeof details.seekTime === 'number') this.seek(details.seekTime);
      });
      navigator.mediaSession.setActionHandler('seekbackward', (details) => {
        this.seek(this.state.currentTime - (details.seekOffset ?? 10));
      });
      navigator.mediaSession.setActionHandler('seekforward', (details) => {
        this.seek(this.state.currentTime + (details.seekOffset ?? 10));
      });
    } catch {
      // Ignore unsupported MediaSession actions
    }
  }

  async togglePlay() {
    if (!this.activeElement || !this.state.track) return;
    if (this.activeElement === this.corsAudio && this.ctx && this.ctx.state === 'suspended') {
      try {
        await this.ctx.resume();
      } catch {
        // ignore
      }
    }
    if (this.activeElement.paused) {
      if (this.state.track.isLive) {
        // Reconnect live stream cleanly instead of resuming stale buffer
        await this.retry();
        return;
      }
      try {
        await this.activeElement.play();
      } catch {
        this.patch({
          error: 'Unable to resume audio playback.',
          errorAr: 'تعذر استكمال تشغيل الصوت.',
        });
      }
    } else {
      this.activeElement.pause();
    }
  }

  pause() {
    if (this.activeElement && !this.activeElement.paused) {
      this.activeElement.pause();
    }
  }

  stop() {
    this.clearTimeoutGuard();
    if (this.state.isAdhanPlaying) {
      this.stopAdhan();
      return;
    }
    if (!this.activeElement) return;
    this.activeElement.pause();
    if (!this.state.track?.isLive) {
      try {
        this.activeElement.currentTime = 0;
      } catch {
        // ignore
      }
    }
    this.pendingSeekSec = null;
    this.patch({ playing: false, loading: false, currentTime: 0 });
    this.setMediaSessionPlaybackState('none');
  }

  seek(timeSec: number) {
    if (!this.activeElement || !Number.isFinite(this.activeElement.duration) || this.activeElement.duration <= 0) {
      return;
    }
    const clamped = Math.max(0, Math.min(this.activeElement.duration, timeSec));
    this.activeElement.currentTime = clamped;
    this.patch({ currentTime: clamped });
  }

  replay() {
    if (!this.activeElement) return;
    this.activeElement.currentTime = 0;
    this.patch({ currentTime: 0 });
    this.activeElement.play().catch(() => {
      this.patch({
        error: 'Unable to replay audio track.',
        errorAr: 'تعذر إعادة تشغيل المقطع.',
      });
    });
  }

  setVolume(vol: number) {
    const clamped = Math.max(0, Math.min(1, vol));
    const shouldMute = clamped === 0;
    if (this.corsAudio) {
      this.corsAudio.volume = clamped;
      this.corsAudio.muted = shouldMute;
    }
    if (this.directAudio) {
      this.directAudio.volume = clamped;
      this.directAudio.muted = shouldMute;
    }
    this.patch({ volume: clamped, muted: shouldMute });
  }

  toggleMute() {
    const nextMuted = !this.state.muted;
    if (this.corsAudio) this.corsAudio.muted = nextMuted;
    if (this.directAudio) this.directAudio.muted = nextMuted;
    this.patch({ muted: nextMuted });
  }

  getFrequencies(): number[] {
    if (!this.analyser || !this.state.playing || this.activeElement !== this.corsAudio) return [];
    this.analyser.getByteFrequencyData(this.freqBuffer);
    return Array.from(this.freqBuffer).slice(0, 20).map((v) => v / 255);
  }
}

export const audioEngine = new RedoraAudioEngine();
