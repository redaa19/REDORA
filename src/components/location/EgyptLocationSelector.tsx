import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  LocateFixed,
  MapPin,
  Navigation,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useRedoraStore } from '../../store/useRedoraStore';
import {
  EGYPT_REGION_LABELS,
  TOTAL_EGYPT_CITIES,
  TOTAL_EGYPT_GOVERNORATES,
} from '../../data/egyptLocations';
import {
  findNearestEgyptCity,
  formatLocationFull,
  getCityById,
  getGovernorateById,
  getTimezoneOffsetHours,
  searchCitiesInGovernorate,
  searchEgyptGovernorates,
} from '../../services/locationService';
import { EgyptCity, EgyptGovernorate } from '../../types/location';

interface EgyptLocationSelectorProps {
  compact?: boolean;
  onLocationChange?: () => void;
}

const CITY_KIND_LABELS: Record<EgyptCity['kind'], { en: string; ar: string }> = {
  capital: { en: 'Capital', ar: 'العاصمة' },
  city: { en: 'City', ar: 'مدينة' },
  district: { en: 'District', ar: 'حي' },
  'new-city': { en: 'New City', ar: 'مدينة جديدة' },
  resort: { en: 'Coastal / Resort', ar: 'ساحلية / سياحية' },
};

export function EgyptLocationSelector({
  compact = false,
  onLocationChange,
}: EgyptLocationSelectorProps) {
  const { language, location, setEgyptLocation, setCustomLocation } = useRedoraStore();
  const isAr = language === 'ar';

  // Draft governorate/city so changing governorate resets city selection cleanly
  // without clobbering the persisted saved location until a valid city is picked.
  const [draftGovId, setDraftGovId] = useState<string | null>(location.governorateId);
  const [draftCityId, setDraftCityId] = useState<string | null>(location.cityId);

  const [govOpen, setGovOpen] = useState(false);
  const [cityOpen, setCityOpen] = useState(false);
  const [govQuery, setGovQuery] = useState('');
  const [cityQuery, setCityQuery] = useState('');

  // Optional explicit GPS consent flow
  const [gpsPromptOpen, setGpsPromptOpen] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [statusTone, setStatusTone] = useState<'info' | 'success' | 'warn'>('info');

  const govRef = useRef<HTMLDivElement>(null);
  const cityRef = useRef<HTMLDivElement>(null);

  // Sync draft when persisted location changes externally (e.g., import backup, reset)
  useEffect(() => {
    setDraftGovId(location.governorateId);
    setDraftCityId(location.cityId);
  }, [location.governorateId, location.cityId, location.updatedAt]);

  // Close dropdowns on outside click
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (govRef.current && !govRef.current.contains(e.target as Node)) {
        setGovOpen(false);
      }
      if (cityRef.current && !cityRef.current.contains(e.target as Node)) {
        setCityOpen(false);
      }
    };
    window.addEventListener('mousedown', onClick);
    return () => window.removeEventListener('mousedown', onClick);
  }, []);

  const filteredGovs = useMemo(() => searchEgyptGovernorates(govQuery), [govQuery]);
  const selectedGov = useMemo(() => getGovernorateById(draftGovId), [draftGovId]);
  const filteredCities = useMemo(
    () => searchCitiesInGovernorate(draftGovId, cityQuery),
    [draftGovId, cityQuery],
  );
  const selectedCity = useMemo(
    () => (draftGovId ? getCityById(draftGovId, draftCityId) : null),
    [draftGovId, draftCityId],
  );

  const handleSelectGov = (gov: EgyptGovernorate) => {
    // Requirement: When governorate changes, reset city selection and show only its cities.
    if (gov.id !== draftGovId) {
      setDraftGovId(gov.id);
      setDraftCityId(null);
      setCityQuery('');
      setStatusTone('info');
      setStatusMessage(
        isAr
          ? `تم اختيار محافظة ${gov.nameAr}. اختر المدينة الآن لتحديث المواقيت والطقس والقبلة.`
          : `Selected ${gov.nameEn}. Choose a city below to apply coordinates.`,
      );
    }
    setGovOpen(false);
    setGovQuery('');
    setCityOpen(true);
  };

  const handleSelectCity = (city: EgyptCity) => {
    if (!draftGovId) return;
    setDraftCityId(city.id);
    setCityOpen(false);
    setCityQuery('');
    const ok = setEgyptLocation(draftGovId, city.id, 'egypt-manual');
    if (ok) {
      const gov = getGovernorateById(draftGovId);
      setStatusTone('success');
      setStatusMessage(
        isAr
          ? `تم حفظ موقعك: ${city.nameAr}، ${gov?.nameAr ?? ''}.`
          : `Saved location: ${city.nameEn}, ${gov?.nameEn ?? ''}.`,
      );
      onLocationChange?.();
    }
  };

  const handleSwitchManualMode = () => {
    setGpsPromptOpen(false);
    if (location.governorateId && location.cityId) {
      setEgyptLocation(location.governorateId, location.cityId, 'egypt-manual');
    }
    setStatusTone('info');
    setStatusMessage(
      isAr
        ? 'تم تفعيل الوضع اليدوي. يمكنك اختيار المحافظة والمدينة في أي وقت.'
        : 'Manual location mode active. Select any governorate and city freely.',
    );
  };

  const executeGpsDetection = () => {
    setGpsPromptOpen(false);
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setStatusTone('warn');
      setStatusMessage(
        isAr
          ? 'المتصفح لا يدعم تحديد الموقع الجغرافي. استخدم الاختيار اليدوي.'
          : 'Geolocation is not supported here. Please use manual selection.',
      );
      return;
    }
    setGpsLoading(true);
    setStatusTone('info');
    setStatusMessage(
      isAr ? 'جاري تحديد أقرب مدينة مصرية محليًا…' : 'Detecting nearest Egyptian city locally…',
    );
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(4));
        const lon = Number(pos.coords.longitude.toFixed(4));
        const nearest = findNearestEgyptCity(lat, lon);
        if (nearest) {
          setDraftGovId(nearest.governorate.id);
          setDraftCityId(nearest.city.id);
          setEgyptLocation(nearest.governorate.id, nearest.city.id, 'egypt-gps');
          setStatusTone('success');
          setStatusMessage(
            isAr
              ? `تم التحديد عبر GPS: ${nearest.city.nameAr}، ${nearest.governorate.nameAr} (يبعد ${nearest.distanceKm} كم).`
              : `GPS matched: ${nearest.city.nameEn}, ${nearest.governorate.nameEn} (${nearest.distanceKm} km away).`,
          );
          onLocationChange?.();
        } else {
          const tzOff = -Math.round(new Date().getTimezoneOffset() / 60);
          setCustomLocation({
            labelEn: 'GPS Location',
            labelAr: 'موقع GPS الحالي',
            latitude: lat,
            longitude: lon,
            timezoneOffset: tzOff,
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
            mode: 'custom',
          });
          setStatusTone('info');
          setStatusMessage(
            isAr
              ? 'موقعك خارج نطاق مصر حاليًا؛ تم حفظ إحداثياتك محليًا. يمكنك اختيار مدينة مصرية يدويًا.'
              : 'You appear to be outside Egypt; coordinates saved locally. You can pick any Egyptian city manually.',
          );
          onLocationChange?.();
        }
        setGpsLoading(false);
      },
      (err) => {
        setGpsLoading(false);
        setStatusTone('warn');
        setStatusMessage(
          err.code === err.PERMISSION_DENIED
            ? isAr
              ? 'تم رفض إذن الموقع. تم الإبقاء على الاختيار اليدوي دون تغيير.'
              : 'Location permission declined. Keeping your manual selection unchanged.'
            : isAr
              ? 'تعذر قراءة إشارة GPS. يرجى اختيار المحافظة والمدينة يدويًا.'
              : 'Unable to acquire GPS signal. Please choose your governorate and city manually.',
        );
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
    );
  };

  const modeBadge =
    location.mode === 'egypt-gps'
      ? isAr
        ? 'GPS محلي'
        : 'GPS Match'
      : location.mode === 'international'
        ? isAr
          ? 'عالمي'
          : 'International'
        : location.mode === 'custom'
          ? isAr
            ? 'إحداثيات مخصصة'
            : 'Custom Coords'
          : isAr
            ? 'اختيار يدوي'
            : 'Manual Mode';

  const needsCityPick = Boolean(draftGovId && !draftCityId);
  const tzOffset =
    location.timezone === 'Africa/Cairo'
      ? getTimezoneOffsetHours('Africa/Cairo')
      : undefined;

  return (
    <div className="flex flex-col gap-3.5 text-xs">
      {/* Clear Selected Location Banner */}
      <div
        className="rounded-2xl border p-4 flex flex-col gap-2"
        style={{
          background:
            'linear-gradient(145deg, color-mix(in srgb, var(--accent) 12%, var(--bg-elevated)), var(--bg-elevated))',
          borderColor: 'color-mix(in srgb, var(--accent) 32%, var(--border-subtle))',
        }}
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex items-start gap-2.5 min-w-0">
            <div
              className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
              style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
            >
              <MapPin className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] uppercase tracking-wider font-semibold" style={{ color: 'var(--text-muted)' }}>
                {isAr ? 'الموقع الحالي المحفوظ' : 'Saved Active Location'}
              </div>
              <div className="font-display text-sm font-bold truncate mt-0.5" style={{ color: 'var(--text-primary)' }}>
                {formatLocationFull(location, language)}
              </div>
              <div className="font-mono-num text-[10px] mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5" style={{ color: 'var(--text-secondary)' }}>
                <span>
                  {location.latitude.toFixed(4)}°N, {location.longitude.toFixed(4)}°E
                </span>
                <span>·</span>
                <span>
                  {location.timezone}
                  {tzOffset !== undefined ? ` (UTC+${tzOffset})` : ''}
                </span>
              </div>
            </div>
          </div>

          <span
            className="text-[10px] font-medium px-2 py-0.5 rounded-md border shrink-0"
            style={{
              borderColor: location.mode === 'egypt-gps' ? 'rgba(16,185,129,0.45)' : 'var(--border-strong)',
              color: location.mode === 'egypt-gps' ? '#6ee7b7' : 'var(--text-secondary)',
              backgroundColor: location.mode === 'egypt-gps' ? 'rgba(16,185,129,0.12)' : 'transparent',
            }}
          >
            {modeBadge}
          </span>
        </div>

        {!compact && (
          <div className="text-[10px] pt-2 border-t flex items-center justify-between gap-2" style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}>
            <span>
              {isAr
                ? `${TOTAL_EGYPT_GOVERNORATES} محافظة · ${TOTAL_EGYPT_CITIES} مدينة وحي ومركز`
                : `${TOTAL_EGYPT_GOVERNORATES} governorates · ${TOTAL_EGYPT_CITIES} cities, districts & markazes`}
            </span>
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="w-3 h-3 text-emerald-400" />
              {isAr ? 'محفوظ محليًا' : 'Stored locally'}
            </span>
          </div>
        )}
      </div>

      {/* Dual Searchable Selectors */}
      <div className={`grid grid-cols-1 ${compact ? '' : 'sm:grid-cols-2'} gap-3`}>
        {/* 1. Searchable Governorate Selector */}
        <div ref={govRef} className="relative flex flex-col gap-1">
          <label className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
            {isAr ? '١. المحافظة (٢٧ محافظة)' : '1. Governorate (27)'}
          </label>
          <button
            type="button"
            onClick={() => {
              setGovOpen((v) => !v);
              setCityOpen(false);
            }}
            className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-start cursor-pointer transition-colors"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: govOpen ? 'var(--accent)' : 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            <span className="truncate font-medium">
              {selectedGov
                ? isAr
                  ? selectedGov.nameAr
                  : `${selectedGov.nameEn} · ${selectedGov.nameAr}`
                : isAr
                  ? 'اختر المحافظة…'
                  : 'Select governorate…'}
            </span>
            <ChevronDown className={`w-4 h-4 shrink-0 transition-transform ${govOpen ? 'rotate-180' : ''}`} style={{ color: 'var(--text-muted)' }} />
          </button>

          {govOpen && (
            <div
              className="absolute z-40 top-full mt-1.5 inset-x-0 rounded-2xl border shadow-2xl overflow-hidden flex flex-col backdrop-blur-xl"
              style={{
                backgroundColor: 'var(--bg-island)',
                borderColor: 'var(--border-strong)',
                maxHeight: '280px',
              }}
            >
              <div className="p-2 border-b flex items-center gap-2" style={{ borderColor: 'var(--border-subtle)' }}>
                <Search className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
                <input
                  autoFocus
                  value={govQuery}
                  onChange={(e) => setGovQuery(e.target.value)}
                  placeholder={isAr ? 'ابحث باسم المحافظة…' : 'Search governorate (AR/EN)…'}
                  className="flex-1 bg-transparent outline-none text-xs"
                  style={{ color: 'var(--text-primary)' }}
                />
                {govQuery && (
                  <button type="button" onClick={() => setGovQuery('')} className="p-0.5 cursor-pointer" style={{ color: 'var(--text-muted)' }}>
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <div className="overflow-y-auto redora-scroll p-1.5 flex flex-col gap-0.5">
                {filteredGovs.length === 0 ? (
                  <p className="text-[11px] text-center py-4" style={{ color: 'var(--text-muted)' }}>
                    {isAr ? 'لا توجد محافظة مطابقة.' : 'No matching governorate.'}
                  </p>
                ) : (
                  filteredGovs.map((gov) => {
                    const active = gov.id === draftGovId;
                    const regionLabel = EGYPT_REGION_LABELS[gov.region];
                    return (
                      <button
                        key={gov.id}
                        type="button"
                        onClick={() => handleSelectGov(gov)}
                        className="w-full px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-start cursor-pointer transition-colors"
                        style={{
                          backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                          color: active ? 'var(--accent)' : 'var(--text-primary)',
                        }}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-medium truncate">
                            {isAr ? gov.nameAr : gov.nameEn}
                          </div>
                          <div className="text-[10px] truncate" style={{ color: 'var(--text-muted)' }}>
                            {isAr ? gov.nameEn : gov.nameAr} · {isAr ? regionLabel.ar : regionLabel.en}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="font-mono-num text-[10px]" style={{ color: 'var(--text-muted)' }}>
                            {gov.cities.length}
                          </span>
                          {active && <Check className="w-3.5 h-3.5" />}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        {/* 2. Searchable City Selector (Strictly scoped to selected governorate) */}
        <div ref={cityRef} className="relative flex flex-col gap-1">
          <label className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
            {isAr
              ? `٢. المدينة / الحي ${selectedGov ? `(${selectedGov.cities.length})` : ''}`
              : `2. City / District ${selectedGov ? `(${selectedGov.cities.length})` : ''}`}
          </label>
          <button
            type="button"
            disabled={!selectedGov}
            onClick={() => {
              setCityOpen((v) => !v);
              setGovOpen(false);
            }}
            className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-start cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: needsCityPick || cityOpen ? 'var(--accent)' : 'var(--border-subtle)',
              color: selectedCity ? 'var(--text-primary)' : 'var(--text-muted)',
            }}
          >
            <span className="truncate font-medium">
              {selectedCity
                ? isAr
                  ? selectedCity.nameAr
                  : `${selectedCity.nameEn} · ${selectedCity.nameAr}`
                : selectedGov
                  ? isAr
                    ? `اختر مدينة في ${selectedGov.nameAr}…`
                    : `Select city in ${selectedGov.nameEn}…`
                  : isAr
                    ? 'اختر المحافظة أولًا'
                    : 'Choose governorate first'}
            </span>
            <ChevronDown className={`w-4 h-4 shrink-0 transition-transform ${cityOpen ? 'rotate-180' : ''}`} style={{ color: 'var(--text-muted)' }} />
          </button>

          {cityOpen && selectedGov && (
            <div
              className="absolute z-40 top-full mt-1.5 inset-x-0 rounded-2xl border shadow-2xl overflow-hidden flex flex-col backdrop-blur-xl"
              style={{
                backgroundColor: 'var(--bg-island)',
                borderColor: 'var(--border-strong)',
                maxHeight: '280px',
              }}
            >
              <div className="p-2 border-b flex items-center gap-2" style={{ borderColor: 'var(--border-subtle)' }}>
                <Search className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
                <input
                  autoFocus
                  value={cityQuery}
                  onChange={(e) => setCityQuery(e.target.value)}
                  placeholder={
                    isAr
                      ? `ابحث في مدن ${selectedGov.nameAr}…`
                      : `Search cities in ${selectedGov.nameEn}…`
                  }
                  className="flex-1 bg-transparent outline-none text-xs"
                  style={{ color: 'var(--text-primary)' }}
                />
                {cityQuery && (
                  <button type="button" onClick={() => setCityQuery('')} className="p-0.5 cursor-pointer" style={{ color: 'var(--text-muted)' }}>
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <div className="overflow-y-auto redora-scroll p-1.5 flex flex-col gap-0.5">
                {filteredCities.length === 0 ? (
                  <p className="text-[11px] text-center py-4" style={{ color: 'var(--text-muted)' }}>
                    {isAr ? 'لا توجد مدينة مطابقة.' : 'No matching city in this governorate.'}
                  </p>
                ) : (
                  filteredCities.map((city) => {
                    const active = city.id === draftCityId;
                    const kindLabel = CITY_KIND_LABELS[city.kind];
                    return (
                      <button
                        key={city.id}
                        type="button"
                        onClick={() => handleSelectCity(city)}
                        className="w-full px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-start cursor-pointer transition-colors"
                        style={{
                          backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                          color: active ? 'var(--accent)' : 'var(--text-primary)',
                        }}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-medium truncate">
                            {isAr ? city.nameAr : city.nameEn}
                          </div>
                          <div className="text-[10px] truncate" style={{ color: 'var(--text-muted)' }}>
                            {isAr ? city.nameEn : city.nameAr} · {isAr ? kindLabel.ar : kindLabel.en}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="font-mono-num text-[10px]" style={{ color: 'var(--text-muted)' }}>
                            {city.latitude.toFixed(2)}, {city.longitude.toFixed(2)}
                          </span>
                          {active && <Check className="w-3.5 h-3.5" />}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Explicit GPS Option + Manual Mode Toggle */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={gpsLoading}
          onClick={() => setGpsPromptOpen(true)}
          className="flex-1 min-w-[150px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-medium cursor-pointer disabled:opacity-60 transition-colors"
          style={{ borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
        >
          <LocateFixed className={`w-3.5 h-3.5 ${gpsLoading ? 'animate-pulse' : ''}`} style={{ color: 'var(--accent)' }} />
          {gpsLoading
            ? isAr
              ? 'جاري التحديد…'
              : 'Locating…'
            : isAr
              ? 'تحديد أقرب مدينة عبر GPS'
              : 'Detect Nearest City (GPS)'}
        </button>

        <button
          type="button"
          onClick={handleSwitchManualMode}
          className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border text-xs cursor-pointer transition-colors"
          style={{
            borderColor: location.mode === 'egypt-manual' ? 'var(--accent)' : 'var(--border-subtle)',
            color: location.mode === 'egypt-manual' ? 'var(--accent)' : 'var(--text-secondary)',
          }}
        >
          <Navigation className="w-3.5 h-3.5" />
          {isAr ? 'الوضع اليدوي' : 'Manual Mode'}
        </button>
      </div>

      {/* Explicit Privacy Consent Card before triggering browser GPS */}
      {gpsPromptOpen && (
        <div
          className="rounded-xl border p-3.5 flex flex-col gap-2.5 animate-redora-enter"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'color-mix(in srgb, var(--accent) 40%, var(--border-subtle))',
          }}
        >
          <div className="flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
            <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {isAr
                ? 'إذن GPS اختياري بالكامل. يتم استخدام الإحداثيات محليًا داخل جهازك لمطابقة أقرب مدينة مصرية فقط، ولا يتم إرسال موقعك لأي خادم خارجي إلا إذا فعّلت خدمة الطقس.'
                : 'GPS permission is completely optional. Your coordinates are processed locally to match the nearest Egyptian city and are never sent externally unless you enable Weather.'}
            </p>
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setGpsPromptOpen(false)}
              className="px-3 py-1.5 rounded-lg border text-[11px] cursor-pointer"
              style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
            >
              {isAr ? 'إلغاء' : 'Cancel'}
            </button>
            <button
              type="button"
              onClick={executeGpsDetection}
              className="px-3 py-1.5 rounded-lg text-[11px] font-medium redora-accent-btn cursor-pointer"
            >
              {isAr ? 'موافق، حدّد الموقع' : 'Allow & Detect'}
            </button>
          </div>
        </div>
      )}

      {statusMessage && (
        <p
          className="text-[11px] leading-relaxed"
          style={{
            color:
              statusTone === 'success'
                ? '#6ee7b7'
                : statusTone === 'warn'
                  ? '#fcd34d'
                  : 'var(--text-muted)',
          }}
        >
          {statusMessage}
        </p>
      )}
    </div>
  );
}

