export type EgyptRegion =
  | 'greater-cairo'
  | 'alexandria'
  | 'delta'
  | 'canal'
  | 'upper-egypt'
  | 'red-sea'
  | 'sinai'
  | 'frontier';

export type EgyptCityKind = 'capital' | 'city' | 'district' | 'new-city' | 'resort';

export interface EgyptCity {
  id: string;
  governorateId: string;
  nameEn: string;
  nameAr: string;
  latitude: number;
  longitude: number;
  kind: EgyptCityKind;
}

export interface EgyptGovernorate {
  id: string;
  code: string;
  nameEn: string;
  nameAr: string;
  region: EgyptRegion;
  capitalId: string;
  cities: EgyptCity[];
}

export type LocationMode = 'egypt-manual' | 'egypt-gps' | 'international' | 'custom';

export interface UserLocationPreference {
  mode: LocationMode;
  governorateId: string | null;
  cityId: string | null;
  /** Localized display names saved for resilience and offline/international fallback. */
  labelEn: string;
  labelAr: string;
  governorateNameEn: string | null;
  governorateNameAr: string | null;
  cityNameEn: string | null;
  cityNameAr: string | null;
  latitude: number;
  longitude: number;
  timezone: string; // e.g. 'Africa/Cairo'
  updatedAt: number;
}

