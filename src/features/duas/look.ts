import { Compass, Droplets, Flower2, Gem, HandCoins, House, LifeBuoy, Luggage, PersonStanding, Shield, Sparkles, Stethoscope, SunMoon, Users, type LucideIcon } from "lucide-react";

/** Each subject keeps one icon and one hue, so it is found at a glance. */
export const LOOK: Record<string, { icon: LucideIcon; hue: string }> = {
  jami: { icon: Gem, hue: "teal" },
  guidance: { icon: Compass, hue: "green" },
  forgiveness: { icon: Droplets, hue: "lapis" },
  refuge: { icon: Shield, hue: "plum" },
  distress: { icon: LifeBuoy, hue: "terra" },
  provision: { icon: HandCoins, hue: "honey" },
  health: { icon: Stethoscope, hue: "teal" },
  salah: { icon: PersonStanding, hue: "green" },
  praise: { icon: Sparkles, hue: "honey" },
  "day-night": { icon: SunMoon, hue: "lapis" },
  daily: { icon: House, hue: "terra" },
  occasions: { icon: Luggage, hue: "plum" },
  others: { icon: Users, hue: "green" },
  deceased: { icon: Flower2, hue: "lapis" },
};

/** Where to go on from a subject. */
export const RELATED: Record<string, { to: string; label: string }> = {
  refuge: { to: "/adhkar", label: "nav.adhkar" },
  salah: { to: "/adhkar/after-prayer", label: "adhkar.afterPrayer" },
  praise: { to: "/tasbih", label: "nav.tasbih" },
  "day-night": { to: "/adhkar/morning", label: "adhkar.morning" },
  daily: { to: "/sunan", label: "nav.sunan" },
};
