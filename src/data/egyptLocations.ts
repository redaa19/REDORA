import { EgyptCity, EgyptCityKind, EgyptGovernorate, EgyptRegion } from '../types/location';

type RawCity = [id: string, nameEn: string, nameAr: string, lat: number, lon: number, kind?: EgyptCityKind];

function buildGov(
  id: string,
  code: string,
  nameEn: string,
  nameAr: string,
  region: EgyptRegion,
  capitalId: string,
  rawCities: RawCity[],
): EgyptGovernorate {
  const cities: EgyptCity[] = rawCities.map(([cid, cEn, cAr, lat, lon, kind = 'city']) => ({
    id: cid,
    governorateId: id,
    nameEn: cEn,
    nameAr: cAr,
    latitude: lat,
    longitude: lon,
    kind,
  }));
  return { id, code, nameEn, nameAr, region, capitalId, cities };
}

export const EGYPT_REGION_LABELS: Record<EgyptRegion, { en: string; ar: string }> = {
  'greater-cairo': { en: 'Greater Cairo', ar: 'القاهرة الكبرى' },
  alexandria: { en: 'Alexandria', ar: 'الإسكندرية' },
  delta: { en: 'Nile Delta', ar: 'الدلتا' },
  canal: { en: 'Suez Canal', ar: 'إقليم القناة' },
  'upper-egypt': { en: 'Upper Egypt', ar: 'الصعيد' },
  'red-sea': { en: 'Red Sea', ar: 'البحر الأحمر' },
  sinai: { en: 'Sinai', ar: 'سيناء' },
  frontier: { en: 'Frontier', ar: 'المحافظات الحدودية' },
};

/**
 * Structured database of all 27 Egyptian governorates with major cities,
 * districts, markazes, new urban cities, and coastal areas.
 * Every coordinate is in decimal degrees (WGS84).
 */
export const EGYPT_GOVERNORATES: EgyptGovernorate[] = [
  // 1. Cairo
  buildGov('cairo', 'C', 'Cairo', 'القاهرة', 'greater-cairo', 'cairo-downtown', [
    ['cairo-downtown', 'Downtown Cairo', 'وسط البلد', 30.0444, 31.2357, 'capital'],
    ['cairo-nasr-city', 'Nasr City', 'مدينة نصر', 30.0511, 31.3656, 'district'],
    ['cairo-heliopolis', 'Heliopolis', 'مصر الجديدة', 30.0866, 31.322, 'district'],
    ['cairo-new-cairo', 'New Cairo (Fifth Settlement)', 'القاهرة الجديدة (التجمع الخامس)', 30.0131, 31.4913, 'new-city'],
    ['cairo-maadi', 'Maadi', 'المعادي', 29.9602, 31.2569, 'district'],
    ['cairo-helwan', 'Helwan', 'حلوان', 29.8414, 31.3342, 'district'],
    ['cairo-shubra', 'Shubra', 'شبرا', 30.0771, 31.2457, 'district'],
    ['cairo-zamalek', 'Zamalek', 'الزمالك', 30.0609, 31.2197, 'district'],
    ['cairo-ain-shams', 'Ain Shams', 'عين شمس', 30.1311, 31.319, 'district'],
    ['cairo-matareya', 'El Matareya', 'المطرية', 30.1213, 31.314, 'district'],
    ['cairo-el-marg', 'El Marg', 'المرج', 30.1524, 31.338, 'district'],
    ['cairo-salam-city', 'Al Salam City', 'مدينة السلام', 30.165, 31.404, 'district'],
    ['cairo-shorouk', 'El Shorouk City', 'مدينة الشروق', 30.1243, 31.608, 'new-city'],
    ['cairo-madinaty', 'Madinaty', 'مدينتي', 30.0987, 31.6371, 'new-city'],
    ['cairo-badr', 'Badr City', 'مدينة بدر', 30.1342, 31.715, 'new-city'],
    ['cairo-new-admin-capital', 'New Administrative Capital', 'العاصمة الإدارية الجديدة', 30.0176, 31.741, 'new-city'],
    ['cairo-mokattam', 'Mokattam', 'المقطم', 30.0156, 31.2889, 'district'],
    ['cairo-abbasia', 'Abbassia', 'العباسية', 30.066, 31.2804, 'district'],
    ['cairo-old-cairo', 'Old Cairo (Misr El Qadima)', 'مصر القديمة', 30.0074, 31.231, 'district'],
    ['cairo-sayeda-zeinab', 'El Sayeda Zeinab', 'السيدة زينب', 30.032, 31.2377, 'district'],
    ['cairo-nozha', 'El Nozha', 'النزهة', 30.1112, 31.3489, 'district'],
    ['cairo-zeitoun', 'El Zeitoun', 'الزيتون', 30.0977, 31.3016, 'district'],
    ['cairo-hadayek-el-kobba', 'Hadayek El Kobba', 'حدائق القبة', 30.0885, 31.281, 'district'],
    ['cairo-rehab', 'Al Rehab City', 'مدينة الرحاب', 30.0598, 31.495, 'new-city'],
    ['cairo-15-may', '15th of May City', 'مدينة 15 مايو', 29.8307, 31.368, 'new-city'],
    ['cairo-obour-ext', 'El Basatin', 'البساتين', 29.9942, 31.2584, 'district'],
    ['cairo-dar-el-salam', 'Dar El Salam', 'دار السلام', 29.985, 31.2425, 'district'],
    ['cairo-tora', 'Tora', 'طرة', 29.9277, 31.2695, 'district'],
    ['cairo-garden-city', 'Garden City', 'جاردن سيتي', 30.0365, 31.2305, 'district'],
  ]),

  // 2. Giza
  buildGov('giza', 'GZ', 'Giza', 'الجيزة', 'greater-cairo', 'giza-city', [
    ['giza-city', 'Giza City', 'مدينة الجيزة', 30.0131, 31.2089, 'capital'],
    ['giza-dokki', 'Dokki', 'الدقي', 30.0385, 31.2121, 'district'],
    ['giza-mohandessin', 'Mohandessin', 'المهندسين', 30.0561, 31.2016, 'district'],
    ['giza-agouza', 'Agouza', 'العجوزة', 30.053, 31.2131, 'district'],
    ['giza-imbaba', 'Imbaba', 'إمبابة', 30.0756, 31.2072, 'district'],
    ['giza-haram', 'Al Haram', 'الهرم', 29.9936, 31.1586, 'district'],
    ['giza-faisal', 'Faisal', 'فيصل', 30.0091, 31.1795, 'district'],
    ['giza-6-october', '6th of October City', 'مدينة السادس من أكتوبر', 29.9285, 30.9188, 'new-city'],
    ['giza-sheikh-zayed', 'Sheikh Zayed City', 'مدينة الشيخ زايد', 30.0449, 30.985, 'new-city'],
    ['giza-hadayek-october', 'Hadayek October', 'حدائق أكتوبر', 29.9462, 31.0285, 'new-city'],
    ['giza-warraq', 'Al Warraq', 'الوراق', 30.1014, 31.2094, 'district'],
    ['giza-bulaq-dakrour', 'Bulaq El Dakrour', 'بولاق الدكرور', 30.037, 31.1905, 'district'],
    ['giza-omrania', 'El Omrania', 'العمرانية', 30.001, 31.1925, 'district'],
    ['giza-hawamdia', 'Al Hawamdiya', 'الحوامدية', 29.8981, 31.2605, 'city'],
    ['giza-badrasheen', 'El Badrashein', 'البدرشين', 29.8498, 31.2695, 'city'],
    ['giza-ayat', 'El Ayat', 'العياط', 29.6197, 31.2575, 'city'],
    ['giza-saff', 'El Saff', 'الصف', 29.5647, 31.2817, 'city'],
    ['giza-atfih', 'Atfih', 'أطفيح', 29.4094, 31.2494, 'city'],
    ['giza-osim', 'Osim', 'أوسيم', 30.1235, 31.1355, 'city'],
    ['giza-kerdasa', 'Kerdasa', 'كرداسة', 30.0309, 31.1114, 'city'],
    ['giza-abu-nomros', 'Abu El Nomros', 'أبو النمرس', 29.9585, 31.2131, 'city'],
    ['giza-manshat-qanater', 'Manshat El Qanater', 'منشأة القناطر', 30.1817, 31.1069, 'city'],
    ['giza-bahariya', 'Al Bahariya Oasis (Al Bawiti)', 'الواحات البحرية (الباويطي)', 28.3489, 28.8659, 'city'],
  ]),

  // 3. Alexandria
  buildGov('alexandria', 'ALX', 'Alexandria', 'الإسكندرية', 'alexandria', 'alex-city', [
    ['alex-city', 'Alexandria (Center)', 'الإسكندرية (وسط)', 31.2001, 29.9187, 'capital'],
    ['alex-smouha', 'Smouha', 'سموحة', 31.2149, 29.9424, 'district'],
    ['alex-sidi-gaber', 'Sidi Gaber', 'سيدي جابر', 31.2244, 29.9428, 'district'],
    ['alex-stanley', 'Stanley', 'ستانلي', 31.2335, 29.9485, 'district'],
    ['alex-sidi-bishr', 'Sidi Bishr', 'سيدي بشر', 31.2614, 29.9922, 'district'],
    ['alex-miami', 'Miami', 'ميامي', 31.2692, 29.9958, 'district'],
    ['alex-montaza', 'El Montaza', 'المنتزه', 31.2886, 30.0161, 'district'],
    ['alex-mandara', 'El Mandara', 'المندرة', 31.2775, 30.0124, 'district'],
    ['alex-abu-qir', 'Abu Qir', 'أبو قير', 31.3208, 30.0669, 'city'],
    ['alex-maamoura', 'El Maamoura', 'المعمورة', 31.2877, 30.0309, 'district'],
    ['alex-gleem', 'Gleem', 'جليم', 31.2414, 29.9616, 'district'],
    ['alex-moharam-bek', 'Moharam Bek', 'محرم بك', 31.1904, 29.913, 'district'],
    ['alex-manshiya', 'El Manshiya', 'المنشية', 31.198, 29.8947, 'district'],
    ['alex-agami', 'El Agami', 'العجمي', 31.1066, 29.7689, 'district'],
    ['alex-amreya', 'El Amreya', 'العامرية', 31.0156, 29.7867, 'city'],
    ['alex-borg-el-arab', 'Borg El Arab City', 'برج العرب الجديدة', 30.892, 29.5553, 'new-city'],
    ['alex-dekheila', 'El Dekheila', 'الدخيلة', 31.1394, 29.8126, 'district'],
    ['alex-san-stefano', 'San Stefano', 'سان ستيفانو', 31.2454, 29.9668, 'district'],
    ['alex-raml-station', 'Raml Station', 'محطة الرمل', 31.2014, 29.9001, 'district'],
    ['alex-roushdy', 'Roushdy', 'رشدي', 31.2291, 29.9479, 'district'],
  ]),

  // 4. Qalyubia
  buildGov('qalyubia', 'KB', 'Qalyubia', 'القليوبية', 'greater-cairo', 'qal-banha', [
    ['qal-banha', 'Banha', 'بنها', 30.466, 31.1848, 'capital'],
    ['qal-shubra-kheima', 'Shubra El Kheima', 'شبرا الخيمة', 30.1286, 31.2422, 'city'],
    ['qal-obour', 'El Obour City', 'مدينة العبور', 30.2286, 31.4792, 'new-city'],
    ['qal-qalyub', 'Qalyub', 'قليوب', 30.1792, 31.2056, 'city'],
    ['qal-qanater', 'El Qanater El Khayreya', 'القناطر الخيرية', 30.1931, 31.1369, 'city'],
    ['qal-khanka', 'El Khanka', 'الخانكة', 30.2106, 31.3686, 'city'],
    ['qal-khsous', 'El Khusus', 'الخصوص', 30.1597, 31.3094, 'city'],
    ['qal-shibin-qanater', 'Shibin El Qanater', 'شبين القناطر', 30.3128, 31.3208, 'city'],
    ['qal-toukh', 'Toukh', 'طوخ', 30.3548, 31.2014, 'city'],
    ['qal-qaha', 'Qaha', 'قها', 30.2833, 31.2008, 'city'],
    ['qal-kafr-shukr', 'Kafr Shukr', 'كفر شكر', 30.5517, 31.2611, 'city'],
  ]),

  // 5. Dakahlia
  buildGov('dakahlia', 'DK', 'Dakahlia', 'الدقهلية', 'delta', 'dak-mansoura', [
    ['dak-mansoura', 'El Mansoura', 'المنصورة', 31.0409, 31.3785, 'capital'],
    ['dak-talkha', 'Talkha', 'طلخا', 31.0539, 31.3778, 'city'],
    ['dak-mit-ghamr', 'Mit Ghamr', 'ميت غمر', 30.7167, 31.2597, 'city'],
    ['dak-sinbillawin', 'El Sinbillawin', 'السنبلاوين', 30.8837, 31.4608, 'city'],
    ['dak-dekernes', 'Dekernes', 'دكرنس', 31.0875, 31.5947, 'city'],
    ['dak-aga', 'Aga', 'أجا', 30.9417, 31.2908, 'city'],
    ['dak-belqas', 'Belqas', 'بلقاس', 31.2145, 31.358, 'city'],
    ['dak-shirbin', 'Shirbin', 'شربين', 31.1969, 31.5244, 'city'],
    ['dak-manzala', 'El Manzala', 'المنزلة', 31.1583, 31.9369, 'city'],
    ['dak-gamasa', 'Gamasa', 'جمصة', 31.4419, 31.5278, 'resort'],
    ['dak-new-mansoura', 'New Mansoura', 'المنصورة الجديدة', 31.441, 31.425, 'new-city'],
    ['dak-matareya', 'El Matareya (Dakahlia)', 'المطرية (الدقهلية)', 31.1828, 32.0311, 'city'],
    ['dak-minyat-nasr', 'Minyat El Nasr', 'منية النصر', 31.1275, 31.6442, 'city'],
    ['dak-nabaroh', 'Nabaroh', 'نبروه', 31.1061, 31.3044, 'city'],
    ['dak-tamai-amdeed', 'Timay El Amdid', 'تمي الأمديد', 30.9469, 31.515, 'city'],
    ['dak-bani-ubayd', 'Bani Ubayd', 'بني عبيد', 31.0311, 31.6228, 'city'],
  ]),

  // 6. Sharqia
  buildGov('sharqia', 'SHR', 'Sharqia', 'الشرقية', 'delta', 'shr-zagazig', [
    ['shr-zagazig', 'Zagazig', 'الزقازيق', 30.5877, 31.502, 'capital'],
    ['shr-10-ramadan', '10th of Ramadan City', 'العاشر من رمضان', 30.2994, 31.7417, 'new-city'],
    ['shr-bilbeis', 'Bilbeis', 'بلبيس', 30.4204, 31.5622, 'city'],
    ['shr-minya-qamh', 'Minya El Qamh', 'منيا القمح', 30.5144, 31.3489, 'city'],
    ['shr-abu-hammad', 'Abu Hammad', 'أبو حماد', 30.5381, 31.6694, 'city'],
    ['shr-faqous', 'Faqous', 'فاقوس', 30.7289, 31.7994, 'city'],
    ['shr-hehya', 'Hehya', 'ههيا', 30.6725, 31.5881, 'city'],
    ['shr-abu-kabir', 'Abu Kabir', 'أبو كبير', 30.7267, 31.6714, 'city'],
    ['shr-kafr-saqr', 'Kafr Saqr', 'كفر صقر', 30.7992, 31.6272, 'city'],
    ['shr-al-husayniyah', 'El Husayniya', 'الحسينية', 30.8619, 31.9192, 'city'],
    ['shr-diarb-negm', 'Diarb Negm', 'ديرب نجم', 30.7531, 31.4453, 'city'],
    ['shr-ibrahimia', 'El Ibrahimiya', 'الإبراهيمية', 30.7158, 31.5592, 'city'],
    ['shr-mashtoul', 'Mashtoul El Souq', 'مشتول السوق', 30.3547, 31.3758, 'city'],
    ['shr-salheya', 'New Salheya', 'الصالحية الجديدة', 30.6319, 31.9589, 'new-city'],
    ['shr-awlad-saqr', 'Awlad Saqr', 'أولاد صقر', 30.9297, 31.7011, 'city'],
    ['shr-qenayat', 'El Qenayat', 'القنايات', 30.6186, 31.4606, 'city'],
  ]),

  // 7. Gharbia
  buildGov('gharbia', 'GH', 'Gharbia', 'الغربية', 'delta', 'gh-tanta', [
    ['gh-tanta', 'Tanta', 'طنطا', 30.7865, 31.0004, 'capital'],
    ['gh-mahalla', 'El Mahalla El Kubra', 'المحلة الكبرى', 30.9706, 31.1669, 'city'],
    ['gh-kafr-zayat', 'Kafr El Zayat', 'كفر الزيات', 30.8244, 30.8181, 'city'],
    ['gh-zefta', 'Zefta', 'زفتى', 30.7142, 31.2442, 'city'],
    ['gh-samanoud', 'Samanoud', 'سمنود', 30.9628, 31.2422, 'city'],
    ['gh-santa', 'El Santa', 'السنطة', 30.7469, 31.1325, 'city'],
    ['gh-basyoun', 'Basyoun', 'بسيون', 30.9411, 30.8136, 'city'],
    ['gh-qotour', 'Qotour', 'قطور', 30.9706, 30.955, 'city'],
  ]),

  // 8. Monufia
  buildGov('monufia', 'MNF', 'Monufia', 'المنوفية', 'delta', 'mnf-shibin', [
    ['mnf-shibin', 'Shibin El Kom', 'شبين الكوم', 30.5587, 31.0091, 'capital'],
    ['mnf-sadat', 'Sadat City', 'مدينة السادات', 30.3694, 30.5067, 'new-city'],
    ['mnf-menouf', 'Menouf', 'منوف', 30.4664, 30.9317, 'city'],
    ['mnf-ashmoun', 'Ashmoun', 'أشمون', 30.2969, 30.9756, 'city'],
    ['mnf-quesna', 'Quesna', 'قويسنا', 30.5633, 31.1489, 'city'],
    ['mnf-bagour', 'El Bagour', 'الباجور', 30.4325, 31.0369, 'city'],
    ['mnf-tala', 'Tala', 'تلا', 30.6797, 30.9442, 'city'],
    ['mnf-shuhada', 'El Shuhada', 'الشهداء', 30.5964, 30.8989, 'city'],
    ['mnf-birket-saba', 'Birket El Sab', 'بركة السبع', 30.6311, 31.0853, 'city'],
    ['mnf-sers-lyan', 'Sers El Layan', 'سرس الليان', 30.4436, 30.9672, 'city'],
  ]),

  // 9. Beheira
  buildGov('beheira', 'BH', 'Beheira', 'البحيرة', 'delta', 'bh-damanhur', [
    ['bh-damanhur', 'Damanhur', 'دمنهور', 31.0341, 30.4682, 'capital'],
    ['bh-kafr-dawwar', 'Kafr El Dawwar', 'كفر الدوار', 31.1339, 30.1297, 'city'],
    ['bh-rashid', 'Rashid (Rosetta)', 'رشيد', 31.4044, 30.4164, 'city'],
    ['bh-edku', 'Edku', 'إدكو', 31.3075, 30.2981, 'city'],
    ['bh-abu-hummus', 'Abu Hummus', 'أبو حمص', 31.0897, 30.3125, 'city'],
    ['bh-itay-baroud', 'Itay El Baroud', 'إيتاي البارود', 30.8869, 30.6656, 'city'],
    ['bh-kom-hamada', 'Kom Hamada', 'كوم حمادة', 30.7617, 30.6967, 'city'],
    ['bh-delengat', 'El Delengat', 'الدلنجات', 30.8286, 30.5378, 'city'],
    ['bh-wadi-natrun', 'Wadi El Natrun', 'وادي النطرون', 30.3861, 30.3447, 'city'],
    ['bh-nubaria', 'West Nubaria', 'النوبارية الجديدة', 30.6669, 30.0681, 'new-city'],
    ['bh-hosh-eissa', 'Hosh Eissa', 'حوش عيسى', 30.9125, 30.2897, 'city'],
    ['bh-shubrakhit', 'Shubrakhit', 'شبراخيت', 31.0281, 30.7131, 'city'],
    ['bh-mahmoudiya', 'El Mahmoudiya', 'المحمودية', 31.1844, 30.5256, 'city'],
    ['bh-rahmaniya', 'El Rahmaniya', 'الرحمانية', 31.1053, 30.6428, 'city'],
    ['bh-badr-beheira', 'Badr (Beheira)', 'بدر (البحيرة)', 30.5831, 30.7128, 'city'],
    ['bh-abu-matamir', 'Abu El Matamir', 'أبو المطامير', 30.9089, 30.1725, 'city'],
  ]),

  // 10. Kafr El Sheikh
  buildGov('kafr-el-sheikh', 'KFS', 'Kafr El Sheikh', 'كفر الشيخ', 'delta', 'kfs-city', [
    ['kfs-city', 'Kafr El Sheikh', 'كفر الشيخ', 31.1107, 30.9388, 'capital'],
    ['kfs-desouk', 'Desouk', 'دسوق', 31.1325, 30.6479, 'city'],
    ['kfs-fuwwah', 'Fuwwah', 'فوه', 31.2036, 30.5492, 'city'],
    ['kfs-metoubes', 'Metoubes', 'مطوبس', 31.2917, 30.5256, 'city'],
    ['kfs-baltim', 'Baltim', 'بلطيم', 31.5542, 31.0956, 'resort'],
    ['kfs-biyala', 'Biyala', 'بيلا', 31.1753, 31.2211, 'city'],
    ['kfs-hamoul', 'El Hamoul', 'الحامول', 31.3119, 31.1489, 'city'],
    ['kfs-sidi-salem', 'Sidi Salem', 'سيدي سالم', 31.2714, 30.7858, 'city'],
    ['kfs-qallin', 'Qallin', 'قلين', 31.0458, 30.855, 'city'],
    ['kfs-riyad', 'El Riyad', 'الرياض', 31.2347, 30.9469, 'city'],
    ['kfs-burullus', 'El Burullus', 'البرلس', 31.5778, 30.985, 'city'],
  ]),

  // 11. Damietta
  buildGov('damietta', 'DT', 'Damietta', 'دمياط', 'delta', 'dt-city', [
    ['dt-city', 'Damietta', 'دمياط', 31.4175, 31.8144, 'capital'],
    ['dt-new-damietta', 'New Damietta', 'دمياط الجديدة', 31.4365, 31.6789, 'new-city'],
    ['dt-ras-el-bar', 'Ras El Bar', 'رأس البر', 31.5117, 31.8386, 'resort'],
    ['dt-faraskur', 'Faraskur', 'فارسكور', 31.3292, 31.7147, 'city'],
    ['dt-zarqa', 'El Zarqa', 'الزرقا', 31.2094, 31.6358, 'city'],
    ['dt-kafr-saad', 'Kafr Saad', 'كفر سعد', 31.3556, 31.6828, 'city'],
    ['dt-ezbet-borg', 'Ezbet El Borg', 'عزبة البرج', 31.5036, 31.8428, 'city'],
    ['dt-kafr-battikh', 'Kafr El Battikh', 'كفر البطيخ', 31.3992, 31.7419, 'city'],
  ]),

  // 12. Port Said
  buildGov('port-said', 'PTS', 'Port Said', 'بورسعيد', 'canal', 'pts-city', [
    ['pts-city', 'Port Said', 'بورسعيد', 31.2653, 32.3019, 'capital'],
    ['pts-port-fouad', 'Port Fouad', 'بورفؤاد', 31.2469, 32.3175, 'city'],
    ['pts-sharq', 'El Sharq District', 'حي الشرق', 31.2625, 32.3075, 'district'],
    ['pts-arab', 'El Arab District', 'حي العرب', 31.2583, 32.295, 'district'],
    ['pts-zuhur', 'El Zuhur District', 'حي الزهور', 31.2489, 32.2819, 'district'],
    ['pts-manakh', 'El Manakh District', 'حي المناخ', 31.2564, 32.2889, 'district'],
    ['pts-dawahy', 'El Dawahy District', 'حي الضواحي', 31.2392, 32.2914, 'district'],
  ]),

  // 13. Ismailia
  buildGov('ismailia', 'IS', 'Ismailia', 'الإسماعيلية', 'canal', 'is-city', [
    ['is-city', 'Ismailia', 'الإسماعيلية', 30.5965, 32.2715, 'capital'],
    ['is-fayed', 'Fayed', 'فايد', 30.3267, 32.3014, 'city'],
    ['is-qantara-west', 'El Qantara West', 'القنطرة غرب', 30.8489, 32.3106, 'city'],
    ['is-qantara-east', 'El Qantara East', 'القنطرة شرق', 30.8542, 32.3292, 'city'],
    ['is-tal-kebir', 'El Tal El Kebir', 'التل الكبير', 30.5567, 31.7878, 'city'],
    ['is-abu-suweir', 'Abu Suweir', 'أبو صوير', 30.5764, 32.1047, 'city'],
    ['is-qassasin', 'El Qassasin', 'القصاصين', 30.5625, 31.9333, 'city'],
  ]),

  // 14. Suez
  buildGov('suez', 'SUZ', 'Suez', 'السويس', 'canal', 'suz-city', [
    ['suz-city', 'Suez', 'السويس', 29.9668, 32.5498, 'capital'],
    ['suz-arbaeen', 'El Arbaeen', 'الأربعين', 29.9742, 32.5319, 'district'],
    ['suz-faisal', 'Faisal (Suez)', 'فيصل (السويس)', 30.0008, 32.5194, 'district'],
    ['suz-ataqa', 'Ataqa', 'عتاقة', 29.9394, 32.4875, 'district'],
    ['suz-ganayen', 'El Ganayen', 'الجناين', 30.0442, 32.5628, 'district'],
    ['suz-port-tawfiq', 'Port Tawfiq', 'بور توفيق', 29.9472, 32.5642, 'district'],
    ['suz-ain-sokhna', 'Ain Sokhna', 'العين السخنة', 29.6002, 32.3167, 'resort'],
  ]),

  // 15. Faiyum
  buildGov('faiyum', 'FYM', 'Faiyum', 'الفيوم', 'upper-egypt', 'fym-city', [
    ['fym-city', 'Faiyum', 'الفيوم', 29.3084, 30.8428, 'capital'],
    ['fym-sinnuris', 'Sinnuris', 'سنورس', 29.4092, 30.8658, 'city'],
    ['fym-itsa', 'Itsa', 'إطسا', 29.2372, 30.7897, 'city'],
    ['fym-tamiya', 'Tamiya', 'طامية', 29.4767, 30.9603, 'city'],
    ['fym-ibshaway', 'Ibshaway', 'أبشواي', 29.3578, 30.6808, 'city'],
    ['fym-yusuf-siddiq', 'Yusuf El Siddiq', 'يوسف الصديق', 29.3861, 30.4025, 'city'],
    ['fym-new-faiyum', 'New Faiyum', 'الفيوم الجديدة', 29.2611, 30.9167, 'new-city'],
  ]),

  // 16. Beni Suef
  buildGov('beni-suef', 'BNS', 'Beni Suef', 'بني سويف', 'upper-egypt', 'bns-city', [
    ['bns-city', 'Beni Suef', 'بني سويف', 29.0661, 31.0994, 'capital'],
    ['bns-new-beni-suef', 'New Beni Suef', 'بني سويف الجديدة', 29.0419, 31.1478, 'new-city'],
    ['bns-wasta', 'El Wasta', 'الواسطى', 29.3372, 31.2067, 'city'],
    ['bns-nasser', 'Nasser', 'ناصر', 29.1497, 31.1244, 'city'],
    ['bns-ihnasia', 'Ihnasia', 'إهناسيا', 29.0858, 30.9358, 'city'],
    ['bns-beba', 'Beba', 'ببا', 28.9233, 30.985, 'city'],
    ['bns-fashn', 'El Fashn', 'الفشن', 28.8236, 30.8994, 'city'],
    ['bns-sumusta', 'Sumusta El Waqf', 'سمسطا', 28.9167, 30.85, 'city'],
  ]),

  // 17. Minya
  buildGov('minya', 'MN', 'Minya', 'المنيا', 'upper-egypt', 'mn-city', [
    ['mn-city', 'Minya', 'المنيا', 28.0871, 30.7618, 'capital'],
    ['mn-new-minya', 'New Minya', 'المنيا الجديدة', 28.0972, 30.8228, 'new-city'],
    ['mn-mallawi', 'Mallawi', 'ملوي', 27.7314, 30.8417, 'city'],
    ['mn-samalut', 'Samalut', 'سمالوط', 28.3106, 30.71, 'city'],
    ['mn-bani-mazar', 'Bani Mazar', 'بني مزار', 28.4961, 30.8025, 'city'],
    ['mn-maghagha', 'Maghagha', 'مغاغة', 28.6486, 30.8422, 'city'],
    ['mn-abu-qurqas', 'Abu Qurqas', 'أبو قرقاص', 27.9317, 30.8386, 'city'],
    ['mn-matai', 'Matai', 'مطاي', 28.4192, 30.7794, 'city'],
    ['mn-edwa', 'El Edwa', 'العدوة', 28.6939, 30.7606, 'city'],
    ['mn-deir-mawas', 'Deir Mawas', 'دير مواس', 27.6414, 30.8469, 'city'],
  ]),

  // 18. Asyut
  buildGov('asyut', 'AST', 'Asyut', 'أسيوط', 'upper-egypt', 'ast-city', [
    ['ast-city', 'Asyut', 'أسيوط', 27.1809, 31.1837, 'capital'],
    ['ast-new-asyut', 'New Asyut', 'أسيوط الجديدة', 27.2722, 31.2672, 'new-city'],
    ['ast-dairut', 'Dairut', 'ديروط', 27.5567, 30.8086, 'city'],
    ['ast-qusiya', 'El Qusiya', 'القوصية', 27.4414, 30.8181, 'city'],
    ['ast-manfalut', 'Manfalut', 'منفلوط', 27.3103, 30.97, 'city'],
    ['ast-abnoub', 'Abnoub', 'أبنوب', 27.2692, 31.1511, 'city'],
    ['ast-abu-tig', 'Abu Tig', 'أبو تيج', 27.0439, 31.3189, 'city'],
    ['ast-el-fath', 'El Fath', 'الفتح', 27.1947, 31.2275, 'city'],
    ['ast-badari', 'El Badari', 'البداري', 26.9936, 31.4167, 'city'],
    ['ast-sidfa', 'Sidfa', 'صدفا', 26.9481, 31.3703, 'city'],
    ['ast-ghanayem', 'El Ghanayem', 'الغنايم', 26.9061, 31.3208, 'city'],
    ['ast-sahel-selim', 'Sahel Selim', 'ساحل سليم', 27.0586, 31.3378, 'city'],
  ]),

  // 19. Sohag
  buildGov('sohag', 'SHG', 'Sohag', 'سوهاج', 'upper-egypt', 'shg-city', [
    ['shg-city', 'Sohag', 'سوهاج', 26.5569, 31.6948, 'capital'],
    ['shg-new-sohag', 'New Sohag', 'سوهاج الجديدة', 26.4733, 31.6625, 'new-city'],
    ['shg-akhmim', 'Akhmim', 'أخميم', 26.5644, 31.7458, 'city'],
    ['shg-girga', 'Girga', 'جرجا', 26.3383, 31.8917, 'city'],
    ['shg-tahta', 'Tahta', 'طهطا', 26.7689, 31.5022, 'city'],
    ['shg-tama', 'Tama', 'طما', 26.9044, 31.4347, 'city'],
    ['shg-maragha', 'El Maragha', 'المراغة', 26.6978, 31.6011, 'city'],
    ['shg-juhayna', 'Juhayna', 'جهينة', 26.7375, 31.4972, 'city'],
    ['shg-menshah', 'El Manshah', 'المنشأة', 26.4767, 31.8031, 'city'],
    ['shg-baliana', 'El Balyana', 'البلينا', 26.2356, 31.9992, 'city'],
    ['shg-dar-salam', 'Dar El Salam (Sohag)', 'دار السلام (سوهاج)', 26.2719, 32.0442, 'city'],
    ['shg-saqulta', 'Saqulta', 'ساقلتة', 26.6525, 31.6675, 'city'],
  ]),

  // 20. Qena
  buildGov('qena', 'KN', 'Qena', 'قنا', 'upper-egypt', 'kn-city', [
    ['kn-city', 'Qena', 'قنا', 26.1551, 32.716, 'capital'],
    ['kn-new-qena', 'New Qena', 'قنا الجديدة', 26.2292, 32.7747, 'new-city'],
    ['kn-nag-hammadi', 'Nag Hammadi', 'نجع حمادي', 26.0495, 32.2414, 'city'],
    ['kn-qous', 'Qus', 'قوص', 25.9142, 32.7636, 'city'],
    ['kn-dishna', 'Dishna', 'دشنا', 26.1244, 32.4733, 'city'],
    ['kn-abu-tisht', 'Abu Tisht', 'أبو تشت', 26.1156, 32.0894, 'city'],
    ['kn-farshout', 'Farshout', 'فرشوط', 26.0542, 32.1631, 'city'],
    ['kn-naqada', 'Naqada', 'نقادة', 25.9019, 32.7164, 'city'],
    ['kn-qift', 'Qift', 'قفط', 25.9972, 32.8156, 'city'],
    ['kn-waqf', 'El Waqf', 'الوقف', 26.0828, 32.3919, 'city'],
  ]),

  // 21. Luxor
  buildGov('luxor', 'LX', 'Luxor', 'الأقصر', 'upper-egypt', 'lx-city', [
    ['lx-city', 'Luxor', 'الأقصر', 25.6872, 32.6396, 'capital'],
    ['lx-new-luxor', 'New Luxor (Tiba)', 'طيبة الجديدة', 25.7333, 32.7333, 'new-city'],
    ['lx-esna', 'Esna', 'إسنا', 25.2934, 32.554, 'city'],
    ['lx-armant', 'Armant', 'أرمنت', 25.6169, 32.5439, 'city'],
    ['lx-qurna', 'El Qurna (West Bank)', 'القرنة', 25.7294, 32.6167, 'city'],
    ['lx-bayadiya', 'El Bayadiya', 'البياضية', 25.635, 32.6356, 'city'],
    ['lx-toud', 'El Tod', 'الطود', 25.5819, 32.5364, 'city'],
    ['lx-zeiniya', 'El Zeiniya', 'الزينية', 25.7647, 32.6675, 'city'],
  ]),

  // 22. Aswan
  buildGov('aswan', 'ASN', 'Aswan', 'أسوان', 'upper-egypt', 'asn-city', [
    ['asn-city', 'Aswan', 'أسوان', 24.0889, 32.8998, 'capital'],
    ['asn-new-aswan', 'New Aswan', 'أسوان الجديدة', 24.1619, 32.8669, 'new-city'],
    ['asn-kom-ombo', 'Kom Ombo', 'كوم أمبو', 24.4767, 32.9463, 'city'],
    ['asn-edfu', 'Edfu', 'إدفو', 24.9781, 32.8736, 'city'],
    ['asn-daraw', 'Daraw', 'دراو', 24.4067, 32.9278, 'city'],
    ['asn-nasr-nuba', 'Nasr El Nuba', 'نصر النوبة', 24.5397, 33.0589, 'city'],
    ['asn-abu-simbel', 'Abu Simbel', 'أبو سمبل', 22.3458, 31.6156, 'resort'],
  ]),

  // 23. Red Sea
  buildGov('red-sea', 'BA', 'Red Sea', 'البحر الأحمر', 'red-sea', 'rs-hurghada', [
    ['rs-hurghada', 'Hurghada', 'الغردقة', 27.2579, 33.8116, 'capital'],
    ['rs-el-gouna', 'El Gouna', 'الجونة', 27.3942, 33.6782, 'resort'],
    ['rs-safaga', 'Safaga', 'سفاجا', 26.7478, 33.9389, 'city'],
    ['rs-quseir', 'El Quseir', 'القصير', 26.1045, 34.2779, 'city'],
    ['rs-marsa-alam', 'Marsa Alam', 'مرسى علم', 25.0676, 34.879, 'resort'],
    ['rs-ras-ghareb', 'Ras Ghareb', 'رأس غارب', 28.3597, 33.0775, 'city'],
    ['rs-shalateen', 'Shalateen', 'شلاتين', 23.1333, 35.5833, 'city'],
    ['rs-halayeb', 'Halayeb', 'حلايب', 22.2167, 36.65, 'city'],
    ['rs-sahl-hasheesh', 'Sahl Hasheesh', 'سهل حشيش', 27.0439, 33.8906, 'resort'],
  ]),

  // 24. South Sinai
  buildGov('south-sinai', 'JS', 'South Sinai', 'جنوب سيناء', 'sinai', 'ss-el-tor', [
    ['ss-el-tor', 'El Tor', 'الطور', 28.2417, 33.6222, 'capital'],
    ['ss-sharm', 'Sharm El Sheikh', 'شرم الشيخ', 27.9158, 34.33, 'resort'],
    ['ss-dahab', 'Dahab', 'دهب', 28.4958, 34.5136, 'resort'],
    ['ss-nuweiba', 'Nuweiba', 'نويبع', 29.0468, 34.6634, 'resort'],
    ['ss-taba', 'Taba', 'طابا', 29.4919, 34.8969, 'resort'],
    ['ss-saint-catherine', 'Saint Catherine', 'سانت كاترين', 28.5619, 33.9494, 'city'],
    ['ss-abu-rudeis', 'Abu Rudeis', 'أبو رديس', 28.895, 33.1869, 'city'],
    ['ss-abu-zenima', 'Abu Zenima', 'أبو زنيمة', 29.0492, 33.1008, 'city'],
    ['ss-ras-sedr', 'Ras Sedr', 'رأس سدر', 29.5919, 32.7128, 'resort'],
  ]),

  // 25. North Sinai
  buildGov('north-sinai', 'SIN', 'North Sinai', 'شمال سيناء', 'sinai', 'ns-arish', [
    ['ns-arish', 'Arish', 'العريش', 31.1321, 33.8033, 'capital'],
    ['ns-bir-el-abd', 'Bir El Abd', 'بئر العبد', 31.0189, 33.0128, 'city'],
    ['ns-sheikh-zuweid', 'Sheikh Zuweid', 'الشيخ زويد', 31.2119, 34.1106, 'city'],
    ['ns-rafah', 'Rafah', 'رفح', 31.2814, 34.2414, 'city'],
    ['ns-nakhl', 'Nakhl', 'نخل', 29.9103, 33.7486, 'city'],
    ['ns-hasana', 'El Hasana', 'الحسنة', 30.4606, 33.7767, 'city'],
  ]),

  // 26. Matrouh
  buildGov('matrouh', 'MT', 'Matrouh', 'مطروح', 'frontier', 'mt-marsa', [
    ['mt-marsa', 'Marsa Matrouh', 'مرسى مطروح', 31.3543, 27.2373, 'capital'],
    ['mt-el-alamein', 'El Alamein', 'العلمين', 30.8301, 28.955, 'city'],
    ['mt-new-alamein', 'New Alamein City', 'العلمين الجديدة', 30.8225, 28.9522, 'new-city'],
    ['mt-siwa', 'Siwa Oasis', 'واحة سيوة', 29.2032, 25.5195, 'city'],
    ['mt-hammam', 'El Hammam', 'الحمام', 30.8406, 29.3939, 'city'],
    ['mt-dabaa', 'El Dabaa', 'الضبعة', 31.0308, 28.4408, 'city'],
    ['mt-sidi-barrany', 'Sidi Barrani', 'سيدي براني', 31.6108, 25.9258, 'city'],
    ['mt-sallum', 'Sallum', 'السلوم', 31.5528, 25.1583, 'city'],
    ['mt-negila', 'El Negaila', 'النجيلة', 31.4044, 26.5839, 'city'],
    ['mt-marina', 'Marina El Alamein', 'مارينا العلمين', 30.8389, 29.0119, 'resort'],
  ]),

  // 27. New Valley
  buildGov('new-valley', 'WAD', 'New Valley', 'الوادي الجديد', 'frontier', 'nv-kharga', [
    ['nv-kharga', 'El Kharga', 'الخارجة', 25.439, 30.5503, 'capital'],
    ['nv-dakhla', 'El Dakhla (Mut)', 'الداخلة (موط)', 25.4958, 28.9839, 'city'],
    ['nv-farafra', 'El Farafra', 'الفرافرة', 27.0583, 27.9708, 'city'],
    ['nv-baris', 'Baris', 'باريس', 24.6589, 30.5944, 'city'],
    ['nv-balat', 'Balat', 'بلاط', 25.5667, 29.2667, 'city'],
  ]),
];

export const TOTAL_EGYPT_GOVERNORATES = EGYPT_GOVERNORATES.length;
export const TOTAL_EGYPT_CITIES = EGYPT_GOVERNORATES.reduce((sum, g) => sum + g.cities.length, 0);

export const EGYPT_GOVERNORATE_BY_ID = new Map<string, EgyptGovernorate>(
  EGYPT_GOVERNORATES.map((g) => [g.id, g]),
);

