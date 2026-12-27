/**
 * Modular event-driven hardware activity & quick actions service for the REDORA Dynamic Island Engine.
 * Uses genuine Web APIs (getUserMedia, getBattery, connection) and cleanly labels Windows-native capabilities.
 */

export interface LiveDeviceActivity {
  micActive: boolean;
  micLevel: number; // 0..1 genuine RMS level
  micError: string | null;
  cameraActive: boolean;
  cameraStream: MediaStream | null;
  cameraError: string | null;
}

type ActivityListener = (state: LiveDeviceActivity) => void;

class IslandActivityService {
  private micStream: MediaStream | null = null;
  private micCtx: AudioContext | null = null;
  private micAnalyser: AnalyserNode | null = null;
  private micRaf = 0;
  private listeners = new Set<ActivityListener>();
  private state: LiveDeviceActivity = {
    micActive: false,
    micLevel: 0,
    micError: null,
    cameraActive: false,
    cameraStream: null,
    cameraError: null,
  };

  private emit(patch: Partial<LiveDeviceActivity>) {
    this.state = { ...this.state, ...patch };
    this.listeners.forEach((fn) => fn(this.state));
  }

  subscribe(fn: ActivityListener): () => void {
    this.listeners.add(fn);
    fn(this.state);
    return () => this.listeners.delete(fn);
  }

  getState(): LiveDeviceActivity {
    return this.state;
  }

  async toggleMicrophone(): Promise<boolean> {
    if (this.state.micActive) {
      this.stopMicrophone();
      return false;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      this.emit({ micError: 'Microphone API is unavailable in this browser.' });
      return false;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.micStream = stream;
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.micCtx = new AudioCtx();
      const source = this.micCtx.createMediaStreamSource(stream);
      this.micAnalyser = this.micCtx.createAnalyser();
      this.micAnalyser.fftSize = 256;
      source.connect(this.micAnalyser);

      const buffer = new Uint8Array(new ArrayBuffer(this.micAnalyser.fftSize));
      const loop = () => {
        if (!this.micAnalyser || !this.state.micActive) return;
        this.micAnalyser.getByteTimeDomainData(buffer);
        let sumSq = 0;
        for (let i = 0; i < buffer.length; i++) {
          const norm = (buffer[i] - 128) / 128;
          sumSq += norm * norm;
        }
        const rms = Math.min(1, Math.sqrt(sumSq / buffer.length) * 3.5);
        this.emit({ micLevel: rms });
        this.micRaf = requestAnimationFrame(loop);
      };

      this.emit({ micActive: true, micError: null, micLevel: 0 });
      this.micRaf = requestAnimationFrame(loop);
      return true;
    } catch {
      this.emit({
        micActive: false,
        micError: 'Microphone access denied or blocked by browser/iframe permissions.',
      });
      return false;
    }
  }

  stopMicrophone() {
    cancelAnimationFrame(this.micRaf);
    this.micStream?.getTracks().forEach((t) => t.stop());
    this.micStream = null;
    this.micCtx?.close().catch(() => {});
    this.micCtx = null;
    this.micAnalyser = null;
    this.emit({ micActive: false, micLevel: 0 });
  }

  async toggleCamera(): Promise<boolean> {
    if (this.state.cameraActive) {
      this.stopCamera();
      return false;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      this.emit({ cameraError: 'Camera API is unavailable in this browser.' });
      return false;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 360 } },
      });
      this.emit({ cameraActive: true, cameraStream: stream, cameraError: null });
      return true;
    } catch {
      this.emit({
        cameraActive: false,
        cameraStream: null,
        cameraError: 'Camera access denied or unavailable in this browser/iframe.',
      });
      return false;
    }
  }

  stopCamera() {
    this.state.cameraStream?.getTracks().forEach((t) => t.stop());
    this.emit({ cameraActive: false, cameraStream: null });
  }
}

export const islandActivity = new IslandActivityService();

export interface QuickActionDescriptor {
  id: string;
  label: string;
  labelAr: string;
  runtime: 'live' | 'windows-settings';
  uri?: string;
  detail: string;
}

export const WINDOWS_SETTINGS_ACTIONS: QuickActionDescriptor[] = [
  {
    id: 'wifi',
    label: 'Wi-Fi Settings',
    labelAr: 'إعدادات الواي فاي',
    runtime: 'windows-settings',
    uri: 'ms-settings:network-wifi',
    detail: 'Opens Windows Wi-Fi panel via Tauri launcher',
  },
  {
    id: 'bluetooth',
    label: 'Bluetooth',
    labelAr: 'البلوتوث',
    runtime: 'windows-settings',
    uri: 'ms-settings:bluetooth',
    detail: 'Opens Windows Bluetooth devices via Tauri launcher',
  },
  {
    id: 'lock',
    label: 'Lock Workstation',
    labelAr: 'قفل الجهاز',
    runtime: 'windows-settings',
    detail: 'Executes LockWorkStation() via src-tauri/src/quick_actions.rs',
  },
];

