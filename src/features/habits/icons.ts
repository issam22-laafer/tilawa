import { BedDouble, BookOpen, BookText, CloudSun, Droplet, Dumbbell, EyeOff, Footprints, GraduationCap, HandCoins, ListChecks, Moon, MoonStar, Phone, Sparkles, Sun, Sunset, UtensilsCrossed, type LucideIcon } from "lucide-react";
import { Mosque, Tasbih } from "@/components/ui/icons";
import type { Habit, PresetKey } from "./logic";

const ICONS: Record<PresetKey, LucideIcon> = {
  salat: ListChecks,
  rawatib: Mosque,
  quran: BookOpen,
  memorize: EyeOff,
  morning: Sun,
  evening: Sunset,
  istighfar: Tasbih,
  duha: CloudSun,
  night: MoonStar,
  fasting: UtensilsCrossed,
  kahf: BookOpen,
  mulk: Moon,
  sadaqah: HandCoins,
  water: Droplet,
  sport: Dumbbell,
  walk: Footprints,
  book: BookText,
  study: GraduationCap,
  sleep: BedDouble,
  family: Phone,
};
export const habitIcon = (h: Pick<Habit, "preset">): LucideIcon => (h.preset && ICONS[h.preset]) || Sparkles;
