import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { HttpError } from "@/lib/api/http";

/**
 * Hadith data: fawazahmed0/hadith-api (The Unlicense), static JSON on jsDelivr, pinned to @1.
 * Small, high-value files are bundled in /data/hadith (see scripts/build-hadith-data.ts) and precached;
 * sections and single hadiths of the big books are fetched on demand and kept by the service worker.
 * Every response is parsed with zod: a schema error surfaces as an error state, never a blank page.
 */
export const HADITH_BASE = "https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1";
const LOCAL = "/data/hadith";
const FOREVER = Infinity;

/** Some texts of the source carry a line break of a web page. */
export const plainText = (s: string) => s.replace(/\s*<br\s*\/?>\s*/gi, " ").trim();
const Text = z.string().transform(plainText);

// ---------- schemas ----------

const GradeSchema = z.object({ name: z.string(), grade: z.string() });
const ApiHadithSchema = z.object({
  hadithnumber: z.number(),
  arabicnumber: z.union([z.number(), z.string()]).optional(),
  text: Text,
  grades: z.array(GradeSchema).default([]),
  reference: z.object({ book: z.number(), hadith: z.number() }),
});
const ApiFileSchema = z.object({
  metadata: z.object({ name: z.string(), section: z.record(z.string(), z.string()).optional() }),
  hadiths: z.array(ApiHadithSchema),
});

const BookSchema = z.object({
  key: z.string(),
  ar: z.string(),
  en: z.string(),
  fr: z.string(),
  authorAr: z.string().nullable(),
  authorEn: z.string().nullable(),
  hadithCount: z.number(),
  sectionCount: z.number(),
  hasSections: z.boolean(),
  collectionStatus: z.enum(["sahih"]).nullable(),
  graded: z.boolean(),
  bytes: z.number().nullable(),
});
const SectionSchema = z.object({ n: z.number(), en: z.string(), first: z.number(), last: z.number(), count: z.number(), strays: z.number().optional() });
const FortySchema = z.array(z.object({ n: z.number(), an: z.union([z.number(), z.string()]).optional(), text: Text }));
const GradesFileSchema = z.record(z.string(), z.array(z.tuple([z.string(), z.string()])));
const TranslationFileSchema = z.record(z.string(), Text);
const DailySchema = z.array(z.object({ book: z.string(), number: z.number(), section: z.number(), text: z.string() }));

export type HadithBook = z.infer<typeof BookSchema>;
export type HadithSection = z.infer<typeof SectionSchema>;
export type Grade = { name: string; grade: string };

/** A hadith as the UI uses it: Arabic text, numbers, kitab, grades from the data, optional translation. */
export interface Hadith {
  book: string;
  number: number;
  arabicNumber: number | null;
  section: number;
  text: string;
  /** The tashkeel edition had no text here and the plain edition's text is shown instead. */
  plain?: boolean;
  grades: Grade[];
  translation?: string;
}

export class SchemaError extends Error {}

async function getParsed<T>(urls: string[], schema: z.ZodType<T>, signal?: AbortSignal): Promise<T> {
  let lastError: unknown;
  for (const url of urls) {
    let res: Response;
    try {
      res = await fetch(url, { signal });
    } catch (e) {
      lastError = e;
      continue;
    }
    if (res.status === 404) {
      lastError = new HttpError(404, url);
      continue;
    }
    if (!res.ok) throw new HttpError(res.status, url);
    const parsed = schema.safeParse(await res.json());
    if (!parsed.success) throw new SchemaError(`Unexpected data from ${url}`);
    return parsed.data;
  }
  throw lastError;
}
/** `.min.json` first, `.json` if that fails. */
const api = <T,>(path: string, schema: z.ZodType<T>, signal?: AbortSignal) =>
  getParsed([`${HADITH_BASE}${path}.min.json`, `${HADITH_BASE}${path}.json`], schema, signal);
const local = <T,>(path: string, schema: z.ZodType<T>, signal?: AbortSignal) => getParsed([`${LOCAL}${path}`], schema, signal);

export const isNotFound = (e: unknown) => e instanceof HttpError && e.status === 404;

// ---------- bundled ----------

export function useHadithBooks() {
  return useQuery({ queryKey: ["hadith", "books"], queryFn: ({ signal }) => local("/books.json", z.array(BookSchema), signal), staleTime: FOREVER, gcTime: FOREVER });
}
export function useHadithBook(key: string | undefined) {
  const q = useHadithBooks();
  return { ...q, book: q.data?.find((b) => b.key === key) ?? null };
}
export function useHadithSections(book: string | undefined, enabled = true) {
  return useQuery({
    queryKey: ["hadith", "sections", book],
    queryFn: ({ signal }) => local(`/${book}/sections.json`, z.array(SectionSchema), signal),
    enabled: !!book && enabled,
    staleTime: FOREVER,
    gcTime: FOREVER,
  });
}
export function useDailyPool() {
  return useQuery({ queryKey: ["hadith", "daily"], queryFn: ({ signal }) => local("/daily-pool.json", DailySchema, signal), staleTime: FOREVER, gcTime: FOREVER });
}

/** Translation edition for the UI language: French when the book has one, English otherwise. */
export const translationEdition = (lang: string, frAvailable: boolean) => (lang === "fr" && frAvailable ? "fra" : "eng");
/** Books with no French edition upstream (checked against /editions). */
export const NO_FRENCH = new Set(["tirmidhi"]);

/** A 40-hadith book, bundled and precached; its translation loads on demand. */
export function useFortyBook(book: string | undefined, translation: "eng" | "fra" | null) {
  return useQuery({
    queryKey: ["hadith", "forty", book, translation],
    enabled: !!book,
    staleTime: FOREVER,
    gcTime: FOREVER,
    queryFn: async ({ signal }): Promise<Hadith[]> => {
      const [items, tr] = await Promise.all([
        local(`/40/${book}.json`, FortySchema, signal),
        translation ? local(`/40/${book}.${translation}.json`, TranslationFileSchema, signal).catch(() => null) : Promise.resolve(null),
      ]);
      return items.map((h) => ({
        book: book!,
        number: h.n,
        arabicNumber: h.an == null ? null : Number(h.an),
        section: 1,
        text: h.text,
        grades: [],
        translation: tr?.[h.n],
      }));
    },
  });
}

// ---------- on demand (big books) ----------

type ApiHadith = z.infer<typeof ApiHadithSchema>;

async function gradesFor(book: HadithBook, section: number, signal?: AbortSignal): Promise<Record<string, [string, string][]>> {
  if (!book.graded) return {};
  return local(`/${book.key}/grades/${section}.json`, GradesFileSchema, signal).catch(() => ({}));
}

function toHadith(book: string, h: ApiHadith, grades: Record<string, [string, string][]>, plain: Map<number, string> | null, tr: Map<number, string> | null): Hadith {
  const fallback = !h.text.trim() ? plain?.get(h.hadithnumber)?.trim() : undefined;
  return {
    book,
    number: h.hadithnumber,
    arabicNumber: h.arabicnumber == null || h.arabicnumber === "" ? null : Number(h.arabicnumber),
    section: h.reference.book,
    text: fallback || h.text,
    plain: !!fallback,
    grades: (grades[h.hadithnumber] ?? []).map(([name, grade]) => ({ name, grade })),
    translation: tr?.get(h.hadithnumber),
  };
}

/** One kitab: Arabic text + grades (bundled) + optional translation, cached together. */
export function useHadithSection(book: HadithBook | null, n: number | null, translation: "eng" | "fra" | null) {
  return useQuery({
    queryKey: ["hadith", "section", book?.key, n, translation],
    enabled: !!book && n != null,
    staleTime: FOREVER,
    gcTime: FOREVER,
    queryFn: async ({ signal }): Promise<Hadith[]> => {
      const key = book!.key;
      const [ar, grades, tr] = await Promise.all([
        api(`/editions/ara-${key}/sections/${n}`, ApiFileSchema, signal),
        gradesFor(book!, n!, signal),
        translation ? api(`/editions/${translation}-${key}/sections/${n}`, ApiFileSchema, signal).catch(() => null) : Promise.resolve(null),
      ]);
      // Upstream has a few empty texts in the tashkeel edition: try the plain edition for those.
      let plain: Map<number, string> | null = null;
      if (ar.hadiths.some((h) => !h.text.trim())) {
        const p = await api(`/editions/ara-${key}1/sections/${n}`, ApiFileSchema, signal).catch(() => null);
        plain = p ? new Map(p.hadiths.map((h) => [h.hadithnumber, h.text])) : null;
      }
      const trMap = tr ? new Map(tr.hadiths.map((h) => [h.hadithnumber, h.text])) : null;
      return ar.hadiths.map((h) => toHadith(key, h, grades, plain, trMap));
    },
  });
}

/** One hadith by number (deep link). */
export function useHadithItem(book: HadithBook | null, number: number | null, translation: "eng" | "fra" | null) {
  return useQuery({
    queryKey: ["hadith", "item", book?.key, number, translation],
    enabled: !!book && number != null && book.hasSections,
    staleTime: FOREVER,
    gcTime: FOREVER,
    retry: (failures, e) => !isNotFound(e) && navigator.onLine && failures < 2,
    queryFn: async ({ signal }): Promise<Hadith> => {
      const key = book!.key;
      const [ar, tr] = await Promise.all([
        api(`/editions/ara-${key}/${number}`, ApiFileSchema, signal),
        translation ? api(`/editions/${translation}-${key}/${number}`, ApiFileSchema, signal).catch(() => null) : Promise.resolve(null),
      ]);
      const h = ar.hadiths[0];
      if (!h) throw new HttpError(404, `${key}/${number}`);
      const grades = await gradesFor(book!, h.reference.book, signal);
      let plain: Map<number, string> | null = null;
      if (!h.text.trim()) {
        const p = await api(`/editions/ara-${key}1/${number}`, ApiFileSchema, signal).catch(() => null);
        plain = p ? new Map(p.hadiths.map((x) => [x.hadithnumber, x.text])) : null;
      }
      const t = tr?.hadiths[0];
      return toHadith(key, h, grades, plain, t ? new Map([[t.hadithnumber, t.text]]) : null);
    },
  });
}
