import { useDailyPool, useHadithBooks, type Hadith } from "./api";

/** Same hadith for everyone on a given calendar day; works offline (bundled pool). */
function dayIndex(len: number, d = new Date()) {
  const days = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000);
  return ((days % len) + len) % len;
}

export function useHadithOfTheDay() {
  const pool = useDailyPool();
  const books = useHadithBooks();
  const pick = pool.data?.length ? pool.data[dayIndex(pool.data.length)] : null;
  const book = pick ? (books.data?.find((b) => b.key === pick.book) ?? null) : null;
  const h: Hadith | null = pick ? { book: pick.book, number: pick.number, arabicNumber: null, section: pick.section, text: pick.text, grades: [] } : null;
  const retry = () => {
    void pool.refetch();
    void books.refetch();
  };
  return { h, book, isPending: pool.isPending || books.isPending, isError: pool.isError || books.isError, retry };
}
