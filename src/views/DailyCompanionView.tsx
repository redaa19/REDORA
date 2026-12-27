import { useCallback, useEffect, useMemo, useState } from 'react';
import { BookOpen, Copy, ExternalLink, Heart, ImageDown, MoonStar, RefreshCw } from 'lucide-react';
import { useRedoraStore } from '../store/useRedoraStore';
import { formatCountdown, formatHijriDate, getNextPrayer } from '../services/prayerTimes';
import { formatLocationShort } from '../services/locationService';
import {
  DUA_CATEGORIES,
  DailyItem,
  DailyKind,
  DuaCategoryId,
  loadDaily,
  loadDuaCategory,
} from '../services/islamicContent';
import { renderReminderImage, shareOrDownloadImage } from '../services/shareCard';

const FAV_KEY = 'redora-companion-favorites-v1';

function readFavorites(): DailyItem[] {
  try {
    return JSON.parse(localStorage.getItem(FAV_KEY) || '[]') as DailyItem[];
  } catch {
    return [];
  }
}

const TXT = {
  ar: {
    title: 'رفيقك اليومي',
    subtitle: 'آية وحديث ودعاء ومواقيت الصلاة في مكان واحد',
    nextPrayer: 'الصلاة القادمة',
    remaining: 'متبقي على أذان',
    previous: 'السابقة',
    sunrise: 'الشروق',
    verse: 'آية اليوم',
    dua: 'دعاء من القرآن',
    hadith: 'حديث اليوم',
    duaLibrary: 'أدعية مأثورة وقرآنية حسب الموضوع',
    duaLibraryNote: 'النصوص من API القرآن الكريم (Al Quran Cloud) و HadeethEnc.com دون أي تعديل.',
    favorites: 'المفضلة',
    noFavorites: 'لم تحفظ شيئًا بعد. اضغط على القلب في أي بطاقة.',
    copy: 'نسخ',
    copied: 'تم النسخ',
    save: 'حفظ',
    saved: 'محفوظ',
    image: 'صورة',
    imageDone: 'تم تجهيز الصورة',
    source: 'المصدر',
    openReader: 'افتح قارئ القرآن',
    loading: 'جارٍ التحميل…',
    failed: 'تعذّر تحميل المحتوى من المصدر. تأكد من الاتصال ثم أعد المحاولة.',
    retry: 'إعادة المحاولة',
    stale: 'يُعرض آخر محتوى محفوظ لأن المصدر غير متاح الآن.',
    remove: 'حذف',
  },
  en: {
    title: 'Islamic Daily Companion',
    subtitle: 'A verse, a hadith, a dua and prayer times in one place',
    nextPrayer: 'Next prayer',
    remaining: 'Time until',
    previous: 'Previous',
    sunrise: 'Sunrise',
    verse: 'Verse of the day',
    dua: 'Quranic supplication',
    hadith: 'Hadith of the day',
    duaLibrary: 'Categorized Duas & Supplications',
    duaLibraryNote: 'Fetched unmodified from Al Quran Cloud and HadeethEnc.com with source links.',
    favorites: 'Favorites',
    noFavorites: 'Nothing saved yet. Tap the heart on any card.',
    copy: 'Copy',
    copied: 'Copied',
    save: 'Save',
    saved: 'Saved',
    image: 'Image',
    imageDone: 'Image ready',
    source: 'Source',
    openReader: 'Open Quran reader',
    loading: 'Loading…',
    failed: 'Could not load this content from its source. Check your connection and try again.',
    retry: 'Try again',
    stale: 'Showing the last saved content because the source is unreachable right now.',
    remove: 'Remove',
  },
} as const;

type Strings = (typeof TXT)['ar'] | (typeof TXT)['en'];

function ItemActions({
  item,
  tx,
  isFav,
  onToggleFavorite,
  onOpenReader,
  showReader,
  onFlash,
}: {
  item: DailyItem;
  tx: Strings;
  isFav: boolean;
  onToggleFavorite: (item: DailyItem) => void;
  onOpenReader?: () => void;
  showReader?: boolean;
  onFlash: (msg: string) => void;
}) {
  const copy = async () => {
    const text = [item.arabic, item.translation, item.reference, item.extra?.join(' | '), item.sourceUrl]
      .filter(Boolean)
      .join('\n\n');
    try {
      await navigator.clipboard.writeText(text);
      onFlash(tx.copied);
    } catch {
      onFlash('—');
    }
  };

  const makeImage = async () => {
    try {
      const blob = await renderReminderImage(item);
      await shareOrDownloadImage(blob, `redora-${item.id.replace(/[^a-z0-9]+/gi, '-')}.png`);
      onFlash(tx.imageDone);
    } catch {
      onFlash('—');
    }
  };

  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      <button type="button" onClick={() => void copy()} className="redora-surface-elevated rounded-xl px-3 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer">
        <Copy className="w-3.5 h-3.5" />
        {tx.copy}
      </button>
      <button
        type="button"
        onClick={() => onToggleFavorite(item)}
        aria-pressed={isFav}
        className="redora-surface-elevated rounded-xl px-3 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
      >
        <Heart className="w-3.5 h-3.5" fill={isFav ? 'currentColor' : 'none'} style={{ color: isFav ? 'var(--accent)' : undefined }} />
        {isFav ? tx.saved : tx.save}
      </button>
      <button type="button" onClick={() => void makeImage()} className="redora-surface-elevated rounded-xl px-3 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer">
        <ImageDown className="w-3.5 h-3.5" />
        {tx.image}
      </button>
      <a
        href={item.sourceUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="redora-surface-elevated rounded-xl px-3 py-2 text-xs inline-flex items-center gap-1.5"
      >
        <ExternalLink className="w-3.5 h-3.5" />
        {tx.source}
      </a>
      {showReader && onOpenReader && (
        <button type="button" onClick={onOpenReader} className="redora-accent-btn rounded-xl px-3 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer">
          <BookOpen className="w-3.5 h-3.5" />
          {tx.openReader}
        </button>
      )}
    </div>
  );
}

function ContentCard(props: {
  kind: DailyKind;
  heading: string;
  lang: 'ar' | 'en';
  timeZone: string;
  tx: Strings;
  favorites: DailyItem[];
  onToggleFavorite: (item: DailyItem) => void;
  onOpenReader?: () => void;
}) {
  const { kind, heading, lang, timeZone, tx, favorites, onToggleFavorite, onOpenReader } = props;
  const [item, setItem] = useState<DailyItem | null>(null);
  const [stale, setStale] = useState(false);
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [note, setNote] = useState('');

  const load = useCallback(() => {
    setState('loading');
    void loadDaily(kind, lang, timeZone).then((r) => {
      setItem(r.item);
      setStale(r.stale);
      setState(r.item ? 'ready' : 'failed');
    });
  }, [kind, lang, timeZone]);

  useEffect(load, [load]);

  const flash = (msg: string) => {
    setNote(msg);
    window.setTimeout(() => setNote(''), 1800);
  };

  const isFav = !!item && favorites.some((f) => f.id === item.id);

  return (
    <section className="redora-scripture-surface border rounded-2xl p-6 flex flex-col gap-4" style={{ borderColor: 'var(--border-subtle)' }}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-sm font-semibold" style={{ color: 'var(--text-secondary)' }}>
          {heading}
        </h2>
        {note && (
          <span role="status" className="text-xs font-medium" style={{ color: 'var(--accent)' }}>
            {note}
          </span>
        )}
      </div>

      {state === 'loading' && (
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          {tx.loading}
        </p>
      )}

      {state === 'failed' && (
        <div className="flex flex-col gap-3 items-start">
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            {tx.failed}
          </p>
          <button type="button" onClick={load} className="redora-accent-btn rounded-xl px-3.5 py-2 text-xs inline-flex items-center gap-2 cursor-pointer">
            <RefreshCw className="w-4 h-4" />
            {tx.retry}
          </button>
        </div>
      )}

      {state === 'ready' && item && (
        <>
          {stale && (
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {tx.stale}
            </p>
          )}
          <p
            dir="rtl"
            lang="ar"
            className="font-scripture text-[1.7rem] leading-[2.3] text-center"
            style={{ color: 'var(--text-primary)' }}
          >
            {item.arabic}
          </p>
          {item.translation && (
            <p dir="ltr" lang="en" className="text-sm leading-relaxed text-center" style={{ color: 'var(--text-secondary)' }}>
              {item.translation}
            </p>
          )}
          <div className="text-xs text-center flex flex-col gap-1" style={{ color: 'var(--text-muted)' }}>
            <span className="font-medium" style={{ color: 'var(--accent-secondary)' }}>
              {item.reference}
            </span>
            {item.extra?.map((e) => <span key={e}>{e}</span>)}
            <span>
              {tx.source}: {item.sourceName}
            </span>
          </div>
          <ItemActions
            item={item}
            tx={tx}
            isFav={isFav}
            onToggleFavorite={onToggleFavorite}
            onOpenReader={onOpenReader}
            showReader={kind !== 'hadith'}
            onFlash={flash}
          />
        </>
      )}
    </section>
  );
}

function CategorizedDuasSection({
  lang,
  tx,
  favorites,
  onToggleFavorite,
}: {
  lang: 'ar' | 'en';
  tx: Strings;
  favorites: DailyItem[];
  onToggleFavorite: (item: DailyItem) => void;
}) {
  const [cat, setCat] = useState<DuaCategoryId>('quranic');
  const [items, setItems] = useState<DailyItem[]>([]);
  const [stale, setStale] = useState(false);
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [flashMsg, setFlashMsg] = useState<Record<string, string>>({});

  const load = useCallback(() => {
    setState('loading');
    void loadDuaCategory(cat, lang, 6).then((res) => {
      setItems(res.items);
      setStale(res.stale);
      setState(res.items.length > 0 ? 'ready' : 'failed');
    });
  }, [cat, lang]);

  useEffect(load, [load]);

  const setItemFlash = (id: string, msg: string) => {
    setFlashMsg((prev) => ({ ...prev, [id]: msg }));
    window.setTimeout(() => {
      setFlashMsg((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }, 1800);
  };

  return (
    <section className="redora-panel rounded-2xl p-6 flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="font-display text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
          {tx.duaLibrary}
        </h2>
        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
          {tx.duaLibraryNote}
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {DUA_CATEGORIES.map((c) => {
          const active = cat === c.id;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => setCat(c.id)}
              className="px-3.5 py-2 rounded-xl text-xs font-medium border cursor-pointer transition-colors"
              style={{
                borderColor: active ? 'var(--accent)' : 'var(--border-subtle)',
                backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-elevated)',
                color: active ? 'var(--accent)' : 'var(--text-secondary)',
              }}
            >
              {lang === 'ar' ? c.labelAr : c.labelEn}
            </button>
          );
        })}
      </div>

      {state === 'loading' && (
        <p className="text-sm py-4" style={{ color: 'var(--text-muted)' }}>
          {tx.loading}
        </p>
      )}

      {state === 'failed' && (
        <div className="flex flex-col gap-3 items-start py-2">
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            {tx.failed}
          </p>
          <button type="button" onClick={load} className="redora-accent-btn rounded-xl px-3.5 py-2 text-xs inline-flex items-center gap-2 cursor-pointer">
            <RefreshCw className="w-4 h-4" />
            {tx.retry}
          </button>
        </div>
      )}

      {state === 'ready' && (
        <div className="flex flex-col gap-3">
          {stale && (
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {tx.stale}
            </p>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {items.map((item) => {
              const isFav = favorites.some((f) => f.id === item.id);
              return (
                <article
                  key={item.id}
                  className="redora-scripture-surface border rounded-2xl p-5 flex flex-col justify-between gap-3"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <p
                    dir="rtl"
                    lang="ar"
                    className="font-scripture text-[1.45rem] leading-[2.2] text-center"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {item.arabic}
                  </p>
                  {item.translation && (
                    <p dir="ltr" lang="en" className="text-xs leading-relaxed text-center" style={{ color: 'var(--text-secondary)' }}>
                      {item.translation}
                    </p>
                  )}
                  <div className="text-[11px] text-center flex flex-col gap-1" style={{ color: 'var(--text-muted)' }}>
                    <span className="font-medium" style={{ color: 'var(--accent-secondary)' }}>
                      {item.reference}
                    </span>
                    {item.extra?.map((e) => <span key={e}>{e}</span>)}
                    <span>{item.sourceName}</span>
                    {flashMsg[item.id] && (
                      <span role="status" className="font-medium" style={{ color: 'var(--accent)' }}>
                        {flashMsg[item.id]}
                      </span>
                    )}
                  </div>
                  <ItemActions
                    item={item}
                    tx={tx}
                    isFav={isFav}
                    onToggleFavorite={onToggleFavorite}
                    onFlash={(msg) => setItemFlash(item.id, msg)}
                  />
                </article>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}

export function DailyCompanionView() {
  const { language, prayer, location, setActiveNav } = useRedoraStore();
  const lang = language === 'ar' ? 'ar' : 'en';
  const tx = TXT[lang];
  const timeZone = location.timezone || 'Africa/Cairo';
  const [now, setNow] = useState(() => new Date());
  const [favorites, setFavorites] = useState<DailyItem[]>(readFavorites);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const info = useMemo(() => getNextPrayer(now, prayer), [now, prayer]);
  const schedule = info.schedule;
  const nowSec = useMemo(() => {
    const local = new Date(now.getTime() + prayer.timezoneOffset * 3_600_000);
    return local.getUTCHours() * 3600 + local.getUTCMinutes() * 60 + local.getUTCSeconds();
  }, [now, prayer.timezoneOffset]);

  const { previous, progress } = useMemo(() => {
    const actual = schedule.filter((p) => p.isActualPrayer);
    const done = actual.filter((p) => p.hours * 3600 <= nowSec);
    const prev = done.length ? done[done.length - 1] : actual[actual.length - 1];
    const prevSec = done.length ? prev.hours * 3600 : prev.hours * 3600 - 86_400;
    const nextSec = nowSec + info.remainingSeconds;
    const span = Math.max(1, nextSec - prevSec);
    return { previous: prev, progress: Math.min(1, Math.max(0, (nowSec - prevSec) / span)) };
  }, [schedule, nowSec, info.remainingSeconds]);

  const nameOf = (p: { nameAr: string; nameEn: string }) => (lang === 'ar' ? p.nameAr : p.nameEn);
  const city = formatLocationShort(location, language, prayer.city);

  const toggleFavorite = (item: DailyItem) => {
    setFavorites((prev) => {
      const next = prev.some((f) => f.id === item.id) ? prev.filter((f) => f.id !== item.id) : [item, ...prev];
      try {
        localStorage.setItem(FAV_KEY, JSON.stringify(next));
      } catch {
        /* storage unavailable */
      }
      return next;
    });
  };

  return (
    <div className="flex flex-col gap-6 w-full max-w-[1100px] mx-auto animate-redora-enter">
      <header className="flex flex-col gap-1 pb-4 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
          {tx.title}
        </h1>
        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
          {tx.subtitle} · {formatHijriDate(now, lang)} · {city}
        </p>
      </header>

      <section className="redora-panel rounded-2xl p-6 flex flex-col gap-5" aria-label={tx.nextPrayer}>
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
            {tx.nextPrayer}
          </span>
          <MoonStar className="w-4 h-4" style={{ color: 'var(--accent-secondary)' }} />
        </div>
        <div className="flex flex-col items-center gap-1 text-center">
          <span className="font-display text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
            {nameOf(info.next)} · {info.next.timeStr}
          </span>
          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
            {tx.remaining} {nameOf(info.next)}
          </span>
          <span
            className="font-mono-num text-5xl font-semibold tracking-tight"
            style={{ color: 'var(--accent)' }}
            role="timer"
            aria-live="off"
          >
            {formatCountdown(info.remainingSeconds)}
          </span>
        </div>
        <div>
          <div
            className="h-1.5 w-full rounded-full overflow-hidden"
            style={{ backgroundColor: 'var(--border-subtle)' }}
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress * 100)}
          >
            <div className="h-full rounded-full" style={{ width: `${progress * 100}%`, backgroundColor: 'var(--accent)' }} />
          </div>
          <div className="mt-1.5 flex justify-between text-[11px]" style={{ color: 'var(--text-muted)' }}>
            <span>
              {tx.previous}: {nameOf(previous)} {previous.timeStr}
            </span>
            <span>{nameOf(info.next)}</span>
          </div>
        </div>
        <ul className="grid grid-cols-3 sm:grid-cols-6 gap-2">
          {schedule.map((p) => {
            const isNext = p.key === info.next.key;
            return (
              <li
                key={p.key}
                className="rounded-xl px-2 py-2.5 text-center"
                style={{
                  backgroundColor: isNext ? 'var(--accent-soft)' : 'transparent',
                  border: `1px solid ${isNext ? 'var(--accent)' : 'var(--border-subtle)'}`,
                  opacity: p.isActualPrayer ? 1 : 0.78,
                }}
              >
                <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  {p.key === 'sunrise' ? tx.sunrise : nameOf(p)}
                </div>
                <div className="font-mono-num text-sm font-semibold mt-0.5" style={{ color: 'var(--text-primary)' }}>
                  {p.timeStr}
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <ContentCard kind="verse" heading={tx.verse} lang={lang} timeZone={timeZone} tx={tx} favorites={favorites} onToggleFavorite={toggleFavorite} onOpenReader={() => setActiveNav('prayer')} />
        <ContentCard kind="dua" heading={tx.dua} lang={lang} timeZone={timeZone} tx={tx} favorites={favorites} onToggleFavorite={toggleFavorite} onOpenReader={() => setActiveNav('prayer')} />
      </div>
      <ContentCard kind="hadith" heading={tx.hadith} lang={lang} timeZone={timeZone} tx={tx} favorites={favorites} onToggleFavorite={toggleFavorite} />

      <CategorizedDuasSection lang={lang} tx={tx} favorites={favorites} onToggleFavorite={toggleFavorite} />

      <section className="redora-panel rounded-2xl p-6 flex flex-col gap-3">
        <h2 className="font-display text-sm font-semibold" style={{ color: 'var(--text-secondary)' }}>
          {tx.favorites}
        </h2>
        {favorites.length === 0 ? (
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            {tx.noFavorites}
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {favorites.map((f) => (
              <li
                key={f.id}
                className="redora-scripture-surface rounded-xl p-4 flex flex-col gap-2 border"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <p dir="rtl" lang="ar" className="font-scripture text-xl leading-[2.1]" style={{ color: 'var(--text-primary)' }}>
                  {f.arabic}
                </p>
                <div className="flex items-center justify-between gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
                  <span style={{ color: 'var(--accent-secondary)' }}>{f.reference}</span>
                  <button type="button" onClick={() => toggleFavorite(f)} className="underline cursor-pointer">
                    {tx.remove}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
