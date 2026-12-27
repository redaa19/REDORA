import { useRef, useState } from 'react';
import { Download, ExternalLink, Info, Trash2, XCircle } from 'lucide-react';
import { useRedoraStore } from '../store/useRedoraStore';
import { formatBytes, isSafeHttpUrl, openSafeExternal, triggerDownloadFile } from '../utils/openSafe';

export function DownloadsView() {
  const { language, downloads, addDownload, updateDownload, removeDownload, clearFinishedDownloads, exportConfig } =
    useRedoraStore();

  const [urlInput, setUrlInput] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const controllersRef = useRef<Map<string, AbortController>>(new Map());

  const startUrlDownload = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = urlInput.trim();
    if (!isSafeHttpUrl(target)) {
      setStatusMsg('Enter a valid http:// or https:// URL.');
      return;
    }

    const guessedName = decodeURIComponent(target.split('/').pop()?.split('?')[0] || 'download.bin');
    const id = `dl_${Date.now()}`;
    const controller = new AbortController();
    controllersRef.current.set(id, controller);

    addDownload({
      id,
      filename: guessedName,
      url: target,
      status: 'active',
      receivedBytes: 0,
      totalBytes: null,
      speedBps: 0,
      startedAt: Date.now(),
    });
    setUrlInput('');
    setStatusMsg(null);

    try {
      const response = await fetch(target, { signal: controller.signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const contentLen = response.headers.get('content-length');
      const total = contentLen ? Number(contentLen) : null;
      updateDownload(id, { totalBytes: Number.isFinite(total) ? total : null });

      const reader = response.body?.getReader();
      if (!reader) throw new Error('ReadableStream unavailable');

      const chunks: BlobPart[] = [];
      let received = 0;
      const started = performance.now();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          chunks.push(value);
          received += value.byteLength;
          const elapsedSec = Math.max(0.1, (performance.now() - started) / 1000);
          updateDownload(id, { receivedBytes: received, speedBps: received / elapsedSec });
        }
      }

      const blob = new Blob(chunks);
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = guessedName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 2000);

      updateDownload(id, { status: 'completed', completedAt: Date.now(), speedBps: 0, receivedBytes: received, totalBytes: received });
      controllersRef.current.delete(id);
    } catch (err) {
      controllersRef.current.delete(id);
      if (err instanceof DOMException && err.name === 'AbortError') {
        updateDownload(id, { status: 'failed', error: 'Cancelled by user.', speedBps: 0 });
      } else {
        // Cross-origin servers without CORS headers cannot be streamed via fetch — offer real browser download handoff
        updateDownload(id, {
          status: 'browser',
          speedBps: 0,
          note: 'Server blocks CORS byte streaming; opened in browser download handler.',
        });
        openSafeExternal(target);
      }
    }
  };

  const handleExportBackupDownload = () => {
    const json = exportConfig();
    const bytes = new Blob([json]).size;
    const filename = `redora-config-${new Date().toISOString().slice(0, 10)}.json`;
    triggerDownloadFile(filename, json, 'application/json');
    addDownload({
      id: `dl_${Date.now()}`,
      filename,
      url: 'local://redora-config-backup',
      status: 'completed',
      receivedBytes: bytes,
      totalBytes: bytes,
      speedBps: 0,
      startedAt: Date.now(),
      completedAt: Date.now(),
    });
  };

  const cancelDownload = (id: string) => {
    controllersRef.current.get(id)?.abort();
  };

  return (
    <div className="flex flex-col gap-6 animate-redora-enter">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            {language === 'ar' ? 'مدير التحميلات' : 'Download Manager'}
          </h1>
          <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
            Real streaming download monitor with byte progress, speed, ETA, cancellation, and browser handoff when CORS restricts fetch.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportBackupDownload}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs border cursor-pointer"
            style={{ borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
          >
            <Download className="w-3.5 h-3.5" />
            Export Settings Backup
          </button>
          <button
            type="button"
            onClick={clearFinishedDownloads}
            className="px-3 py-2 rounded-lg text-xs border cursor-pointer"
            style={{ borderColor: 'var(--border-strong)', color: 'var(--text-secondary)' }}
          >
            Clear Finished
          </button>
        </div>
      </div>

      <form onSubmit={startUrlDownload} className="redora-panel rounded-2xl p-4 flex flex-col sm:flex-row gap-2">
        <input
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          placeholder="https://example.com/file.zip"
          className="flex-1 rounded-lg px-3 py-2 text-xs border outline-none"
          style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
        />
        <button type="submit" className="px-5 py-2 rounded-lg text-xs font-medium redora-accent-btn cursor-pointer whitespace-nowrap">
          Start Download
        </button>
      </form>
      {statusMsg && <p className="text-xs text-amber-400">{statusMsg}</p>}

      {downloads.length === 0 ? (
        <div className="redora-panel rounded-2xl p-10 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
          No downloads queued yet. Paste a direct download URL above or export your REDORA configuration backup.
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {downloads.map((d) => {
            const pct = d.totalBytes ? Math.min(100, Math.round((d.receivedBytes / d.totalBytes) * 100)) : null;
            const etaSec =
              d.status === 'active' && d.totalBytes && d.speedBps > 0
                ? Math.max(1, Math.round((d.totalBytes - d.receivedBytes) / d.speedBps))
                : null;
            return (
              <div key={d.id} className="redora-panel rounded-2xl p-4 flex flex-col gap-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>{d.filename}</div>
                    <div className="text-[11px] font-mono-num mt-0.5 flex flex-wrap items-center gap-2" style={{ color: 'var(--text-muted)' }}>
                      <span className="capitalize">{d.status}</span>
                      <span>·</span>
                      <span>
                        {formatBytes(d.receivedBytes)}
                        {d.totalBytes ? ` / ${formatBytes(d.totalBytes)}` : ''}
                      </span>
                      {d.status === 'active' && d.speedBps > 0 && (
                        <>
                          <span>·</span>
                          <span>{formatBytes(d.speedBps)}/s</span>
                        </>
                      )}
                      {etaSec !== null && (
                        <>
                          <span>·</span>
                          <span>ETA {etaSec}s</span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {d.status === 'active' && (
                      <button
                        type="button"
                        onClick={() => cancelDownload(d.id)}
                        className="p-1.5 rounded-lg cursor-pointer text-amber-400"
                        aria-label="Cancel download"
                      >
                        <XCircle className="w-4 h-4" />
                      </button>
                    )}
                    {isSafeHttpUrl(d.url) && (
                      <button
                        type="button"
                        onClick={() => openSafeExternal(d.url)}
                        className="p-1.5 rounded-lg cursor-pointer"
                        style={{ color: 'var(--text-secondary)' }}
                        aria-label="Open source URL"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => removeDownload(d.id)}
                      className="p-1.5 rounded-lg cursor-pointer"
                      style={{ color: 'var(--text-muted)' }}
                      aria-label="Remove entry"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                {pct !== null && (
                  <div className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--border-subtle)' }}>
                    <div className="h-full transition-all" style={{ width: `${pct}%`, backgroundColor: 'var(--accent)' }} />
                  </div>
                )}
                {(d.error || d.note) && (
                  <p className="text-[11px]" style={{ color: d.error ? '#f59e0b' : 'var(--text-muted)' }}>
                    {d.error || d.note}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div className="redora-panel rounded-2xl p-4 flex items-start gap-3 text-xs" style={{ color: 'var(--text-secondary)' }}>
        <Info className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--accent-secondary)' }} />
        <div>
          <strong style={{ color: 'var(--text-primary)' }}>Browser Downloads Folder & IDM Monitoring: </strong>
          Native file-system watching (<code className="font-mono-num">Downloads/</code> folder, <code className="font-mono-num">.crdownload</code>, <code className="font-mono-num">.part</code>, and IDM temporary files) plus opening downloaded files/folders lives in{' '}
          <code className="font-mono-num">src-tauri/src/downloads.rs</code>.
        </div>
      </div>
    </div>
  );
}

