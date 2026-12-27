import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Command,
  FileText,
  Globe,
  Palette,
  Search,
  CheckSquare,
  X,
  Music,
} from 'lucide-react';
import { useRedoraStore } from '../store/useRedoraStore';
import { THEME_LIST } from '../data/themes';
import { audioEngine } from '../services/audioEngine';
import { QURAN_RADIOS } from '../data/islamicData';

interface PaletteResult {
  id: string;
  label: string;
  sub: string;
  icon: typeof Search;
  action: () => void;
}

export function CommandPalette() {
  const {
    searchOpen,
    setSearchOpen,
    language,
    setLanguage,
    setActiveNav,
    openIslandMode,
    notes,
    tasks,
    setThemeId,
  } = useRedoraStore();

  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (searchOpen) {
      setQuery('');
      window.setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [searchOpen]);

  const results = useMemo<PaletteResult[]>(() => {
    const q = query.trim().toLowerCase();
    const list: PaletteResult[] = [
      {
        id: 'act_island',
        label: language === 'ar' ? 'توسيع الجزيرة (نظرة عامة)' : 'Open Island Overview',
        sub: 'Quick Action · Ctrl + Alt + I',
        icon: Command,
        action: () => openIslandMode('overview'),
      },
      {
        id: 'act_lang',
        label: language === 'en' ? 'Switch Language to Arabic (RTL)' : 'Switch Language to English (LTR)',
        sub: 'Quick Action · Localization',
        icon: Globe,
        action: () => setLanguage(language === 'en' ? 'ar' : 'en'),
      },
      {
        id: 'act_radio_eg',
        label: language === 'ar' ? 'تشغيل إذاعة القرآن الكريم (مباشر)' : 'Play Quran Radio — Diverse Reciters (Live)',
        sub: 'Media Center · Verified HTTPS Stream',
        icon: Music,
        action: () => {
          audioEngine.playTrack(QURAN_RADIOS[0]);
          openIslandMode('media');
        },
      },
      ...notes.map((n) => ({
        id: `note_${n.id}`,
        label: n.title,
        sub: 'Quick Note',
        icon: FileText,
        action: () => setActiveNav('productivity'),
      })),
      ...tasks.map((t) => ({
        id: `task_${t.id}`,
        label: t.title,
        sub: `Task · ${t.completed ? 'Completed' : 'Active'}`,
        icon: CheckSquare,
        action: () => setActiveNav('productivity'),
      })),
      ...THEME_LIST.map((th) => ({
        id: `theme_${th.id}`,
        label: language === 'ar' ? th.nameAr : th.nameEn,
        sub: `Theme · ${th.mode}`,
        icon: Palette,
        action: () => setThemeId(th.id),
      })),
    ];

    if (!q) return list.slice(0, 10);
    return list.filter(
      (item) => item.label.toLowerCase().includes(q) || item.sub.toLowerCase().includes(q),
    ).slice(0, 14);
  }, [query, language, notes, tasks, openIslandMode, setLanguage, setActiveNav, setThemeId]);

  if (!searchOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-start justify-center pt-[12vh] px-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.58)', backdropFilter: 'blur(8px)' }}
      onClick={() => setSearchOpen(false)}
    >
      <div
        className="w-full max-w-xl redora-island-shell overflow-hidden animate-redora-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
          <Search className="w-4 h-4 shrink-0" style={{ color: 'var(--text-muted)' }} />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setSearchOpen(false);
              if (e.key === 'Enter' && results[0]) {
                results[0].action();
                setSearchOpen(false);
              }
            }}
            placeholder={language === 'ar' ? 'ابحث في الملاحظات، المهام، الثيمات، الأوامر…' : 'Search notes, tasks, themes, actions…'}
            className="flex-1 bg-transparent outline-none text-sm"
            style={{ color: 'var(--text-primary)' }}
          />
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            className="p-1 rounded-md cursor-pointer"
            style={{ color: 'var(--text-muted)' }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="max-h-[360px] overflow-y-auto redora-scroll p-2">
          {results.length === 0 ? (
            <p className="text-center py-8 text-xs" style={{ color: 'var(--text-muted)' }}>
              {language === 'ar' ? 'لا توجد نتائج مطابقة.' : 'No matching results.'}
            </p>
          ) : (
            results.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    item.action();
                    setSearchOpen(false);
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-start transition-colors hover:bg-white/5 cursor-pointer"
                >
                  <Icon className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                      {item.label}
                    </div>
                    <div className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                      {item.sub}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

