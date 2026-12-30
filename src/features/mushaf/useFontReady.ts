import { useEffect, useState } from "react";

/** A page set before its font is there would be measured in another one. */
export function useFontReady(family: string) {
  const [ready, setReady] = useState<string | null>(null);
  useEffect(() => {
    let on = true;
    const done = () => on && setReady(family);
    Promise.all([document.fonts.load(`20px ${family}`, "بسم الله\u2022\u06DA"), document.fonts.load('20px "Amiri Quran"', "بسم")]).then(done, done);
    return () => {
      on = false;
    };
  }, [family]);
  return ready === family;
}
