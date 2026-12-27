import { type MouseEvent as ReactMouseEvent, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  MessageCircle,
  Phone,
  X,
} from 'lucide-react';
import { REDORA_CONTACT } from '../data/contact';
import { getTranslations } from '../data/i18n';
import { useRedoraStore } from '../store/useRedoraStore';
import { openSafeExternal } from '../utils/openSafe';

export type ContactSectionVariant = 'sidebar' | 'mobile-trigger';

function InstagramGlyph({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
      <circle cx="12" cy="12" r="4.25" />
      <circle cx="17.5" cy="6.5" r="1.15" fill="currentColor" stroke="none" />
    </svg>
  );
}

function FacebookGlyph({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M13.5 21.5v-8.4h2.8l.42-3.28H13.5V7.73c0-.95.26-1.6 1.62-1.6h1.73V3.2a23.3 23.3 0 0 0-2.52-.13c-2.5 0-4.21 1.52-4.21 4.33v2.42H7.28v3.28h2.84v8.4h3.38Z" />
    </svg>
  );
}

async function copyTextSafely(value: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch {
      // Fall through to legacy textarea fallback for restricted WebViews/iframes.
    }
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = value;
    textarea.setAttribute('readonly', '');
    textarea.className = 'fixed -left-[9999px] top-0 opacity-0 pointer-events-none';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

function ContactAccountsList({
  compact = false,
}: {
  compact?: boolean;
}) {
  const language = useRedoraStore((s) => s.language);
  const t = getTranslations(language);
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'error'>('idle');
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopyPhone = async () => {
    const ok = await copyTextSafely(REDORA_CONTACT.phone.display);
    setCopyStatus(ok ? 'copied' : 'error');
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setCopyStatus('idle');
    }, 2200);
  };

  const handleExternalClick = (
    event: ReactMouseEvent<HTMLAnchorElement>,
    url: string,
  ) => {
    event.preventDefault();
    openSafeExternal(url);
  };

  const iconBoxSize = compact ? 'w-7 h-7 rounded-lg' : 'w-9 h-9 rounded-xl';
  const iconSize = compact ? 'w-3.5 h-3.5' : 'w-4 h-4';
  const rowPad = compact ? 'px-2 py-1.5 gap-2 rounded-xl' : 'px-3 py-2.5 gap-3 rounded-xl';

  return (
    <div className={compact ? 'flex flex-col gap-1.5' : 'flex flex-col gap-2'}>
      {/* Phone: tap to call + copy button */}
      <div
        className={`redora-surface-elevated border flex items-center justify-between ${rowPad}`}
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <a
          href={REDORA_CONTACT.phone.telHref}
          aria-label={`${t.contact.call} ${REDORA_CONTACT.phone.display}`}
          className="flex items-center gap-2 min-w-0 flex-1 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          <span
            className={`${iconBoxSize} flex items-center justify-center border shrink-0`}
            style={{
              backgroundColor: 'var(--accent-soft)',
              borderColor: 'color-mix(in srgb, var(--accent) 30%, transparent)',
              color: 'var(--accent)',
            }}
          >
            <Phone className={iconSize} aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1 text-start">
            {!compact && (
              <span
                className="block text-[11px] leading-tight truncate"
                style={{ color: 'var(--text-muted)' }}
              >
                {t.contact.phoneLabel}
              </span>
            )}
            <span
              dir="ltr"
              className={`block font-mono-num font-semibold truncate ${
                compact ? 'text-[11px]' : 'text-xs mt-0.5'
              }`}
              style={{
                color: 'var(--text-primary)',
                textAlign: language === 'ar' ? 'right' : 'left',
              }}
            >
              {REDORA_CONTACT.phone.display}
            </span>
          </span>
        </a>

        <button
          type="button"
          onClick={() => void handleCopyPhone()}
          aria-label={
            copyStatus === 'copied'
              ? t.contact.copiedSuccess
              : copyStatus === 'error'
                ? t.contact.copyError
                : t.contact.copyNumber
          }
          title={
            copyStatus === 'copied'
              ? t.contact.copiedShort
              : copyStatus === 'error'
                ? t.contact.copyError
                : t.contact.copyNumber
          }
          className="shrink-0 inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg border text-[10px] font-medium cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          style={{
            backgroundColor:
              copyStatus === 'copied'
                ? 'color-mix(in srgb, #10b981 14%, transparent)'
                : copyStatus === 'error'
                  ? 'color-mix(in srgb, #f59e0b 14%, transparent)'
                  : 'var(--bg-surface)',
            borderColor:
              copyStatus === 'copied'
                ? 'color-mix(in srgb, #10b981 42%, transparent)'
                : copyStatus === 'error'
                  ? 'color-mix(in srgb, #f59e0b 42%, transparent)'
                  : 'var(--border-subtle)',
            color:
              copyStatus === 'copied'
                ? '#10b981'
                : copyStatus === 'error'
                  ? '#f59e0b'
                  : 'var(--text-secondary)',
          }}
        >
          {copyStatus === 'copied' ? (
            <>
              <Check className="w-3 h-3 shrink-0" aria-hidden="true" />
              <span className="sr-only sm:not-sr-only" aria-live="polite">
                {t.contact.copiedShort}
              </span>
            </>
          ) : copyStatus === 'error' ? (
            <AlertCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
          ) : (
            <Copy className="w-3 h-3 shrink-0" aria-hidden="true" />
          )}
        </button>
      </div>
      {copyStatus === 'error' && (
        <p role="alert" className="text-[10px] px-1" style={{ color: '#f59e0b' }}>
          {t.contact.copyError}
        </p>
      )}

      {/* Social Links: compact icon-first row when in sidebar, full rows in mobile sheet */}
      <div className={compact ? 'grid grid-cols-2 gap-1.5' : 'flex flex-col gap-2'}>
        <a
          href={REDORA_CONTACT.instagram.url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => handleExternalClick(e, REDORA_CONTACT.instagram.url)}
          aria-label={`${t.contact.instagramLabel} ${REDORA_CONTACT.instagram.handle}`}
          title={`${t.contact.instagramLabel} ${REDORA_CONTACT.instagram.handle}`}
          className={`group redora-surface-elevated border flex items-center justify-between transition-colors hover:border-[var(--border-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${rowPad}`}
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <span className="flex items-center gap-2 min-w-0">
            <span
              className={`${iconBoxSize} flex items-center justify-center border shrink-0`}
              style={{
                backgroundColor: 'color-mix(in srgb, #e1306c 13%, transparent)',
                borderColor: 'color-mix(in srgb, #e1306c 26%, transparent)',
                color: '#e1306c',
              }}
            >
              <InstagramGlyph className={iconSize} />
            </span>
            <span className="min-w-0 text-start">
              <span
                className={`block font-medium truncate ${compact ? 'text-[11px]' : 'text-xs'}`}
                style={{ color: 'var(--text-primary)' }}
              >
                {t.contact.instagramLabel}
              </span>
              {!compact && (
                <span
                  dir="ltr"
                  className="block font-mono-num text-[11px] truncate"
                  style={{
                    color: 'var(--text-muted)',
                    textAlign: language === 'ar' ? 'right' : 'left',
                  }}
                >
                  {REDORA_CONTACT.instagram.handle}
                </span>
              )}
            </span>
          </span>
          {!compact && (
            <ExternalLink
              className="w-3.5 h-3.5 shrink-0"
              style={{ color: 'var(--text-muted)' }}
              aria-hidden="true"
            />
          )}
        </a>

        <a
          href={REDORA_CONTACT.facebook.url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => handleExternalClick(e, REDORA_CONTACT.facebook.url)}
          aria-label={t.contact.facebookLabel}
          title={t.contact.facebookLabel}
          className={`group redora-surface-elevated border flex items-center justify-between transition-colors hover:border-[var(--border-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${rowPad}`}
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <span className="flex items-center gap-2 min-w-0">
            <span
              className={`${iconBoxSize} flex items-center justify-center border shrink-0`}
              style={{
                backgroundColor: 'color-mix(in srgb, #1877f2 13%, transparent)',
                borderColor: 'color-mix(in srgb, #1877f2 28%, transparent)',
                color: '#1877f2',
              }}
            >
              <FacebookGlyph className={iconSize} />
            </span>
            <span className="min-w-0 text-start">
              <span
                className={`block font-medium truncate ${compact ? 'text-[11px]' : 'text-xs'}`}
                style={{ color: 'var(--text-primary)' }}
              >
                {t.contact.facebookLabel}
              </span>
              {!compact && (
                <span
                  className="block text-[11px] truncate"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {t.contact.openProfile}
                </span>
              )}
            </span>
          </span>
          {!compact && (
            <ExternalLink
              className="w-3.5 h-3.5 shrink-0"
              style={{ color: 'var(--text-muted)' }}
              aria-hidden="true"
            />
          )}
        </a>
      </div>
    </div>
  );
}

export function ContactSection({
  variant = 'sidebar',
}: {
  variant?: ContactSectionVariant;
}) {
  const language = useRedoraStore((s) => s.language);
  const contactCollapsed = useRedoraStore((s) => s.contactCollapsed);
  const toggleContactCollapsed = useRedoraStore((s) => s.toggleContactCollapsed);
  const t = getTranslations(language);
  const [sheetOpen, setSheetOpen] = useState(false);

  useEffect(() => {
    if (!sheetOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSheetOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sheetOpen]);

  if (variant === 'mobile-trigger') {
    return (
      <>
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          aria-expanded={sheetOpen}
          aria-haspopup="dialog"
          aria-label={t.contact.compactTitle}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl redora-panel text-xs font-medium cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          style={{ color: 'var(--text-primary)' }}
        >
          <MessageCircle className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent)' }} aria-hidden="true" />
          <span>{t.contact.compactTitle}</span>
        </button>

        {sheetOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex flex-col justify-end">
            <div
              className="fixed inset-0 bg-black/50 backdrop-blur-xs"
              onClick={() => setSheetOpen(false)}
              aria-hidden="true"
            />
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="redora-mobile-contact-title"
              className="relative z-10 w-full rounded-t-3xl border-t redora-panel p-5 pb-7 flex flex-col gap-4 animate-redora-enter"
              style={{ borderColor: 'var(--border-strong)' }}
            >
              <div className="flex items-center justify-between gap-3">
                <h2
                  id="redora-mobile-contact-title"
                  className="font-display text-base font-semibold tracking-tight"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {t.contact.title}
                </h2>
                <button
                  type="button"
                  onClick={() => setSheetOpen(false)}
                  aria-label={t.contact.close}
                  className="p-2 rounded-xl border cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    backgroundColor: 'var(--bg-elevated)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
              <ContactAccountsList />
            </div>
          </div>
        )}
      </>
    );
  }

  // Desktop sidebar compact block with persisted collapse/expand toggle
  if (contactCollapsed) {
    return (
      <div className="flex items-center justify-start">
        <button
          type="button"
          onClick={toggleContactCollapsed}
          aria-expanded={false}
          aria-label={t.contact.expand}
          title={t.contact.expand}
          className="w-9 h-9 rounded-xl redora-surface-elevated border flex items-center justify-center cursor-pointer transition-colors hover:border-[var(--border-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          style={{ borderColor: 'var(--border-subtle)', color: 'var(--accent)' }}
        >
          <MessageCircle className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <section
      aria-labelledby="redora-sidebar-contact-title"
      className="redora-panel rounded-2xl p-2.5 flex flex-col gap-2"
    >
      <div className="flex items-center justify-between gap-2 px-1">
        <span
          id="redora-sidebar-contact-title"
          className="text-[11px] font-semibold tracking-tight truncate"
          style={{ color: 'var(--text-secondary)' }}
        >
          {t.contact.title}
        </span>
        <button
          type="button"
          onClick={toggleContactCollapsed}
          aria-expanded={true}
          aria-label={t.contact.collapse}
          title={t.contact.collapse}
          className="w-6 h-6 rounded-lg flex items-center justify-center cursor-pointer transition-colors hover:bg-[var(--bg-elevated)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          style={{ color: 'var(--text-muted)' }}
        >
          <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
      <ContactAccountsList compact />
    </section>
  );
}
