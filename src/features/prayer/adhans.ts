import { AUDIO_CACHE, downloadAudio, useDownloads } from "@/lib/offline";

/**
 * The adhan recordings the user can choose from.
 *
 * - "adhan-1" ships with the app (precached by the service worker): it always plays, even offline on first run.
 * - "adhan-2" is on our own origin but not precached: a download makes it work offline.
 * - The famous muezzins are fetched only when the user downloads one (nothing is downloaded by default). They come
 *   from the Athan-MP3 collection on GitHub (github.com/abodehq/Athan-MP3), served by jsDelivr with CORS and Range
 *   support, pinned to one commit so a file can never change under us.
 *
 * A download is a normal offline item ("adhan:<id>" in lib/offline), so it shows in Offline downloads and can be removed there.
 */
export type AdhanId = string;
export const NO_ADHAN = "none";
export const DEFAULT_ADHAN = "adhan-1";

export interface Adhan {
  id: AdhanId;
  name: { ar: string; en: string; fr?: string };
  /** Where the recording is known from, shown under the name. */
  from?: { ar: string; en: string; fr?: string };
  url: string;
  bytes: number;
  seconds: number;
  /** Ships with the app: always available. */
  bundled?: boolean;
  /** Has "as-salātu khayrun min an-nawm": offered for Fajr only. */
  fajrOnly?: boolean;
}

const REPO = "https://cdn.jsdelivr.net/gh/abodehq/Athan-MP3@cf1a9dd4f1e5e10009439099c5af74479ad332c0/Sounds/";
const remote = (file: string) => REPO + encodeURIComponent(`Athan ${file}.mp3`);

export const ADHANS: Adhan[] = [
  {
    id: "adhan-1",
    name: { ar: "أذان قصير", en: "Short adhan", fr: "Adhan court" },
    url: "/audio/adhan-1.mp3",
    bytes: 337_336,
    seconds: 42,
    bundled: true,
  },
  {
    id: "adhan-2",
    name: { ar: "أذان كامل", en: "Full adhan", fr: "Adhan complet" },
    url: "/audio/adhan-2.mp3",
    bytes: 1_232_604,
    seconds: 154,
  },
  {
    id: "makkah",
    name: {
      ar: "أذان الحرم المكي",
      en: "Makkah adhan",
      fr: "Adhan de La Mecque",
    },
    from: { ar: "المسجد الحرام", en: "Masjid al-Haram", fr: "Masjid al-Haram" },
    url: remote("Makkah"),
    bytes: 405_632,
    seconds: 203,
  },
  {
    id: "alafasy",
    name: {
      ar: "مشاري راشد العفاسي",
      en: "Mishary Alafasy",
      fr: "Mishary Alafasy",
    },
    from: { ar: "الكويت", en: "Kuwait", fr: "Koweït" },
    url: remote("Mishary Alafasi"),
    bytes: 1_930_973,
    seconds: 241,
  },
  {
    id: "qatami",
    name: {
      ar: "ناصر القطامي",
      en: "Nasser Al-Qatami",
      fr: "Nasser Al-Qatami",
    },
    from: { ar: "الرياض", en: "Riyadh", fr: "Riyad" },
    url: remote("Nasser Alqatami"),
    bytes: 1_119_975,
    seconds: 139,
  },
  {
    id: "zahrani",
    name: {
      ar: "منصور الزهراني",
      en: "Mansour Az-Zahrani",
      fr: "Mansour Az-Zahrani",
    },
    url: remote("Mansoor Az-Zahrani"),
    bytes: 1_532_448,
    seconds: 191,
  },
  {
    id: "daghriri",
    name: {
      ar: "حمد الدغريري",
      en: "Hamad Ad-Daghriri",
      fr: "Hamad Ad-Daghriri",
    },
    url: remote("Hamad Deghreri"),
    bytes: 1_295_675,
    seconds: 161,
  },
  {
    id: "abdulbasit",
    name: {
      ar: "عبد الباسط عبد الصمد",
      en: "Abdul Basit Abdus Samad",
      fr: "Abdul Basit Abdus Samad",
    },
    from: { ar: "مصر", en: "Egypt", fr: "Égypte" },
    url: remote("Abed Albase6"),
    bytes: 403_584,
    seconds: 201,
  },
  {
    id: "minshawi",
    name: {
      ar: "محمد صديق المنشاوي",
      en: "Mohamed Siddiq Al-Minshawi",
      fr: "Mohamed Siddiq Al-Minshawi",
    },
    from: { ar: "مصر", en: "Egypt", fr: "Égypte" },
    url: remote("Mohammad Almenshawy"),
    bytes: 503_264,
    seconds: 252,
  },
  {
    id: "refaat",
    name: { ar: "محمد رفعت", en: "Mohamed Refaat", fr: "Mohamed Refaat" },
    from: { ar: "مصر", en: "Egypt", fr: "Égypte" },
    url: remote("Mohammad Ref3at"),
    bytes: 407_680,
    seconds: 204,
  },
  {
    id: "nuaina",
    name: { ar: "أحمد نعينع", en: "Ahmed Nuaina", fr: "Ahmed Nuaina" },
    from: { ar: "مصر", en: "Egypt", fr: "Égypte" },
    url: remote("Ahmad Nuyne3"),
    bytes: 422_016,
    seconds: 210,
  },
  {
    id: "fajr",
    name: { ar: "أذان الفجر (بالتثويب)", en: "Fajr adhan (with at-tathwib)", fr: "Adhan du Fajr (avec at-tathwib)" },
    from: { ar: "«الصلاة خير من النوم»", en: "“Prayer is better than sleep”", fr: "« La prière vaut mieux que le sommeil »" },
    url: remote("Al-fajer - Malek chebae"),
    bytes: 2_008_922,
    seconds: 250,
    fajrOnly: true,
  },
];

/** The voices offered for a target: Fajr may use any; the other prayers never the Fajr-only call. */
export const adhansFor = (target: "main" | "fajr") => ADHANS.filter((a) => target === "fajr" || !a.fajrOnly);
/** The sound a prayer's adhan uses: Fajr's own voice when one is set. */
export const soundFor = (adhan: { sound: string; fajrSound?: string }, prayer: string) => (prayer === "Fajr" && adhan.fajrSound ? adhan.fajrSound : adhan.sound);

export const getAdhan = (id: AdhanId) => ADHANS.find((a) => a.id === id) ?? null;
export const adhanName = (a: Adhan, lang: string) => (lang === "ar" ? a.name.ar : lang === "fr" ? (a.name.fr ?? a.name.en) : a.name.en);
export const adhanFrom = (a: Adhan, lang: string) => a.from && (lang === "ar" ? a.from.ar : lang === "fr" ? (a.from.fr ?? a.from.en) : a.from.en);

/** The offline item id of an adhan (the same id the Offline page used for adhan-2 before the catalog). */
export const adhanItemId = (id: AdhanId) => `adhan:${id}`;
export const absoluteUrl = (a: Adhan) => new URL(a.url, location.origin).href;

/** Bundled, or downloaded to this device: plays at prayer time with no network. */
export const isAdhanReady = (a: Adhan, items = useDownloads.getState().items) => !!a.bundled || !!items[adhanItemId(a.id)];

export function downloadAdhan(a: Adhan, lang: string) {
  return downloadAudio(adhanItemId(a.id), adhanName(a, lang), [absoluteUrl(a)], [], a.bytes);
}

/**
 * The best source to play `id` right now: the downloaded copy (a blob URL, so it works with no service worker and no
 * network), else the network while online, else the bundled adhan. `revoke` frees a blob URL when done.
 */
export async function resolveAdhanSrc(id: AdhanId): Promise<{ src: string; fallback: boolean; revoke?: () => void }> {
  const fallback = { src: getAdhan(DEFAULT_ADHAN)!.url, fallback: true };
  const a = getAdhan(id);
  if (!a || a.bundled) return a ? { src: a.url, fallback: a.id !== id } : fallback;
  try {
    const hit = typeof caches !== "undefined" ? await (await caches.open(AUDIO_CACHE)).match(absoluteUrl(a)) : undefined;
    if (hit) {
      const src = URL.createObjectURL(await hit.blob());
      return { src, fallback: false, revoke: () => URL.revokeObjectURL(src) };
    }
  } catch {
    /* Cache Storage unavailable (private mode): try the network */
  }
  return navigator.onLine ? { src: a.url, fallback: false } : fallback;
}
