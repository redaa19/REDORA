/**
 * Safe runtime bridge between the REDORA React UI and Tauri 2 Rust backend.
 * Detects window.__TAURI_INTERNALS__ at runtime without adding hard runtime errors in web previews.
 */

interface TauriEventPayload<T = unknown> {
  event: string;
  id: number;
  payload: T;
}

interface TauriInternals {
  invoke?: <T = unknown>(cmd: string, args?: Record<string, unknown>) => Promise<T>;
  transformCallback?: <T = unknown>(
    callback?: (response: T) => void,
    once?: boolean,
  ) => number;
  unregisterCallback?: (id: number) => void;
  metadata?: {
    currentWindow?: { label?: string };
  };
}

function getTauriInternals(): TauriInternals | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { __TAURI_INTERNALS__?: TauriInternals };
  return w.__TAURI_INTERNALS__?.invoke ? w.__TAURI_INTERNALS__ : null;
}

export function isTauriRuntime(): boolean {
  return getTauriInternals() !== null;
}

export async function invokeTauri<T = unknown>(
  cmd: string,
  args?: Record<string, unknown>,
): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  const tauri = getTauriInternals();
  if (!tauri?.invoke) {
    return { ok: false, error: 'Tauri desktop runtime is not active in browser preview.' };
  }
  try {
    const data = await tauri.invoke<T>(cmd, args);
    return { ok: true, data };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

/**
 * Label of the current native window ("main" or "island") when running inside Tauri.
 * Returns null in a normal browser.
 */
export function getTauriWindowLabel(): string | null {
  if (typeof window === 'undefined') return null;
  return getTauriInternals()?.metadata?.currentWindow?.label ?? null;
}

/**
 * Emit a Tauri 2 event across all windows (main <-> island).
 * Returns false when running in a standard browser preview.
 */
export async function emitTauriEvent<T = unknown>(event: string, payload?: T): Promise<boolean> {
  const tauri = getTauriInternals();
  if (!tauri?.invoke) return false;
  try {
    await tauri.invoke('plugin:event|emit', {
      event,
      payload: payload ?? null,
    });
    return true;
  } catch {
    return false;
  }
}

/**
 * Subscribe to a Tauri 2 event emitted from Rust or another window.
 * Returns an async cleanup function.
 */
export async function listenTauriEvent<T = unknown>(
  event: string,
  handler: (payload: T) => void,
): Promise<() => void> {
  const tauri = getTauriInternals();
  if (!tauri?.invoke || !tauri.transformCallback) {
    return () => {};
  }
  let callbackId: number | null = null;
  let eventId: number | null = null;
  try {
    callbackId = tauri.transformCallback<TauriEventPayload<T>>((evt) => {
      handler(evt.payload);
    });
    eventId = await tauri.invoke<number>('plugin:event|listen', {
      event,
      target: { kind: 'Any' },
      handler: callbackId,
    });
  } catch {
    if (callbackId !== null) tauri.unregisterCallback?.(callbackId);
    return () => {};
  }

  return () => {
    if (eventId !== null) {
      tauri.invoke?.('plugin:event|unlisten', { event, eventId }).catch(() => {});
    }
    if (callbackId !== null) {
      tauri.unregisterCallback?.(callbackId);
    }
  };
}

/**
 * Initiate native window dragging on the current Tauri window (supports multi-monitor drag).
 */
export async function startNativeWindowDrag(): Promise<boolean> {
  const res = await invokeTauri('plugin:window|start_dragging');
  return res.ok;
}
