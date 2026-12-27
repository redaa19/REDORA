/**
 * Real cross-window synchronization for REDORA.
 * Keeps settings, visibility, timers (Pomodoro + Island Timer), and alerts in sync between:
 *  - Tauri desktop "main" <-> "island" webviews (via native Tauri emit/listen events)
 *  - Multiple browser tabs (via BroadcastChannel + storage event fallback)
 *
 * Also provides configurable keyboard shortcut parsing and matching.
 */

import { emitTauriEvent, isTauriRuntime, listenTauriEvent } from './tauriBridge';

const CHANNEL_NAME = 'redora-cross-window-sync-v1';
const TAURI_SYNC_EVENT = 'redora:sync-state';

export const WINDOW_INSTANCE_ID = `win_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

export interface SyncMessage<T = unknown> {
  type: 'state-patch' | 'timer-tick' | 'audio-state';
  sourceId: string;
  ts: number;
  payload: T;
}

let channel: BroadcastChannel | null = null;
function getChannel(): BroadcastChannel | null {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') return null;
  if (!channel) {
    try {
      channel = new BroadcastChannel(CHANNEL_NAME);
    } catch {
      return null;
    }
  }
  return channel;
}

export function broadcastSyncMessage<T>(type: SyncMessage['type'], payload: T): void {
  const msg: SyncMessage<T> = {
    type,
    sourceId: WINDOW_INSTANCE_ID,
    ts: Date.now(),
    payload,
  };
  try {
    getChannel()?.postMessage(msg);
  } catch {
    // ignore closed channel
  }
  if (isTauriRuntime()) {
    void emitTauriEvent(TAURI_SYNC_EVENT, msg);
  }
}

export function subscribeSyncMessages(handler: (msg: SyncMessage) => void): () => void {
  const dispatch = (msg: SyncMessage | null | undefined) => {
    if (!msg || typeof msg !== 'object') return;
    if (msg.sourceId === WINDOW_INSTANCE_ID) return;
    handler(msg);
  };

  const ch = getChannel();
  const onBc = (e: MessageEvent<SyncMessage>) => dispatch(e.data);
  ch?.addEventListener('message', onBc);

  let unlistenTauri: (() => void) | null = null;
  let disposed = false;
  if (isTauriRuntime()) {
    void listenTauriEvent<SyncMessage>(TAURI_SYNC_EVENT, dispatch).then((fn) => {
      if (disposed) fn();
      else unlistenTauri = fn;
    });
  }

  return () => {
    disposed = true;
    ch?.removeEventListener('message', onBc);
    unlistenTauri?.();
  };
}

/** Normalize user-configured keyboard shortcut strings like "Ctrl+Alt+I" or "Ctrl+Shift+Space". */
export function normalizeShortcut(raw: string | undefined | null): string {
  const fallback = 'Ctrl+Alt+I';
  if (!raw || typeof raw !== 'string') return fallback;
  const parts = raw
    .split('+')
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) return fallback;
  return parts
    .map((p) => {
      const lower = p.toLowerCase();
      if (lower === 'ctrl' || lower === 'control') return 'Ctrl';
      if (lower === 'alt' || lower === 'option') return 'Alt';
      if (lower === 'shift') return 'Shift';
      if (lower === 'meta' || lower === 'cmd' || lower === 'win' || lower === 'super') return 'Meta';
      if (lower === ' ') return 'Space';
      return p.length === 1 ? p.toUpperCase() : p[0].toUpperCase() + p.slice(1);
    })
    .join('+');
}

export function matchesShortcut(e: KeyboardEvent, shortcutStr: string): boolean {
  const normalized = normalizeShortcut(shortcutStr);
  const parts = normalized.split('+');
  const wantCtrl = parts.includes('Ctrl');
  const wantAlt = parts.includes('Alt');
  const wantShift = parts.includes('Shift');
  const wantMeta = parts.includes('Meta');
  const keyPart = parts.find((p) => !['Ctrl', 'Alt', 'Shift', 'Meta'].includes(p));
  if (!keyPart) return false;

  if (e.ctrlKey !== wantCtrl || e.altKey !== wantAlt || e.shiftKey !== wantShift || e.metaKey !== wantMeta) {
    return false;
  }

  const eventKey = e.key === ' ' ? 'Space' : e.key.length === 1 ? e.key.toUpperCase() : e.key;
  return eventKey.toLowerCase() === keyPart.toLowerCase();
}

export function formatShortcutEvent(e: KeyboardEvent): string | null {
  const modifiers: string[] = [];
  if (e.ctrlKey) modifiers.push('Ctrl');
  if (e.altKey) modifiers.push('Alt');
  if (e.shiftKey) modifiers.push('Shift');
  if (e.metaKey) modifiers.push('Meta');

  const k = e.key;
  if (['Control', 'Alt', 'Shift', 'Meta'].includes(k)) return null;
  if (modifiers.length === 0) return null; // require at least one modifier so normal typing isn't captured

  const keyLabel = k === ' ' ? 'Space' : k.length === 1 ? k.toUpperCase() : k;
  return [...modifiers, keyLabel].join('+');
}
