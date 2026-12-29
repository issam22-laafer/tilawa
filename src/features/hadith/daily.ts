import { useToday } from "@/lib/useToday";
import { plainText, useDailyPool, useHadithBooks, type Hadith } from "./api";

export type PoolHadith = Pick<Hadith, "book" | "number" | "section" | "text">;

/** Same hadith for everyone on a given calendar day; works offline (bundled pool). */
function dayIndex(len: number, d = new Date()) {
  const days = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000);
  return ((days % len) + len) % len;
}

/** Of the forty hadiths and the qudsi ones, only those their text says are in al-Bukhari or Muslim; the others in the pool are from those two. */
const inTheTwoSahihs = (h: PoolHadith) => !["nawawi", "qudsi"].includes(h.book) || /رواه[\s([]*(البخاري|مسلم)/.test(h.text.replace(/[\u064b-\u0652\u0670\u0640]/g, "").replace(/ٱ/g, "ا"));
/** The hadith of that day, among those that are sahih: a hadith comes back only when all have been shown. */
export function pickOfDay(pool: PoolHadith[], d = new Date()): PoolHadith | null {
  const sahih = pool.filter(inTheTwoSahihs);
  return sahih[dayIndex(sahih.length || 1, d)] ?? null;
}

export function useHadithOfTheDay() {
  useToday();
  const pool = useDailyPool();
  const books = useHadithBooks();
  const pick = pool.data ? pickOfDay(pool.data) : null;
  const book = pick ? (books.data?.find((b) => b.key === pick.book) ?? null) : null;
  const h: Hadith | null = pick ? { book: pick.book, number: pick.number, arabicNumber: null, section: pick.section, text: plainText(pick.text), grades: [] } : null;
  const retry = () => {
    void pool.refetch();
    void books.refetch();
  };
  return { h, book, isPending: pool.isPending || books.isPending, isError: pool.isError || books.isError, retry };
}
