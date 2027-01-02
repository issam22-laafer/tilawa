import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { EXTRAS, SECTIONS } from "@/components/layout/nav";
import { useAyahNumbers, useFoundAyahs } from "@/features/quran/reading";
import { useChapters, useJuzs } from "@/lib/api/quran";
import { normalizeArabic } from "@/lib/arabic-normalize";
import { useNumber } from "@/lib/format";
import { WARSH_FONT } from "@/lib/warsh";
import { CORE } from "@/features/adhkar/data";

export interface SearchItem {
  id: string;
  group: "ayah" | "surahs" | "juzs" | "text" | "adhkar" | "duas" | "sunan" | "pages";
  title: string;
  /** The font its title is written for, when it has one of its own. */
  family?: string;
  meta?: string;
  to: string;
}

/** A surah's name as one may type it: with or without its article ("Ash-Shams", "shams"), in one word or two. */
const nameKeys = (x: string) => {
  const words = normalizeArabic(x).replace(/'/g, "");
  const bare = words.replace(/^(?:a[a-z]{1,2} |al(?=[a-z]{3})|ال ?)/, "");
  return [words, bare].map((w) => w.replace(/ /g, "")).filter((w, i, all) => w && all.indexOf(w) === i);
};
const isNamed = (c: { name_arabic: string; name_simple: string }, typed: string) => {
  const want = nameKeys(typed);
  return [c.name_arabic, c.name_simple].some((name) => nameKeys(name).some((k) => want.includes(k)));
};

const toLatinDigits = (s: string) => s.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));

/** The first words of an ayah, for a line of results. */
const opening = (text: string) => {
  const words = text.split(/\s+/);
  return words.length > 16 ? `${words.slice(0, 16).join(" ")}…` : text;
};

/** Ayah text search only for real Arabic words (not numbers or references). */
export const textQueryOf = (q: string) => (/[ء-ي]{3,}/.test(normalizeArabic(q)) ? q.trim() : "");

/**
 * Results shared by the Ctrl K palette and the /search page: an ayah reference, surahs, a juz,
 * the first ayah-text matches (when `textQ` is given) and app pages.
 */
export function useSearchItems(q: string, textQ: string) {
  const { t } = useTranslation();
  const { n, sep, lang } = useNumber();
  const { data: chapters } = useChapters();
  const { data: juzs } = useJuzs();
  const textSearch = useFoundAyahs(textQ);
  const numbers = useAyahNumbers();

  // The du'as and the sunnahs load with the first search that could find one.
  const words = normalizeArabic(q).replace(/[^\p{L}]/gu, "").length >= 2;
  const [sunan, setSunan] = useState<Pick<typeof import("@/features/sunan/data"), "searchSunan">>();
  const [duas, setDuas] = useState<Pick<typeof import("@/features/duas/data"), "searchDuas">>();
  useEffect(() => {
    if (words && !duas) import("@/features/duas/data").then(setDuas, () => {});
  }, [words, duas]);
  useEffect(() => {
    if (words && !sunan) import("@/features/sunan/data").then(setSunan, () => {}); // offline before it was ever saved: the other results
  }, [words, sunan]);

  const items = useMemo<SearchItem[]>(() => {
    const raw = toLatinDigits(q.trim());
    const out: SearchItem[] = [];
    if (!chapters) return out;

    // "2:255" on its own, or inside a sentence (text shared from another app: "آية الكرسي 2:255").
    const ref = raw.match(/^(\d{1,3})\s*[:：/.\s]\s*(\d{1,3})$/) ?? raw.match(/(?:^|\s|\()(\d{1,3})\s*[:：]\s*(\d{1,3})(?=$|[\s).,،])/);
    if (ref) {
      const s = Number(ref[1]);
      const a = Number(ref[2]);
      const ch = chapters[s - 1];
      if (ch && a >= 1 && a <= numbers.count(ch.id, ch.verses_count))
        out.push({
          id: `ayah-${s}-${a}`,
          group: "ayah",
          title: t("palette.goAyah", { surah: lang === "ar" ? ch.name_arabic : ch.name_simple, ayah: n(a) }),
          to: `/surah/${s}/${numbers.hafs(s, a)}`,
        });
    }

    // "البقرة 255", "baqarah 255", "Al-Baqarah 255": a surah name then an ayah number.
    const named = !ref && raw.match(/^(.*?[^\d\s:：،,/.-])[\s:：،,/.-]*(?:(?:ال)?(?:آية|اية|ayah?|verset?|verse)\s*)?(\d{1,3})$/i);
    if (named) {
      const want = nameKeys(named[1]).at(-1) ?? "";
      const ch = chapters.find((c) => isNamed(c, named[1])) ?? (want.length >= 3 ? chapters.find((c) => nameKeys(c.name_simple).some((k) => k.startsWith(want))) : undefined);
      const a = Number(named[2]);
      if (ch && a >= 1 && a <= numbers.count(ch.id, ch.verses_count))
        out.push({ id: `ayah-${ch.id}-${a}`, group: "ayah", title: t("palette.goAyah", { surah: lang === "ar" ? ch.name_arabic : ch.name_simple, ayah: n(a) }), to: `/surah/${ch.id}/${numbers.hafs(ch.id, a)}` });
    }

    const nq = normalizeArabic(raw);
    const surahs = chapters.filter((c) => {
      if (!nq) return true;
      if (/^\d+$/.test(nq)) return String(c.id) === nq;
      return normalizeArabic(c.name_arabic).includes(nq) || normalizeArabic(c.name_simple).includes(nq) || isNamed(c, raw);
    });
    for (const c of surahs.slice(0, nq ? 20 : 8))
      out.push({
        id: `s-${c.id}`,
        group: "surahs",
        title: c.name_arabic,
        meta: `${n(c.id)}${sep}${c.name_simple}`,
        to: `/surah/${c.id}`,
      });

    const juzMatch = nq.match(/^(?:جزء|الجزء|juz|j)?\s*(\d{1,2})$/);
    if (juzs && juzMatch) {
      const j = juzs.find((x) => x.juz_number === Number(juzMatch[1]));
      if (j) out.push({ id: `j-${j.juz_number}`, group: "juzs", title: t("index.juzName", { n: n(j.juz_number) }), to: `/juz/${j.juz_number}` });
    }

    // "صفحة 50", "page 50", or the number alone: that page of the mushaf.
    const page = raw.match(/^(?:(?:ال)?صفح[ةه]|ص|page|p\.?)?\s*(\d{1,3})$/i);
    if (page && Number(page[1]) >= 1 && Number(page[1]) <= 604) out.push({ id: `m-${page[1]}`, group: "pages", title: t("palette.goPage", { n: n(Number(page[1])) }), to: `/mushaf/${Number(page[1])}` });

    if (textQ && textSearch.data) {
      for (const m of textSearch.data.matches.slice(0, 5)) {
        const ch = chapters[m.surah - 1];
        out.push({
          id: `t-${m.surah}-${m.place}`,
          group: "text",
          title: opening(m.warsh ?? m.plain),
          family: m.warsh && WARSH_FONT,
          meta: `${ch?.name_arabic ?? m.surah}: ${n(m.ayah)}`,
          to: `/surah/${m.surah}/${m.place}`,
        });
      }
      if (textSearch.data.count > 5)
        out.push({
          id: "t-all",
          group: "text",
          title: t("palette.allResults", { n: n(textSearch.data.count) }),
          to: `/search?q=${encodeURIComponent(textQ)}`,
        });
    }

    if (nq)
      for (const c of CORE) {
        const label = t(c.key);
        if (normalizeArabic(label).toLowerCase().includes(nq.toLowerCase())) out.push({ id: `d-${c.slug}`, group: "adhkar", title: label, to: `/adhkar/${c.slug}` });
      }

    if (words && duas)
      for (const { subject, item, rank } of duas.searchDuas(q, lang).slice(0, 5)) if (rank < 4) out.push({ id: `u-${subject.slug}-${item.id}`, group: "duas", title: item.title[lang], meta: subject.title[lang], to: `/duas/${subject.slug}#${item.id}` });

    if (words && sunan)
      for (const { category, item, rank } of sunan.searchSunan(q, lang).slice(0, 5)) if (rank < 3) out.push({ id: `n-${category.slug}-${item.id}`, group: "sunan", title: item.title[lang], meta: category.title[lang], to: `/sunan/${category.slug}#${item.id}` });

    for (const p of [...SECTIONS, ...EXTRAS]) {
      const label = t(p.label);
      if (!nq || normalizeArabic(label).includes(nq)) out.push({ id: `p-${p.to}`, group: "pages", title: label, to: p.to });
    }
    return out;
  }, [q, chapters, juzs, t, n, textQ, textSearch.data, numbers, lang, words, sunan, duas]);

  return items;
}
