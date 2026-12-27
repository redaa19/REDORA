import { MediaTrackMeta } from '../types/redora';
import { REDORA_ASSETS } from './themes';

export interface RadioStationMeta extends MediaTrackMeta {
  titleAr: string;
  artistAr: string;
  verifiedHttpsCors: boolean;
  noteEn?: string;
  noteAr?: string;
}

/**
 * Live Quran Radio stations.
 *
 * Verified live in this session:
 * - Official MP3Quran.net API v3 (`https://www.mp3quran.net/api/v3/radios?language=ar`)
 *   returns `backup.qurango.net/radio/*` stations served over HTTP/2 HTTPS with
 *   `Content-Type: audio/mpeg` and `Access-Control-Allow-Origin: *` (full Web Audio visualizer support).
 * - RadioJar streams (`8s5u5tpdtwzuv` Cairo, `0tpy1h0kxtzuv` Saudi/MP3Quran id 109082) return
 *   HTTP/2 302 -> `http://nXX.radiojar.com/...` (plain HTTP, no CORS header). They work in
 *   desktop Tauri with updated CSP (`http://*.radiojar.com`) and untainted audio routing, but
 *   HTTPS browsers may block them due to mixed content.
 */
export const QURAN_RADIOS: RadioStationMeta[] = [
  {
    id: 'radio-mp3quran-mix',
    title: 'Quran Radio — Diverse Reciters',
    titleAr: 'إذاعة القرآن الكريم العامة',
    artist: 'Official MP3Quran · Live HTTPS Broadcast',
    artistAr: 'البث المباشر · متنوعة لمختلف القراء',
    source: 'radio',
    url: 'https://backup.qurango.net/radio/mix',
    artwork: REDORA_ASSETS.islamicPattern,
    isLive: true,
    verifiedHttpsCors: true,
  },
  {
    id: 'radio-mp3quran-tarateel',
    title: 'Short Recitations (Tarateel)',
    titleAr: 'تراتيل قصيرة متميزة',
    artist: 'Official MP3Quran · Live HTTPS Broadcast',
    artistAr: 'البث المباشر · تراتيل قصيرة',
    source: 'radio',
    url: 'https://backup.qurango.net/radio/tarateel',
    artwork: REDORA_ASSETS.islamicPattern,
    isLive: true,
    verifiedHttpsCors: true,
  },
  {
    id: 'radio-husary',
    title: 'Sheikh Al-Husary Radio',
    titleAr: 'إذاعة الشيخ محمود خليل الحصري',
    artist: 'Classic Egyptian Recitation · Live HTTPS',
    artistAr: 'تلاوة خالدة · بث مباشر HTTPS',
    source: 'radio',
    url: 'https://backup.qurango.net/radio/mahmoud_khalil_alhussary',
    artwork: REDORA_ASSETS.islamicPattern,
    isLive: true,
    verifiedHttpsCors: true,
  },
  {
    id: 'radio-abdulbasit',
    title: 'Sheikh Abdul Basit (Mujawwad)',
    titleAr: 'إذاعة الشيخ عبد الباسط عبد الصمد (مجود)',
    artist: 'Classic Egyptian Recitation · Live HTTPS',
    artistAr: 'تلاوة مجودة · بث مباشر HTTPS',
    source: 'radio',
    url: 'https://backup.qurango.net/radio/abdulbasit_abdulsamad_mojawwad',
    artwork: REDORA_ASSETS.islamicPattern,
    isLive: true,
    verifiedHttpsCors: true,
  },
  {
    id: 'radio-tafsir',
    title: 'Concise Tafsir Radio',
    titleAr: 'المختصر في تفسير القرآن الكريم',
    artist: 'Official MP3Quran · Live HTTPS Broadcast',
    artistAr: 'البث المباشر · تفسير ميسر',
    source: 'radio',
    url: 'https://backup.qurango.net/radio/mukhtasartafsir',
    artwork: REDORA_ASSETS.islamicPattern,
    isLive: true,
    verifiedHttpsCors: true,
  },
  {
    id: 'radio-egypt',
    title: 'Egyptian Quran Radio (Cairo)',
    titleAr: 'إذاعة القرآن الكريم من القاهرة',
    artist: 'Cairo Broadcast · RadioJar (HTTP redirect)',
    artistAr: 'بث القاهرة · قد يُحجب في المتصفح (HTTP)',
    source: 'radio',
    url: 'https://stream.radiojar.com/8s5u5tpdtwzuv',
    artwork: REDORA_ASSETS.islamicPattern,
    isLive: true,
    verifiedHttpsCors: false,
    noteEn: 'Redirects HTTPS → HTTP (no CORS). Works best in the Windows desktop build.',
    noteAr: 'يحوّل من HTTPS إلى HTTP بدون CORS. يعمل بشكل أفضل في تطبيق ويندوز.',
  },
  {
    id: 'radio-saudi',
    title: 'Saudi Quran Radio (Makkah)',
    titleAr: 'إذاعة القرآن الكريم السعودية',
    artist: 'Makkah Broadcast · RadioJar (HTTP redirect)',
    artistAr: 'البث السعودي · قد يُحجب في المتصفح (HTTP)',
    source: 'radio',
    url: 'https://stream.radiojar.com/0tpy1h0kxtzuv',
    artwork: REDORA_ASSETS.islamicPattern,
    isLive: true,
    verifiedHttpsCors: false,
    noteEn: 'Redirects HTTPS → HTTP (no CORS). Works best in the Windows desktop build.',
    noteAr: 'يحوّل من HTTPS إلى HTTP بدون CORS. يعمل بشكل أفضل في تطبيق ويندوز.',
  },
];

export interface ReciterOption {
  id: string;
  nameEn: string;
  nameAr: string;
  edition: string;
}

export const QURAN_RECITERS: ReciterOption[] = [
  { id: 'alafasy', nameEn: 'Mishary Rashid Alafasy', nameAr: 'مشاري راشد العفاسي', edition: 'ar.alafasy' },
  { id: 'abdulbasit', nameEn: 'Abdul Basit (Murattal)', nameAr: 'عبد الباسط عبد الصمد', edition: 'ar.abdulbasitmurattal' },
  { id: 'husary', nameEn: 'Mahmoud Khalil Al-Husary', nameAr: 'محمود خليل الحصري', edition: 'ar.husary' },
  { id: 'minshawi', nameEn: 'Mohamed Siddiq Al-Minshawi', nameAr: 'محمد صديق المنشاوي', edition: 'ar.minshawi' },
];

export type AzkarCategory = 'morning' | 'evening' | 'after-prayer' | 'before-sleep' | 'waking-up';

export interface DhikrItem {
  id: string;
  period: AzkarCategory;
  arabic: string;
  transliteration?: string;
  translation: string;
  reference: string;
  count: number;
}

/**
 * Curated well-known Azkar with traditional counts and authentic source references.
 * Texts are kept strictly to widely authenticated formulas from Sahih al-Bukhari,
 * Sahih Muslim, Sunan Abi Dawud, and Riyad as-Salihin / Hisn al-Muslim.
 */
export const ADHKAR_LIST: DhikrItem[] = [
  // Morning
  {
    id: 'm1',
    period: 'morning',
    arabic: 'أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ',
    translation: 'We have reached the morning and at this very time all sovereignty belongs to Allah, and all praise is for Allah. None has the right to be worshipped except Allah, alone, without partner; to Him belongs all sovereignty and praise, and He is over all things omnipotent.',
    reference: 'Sahih Muslim 2723',
    count: 1,
  },
  {
    id: 'm2',
    period: 'morning',
    arabic: 'اللَّهُمَّ بِكَ أَصْبَحْنَا، وَبِكَ أَمْسَيْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ النُّشُورُ',
    translation: 'O Allah, by You we enter the morning and by You we enter the evening, by You we live and by You we die, and to You is the resurrection.',
    reference: 'Jami` at-Tirmidhi 3391',
    count: 1,
  },
  {
    id: 'm3',
    period: 'morning',
    arabic: 'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ',
    translation: 'Sayyid al-Istighfar: O Allah, You are my Lord, none has the right to be worshipped except You. You created me and I am Your servant, and I abide to Your covenant and promise as best I can...',
    reference: 'Sahih al-Bukhari 6306',
    count: 1,
  },
  {
    id: 'm4',
    period: 'morning',
    arabic: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
    translation: 'Glory be to Allah and praise Him.',
    reference: 'Sahih Muslim 2692',
    count: 100,
  },

  // Evening
  {
    id: 'e1',
    period: 'evening',
    arabic: 'أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ',
    translation: 'We have reached the evening and at this very time all sovereignty belongs to Allah, and all praise is for Allah. None has the right to be worshipped except Allah, alone, without partner.',
    reference: 'Sahih Muslim 2723',
    count: 1,
  },
  {
    id: 'e2',
    period: 'evening',
    arabic: 'اللَّهُمَّ بِكَ أَمْسَيْنَا، وَبِكَ أَصْبَحْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ الْمَصِيرُ',
    translation: 'O Allah, by You we enter the evening and by You we enter the morning, by You we live and by You we die, and to You is the final return.',
    reference: 'Jami` at-Tirmidhi 3391',
    count: 1,
  },
  {
    id: 'e3',
    period: 'evening',
    arabic: 'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ',
    translation: 'I seek refuge in the perfect words of Allah from the evil of what He has created.',
    reference: 'Sahih Muslim 2708',
    count: 3,
  },
  {
    id: 'e4',
    period: 'evening',
    arabic: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
    translation: 'Glory be to Allah and praise Him.',
    reference: 'Sahih Muslim 2692',
    count: 100,
  },

  // After Prayer
  {
    id: 'ap1',
    period: 'after-prayer',
    arabic: 'أَسْتَغْفِرُ اللَّهَ',
    translation: 'I seek forgiveness from Allah.',
    reference: 'Sahih Muslim 591',
    count: 3,
  },
  {
    id: 'ap2',
    period: 'after-prayer',
    arabic: 'اللَّهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ، تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ',
    translation: 'O Allah, You are Peace and from You comes peace. Blessed are You, O Owner of majesty and honor.',
    reference: 'Sahih Muslim 591',
    count: 1,
  },
  {
    id: 'ap3',
    period: 'after-prayer',
    arabic: 'سُبْحَانَ اللَّهِ',
    translation: 'Glory be to Allah.',
    reference: 'Sahih Muslim 597',
    count: 33,
  },
  {
    id: 'ap4',
    period: 'after-prayer',
    arabic: 'الْحَمْدُ لِلَّهِ',
    translation: 'All praise is for Allah.',
    reference: 'Sahih Muslim 597',
    count: 33,
  },
  {
    id: 'ap5',
    period: 'after-prayer',
    arabic: 'اللَّهُ أَكْبَرُ',
    translation: 'Allah is the Greatest.',
    reference: 'Sahih Muslim 597',
    count: 33,
  },
  {
    id: 'ap6',
    period: 'after-prayer',
    arabic: 'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ',
    translation: 'None has the right to be worshipped except Allah, alone, without partner. To Him belongs all sovereignty and praise, and He is over all things omnipotent (completes the 100 after the 33s).',
    reference: 'Sahih Muslim 597',
    count: 1,
  },

  // Before Sleep
  {
    id: 'bs1',
    period: 'before-sleep',
    arabic: 'بِاسْمِكَ رَبِّي وَضَعْتُ جَنْبِي، وَبِكَ أَرْفَعُهُ، فَإِنْ أَمْسَكْتَ نَفْسِي فَارْحَمْهَا، وَإِنْ أَرْسَلْتَهَا فَاحْفَظْهَا بِمَا تَحْفَظُ بِهِ عِبَادَكَ الصَّالِحِينَ',
    translation: 'In Your name, my Lord, I lie down, and in Your name I rise. If You should take my soul then have mercy upon it, and if You should return my soul then protect it in the manner You protect Your righteous servants.',
    reference: 'Sahih al-Bukhari 6320 · Sahih Muslim 2714',
    count: 1,
  },
  {
    id: 'bs2',
    period: 'before-sleep',
    arabic: 'اللَّهُمَّ بِاسْمِكَ أَمُوتُ وَأَحْيَا',
    translation: 'O Allah, in Your name I die and I live.',
    reference: 'Sahih al-Bukhari 6324',
    count: 1,
  },
  {
    id: 'bs3',
    period: 'before-sleep',
    arabic: 'سُبْحَانَ اللَّهِ',
    translation: 'Glory be to Allah (Fatimah tasbih before sleep).',
    reference: 'Sahih al-Bukhari 6318 · Sahih Muslim 2727',
    count: 33,
  },
  {
    id: 'bs4',
    period: 'before-sleep',
    arabic: 'الْحَمْدُ لِلَّهِ',
    translation: 'All praise is for Allah (Fatimah tasbih before sleep).',
    reference: 'Sahih al-Bukhari 6318 · Sahih Muslim 2727',
    count: 33,
  },
  {
    id: 'bs5',
    period: 'before-sleep',
    arabic: 'اللَّهُ أَكْبَرُ',
    translation: 'Allah is the Greatest (Fatimah tasbih before sleep).',
    reference: 'Sahih al-Bukhari 6318 · Sahih Muslim 2727',
    count: 34,
  },

  // Waking Up
  {
    id: 'wu1',
    period: 'waking-up',
    arabic: 'الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ',
    translation: 'All praise is for Allah who gave us life after having taken it from us, and unto Him is the resurrection.',
    reference: 'Sahih al-Bukhari 6312',
    count: 1,
  },
];

export const COMMON_SURAHS = [
  { number: 1, nameEn: 'Al-Fatihah', nameAr: 'الفاتحة', ayahs: 7 },
  { number: 18, nameEn: 'Al-Kahf', nameAr: 'الكهف', ayahs: 110 },
  { number: 36, nameEn: 'Ya-Sin', nameAr: 'يس', ayahs: 83 },
  { number: 55, nameEn: 'Ar-Rahman', nameAr: 'الرحمن', ayahs: 78 },
  { number: 67, nameEn: 'Al-Mulk', nameAr: 'الملك', ayahs: 30 },
  { number: 112, nameEn: 'Al-Ikhlas', nameAr: 'الإخلاص', ayahs: 4 },
  { number: 113, nameEn: 'Al-Falaq', nameAr: 'الفلق', ayahs: 5 },
  { number: 114, nameEn: 'An-Nas', nameAr: 'الناس', ayahs: 6 },
];
