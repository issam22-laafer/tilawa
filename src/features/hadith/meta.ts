import type { TFunction } from "i18next";
import sectionsAr from "@/data/hadith/sections-ar.json";
import type { Grade, HadithBook, HadithSection } from "./api";

/**
 * Display helpers. Content rules: every hadith shows its book and number; grades come only from the
 * data (with the grader's name); Bukhari and Muslim show "Sahih" as the collection's status.
 */

const AR_TITLES = sectionsAr as Record<string, Record<string, string>>;

export const bookName = (b: HadithBook, lang: string) => (lang === "ar" ? b.ar : lang === "fr" ? b.fr : b.en);
export const bookAuthor = (b: HadithBook, lang: string) => (lang === "ar" ? b.authorAr : b.authorEn);

/**
 * Kitab title: Arabic UI uses the reviewed local list (src/data/hadith/sections-ar.json) and falls back
 * to "الكتاب n" — titles are never machine-translated. en/fr show the API's English names.
 */
export function sectionTitle(book: string, s: Pick<HadithSection, "n" | "en">, lang: string, n: (x: number) => string, t: TFunction) {
  if (lang === "ar") return AR_TITLES[book]?.[s.n]?.trim() || t("hadith.sectionN", { n: n(s.n) });
  return s.en || t("hadith.sectionN", { n: n(s.n) });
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
/** Tone of a grade badge from its leading term (sahih / hasan → accent, da'if-type → muted). */
export function gradeTone(grade: string): "good" | "weak" | "neutral" {
  const g = grade.toLowerCase();
  if (/^(sahih|hasan)/.test(g)) return "good";
  if (/(daif|da'if|mawdu|munkar|shadh)/.test(g)) return "weak";
  return "neutral";
}

// Tolerant of harakat between letters, so "قال رسول الله" matches "قَالَ رَسُولُ اللَّهِ".
const HARAKA = "[\\u064B-\\u0652\\u0670\\u0640]*";
const fuzzy = (s: string) =>
  [...s]
    .map((c) => (c === " " ? "\\s+" : c === "ا" ? `[اأإآٱ]${HARAKA}` : c === "ه" ? `[هة]${HARAKA}` : `${c}${HARAKA}`))
    .join("");
const MARKERS = new RegExp(["قال رسول الله", "عن النبي", "ان رسول الله", "ان النبي", "عن رسول الله", "سمعت رسول الله", "قال النبي"].map(fuzzy).join("|"));

/**
 * Split at the first marker of the Prophet's words so the chain can be shown muted. Nothing is removed:
 * isnad + matn === text. No marker (or one at the very start) → the whole text is the matn.
 */
export function splitIsnad(text: string): { isnad: string; matn: string } {
  const m = MARKERS.exec(text);
  if (!m || m.index < 12) return { isnad: "", matn: text };
  return { isnad: text.slice(0, m.index), matn: text.slice(m.index) };
}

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
