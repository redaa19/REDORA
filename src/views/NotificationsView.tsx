import { useState } from 'react';
import { Bell, CheckCheck, Info, Trash2, Volume2, VolumeX } from 'lucide-react';
import { useRedoraStore } from '../store/useRedoraStore';
import { NotificationPriority } from '../types/redora';
import { playChime } from '../services/soundEffects';

const KNOWN_APPS = ['REDORA', 'WhatsApp', 'Telegram', 'Discord', 'System', 'Downloads'];

export function NotificationsView() {
  const {
    language,
    notifications,
    addNotification,
    markAllNotificationsRead,
    deleteNotification,
    clearNotifications,
    notificationSettings,
    updateNotificationSettings,
    toggleAppMute,
  } = useRedoraStore();

  const [filter, setFilter] = useState<'all' | NotificationPriority>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [app, setApp] = useState('REDORA');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [priority, setPriority] = useState<NotificationPriority>('normal');
  const [permMessage, setPermMessage] = useState<string | null>(null);

  const filtered = filter === 'all' ? notifications : notifications.filter((n) => n.priority === filter);

  const requestBrowserPermission = async () => {
    if (typeof Notification === 'undefined') {
      setPermMessage('Notifications API is not supported in this browser.');
      return;
    }
    try {
      const res = await Notification.requestPermission();
      updateNotificationSettings({ desktopApiEnabled: res === 'granted' });
      setPermMessage(res === 'granted' ? 'Desktop notifications enabled.' : `Permission: ${res}`);
    } catch {
      setPermMessage('Unable to request permission in this frame.');
    }
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addNotification({ app, title: title.trim(), body: body.trim() || 'Notification alert.', priority });
    setTitle('');
    setBody('');
  };

  return (
    <div className="flex flex-col gap-6 animate-redora-enter">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            {language === 'ar' ? 'مركز الإشعارات الذكي' : 'Smart Notification Center'}
          </h1>
          <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
            Centralized alert queue, priority routing, per-app mute rules, and configurable audio chimes.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={markAllNotificationsRead}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs border cursor-pointer"
            style={{ borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
          >
            <CheckCheck className="w-3.5 h-3.5" />
            Mark All Read
          </button>
          <button
            type="button"
            onClick={clearNotifications}
            className="px-3 py-2 rounded-lg text-xs border cursor-pointer"
            style={{ borderColor: 'var(--border-strong)', color: 'var(--text-secondary)' }}
          >
            Clear All
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 flex flex-col gap-4">
          {/* Filter Bar */}
          <div className="flex items-center gap-1 p-1 rounded-xl redora-panel self-start">
            {(['all', 'normal', 'high', 'urgent'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setFilter(p)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium capitalize cursor-pointer"
                style={{
                  backgroundColor: filter === p ? 'var(--accent-soft)' : 'transparent',
                  color: filter === p ? 'var(--accent)' : 'var(--text-secondary)',
                }}
              >
                {p}
              </button>
            ))}
          </div>

          {filtered.length === 0 ? (
            <div className="redora-panel rounded-2xl p-10 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
              No notifications in this view.
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {filtered.map((n) => {
                const isOpen = expandedId === n.id;
                return (
                  <div
                    key={n.id}
                    className="redora-panel rounded-2xl p-4 flex flex-col gap-2 cursor-pointer"
                    onClick={() => setExpandedId(isOpen ? null : n.id)}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                          <span className="font-semibold" style={{ color: n.priority === 'urgent' ? 'var(--accent)' : 'var(--text-primary)' }}>
                            {n.app}
                          </span>
                          <span>·</span>
                          <span className="capitalize">{n.priority}</span>
                          <span>·</span>
                          <span className="font-mono-num">
                            {new Date(n.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                          {!n.read && <span className="font-semibold" style={{ color: 'var(--accent)' }}>Unread</span>}
                        </div>
                        <div className="text-sm font-semibold mt-0.5" style={{ color: 'var(--text-primary)' }}>{n.title}</div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteNotification(n.id);
                        }}
                        className="p-1.5 rounded-lg cursor-pointer"
                        style={{ color: 'var(--text-muted)' }}
                        aria-label="Delete notification"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className={`text-xs ${isOpen ? '' : 'truncate'}`} style={{ color: 'var(--text-secondary)' }}>
                      {n.body}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column Controls */}
        <div className="flex flex-col gap-4">
          <form onSubmit={handleSend} className="redora-panel rounded-2xl p-5 flex flex-col gap-3 text-xs">
            <h3 className="font-display text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
              Send Local Alert
            </h3>
            <select
              value={app}
              onChange={(e) => setApp(e.target.value)}
              className="rounded-lg px-2.5 py-2 border outline-none"
              style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
            >
              {KNOWN_APPS.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Alert title"
              className="rounded-lg px-2.5 py-2 border outline-none"
              style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
            />
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Message preview"
              rows={2}
              className="rounded-lg px-2.5 py-2 border outline-none resize-none"
              style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
            />
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as NotificationPriority)}
              className="rounded-lg px-2.5 py-2 border outline-none"
              style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
            >
              <option value="normal">Normal priority</option>
              <option value="high">High priority</option>
              <option value="urgent">Urgent (auto-expand island)</option>
            </select>
            <button type="submit" className="px-4 py-2 rounded-lg font-medium redora-accent-btn cursor-pointer">
              Send Alert
            </button>
          </form>

          <div className="redora-panel rounded-2xl p-5 flex flex-col gap-3 text-xs">
            <h3 className="font-display text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
              Sound & App Controls
            </h3>
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => updateNotificationSettings({ soundEnabled: !notificationSettings.soundEnabled })}
                className="flex items-center gap-2 cursor-pointer"
                style={{ color: 'var(--text-primary)' }}
              >
                {notificationSettings.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                <span>Chime {notificationSettings.soundEnabled ? 'Enabled' : 'Muted'}</span>
              </button>
              <button
                type="button"
                onClick={() => playChime('notification', notificationSettings.soundVolume)}
                className="text-[11px] cursor-pointer"
                style={{ color: 'var(--accent)' }}
              >
                Test chime
              </button>
            </div>
            <input
              type="range"
              min={0.05}
              max={0.8}
              step={0.05}
              value={notificationSettings.soundVolume}
              onChange={(e) => updateNotificationSettings({ soundVolume: Number(e.target.value) })}
              className="redora-range"
            />
            <button
              type="button"
              onClick={requestBrowserPermission}
              className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border cursor-pointer"
              style={{ borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
            >
              <Bell className="w-3.5 h-3.5" />
              Enable OS Browser Notifications
            </button>
            {permMessage && <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{permMessage}</p>}

            <div className="pt-2 border-t flex flex-col gap-1.5" style={{ borderColor: 'var(--border-subtle)' }}>
              <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Per-App Rules (click to mute)</span>
              <div className="flex flex-wrap gap-1.5">
                {KNOWN_APPS.map((a) => {
                  const muted = notificationSettings.mutedApps.includes(a);
                  return (
                    <button
                      key={a}
                      type="button"
                      onClick={() => toggleAppMute(a)}
                      className="px-2.5 py-1 rounded-lg text-[11px] border cursor-pointer"
                      style={{
                        borderColor: muted ? 'var(--border-subtle)' : 'var(--border-strong)',
                        color: muted ? 'var(--text-muted)' : 'var(--text-primary)',
                        textDecoration: muted ? 'line-through' : 'none',
                      }}
                    >
                      {a}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="redora-panel rounded-2xl p-4 flex items-start gap-3 text-xs" style={{ color: 'var(--text-secondary)' }}>
        <Info className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--accent-secondary)' }} />
        <div>
          <strong style={{ color: 'var(--text-primary)' }}>WhatsApp, Telegram & Discord Live Toast Mirroring: </strong>
          Reading third-party desktop app notifications requires Windows 10/11 <code className="font-mono-num">UserNotificationListener</code> permissions. That native integration is implemented in{' '}
          <code className="font-mono-num">src-tauri/src/notifications.rs</code>.
        </div>
      </div>
    </div>
  );
}

