import type { TFunction } from "i18next";
import sectionsAr from "@/data/hadith/sections-ar.json";
import sectionsFr from "@/data/hadith/sections-fr.json";
import type { Grade, HadithBook, HadithSection } from "./api";

/**
 * Display helpers. Content rules: every hadith shows its book and number; grades come only from the
 * data (with the grader's name); Bukhari and Muslim show "Sahih" as the collection's status.
 */

const AR_TITLES = sectionsAr as Record<string, Record<string, string>>;
const FR_TITLES = sectionsFr as Record<string, Record<string, string>>;

export const bookName = (b: HadithBook, lang: string) => (lang === "ar" ? b.ar : lang === "fr" ? b.fr : b.en);
export const bookAuthor = (b: HadithBook, lang: string) => (lang === "ar" ? b.authorAr : b.authorEn);

/**
 * Kitab title: in Arabic as the books' own tables of contents have it (src/data/hadith/sections-ar.json; from Arabic
 * Wikisource, and Wikipedia for the end of the Muwatta), in French translated (sections-fr.json), in English the API's.
 */
export function sectionTitle(book: string, s: Pick<HadithSection, "n" | "en">, lang: string, n: (x: number) => string, t: TFunction) {
  if (lang === "ar") return AR_TITLES[book]?.[s.n]?.trim() || t("hadith.sectionN", { n: n(s.n) });
  return (lang === "fr" && FR_TITLES[book]?.[s.n]) || s.en || t("hadith.sectionN", { n: n(s.n) });
}

/** Common grade terms in Arabic (exact matches only); anything else is shown as the data has it. */
const GRADE_AR: Record<string, string> = {
  Sahih: "صحيح",
  Hasan: "حسن",
  "Hasan Sahih": "حسن صحيح",
  Daif: "ضعيف",
  "Da'if": "ضعيف",
  "Very Daif": "ضعيف جدًا",
  Mawdu: "موضوع",
  Munkar: "منكر",
  Shadh: "شاذ",
  "Sahih Lighairihi": "صحيح لغيره",
  "Hasan Lighairihi": "حسن لغيره",
  "Isnaad Sahih": "إسناده صحيح",
  "Sahih Isnaad": "صحيح الإسناد",
  "Isnaad Hasan": "إسناده حسن",
  "Hasan Isnaad": "حسن الإسناد",
  "Daif Isnaad": "إسناده ضعيف",
  "Sahih - Agreed Upon": "صحيح، متفق عليه",
  "Sahih - Bukhari And Muslim": "صحيح، رواه البخاري ومسلم",
  "Sahih Muslim": "صحيح، رواه مسلم",
  "Sahih Bukhari": "صحيح، رواه البخاري",
  "Mauquf Sahih": "موقوف صحيح",
  "Maqtu Sahih": "مقطوع صحيح",
  "Mauquf Daif": "موقوف ضعيف",
};
const GRADER_AR: Record<string, string> = {
  "Al-Albani": "الألباني",
  "Ahmad Muhammad Shakir": "أحمد محمد شاكر",
  "Zubair Ali Zai": "زبير علي زئي",
  "Shuaib Al Arnaut": "شعيب الأرناؤوط",
  "Muhammad Muhyi Al-Din Abdul Hamid": "محمد محيي الدين عبد الحميد",
  "Muhammad Fouad Abd al-Baqi": "محمد فؤاد عبد الباقي",
  "Bashar Awad Maarouf": "بشار عواد معروف",
  "Abu Ghuddah": "أبو غدة",
  "Salim al-Hilali": "سليم الهلالي",
};
export const gradeLabel = (g: Grade, lang: string) => ({
  grade: lang === "ar" ? (GRADE_AR[g.grade] ?? g.grade) : g.grade,
  name: lang === "ar" ? (GRADER_AR[g.name] ?? g.name) : g.name,
});
export { gradeTone, splitIsnad, splitQuotes, type GradeTone } from "./parse";

/** "صحيح البخاري · رقم ١" */
export const sourceLine = (b: HadithBook, number: number, lang: string, n: (x: number) => string, t: TFunction) =>
  `${bookName(b, lang)} · ${t("hadith.numberN", { n: n(number) })}`;

/** Copy format: text, [book · number], then the grade line when present. */
export function copyText(text: string, b: HadithBook, number: number, grades: Grade[], lang: string, n: (x: number) => string, t: TFunction) {
  const lines = [text.trim(), `[${sourceLine(b, number, lang, n, t)}]`];
  if (b.collectionStatus === "sahih") lines.push(t("hadith.sahihCollection"));
  else if (grades.length) lines.push(grades.map((g) => { const l = gradeLabel(g, lang); return `${l.grade} (${l.name})`; }).join(" · "));
  return lines.join("\n");
}

/** Route numbers may be fractional upstream (e.g. 21.2); accept "21.2" and Arabic-Indic digits. */
export function parseHadithNumber(raw: string | undefined): number | null {
  if (!raw) return null;
  const s = raw.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
  if (!/^\d+(\.\d+)?$/.test(s)) return null;
  const v = Number(s);
  return v > 0 ? v : null;
}
