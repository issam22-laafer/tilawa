import { useSettings } from "@/features/settings/store";

/** Forward-link arrow: points toward reading direction's end. */
export function Fwd() {
  const lang = useSettings((s) => s.lang);
  return <span aria-hidden="true">{lang === "ar" ? " ←" : " →"}</span>;
}
