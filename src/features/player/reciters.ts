export type Style = "murattal" | "mujawwad" | "muallim";

interface Base {
  id: string;
  name_ar: string;
  name_en: string;
  style: Style;
  rewaya_ar: string;
  rewaya_en: string;
  featured?: boolean;
}

/** quran.com full-surah file + per-ayah timestamps and per-word segments. */
export interface SegmentsReciter extends Base {
  engine: "segments";
  qdcId: number;
}

/** One file per ayah. */
export interface AyahReciter extends Base {
  engine: "ayah";
  source: { kind: "islamic"; edition: string } | { kind: "everyayah"; folder: string };
}

/** mp3quran.net full-surah file, no timestamps. */
export interface SurahReciter extends Base {
  engine: "surah";
  server: string;
  surahs: number[];
}

export type Reciter = SegmentsReciter | AyahReciter | SurahReciter;

const HAFS = { rewaya_ar: "حفص عن عاصم", rewaya_en: "Hafs" };

const seg = (qdcId: number, name_ar: string, name_en: string, style: Style = "murattal", featured = false): SegmentsReciter => ({
  id: `qdc-${qdcId}`,
  engine: "segments",
  qdcId,
  name_ar,
  name_en,
  style,
  featured,
  ...HAFS,
});

const ayah = (
  id: string,
  source: AyahReciter["source"],
  name_ar: string,
  name_en: string,
  style: Style = "murattal",
  featured = false,
): AyahReciter => ({ id: `ayah-${id}`, engine: "ayah", source, name_ar, name_en, style, featured, ...HAFS });

/** Curated, de-duplicated list. Featured order follows the spec. */
export const CURATED: Reciter[] = [
  seg(7, "مشاري راشد العفاسي", "Mishary Rashid Alafasy", "murattal", true),
  seg(9, "محمد صديق المنشاوي", "Muhammad Siddiq Al-Minshawi", "murattal", true),
  seg(6, "محمود خليل الحصري", "Mahmoud Khalil Al-Husary", "murattal", true),
  seg(2, "عبد الباسط عبد الصمد", "Abdul Basit Abdul Samad", "murattal", true),
  seg(3, "عبد الرحمن السديس", "Abdur-Rahman As-Sudais", "murattal", true),
  seg(10, "سعود الشريم", "Saud Ash-Shuraim", "murattal", true),
  ayah("maher", { kind: "islamic", edition: "ar.mahermuaiqly" }, "ماهر المعيقلي", "Maher Al-Muaiqly", "murattal", true),
  seg(97, "ياسر الدوسري", "Yasser Ad-Dossary", "murattal", true),
  ayah("ghamdi", { kind: "everyayah", folder: "Ghamadi_40kbps" }, "سعد الغامدي", "Saad Al-Ghamdi", "murattal", true),
  seg(1, "عبد الباسط عبد الصمد", "Abdul Basit Abdul Samad", "mujawwad"),
  seg(12, "محمود خليل الحصري", "Mahmoud Khalil Al-Husary", "muallim"),
  ayah("husary-mujawwad", { kind: "islamic", edition: "ar.husarymujawwad" }, "محمود خليل الحصري", "Mahmoud Khalil Al-Husary", "mujawwad"),
  seg(4, "أبو بكر الشاطري", "Abu Bakr Ash-Shatri"),
  seg(5, "هاني الرفاعي", "Hani Ar-Rifai"),
  seg(161, "خليفة الطنيجي", "Khalifa Al-Tunaiji"),
  ayah("ajamy", { kind: "islamic", edition: "ar.ahmedajamy" }, "أحمد بن علي العجمي", "Ahmed Al-Ajamy"),
  ayah("hudhaify", { kind: "islamic", edition: "ar.hudhaify" }, "علي الحذيفي", "Ali Al-Hudhaify"),
  ayah("ayyoub", { kind: "islamic", edition: "ar.muhammadayyoub" }, "محمد أيوب", "Muhammad Ayyub"),
  ayah("jibreel", { kind: "islamic", edition: "ar.muhammadjibreel" }, "محمد جبريل", "Muhammad Jibreel"),
];

export const DEFAULT_RECITER = "qdc-7";

export function ayahFileUrl(r: AyahReciter, surah: number, ayahNo: number, globalAyah: number): string {
  if (r.source.kind === "islamic")
    return `https://cdn.islamic.network/quran/audio/128/${r.source.edition}/${globalAyah}.mp3`;
  return `https://everyayah.com/data/${r.source.folder}/${String(surah).padStart(3, "0")}${String(ayahNo).padStart(3, "0")}.mp3`;
}

export function surahFileUrl(r: SurahReciter, surah: number): string {
  return `${r.server}${String(surah).padStart(3, "0")}.mp3`;
}

export const reciterName = (r: Reciter, lang: string) => (lang === "ar" ? r.name_ar : r.name_en);
