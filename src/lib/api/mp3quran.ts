import { useEffect, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { usePlayer } from "@/features/player/store";
import { useDownloads } from "@/lib/offline";
import { getJson } from "./http";
import type { Style, SurahReciter } from "@/features/player/reciters";

const BASE = "https://www.mp3quran.net/api/v3";
const WEEK = 7 * 24 * 60 * 60 * 1000;

interface RawMoshaf {
  id: number;
  name: string;
  rewaya_id: number;
  server: string;
  surah_total: number;
  surah_list: string;
}
interface RawReciter {
  id: number;
  name: string;
  letter: string;
  moshaf: RawMoshaf[];
}

export interface LibraryReciter {
  id: number;
  name_ar: string;
  name_en: string;
  letter: string;
  moshaf: (SurahReciter & { rewayaId: number; moshafName: string })[];
}

/** Some catalogue names use Persian code points (ی ک ە); show them with Arabic letters. */
const toArabic = (s: string) => s.replace(/ی/g, "ي").replace(/ک/g, "ك").replace(/ە/g, "ه").trim();

function styleOf(arName: string): Style {
  if (arName.includes("مجود")) return "mujawwad";
  if (arName.includes("معلم")) return "muallim";
  return "murattal";
}

const LOCALE = { ar: "ar", en: "eng", fr: "fr" } as const;

/** The French list holds one name as a row of tags ("Coran,Audio,Library,MP3,Coran,Omar,Al,Darweez"): keep the name. */
const cleanName = (name: string) =>
  name.includes(",")
    ? name
        .split(",")
        .filter((w) => !/^(coran|quran|audio|library|mp3)$/i.test(w.trim()))
        .join(" ")
        .trim()
    : name.trim();

/** Arabic list is the source of truth for style and rewaya; the UI language list supplies display names. */
export function useMp3Reciters(lang: "ar" | "en" | "fr") {
  return useQuery({
    queryKey: ["mp3quran-reciters-2", lang],
    staleTime: WEEK,
    queryFn: async ({ signal }) => {
      const ar = await getJson<{ reciters: RawReciter[] }>(`${BASE}/reciters?language=ar`, signal);
      const local =
        lang === "ar"
          ? ar
          : await getJson<{ reciters: RawReciter[] }>(`${BASE}/reciters?language=${LOCALE[lang]}`, signal);
      // In Arabic too, the names in Latin letters: some search by them. Without them the list is no less complete.
      const latin = lang === "ar" ? await getJson<{ reciters: RawReciter[] }>(`${BASE}/reciters?language=eng`, signal).catch(() => ar) : local;
      const latinById = new Map(latin.reciters.map((r) => [r.id, r]));
      const localById = new Map(local.reciters.map((r) => [r.id, r]));
      return ar.reciters
        .map<LibraryReciter>((r) => {
          const loc = localById.get(r.id) ?? r;
          const latinName = cleanName((latinById.get(r.id) ?? loc).name);
          return {
            id: r.id,
            name_ar: toArabic(r.name),
            name_en: latinName,
            // أ, إ and ا are one letter of the alphabet.
            letter: (lang === "ar" ? r.letter.replace(/[أإآ]/, "ا") : cleanName(loc.name)[0]?.toUpperCase()) ?? "",
            moshaf: r.moshaf.map((m) => {
              const locM = loc.moshaf.find((x) => x.id === m.id) ?? m;
              const [rewaya] = toArabic(m.name).split(" - ");
              return {
                id: `mp3q-${r.id}-${m.id}`,
                engine: "surah" as const,
                server: m.server.replace(/^http:/, "https:"),
                surahs: m.surah_list.split(",").map(Number).filter(Boolean),
                name_ar: toArabic(r.name),
                name_en: latinName,
                style: styleOf(m.name),
                rewaya_ar: rewaya.trim(),
                rewaya_en: locM.name.split(" - ")[0].replace(/^Rewayat\s*/i, "").trim(),
                rewayaId: m.rewaya_id,
                moshafName: lang === "ar" ? toArabic(m.name) : locM.name,
              };
            }),
          };
        })
        .sort((a, b) => (lang === "ar" ? a.name_ar.localeCompare(b.name_ar, "ar") : a.name_en.localeCompare(b.name_en)));
    },
  });
}

/**
 * The same, and without the internet, where the list was never saved, the reciters something was downloaded from: each
 * recording that was played or downloaded is kept with the player (extraReciters).
 */
export function useReciterLibrary(lang: "ar" | "en" | "fr") {
  const q = useMp3Reciters(lang);
  const known = usePlayer((s) => s.extraReciters);
  const downloads = useDownloads((s) => s.items);
  // Names kept from an older version, or from the app in another language, follow the list.
  useEffect(() => {
    const fresh = q.data?.flatMap((r) => r.moshaf).filter((m) => known[m.id] && (known[m.id].name_en !== m.name_en || known[m.id].name_ar !== m.name_ar || known[m.id].server !== m.server));
    if (fresh?.length) usePlayer.getState().set({ extraReciters: { ...known, ...Object.fromEntries(fresh.map((m) => [m.id, m])) } });
  }, [q.data, known]);
  const kept = useMemo(() => {
    if (q.data || !q.isError) return [];
    const here = new Set(Object.keys(downloads).map((id) => id.split(":")[1]));
    const all = new Map<number, LibraryReciter>();
    for (const m of Object.values(known) as LibraryReciter["moshaf"]) {
      const id = Number(m.id.split("-")[1]);
      if (!here.has(m.id) || !id) continue;
      const r = all.get(id) ?? { id, name_ar: m.name_ar, name_en: m.name_en, letter: "", moshaf: [] };
      all.set(id, { ...r, moshaf: [...r.moshaf, { ...m, moshafName: m.moshafName ?? m.rewaya_ar }] });
    }
    return [...all.values()];
  }, [q.data, q.isError, known, downloads]);
  return { ...q, data: q.data ?? (kept.length ? kept : undefined) };
}

export function useRiwayat(lang: "ar" | "en" | "fr") {
  return useQuery({
    queryKey: ["mp3quran-riwayat", lang],
    staleTime: WEEK,
    queryFn: ({ signal }) =>
      getJson<{ riwayat: { id: number; name: string }[] }>(`${BASE}/riwayat?language=${LOCALE[lang]}`, signal).then(
        (d) => d.riwayat,
      ),
  });
}

/** When each ayah of a recording begins and ends (ms). Ayah 0 is what comes before the first: isti'adha and basmala. */
export type ReadTiming = { ayah: number; start_time: number; end_time: number };
export const readKey = (read: number) => `mp3q-${read}`;
export const fetchReadTimings = (read: number, surah: number) =>
  getJson<ReadTiming[]>(`${BASE}/ayat_timing?surah=${surah}&read=${read}`).then((d) => d.filter((x) => x.ayah > 0).map(({ ayah, start_time, end_time }) => ({ ayah, start_time, end_time })));
