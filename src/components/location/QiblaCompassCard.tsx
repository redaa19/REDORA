import { Compass } from 'lucide-react';
import { calculateQiblaDirection, formatLocationShort } from '../../services/locationService';
import { UserLocationPreference } from '../../types/location';
import { Language } from '../../types/redora';

interface QiblaCompassCardProps {
  location: UserLocationPreference;
  language: Language;
}

export function QiblaCompassCard({ location, language }: QiblaCompassCardProps) {
  const isAr = language === 'ar';
  const qibla = calculateQiblaDirection(location.latitude, location.longitude);
  const cityLabel = formatLocationShort(location, language);

  return (
    <div className="redora-panel rounded-2xl p-5 flex items-center justify-between gap-4">
      <div className="flex flex-col gap-1.5 min-w-0">
        <div className="flex items-center gap-1.5 text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
          <Compass className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
          <span>{isAr ? 'اتجاه القبلة' : 'Qibla Direction'}</span>
        </div>
        <div className="font-mono-num text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
          {qibla.bearingDeg.toFixed(1)}°
          <span className="ms-2 text-xs font-sans font-medium" style={{ color: 'var(--accent)' }}>
            {isAr ? qibla.cardinalAr : qibla.cardinalEn}
          </span>
        </div>
        <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
          {isAr
            ? `من ${cityLabel} · ${qibla.distanceKm.toLocaleString('ar-EG')} كم إلى الكعبة`
            : `From ${cityLabel} · ${qibla.distanceKm.toLocaleString('en-US')} km to Kaaba`}
        </div>
        <div className="font-mono-num text-[10px]" style={{ color: 'var(--text-muted)' }}>
          {location.latitude.toFixed(4)}°N, {location.longitude.toFixed(4)}°E
        </div>
      </div>

      {/* Precision SVG Compass Dial */}
      <div
        className="relative w-24 h-24 shrink-0 rounded-full border flex items-center justify-center"
        style={{
          background:
            'radial-gradient(circle, color-mix(in srgb, var(--accent) 12%, transparent), var(--bg-elevated) 72%)',
          borderColor: 'var(--border-strong)',
        }}
        aria-label={`Qibla bearing ${qibla.bearingDeg} degrees from North`}
      >
        <span className="absolute top-1.5 text-[9px] font-bold font-mono-num" style={{ color: 'var(--text-muted)' }}>N</span>
        <span className="absolute bottom-1.5 text-[9px] font-mono-num" style={{ color: 'var(--text-muted)' }}>S</span>
        <span className="absolute end-1.5 text-[9px] font-mono-num" style={{ color: 'var(--text-muted)' }}>E</span>
        <span className="absolute start-1.5 text-[9px] font-mono-num" style={{ color: 'var(--text-muted)' }}>W</span>

        <svg
          viewBox="0 0 100 100"
          className="w-20 h-20 transition-transform duration-500 ease-out"
          style={{ transform: `rotate(${qibla.bearingDeg}deg)` }}
        >
          <polygon points="50,12 56,50 44,50" fill="var(--accent)" />
          <polygon points="50,88 55,50 45,50" fill="var(--border-strong)" />
          <circle cx="50" cy="50" r="5" fill="var(--text-primary)" />
          <circle cx="50" cy="12" r="3" fill="#d4af37" />
        </svg>
      </div>
    </div>
  );
}

