import { useState } from 'react';
import { QuranReciter } from '../../types/quran';

interface ReciterPortraitProps {
  src?: string | null;
  name: string;
  monogram?: string;
  tone?: QuranReciter['accentTone'];
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  ringActive?: boolean;
  className?: string;
}

const SIZE_MAP: Record<NonNullable<ReciterPortraitProps['size']>, string> = {
  xs: 'w-7 h-7 text-[10px] rounded-lg',
  sm: 'w-10 h-10 text-xs rounded-xl',
  md: 'w-14 h-14 text-sm rounded-xl',
  lg: 'w-20 h-20 text-lg rounded-2xl',
  xl: 'w-28 h-28 text-2xl rounded-2xl',
};

const TONE_BG: Record<QuranReciter['accentTone'], string> = {
  emerald: 'linear-gradient(145deg, rgba(16,185,129,0.28), rgba(6,78,59,0.58))',
  gold: 'linear-gradient(145deg, rgba(212,175,55,0.28), rgba(92,68,16,0.55))',
  teal: 'linear-gradient(145deg, rgba(20,184,166,0.26), rgba(17,94,89,0.56))',
  amber: 'linear-gradient(145deg, rgba(245,158,11,0.26), rgba(120,53,15,0.52))',
};

/**
 * Displays an authentic, lazy-loaded portrait when verified, or a dignified Islamic
 * calligraphic monogram fallback when unavailable or offline. Never shows broken icons or fake faces.
 */
export function ReciterPortrait({
  src,
  name,
  monogram = 'ق',
  tone = 'emerald',
  size = 'md',
  ringActive = false,
  className = '',
}: ReciterPortraitProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);

  const canShowImg = Boolean(src) && failedSrc !== src;
  const isLoaded = loadedSrc === src;

  return (
    <div
      className={`relative shrink-0 overflow-hidden flex items-center justify-center border select-none ${SIZE_MAP[size]} ${className}`}
      style={{
        background: TONE_BG[tone],
        borderColor: ringActive ? '#d4af37' : 'rgba(212, 175, 55, 0.24)',
        boxShadow: ringActive ? '0 0 0 2px rgba(16,185,129,0.45), 0 8px 22px rgba(0,0,0,0.35)' : undefined,
      }}
      title={name}
    >
      {/* Always keep serene monogram underneath while image lazy-loads or if missing */}
      <span
        className="font-bold tracking-tight"
        style={{
          color: '#f3e5ab',
          fontFamily: "'Cairo', sans-serif",
          opacity: canShowImg && isLoaded ? 0 : 1,
          transition: 'opacity 240ms ease',
        }}
      >
        {monogram}
      </span>

      {canShowImg && src && (
        <img
          src={src}
          alt={name}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={() => setLoadedSrc(src)}
          onError={() => setFailedSrc(src)}
          className="absolute inset-0 w-full h-full object-cover object-top"
          style={{
            opacity: isLoaded ? 1 : 0,
            transition: 'opacity 280ms ease',
          }}
        />
      )}
    </div>
  );
}

