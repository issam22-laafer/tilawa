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

/** mp3quran.net full-surah file. */
export interface SurahReciter extends Base {
  engine: "surah";
  server: string;
  surahs: number[];
  /** Its id in mp3quran's ayah timings, for recordings checked to follow the text (WARSH below); the others can't follow. */
  read?: number;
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
  ayah("maher", { kind: "everyayah", folder: "MaherAlMuaiqly128kbps" }, "ماهر المعيقلي", "Maher Al-Muaiqly", "murattal", true),
  seg(97, "ياسر الدوسري", "Yasser Ad-Dossary", "murattal", true),
  ayah("ghamdi", { kind: "everyayah", folder: "Ghamadi_40kbps" }, "سعد الغامدي", "Saad Al-Ghamdi", "murattal", true),
  seg(1, "عبد الباسط عبد الصمد", "Abdul Basit Abdul Samad", "mujawwad"),
  seg(12, "محمود خليل الحصري", "Mahmoud Khalil Al-Husary", "muallim"),
  ayah("husary-mujawwad", { kind: "everyayah", folder: "Husary_128kbps_Mujawwad" }, "محمود خليل الحصري", "Mahmoud Khalil Al-Husary", "mujawwad"),
  seg(4, "أبو بكر الشاطري", "Abu Bakr Ash-Shatri"),
  seg(5, "هاني الرفاعي", "Hani Ar-Rifai"),
  seg(161, "خليفة الطنيجي", "Khalifa Al-Tunaiji"),
  ayah("ajamy", { kind: "islamic", edition: "ar.ahmedajamy" }, "أحمد بن علي العجمي", "Ahmed Al-Ajamy"),
  ayah("hudhaify", { kind: "islamic", edition: "ar.hudhaify" }, "علي الحذيفي", "Ali Al-Hudhaify"),
  ayah("ayyoub", { kind: "islamic", edition: "ar.muhammadayyoub" }, "محمد أيوب", "Muhammad Ayyub"),
  ayah("jibreel", { kind: "islamic", edition: "ar.muhammadjibreel" }, "محمد جبريل", "Muhammad Jibreel"),
];

/**
 * Recordings in the riwayah of Warsh, for reading its text: complete, with ayah timings that count the ayahs as that text
 * does (all 114 surahs of each compared with public/data/warsh-10b.json). Same ids as in the Listen library.
 */
const warsh = (reciter: number, read: number, folder: string, name_ar: string, name_en: string, featured = false): SurahReciter => ({
  id: `mp3q-${reciter}-${read}`,
  engine: "surah",
  server: `https://cdn.mp3quran.net/audio/${folder}/`,
  surahs: Array.from({ length: 114 }, (_, i) => i + 1),
  read,
  name_ar,
  name_en,
  style: "murattal",
  featured,
  rewaya_ar: "ورش عن نافع",
  rewaya_en: "Warsh",
});
export const WARSH: SurahReciter[] = [
  warsh(118, 120, "mahmoud-husary/r3", "محمود خليل الحصري", "Mahmoud Khalil Al-Husary", true),
  warsh(51, 52, "abdulbasit-abdulsamad/r2", "عبد الباسط عبد الصمد", "Abdul Basit Abdul Samad", true),
  warsh(80, 80, "omar-kazabri/r1", "عمر القزابري", "Omar Al-Qazabri", true),
  warsh(16, 16, "laayoun-kouchi/r1", "العيون الكوشي", "Laayoun El Kouchi", true),
  warsh(14, 14, "yassen-jazairi/r1", "ياسين الجزائري", "Yassin Al-Jazairi", true),
  warsh(178, 178, "ibrahim-dosari/r1", "إبراهيم الدوسري", "Ibrahim Ad-Dosari", true),
  warsh(21199, 10920, "abdelmoujib-benkirane/r1", "عبد المجيب بنكيران", "Abdelmoujib Benkirane"),
  warsh(21204, 10926, "mustapha-gharbi/r1", "مصطفى غربي", "Mustapha Gharbi"),
  warsh(27, 27, "rachid-belalia/r1", "رشيد بلعالية", "Rachid Belalia"),
  warsh(134, 134, "muhammad-saayed/r1", "محمد سايد", "Mohammad Saayed"),
  warsh(265, 301, "ahmad-deeban/r7", "أحمد ديبان", "Ahmad Deeban"),
];

/** Surahs whose timings belong to another file than the one played: it is heard, but not followed. */
export const MISTIMED: Record<string, number[]> = {
  "qdc-2": [2],
  "qdc-3": [3, 4, 5, 28, 29],
  "qdc-5": [10, 16],
  "qdc-7": [82],
  "qdc-97": [50, 92],
  "qdc-161": [10, 13, 14],
  "mp3q-118-120": [40],
  "mp3q-27-27": [94, 95, 96],
};

/** Surahs whose timings run slow against the file (they go on past its end), and by how much to shorten them. */
export const SLOW_TIMINGS: Record<string, Record<number, number>> = { "qdc-4": { 10: 0.9975, 17: 0.9973, 59: 0.9973 }, "qdc-161": { 72: 0.9926 } };

/** Files cut short or with more than their ayah in the recording itself, and where the same reciter has that ayah whole (everyayah.com). */
const WHOLE: Record<string, Record<string, string>> = {
  "ayah-ajamy": { "50:9": "ahmed_ibn_ali_al_ajamy_128kbps", "50:10": "ahmed_ibn_ali_al_ajamy_128kbps" },
  "ayah-jibreel": { "8:73": "Muhammad_Jibreel_128kbps" },
  "ayah-maher": { "7:199": "Maher_AlMuaiqly_64kbps" },
};
/** Files that go on to the end of the next ayah: that one is not played again after them. */
export const JOINED: Record<string, string[]> = { "ayah-maher": ["2:258", "22:46", "23:107", "25:51", "34:2", "34:24", "35:4", "44:50", "56:80"] };

export const DEFAULT_RECITER = "qdc-7";
export const DEFAULT_WARSH = WARSH[0].id;

export function ayahFileUrl(r: AyahReciter, surah: number, ayahNo: number, globalAyah: number): string {
  const whole = WHOLE[r.id]?.[`${surah}:${ayahNo}`];
  if (r.source.kind === "islamic" && !whole)
    return `https://cdn.islamic.network/quran/audio/128/${r.source.edition}/${globalAyah}.mp3`;
  return `https://everyayah.com/data/${whole ?? (r.source as { folder: string }).folder}/${String(surah).padStart(3, "0")}${String(ayahNo).padStart(3, "0")}.mp3`;
}

export function surahFileUrl(r: SurahReciter, surah: number): string {
  return `${r.server}${String(surah).padStart(3, "0")}.mp3`;
}

export const reciterName = (r: Reciter, lang: string) => (lang === "ar" ? r.name_ar : r.name_en);
