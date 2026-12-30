import {
  Baby, BedDouble, BookOpen, BriefcaseBusiness, CalendarHeart, CloudRain, CupSoda, DoorOpen, Droplets, Flower2, Gem, HandCoins, HandHeart, Handshake, Hourglass, House, Infinity as Always, Layers,
  Luggage, MessagesSquare, Moon, MoonStar, PersonStanding, Repeat2, Shirt, Smile, Sparkle, Sparkles, Stethoscope, Sun, SunMoon, Sunrise, Utensils, Compass, type LucideIcon,
} from "lucide-react";
import { Kaaba, Mosque } from "@/components/ui/icons";

/** Each subject keeps one icon and one hue, so it is found at a glance. */
export const LOOK: Record<string, { icon: LucideIcon; hue: string }> = {
  fajr: { icon: Sunrise, hue: "terra" },
  rawatib: { icon: Layers, hue: "green" },
  duha: { icon: Sun, hue: "honey" },
  qiyam: { icon: MoonStar, hue: "lapis" },
  witr: { icon: Sparkle, hue: "plum" },
  wudu: { icon: Droplets, hue: "teal" },
  mosque: { icon: Mosque, hue: "green" },
  friday: { icon: CalendarHeart, hue: "honey" },
  salah: { icon: PersonStanding, hue: "teal" },
  "after-prayer": { icon: Repeat2, hue: "plum" },
  occasions: { icon: Compass, hue: "terra" },
  "morning-evening": { icon: SunMoon, hue: "honey" },
  dhikr: { icon: Always, hue: "plum" },
  dua: { icon: HandHeart, hue: "teal" },
  quran: { icon: BookOpen, hue: "green" },
  eating: { icon: Utensils, hue: "terra" },
  drinking: { icon: CupSoda, hue: "teal" },
  toilet: { icon: DoorOpen, hue: "plum" },
  work: { icon: BriefcaseBusiness, hue: "green" },
  sleep: { icon: BedDouble, hue: "lapis" },
  home: { icon: House, hue: "green" },
  clothing: { icon: Shirt, hue: "plum" },
  people: { icon: Handshake, hue: "honey" },
  gatherings: { icon: MessagesSquare, hue: "teal" },
  character: { icon: Smile, hue: "terra" },
  family: { icon: Baby, hue: "plum" },
  marriage: { icon: Gem, hue: "terra" },
  charity: { icon: HandCoins, hue: "green" },
  sickness: { icon: Stethoscope, hue: "teal" },
  funeral: { icon: Flower2, hue: "lapis" },
  ramadan: { icon: Moon, hue: "lapis" },
  eid: { icon: Sparkles, hue: "honey" },
  hajj: { icon: Kaaba, hue: "green" },
  fasting: { icon: Hourglass, hue: "teal" },
  travel: { icon: Luggage, hue: "terra" },
  weather: { icon: CloudRain, hue: "lapis" },
};

/** Where to go on from a subject: the tool of the site that helps to keep it. */
export const RELATED: Record<string, { to: string; label: string }> = {
  fajr: { to: "/habits", label: "sunan.track" },
  rawatib: { to: "/habits", label: "sunan.track" },
  duha: { to: "/habits", label: "sunan.track" },
  qiyam: { to: "/habits", label: "sunan.track" },
  witr: { to: "/habits", label: "sunan.track" },
  "after-prayer": { to: "/adhkar/after-prayer", label: "adhkar.afterPrayer" },
  "morning-evening": { to: "/adhkar/morning", label: "adhkar.morning" },
  dhikr: { to: "/tasbih", label: "nav.tasbih" },
  dua: { to: "/adhkar", label: "nav.adhkar" },
  quran: { to: "/quran", label: "nav.quranFull" },
  sleep: { to: "/adhkar/sleep", label: "adhkar.sleep" },
};

/** The surah or ayah a sunnah asks to recite, when it is one. */
export const READ: Record<string, string> = {
  "after-prayer/kursi": "/surah/2/255",
  "friday/kahf": "/surah/18",
  "quran/ikhlas": "/surah/112",
  "quran/mulk": "/surah/67",
  "quran/kahf": "/surah/18",
  "sleep/kursi": "/surah/2/255",
  "sleep/baqarah": "/surah/2/285",
  "sleep/kafirun": "/surah/109",
  "home/baqarah": "/surah/2",
};

/** The subject of the hour. `now` and the prayers in minutes from midnight; the Duha begins about 20 minutes after sunrise. */
export function subjectNow({ now, fajr, dhuhr, isha, sunrise }: { now: number; fajr: number; sunrise: number; dhuhr: number; isha: number }, friday: boolean): string {
  if (now < fajr) return "qiyam";
  if (now < sunrise + 20) return "fajr";
  if (friday && now < dhuhr + 60) return "friday";
  if (now < dhuhr) return "duha";
  return now < isha ? "rawatib" : "witr";
}
