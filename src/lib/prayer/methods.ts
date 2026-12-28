/** Default Aladhan calculation method per ISO country code (spec 6.7). */
const METHOD_BY_COUNTRY: Record<string, number> = {
  MA: 21,
  EH: 21,
  DZ: 19,
  TN: 18,
  SA: 4,
  AE: 16,
  KW: 9,
  QA: 10,
  BH: 8,
  OM: 8,
  JO: 23,
  EG: 5,
  TR: 13,
  MY: 17,
  ID: 20,
  SG: 11,
  FR: 12,
  RU: 14,
  PT: 22,
  IR: 7,
  PK: 1,
  IN: 1,
  BD: 1,
  AF: 1,
  US: 2,
  CA: 2,
  GB: 15,
};

const HANAFI_COUNTRIES = new Set(["PK", "IN", "BD", "AF"]);

export const DEFAULT_METHOD = 3; // Muslim World League

export function methodForCountry(cc?: string | null): number {
  return (cc && METHOD_BY_COUNTRY[cc.toUpperCase()]) || DEFAULT_METHOD;
}

/** Aladhan `school`: 0 = Shafi'i/majority, 1 = Hanafi. */
export function schoolForCountry(cc?: string | null): 0 | 1 {
  return cc && HANAFI_COUNTRIES.has(cc.toUpperCase()) ? 1 : 0;
}

/** Aladhan method ids → display names (static, so labels work offline). */
export const METHOD_NAMES_AR: Record<number, string> = {
  0: "الشيعة الاثنا عشرية، معهد ليفا، قم",
  1: "جامعة العلوم الإسلامية، كراتشي",
  2: "الجمعية الإسلامية لأمريكا الشمالية",
  3: "رابطة العالم الإسلامي",
  4: "جامعة أم القرى، مكة المكرمة",
  5: "الهيئة المصرية العامة للمساحة",
  7: "معهد الجيوفيزياء، جامعة طهران",
  8: "منطقة الخليج",
  9: "الكويت",
  10: "قطر",
  11: "المجلس الإسلامي، سنغافورة",
  12: "اتحاد المنظمات الإسلامية في فرنسا",
  13: "رئاسة الشؤون الدينية، تركيا",
  14: "الإدارة الدينية لمسلمي روسيا",
  15: "لجنة رؤية الهلال العالمية",
  16: "دبي",
  17: "إدارة التنمية الإسلامية الماليزية",
  18: "تونس",
  19: "الجزائر",
  20: "وزارة الشؤون الدينية الإندونيسية",
  21: "وزارة الأوقاف والشؤون الإسلامية المغربية",
  22: "الجالية الإسلامية في لشبونة",
  23: "وزارة الأوقاف والشؤون والمقدسات الإسلامية، الأردن",
};

export const METHOD_NAMES_EN: Record<number, string> = {
  0: "Shia Ithna-Ashari, Leva Institute, Qum",
  1: "University of Islamic Sciences, Karachi",
  2: "Islamic Society of North America (ISNA)",
  3: "Muslim World League",
  4: "Umm Al-Qura University, Makkah",
  5: "Egyptian General Authority of Survey",
  7: "Institute of Geophysics, University of Tehran",
  8: "Gulf Region",
  9: "Kuwait",
  10: "Qatar",
  11: "Majlis Ugama Islam Singapura, Singapore",
  12: "Union des Organisations Islamiques de France",
  13: "Diyanet İşleri Başkanlığı, Turkey",
  14: "Spiritual Administration of Muslims of Russia",
  15: "Moonsighting Committee Worldwide",
  16: "Dubai",
  17: "Jabatan Kemajuan Islam Malaysia (JAKIM)",
  18: "Tunisia",
  19: "Algeria",
  20: "Kementerian Agama Republik Indonesia",
  21: "Morocco, Ministry of Habous and Islamic Affairs",
  22: "Comunidade Islâmica de Lisboa",
  23: "Ministry of Awqaf, Jordan",
};

/** Where the French name differs from the English one. */
const METHOD_NAMES_FR: Record<number, string> = {
  0: "Chiite ithna-ashari, institut Leva, Qom",
  1: "Université des sciences islamiques, Karachi",
  2: "Société islamique d'Amérique du Nord (ISNA)",
  3: "Ligue islamique mondiale",
  4: "Université Umm al-Qura, La Mecque",
  5: "Autorité générale égyptienne de topographie",
  7: "Institut de géophysique, université de Téhéran",
  8: "Région du Golfe",
  9: "Koweït",
  11: "Majlis Ugama Islam Singapura, Singapour",
  13: "Diyanet İşleri Başkanlığı, Turquie",
  14: "Administration spirituelle des musulmans de Russie",
  16: "Dubaï",
  18: "Tunisie",
  19: "Algérie",
  21: "Maroc, ministère des Habous et des Affaires islamiques",
  23: "Ministère des Awqaf, Jordanie",
};

export const methodName = (id: number, lang: string) =>
  (lang === "ar" ? METHOD_NAMES_AR[id] : (lang === "fr" && METHOD_NAMES_FR[id]) || METHOD_NAMES_EN[id]) ?? String(id);
