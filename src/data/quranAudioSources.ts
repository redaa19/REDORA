import { QuranMoshaf, QuranReciter } from '../types/quran';

// Verified MP3Quran.net v3 CDN audio sources (HTTPS, Cloudflare, Accept-Ranges, CORS *).
// Separated cleanly from reciter metadata so audio sources can be updated independently.
export const QURAN_AUDIO_SOURCES: Record<string, QuranMoshaf[]> = {
  'abdulbasit-abdulsamad': [
    { id: 53, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/abdulbasit-abdulsamad/r3/', surahTotal: 114, surahList: null },
    { id: 51, nameEn: 'Rewayat Hafs A\'n Assem - Almusshaf Al Mojawwad', nameAr: 'حفص عن عاصم - المصحف المجود', server: 'https://cdn.mp3quran.net/audio/abdulbasit-abdulsamad/r1/', surahTotal: 114, surahList: null },
    { id: 52, nameEn: 'Rewayat Warsh A\'n Nafi\' - Murattal', nameAr: 'ورش عن نافع - مرتل', server: 'https://cdn.mp3quran.net/audio/abdulbasit-abdulsamad/r2/', surahTotal: 114, surahList: null },
  ],
  'mishary-alafasy': [
    { id: 123, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/mishary-alafasy/r1/', surahTotal: 114, surahList: null },
    { id: 124, nameEn: 'Rewayat AlDorai A\'n Al-Kisa\'ai - Murattal', nameAr: 'الدوري عن الكسائي - مرتل', server: 'https://cdn.mp3quran.net/audio/mishary-alafasy/r2/', surahTotal: 6, surahList: [12,14,25,87,97,99] },
  ],
  'maher-al-muaiqly': [
    { id: 102, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/maher-muaiqly/r1/', surahTotal: 114, surahList: null },
    { id: 133, nameEn: 'Rewayat Hafs A\'n Assem - Almusshaf Al Mojawwad', nameAr: 'حفص عن عاصم - المصحف المجود', server: 'https://cdn.mp3quran.net/audio/maher-muaiqly/r3/', surahTotal: 114, surahList: null },
    { id: 103, nameEn: 'Rewayat Hafs A\'n Assem - Almusshaf Al Mo\'lim', nameAr: 'حفص عن عاصم - المصحف المعلم', server: 'https://cdn.mp3quran.net/audio/maher-muaiqly/r2/', surahTotal: 38, surahList: [1,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114] },
  ],
  'abdulrahman-al-sudais': [
    { id: 54, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/abdulrahman-sudais/r1/', surahTotal: 114, surahList: null },
  ],
  'saud-al-shuraim': [
    { id: 31, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/saud-shuraim/r1/', surahTotal: 114, surahList: null },
  ],
  'yasser-al-dosari': [
    { id: 92, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/yasser-dosari/r1/', surahTotal: 114, surahList: null },
  ],
  'bandar-baleela': [
    { id: 217, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/bandar-baleela/r1/', surahTotal: 114, surahList: null },
  ],
  'muhammad-siddiq-al-minshawi': [
    { id: 112, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/muhammad-minshawi/r1/', surahTotal: 114, surahList: null },
    { id: 113, nameEn: 'Rewayat Hafs A\'n Assem - Almusshaf Al Mojawwad', nameAr: 'حفص عن عاصم - المصحف المجود', server: 'https://cdn.mp3quran.net/audio/muhammad-minshawi/r2/', surahTotal: 114, surahList: null },
    { id: 10924, nameEn: 'Rewayat Hafs A\'n Assem - Recorded in 1387 AH (1967 CE)', nameAr: 'حفص عن عاصم - تسجيل عام 1387 هـ - 1967م', server: 'https://cdn.mp3quran.net/audio/muhammad-minshawi/r4/', surahTotal: 114, surahList: null },
    { id: 114, nameEn: 'Rewayat Hafs A\'n Assem - Almusshaf Al Mo\'lim', nameAr: 'حفص عن عاصم - المصحف المعلم', server: 'https://cdn.mp3quran.net/audio/muhammad-minshawi/r3/', surahTotal: 114, surahList: null },
  ],
  'mahmoud-khalil-al-husary': [
    { id: 118, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/mahmoud-husary/r1/', surahTotal: 114, surahList: null },
    { id: 119, nameEn: 'Rewayat Hafs A\'n Assem - Almusshaf Al Mojawwad', nameAr: 'حفص عن عاصم - المصحف المجود', server: 'https://cdn.mp3quran.net/audio/mahmoud-husary/r2/', surahTotal: 114, surahList: null },
    { id: 332, nameEn: 'Rewayat Hafs A\'n Assem - Almusshaf Al Mo\'lim', nameAr: 'حفص عن عاصم - المصحف المعلم', server: 'https://cdn.mp3quran.net/audio/mahmoud-husary/r6/', surahTotal: 114, surahList: null },
    { id: 270, nameEn: 'Rewayat Qalon A\'n Nafi\' - Murattal', nameAr: 'قالون عن نافع - مرتل', server: 'https://cdn.mp3quran.net/audio/mahmoud-husary/r5/', surahTotal: 114, surahList: null },
    { id: 269, nameEn: 'Rewayat Aldori A\'n Abi Amr - Murattal', nameAr: 'الدوري عن أبي عمرو - مرتل', server: 'https://cdn.mp3quran.net/audio/mahmoud-husary/r4/', surahTotal: 114, surahList: null },
    { id: 120, nameEn: 'Rewayat Warsh A\'n Nafi\' - Murattal', nameAr: 'ورش عن نافع - مرتل', server: 'https://cdn.mp3quran.net/audio/mahmoud-husary/r3/', surahTotal: 114, surahList: null },
  ],
  'mustafa-ismail': [
    { id: 125, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/mustafa-ismail/r1/', surahTotal: 114, surahList: null },
    { id: 288, nameEn: 'Rewayat Hafs A\'n Assem - Almusshaf Al Mojawwad', nameAr: 'حفص عن عاصم - المصحف المجود', server: 'https://cdn.mp3quran.net/audio/mustafa-ismail/r2/', surahTotal: 114, surahList: null },
  ],
  'hani-al-rifai': [
    { id: 89, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/hani-rifai/r1/', surahTotal: 114, surahList: null },
  ],
  'nasser-al-qatami': [
    { id: 86, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/nasser-qatami/r1/', surahTotal: 114, surahList: null },
  ],
  'idris-abkar': [
    { id: 12, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/idrees-abkar/r1/', surahTotal: 114, surahList: null },
  ],
  'saad-al-ghamdi': [
    { id: 30, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/saad-ghamdi/r1/', surahTotal: 114, surahList: null },
  ],
  'abu-bakr-al-shatri': [
    { id: 4, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/abubakr-shatri/r1/', surahTotal: 114, surahList: null },
  ],
  'fares-abbad': [
    { id: 81, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/fares-abbad/r1/', surahTotal: 114, surahList: null },
  ],
  'salah-bukhatir': [
    { id: 46, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/salah-bukhatir/r1/', surahTotal: 114, surahList: null },
  ],
  'ahmed-al-ajmi': [
    { id: 5, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/ahmad-ajmi/r1/', surahTotal: 114, surahList: null },
  ],
  'khalid-al-jalil': [
    { id: 20, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/khalid-jalil/r1/', surahTotal: 114, surahList: null },
  ],
  'muhammad-ayyub': [
    { id: 109, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/muhammad-ayyub/r1/', surahTotal: 114, surahList: null },
    { id: 320, nameEn: 'Rewayat Hafs A\'n Assem - Featured Recitation', nameAr: 'حفص عن عاصم - تلاوة مميزة', server: 'https://cdn.mp3quran.net/audio/muhammad-ayyub/r2/', surahTotal: 114, surahList: null },
  ],
  'ali-al-hudhaify': [
    { id: 74, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/ali-hudhaifi/r1/', surahTotal: 114, surahList: null },
    { id: 305, nameEn: 'Sho\'bah A\'n Asim - Murattal', nameAr: 'شعبة  عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/ali-hudhaifi/r3/', surahTotal: 114, surahList: null },
    { id: 75, nameEn: 'Rewayat Qalon A\'n Nafi\' - Murattal', nameAr: 'قالون عن نافع - مرتل', server: 'https://cdn.mp3quran.net/audio/ali-hudhaifi/r2/', surahTotal: 114, surahList: null },
  ],
  'ali-jaber': [
    { id: 76, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/ali-jaber/r1/', surahTotal: 114, surahList: null },
  ],
  'abdullah-al-juhany': [
    { id: 62, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/abdullah-juhani/r1/', surahTotal: 114, surahList: null },
  ],
  'salah-al-budair': [
    { id: 43, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/salah-budair/r1/', surahTotal: 114, surahList: null },
  ],
  'abdullah-basfar': [
    { id: 60, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/abdullah-basfar/r1/', surahTotal: 114, surahList: null },
  ],
  'muhammad-al-tablawi': [
    { id: 106, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/muhammad-tablawi/r1/', surahTotal: 114, surahList: null },
    { id: 10912, nameEn: 'Rewayat Hafs A\'n Assem - Almusshaf Al Mojawwad', nameAr: 'حفص عن عاصم - المصحف المجود', server: 'https://cdn.mp3quran.net/audio/muhammad-tablawi/r2/', surahTotal: 114, surahList: null },
  ],
  'omar-al-qazabri': [
    { id: 80, nameEn: 'Rewayat Warsh A\'n Nafi\' - Murattal', nameAr: 'ورش عن نافع - مرتل', server: 'https://cdn.mp3quran.net/audio/omar-kazabri/r1/', surahTotal: 114, surahList: null },
  ],
  'muhammad-jibreel': [
    { id: 111, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/muhammad-jibreel/r1/', surahTotal: 114, surahList: null },
  ],
  'islam-sobhi': [
    { id: 253, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/islam-sobhi/r1/', surahTotal: 109, surahList: [1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,38,41,42,43,44,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114] },
  ],
  'raad-al-kurdi': [
    { id: 221, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/raad-kurdi/r1/', surahTotal: 114, surahList: null },
  ],
  'mansour-al-salemi': [
    { id: 245, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/mansour-salimi/r1/', surahTotal: 114, surahList: null },
  ],
  'hazza-al-balushi': [
    { id: 231, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/hazza-balushi/r1/', surahTotal: 91, surahList: [1,6,8,12,13,14,15,17,18,19,20,21,22,25,29,30,31,32,34,35,36,37,38,39,40,41,42,43,44,45,46,47,49,50,51,52,53,54,55,56,57,61,63,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114] },
  ],
  'al-zain-muhammad-ahmad': [
    { id: 13, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/zain-ahmad/r1/', surahTotal: 114, surahList: null },
  ],
  'mahmoud-abdul-hakam': [
    { id: 277, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/mahmoud-abdulhakam/r1/', surahTotal: 114, surahList: null },
  ],
  'saber-abdul-hakam': [
    { id: 39, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/saber-abdulhakam/r1/', surahTotal: 114, surahList: null },
    { id: 330, nameEn: 'قالون عن نافع - بقصر المنفصل مع صلة ميم الجمع - Almusshaf Al Mojawwad', nameAr: 'قالون عن نافع - بقصر المنفصل مع صلة ميم الجمع - المصحف المجود', server: 'https://cdn.mp3quran.net/audio/saber-abdulhakam/r10/', surahTotal: 114, surahList: null },
    { id: 329, nameEn: 'قالون عن نافع - بالجمع - Almusshaf Al Mojawwad', nameAr: 'قالون عن نافع - بالجمع - المصحف المجود', server: 'https://cdn.mp3quran.net/audio/saber-abdulhakam/r9/', surahTotal: 114, surahList: null },
    { id: 328, nameEn: 'برواية الدوري عن أبي عمرو - بالجمع- - Almusshaf Al Mojawwad', nameAr: 'برواية الدوري عن أبي عمرو - بالجمع- - المصحف المجود', server: 'https://cdn.mp3quran.net/audio/saber-abdulhakam/r8/', surahTotal: 114, surahList: null },
    { id: 327, nameEn: 'شعبة عن عاصم - Almusshaf Al Mojawwad', nameAr: 'شعبة عن عاصم - المصحف المجود', server: 'https://cdn.mp3quran.net/audio/saber-abdulhakam/r7/', surahTotal: 114, surahList: null },
    { id: 326, nameEn: 'حفص عن عاصم - القصر - Almusshaf Al Mo\'lim', nameAr: 'حفص عن عاصم - القصر - المصحف المعلم', server: 'https://cdn.mp3quran.net/audio/saber-abdulhakam/r6/', surahTotal: 114, surahList: null },
    { id: 325, nameEn: 'حفص عن عاصم - بالتوسط - Almusshaf Al Mojawwad', nameAr: 'حفص عن عاصم - بالتوسط - المصحف المجود', server: 'https://cdn.mp3quran.net/audio/saber-abdulhakam/r5/', surahTotal: 114, surahList: null },
    { id: 324, nameEn: 'الدوري عن أبي عمرو -التوسط- - Murattal', nameAr: 'الدوري عن أبي عمرو -التوسط- - مرتل', server: 'https://cdn.mp3quran.net/audio/saber-abdulhakam/r4/', surahTotal: 114, surahList: null },
    { id: 323, nameEn: 'قالون عن نافع -بالقصر مع السكون- - Murattal', nameAr: 'قالون عن نافع -بالقصر مع السكون- - مرتل', server: 'https://cdn.mp3quran.net/audio/saber-abdulhakam/r3/', surahTotal: 114, surahList: null },
    { id: 322, nameEn: 'حفص عن عاصم - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/saber-abdulhakam/r2/', surahTotal: 114, surahList: null },
  ],
  'mahmoud-ali-al-banna': [
    { id: 121, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/mahmoud-banna/r1/', surahTotal: 114, surahList: null },
    { id: 122, nameEn: 'Rewayat Hafs A\'n Assem - Almusshaf Al Mojawwad', nameAr: 'حفص عن عاصم - المصحف المجود', server: 'https://cdn.mp3quran.net/audio/mahmoud-banna/r2/', surahTotal: 114, surahList: null },
  ],
  'abdullah-kamel': [
    { id: 267, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/abdullah-kamel/r1/', surahTotal: 114, surahList: null },
  ],
  'abdulmohsen-al-qasim': [
    { id: 67, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/abdulmohsen-qasim/r1/', surahTotal: 114, surahList: null },
  ],
  'hatem-fareed-alwaer': [
    { id: 163, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/hatem-waer/r1/', surahTotal: 114, surahList: null },
  ],
  'akram-al-alaqmi': [
    { id: 10, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/akram-alaqmi/r1/', surahTotal: 114, surahList: null },
  ],
  'yasser-salama': [
    { id: 152, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/yasser-salama/r1/', surahTotal: 114, surahList: null },
  ],
  'ahmad-issa-al-maasarawi': [
    { id: 289, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/ahmad-masarawi/r1/', surahTotal: 114, surahList: null },
    { id: 290, nameEn: 'Rewayat Rowis and Rawh A\'n Yakoob Al Hadrami  - Murattal', nameAr: 'قراءة يعقوب الحضرمي بروايتي رويس وروح - مرتل', server: 'https://cdn.mp3quran.net/audio/ahmad-masarawi/r2/', surahTotal: 64, surahList: [51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114] },
  ],
  'abdulrahman-al-shahhat': [
    { id: 302, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/abdulrahman-shahat/r1/', surahTotal: 114, surahList: null },
  ],
  'ibrahim-al-akhdar': [
    { id: 1, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/ibrahim-akhdar/r1/', surahTotal: 114, surahList: null },
  ],
  'abdullah-al-buaijan': [
    { id: 58, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/abdullah-buaijan/r1/', surahTotal: 114, surahList: null },
  ],
  'abdullah-khayyat': [
    { id: 61, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/abdullah-khayyat/r1/', surahTotal: 114, surahList: null },
  ],
  'khaled-al-qahtani': [
    { id: 21, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/khalid-qahtani/r1/', surahTotal: 114, surahList: null },
  ],
  'abdulrahman-al-oosi': [
    { id: 225, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/abdulrahman-oosi/r1/', surahTotal: 114, surahList: null },
  ],
  'badr-al-turki': [
    { id: 254, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/badr-turki/r1/', surahTotal: 114, surahList: null },
  ],
  'mohammed-al-lohaidan': [
    { id: 107, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/muhammad-luhaidan/r1/', surahTotal: 114, surahList: null },
  ],
  'mohammed-al-muhasny': [
    { id: 108, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/muhammad-muhaisni/r1/', surahTotal: 114, surahList: null },
  ],
  'abdullah-al-matrood': [
    { id: 59, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/abdullah-matrood/r1/', surahTotal: 114, surahList: null },
  ],
  'adel-ryyan': [
    { id: 48, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/adel-rayyan/r1/', surahTotal: 114, surahList: null },
  ],
  'abdulwadood-haneef': [
    { id: 71, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/abdulwadood-haneef/r1/', surahTotal: 114, surahList: null },
  ],
  'ibrahim-al-dosari': [
    { id: 232, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/ibrahim-dosari/r2/', surahTotal: 114, surahList: null },
    { id: 178, nameEn: 'Rewayat Warsh A\'n Nafi\' - Murattal', nameAr: 'ورش عن نافع - مرتل', server: 'https://cdn.mp3quran.net/audio/ibrahim-dosari/r1/', surahTotal: 114, surahList: null },
  ],
  'abdulwali-al-arkani': [
    { id: 72, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/abdulwali-arkani/r1/', surahTotal: 114, surahList: null },
  ],
  'nabil-al-rifai': [
    { id: 87, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/nabil-rifai/r1/', surahTotal: 114, surahList: null },
  ],
  'yahya-hawwa': [
    { id: 96, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/yahya-hawwa/r1/', surahTotal: 114, surahList: null },
  ],
  'wadee-al-yamani': [
    { id: 219, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/wadee-yamani/r1/', surahTotal: 114, surahList: null },
  ],
  'addokali-mohammad-al-alim': [
    { id: 208, nameEn: 'Rewayat Qalon A\'n Nafi\' - Murattal', nameAr: 'قالون عن نافع - مرتل', server: 'https://cdn.mp3quran.net/audio/dokali-alim/r1/', surahTotal: 114, surahList: null },
  ],
  'mustafa-raad-al-azawy': [
    { id: 127, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/mustafa-azzawi/r1/', surahTotal: 114, surahList: null },
  ],
  'peshawa-qadr-al-kurdi': [
    { id: 268, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/peshawa-kurdi/r1/', surahTotal: 114, surahList: null },
  ],
  'abdulrasheed-soufi': [
    { id: 258, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/abdulrasheed-sufi/r3/', surahTotal: 114, surahList: null },
    { id: 65, nameEn: 'Rewayat Assosi A\'n Abi Amr - Murattal', nameAr: 'السوسي عن أبي عمرو - مرتل', server: 'https://cdn.mp3quran.net/audio/abdulrasheed-sufi/r2/', surahTotal: 114, surahList: null },
    { id: 64, nameEn: 'Rewayat Khalaf A\'n Hamzah - Murattal', nameAr: 'خلف عن حمزة - مرتل', server: 'https://cdn.mp3quran.net/audio/abdulrasheed-sufi/r1/', surahTotal: 114, surahList: null },
  ],
  'abdullah-al-kandari': [
    { id: 202, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/abdullah-kandari/r1/', surahTotal: 114, surahList: null },
  ],
  'ahmad-al-nufais': [
    { id: 259, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/ahmad-nufais/r1/', surahTotal: 114, surahList: null },
  ],
  'yasser-al-mazroyee': [
    { id: 95, nameEn: 'Rewayat Rowis and Rawh A\'n Yakoob Al Hadrami  - Murattal', nameAr: 'قراءة يعقوب الحضرمي بروايتي رويس وروح - مرتل', server: 'https://cdn.mp3quran.net/audio/yasser-mazrouei/r1/', surahTotal: 114, surahList: null },
  ],
  'ahmed-al-trabulsi': [
    { id: 201, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/ahmad-tarabulsi/r2/', surahTotal: 114, surahList: null },
    { id: 199, nameEn: 'Rewayat Qalon A\'n Nafi\' - Murattal', nameAr: 'قالون عن نافع - مرتل', server: 'https://cdn.mp3quran.net/audio/ahmad-tarabulsi/r1/', surahTotal: 114, surahList: null },
  ],
  'aloyoon-al-koshi': [
    { id: 16, nameEn: 'Rewayat Warsh A\'n Nafi\' - Murattal', nameAr: 'ورش عن نافع - مرتل', server: 'https://cdn.mp3quran.net/audio/laayoun-kouchi/r1/', surahTotal: 114, surahList: null },
  ],
  'al-qaria-yassen': [
    { id: 14, nameEn: 'Rewayat Warsh A\'n Nafi\' - Murattal', nameAr: 'ورش عن نافع - مرتل', server: 'https://cdn.mp3quran.net/audio/yassen-jazairi/r1/', surahTotal: 114, surahList: null },
  ],
  'noreen-mohammad-siddiq': [
    { id: 138, nameEn: 'Rewayat Aldori A\'n Abi Amr - Murattal', nameAr: 'الدوري عن أبي عمرو - مرتل', server: 'https://cdn.mp3quran.net/audio/noreen-siddiq/r1/', surahTotal: 114, surahList: null },
  ],
  'ayman-rushdi-swaid': [
    { id: 10925, nameEn: 'Rewayat Hafs A\'n Assem - Almusshaf Al Mo\'lim', nameAr: 'حفص عن عاصم - المصحف المعلم', server: 'https://cdn.mp3quran.net/audio/ayman-rushdi-swaid/r1/', surahTotal: 114, surahList: null },
  ],
  'hasan-saleh': [
    { id: 299, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/hassan-saleh/r1/', surahTotal: 114, surahList: null },
  ],
  'ahmad-talib-bin-humaid': [
    { id: 137, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/ahmad-humaid/r1/', surahTotal: 107, surahList: [1,2,3,4,5,6,7,8,10,11,12,13,15,18,19,20,21,22,25,26,27,28,29,30,31,32,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114] },
  ],
  'hussain-alshaik': [
    { id: 162, nameEn: 'Rewayat Hafs A\'n Assem - Murattal', nameAr: 'حفص عن عاصم - مرتل', server: 'https://cdn.mp3quran.net/audio/hussain-sheikh/r1/', surahTotal: 109, surahList: [1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,19,20,21,22,23,24,25,26,29,30,31,32,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114] },
  ],
};

export function getReciterMoshafs(reciter: QuranReciter): QuranMoshaf[] {
  return reciter.dynamicMoshafs ?? QURAN_AUDIO_SOURCES[reciter.id] ?? [];
}

export function getDefaultMoshaf(reciter: QuranReciter): QuranMoshaf | null {
  const list = getReciterMoshafs(reciter);
  return list.length > 0 ? list[0] : null;
}

export function isSurahAvailableInMoshaf(moshaf: QuranMoshaf, surahNumber: number): boolean {
  if (surahNumber < 1 || surahNumber > 114) return false;
  if (moshaf.surahList === null) return true;
  return moshaf.surahList.includes(surahNumber);
}

export function getAvailableSurahs(moshaf: QuranMoshaf): number[] {
  if (moshaf.surahList === null) {
    return Array.from({ length: 114 }, (_, i) => i + 1);
  }
  return moshaf.surahList;
}

export function buildSurahAudioUrl(moshaf: QuranMoshaf, surahNumber: number): string | null {
  if (!isSurahAvailableInMoshaf(moshaf, surahNumber)) return null;
  const base = moshaf.server.endsWith('/') ? moshaf.server : `${moshaf.server}/`;
  if (!/^https:\/\//.test(base)) return null;
  const padded = String(surahNumber).padStart(3, '0');
  return `${base}${padded}.mp3`;
}

export type RiwayahFilterKey =
  | 'all'
  | 'hafs'
  | 'warsh'
  | 'qalon'
  | 'aldori'
  | 'assosi'
  | 'shobah'
  | 'khalaf'
  | 'rowis'
  | 'other';

export type StyleFilterKey = 'all' | 'murattal' | 'mujawwad' | 'molim';

export const RIWAYAH_OPTIONS: { key: RiwayahFilterKey; labelEn: string; labelAr: string }[] = [
  { key: 'all', labelEn: 'All Riwayat', labelAr: 'كل الروايات' },
  { key: 'hafs', labelEn: "Hafs A'n Assem", labelAr: 'حفص عن عاصم' },
  { key: 'warsh', labelEn: "Warsh A'n Nafi'", labelAr: 'ورش عن نافع' },
  { key: 'qalon', labelEn: "Qalon A'n Nafi'", labelAr: 'قالون عن نافع' },
  { key: 'aldori', labelEn: 'Aldori', labelAr: 'الدوري' },
  { key: 'assosi', labelEn: "Assosi A'n Abi Amr", labelAr: 'السوسي عن أبي عمرو' },
  { key: 'shobah', labelEn: "Sho'bah A'n Assem", labelAr: 'شعبة عن عاصم' },
  { key: 'khalaf', labelEn: "Khalaf A'n Hamzah", labelAr: 'خلف عن حمزة' },
  { key: 'rowis', labelEn: 'Rowis & Rawh', labelAr: 'رويس وروح' },
  { key: 'other', labelEn: 'Other Riwayat', labelAr: 'روايات أخرى' },
];

export const STYLE_OPTIONS: { key: StyleFilterKey; labelEn: string; labelAr: string }[] = [
  { key: 'all', labelEn: 'All Styles', labelAr: 'كل الأساليب' },
  { key: 'murattal', labelEn: 'Murattal', labelAr: 'مرتل' },
  { key: 'mujawwad', labelEn: 'Mujawwad', labelAr: 'مجود' },
  { key: 'molim', labelEn: "Mo'lim (Teacher)", labelAr: 'المصحف المعلم' },
];

export function extractRiwayah(moshaf: QuranMoshaf): Exclude<RiwayahFilterKey, 'all'> {
  const text = `${moshaf.nameEn} ${moshaf.nameAr}`.toLowerCase();
  if (text.includes('hafs') || text.includes('حفص')) return 'hafs';
  if (text.includes('warsh') || text.includes('ورش')) return 'warsh';
  if (text.includes('qalon') || text.includes('qaloon') || text.includes('قالون')) return 'qalon';
  if (text.includes('aldori') || text.includes('aldorai') || text.includes('dori') || text.includes('الدوري')) {
    return 'aldori';
  }
  if (text.includes('assosi') || text.includes('soosi') || text.includes('susi') || text.includes('السوسي')) {
    return 'assosi';
  }
  if (text.includes("sho'bah") || text.includes('shobah') || text.includes('shuba') || text.includes('شعبة')) {
    return 'shobah';
  }
  if (text.includes('khalaf') || text.includes('خلف')) return 'khalaf';
  if (text.includes('rowis') || text.includes('rawh') || text.includes('رويس') || text.includes('روح')) {
    return 'rowis';
  }
  return 'other';
}

export function extractStyle(moshaf: QuranMoshaf): Exclude<StyleFilterKey, 'all'> {
  const text = `${moshaf.nameEn} ${moshaf.nameAr}`.toLowerCase();
  if (text.includes("mo'lim") || text.includes('molim') || text.includes('moalim') || text.includes('المعلم')) {
    return 'molim';
  }
  if (text.includes('mojawwad') || text.includes('mujawwad') || text.includes('المجود') || text.includes('مجود')) {
    return 'mujawwad';
  }
  return 'murattal';
}

export function reciterHasRiwayah(reciter: QuranReciter, filter: RiwayahFilterKey): boolean {
  if (filter === 'all') return true;
  return getReciterMoshafs(reciter).some((m) => extractRiwayah(m) === filter);
}

export function reciterHasStyle(reciter: QuranReciter, filter: StyleFilterKey): boolean {
  if (filter === 'all') return true;
  return getReciterMoshafs(reciter).some((m) => extractStyle(m) === filter);
}

export function isReciterComplete(reciter: QuranReciter): boolean {
  const primary = getReciterMoshafs(reciter)[0];
  return (primary?.surahTotal ?? 0) >= 114;
}


