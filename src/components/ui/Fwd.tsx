import { useSettings } from "@/features/settings/store";

/** Forward/next arrow: points toward the end of the reading direction (← in RTL, → in LTR). */
export function Fwd() {
  const lang = useSettings((s) => s.lang);
  return <span aria-hidden="true">{lang === "ar" ? " ←" : " →"}</span>;
}

/** Back/previous arrow: points toward the start of the reading direction (→ in RTL, ← in LTR). */
export function BackArrow() {
  const lang = useSettings((s) => s.lang);
  return <span aria-hidden="true">{lang === "ar" ? "→ " : "← "}</span>;
}
