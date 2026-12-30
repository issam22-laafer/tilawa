import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useNumber } from "@/lib/format";
import { juzStart, type Part } from "@/lib/quarters";
import { signApart } from "@/lib/signs";

const SIGN = /([۞۩])/;
/** The signs of a hizb (۞) and of a sajdah (۩) stand out from the words, drawn as in the printed mushaf. */
export const withSigns = (text: string): ReactNode =>
  SIGN.test(text)
    ? signApart(text)
        .split(SIGN)
        .map((part, i) =>
          i % 2 ? (
            <span key={i} className="quran-sign">
              {part}
            </span>
          ) : (
            part
          ),
        )
    : text;
export const signsHtml = (html: string) => html.replace(/ ?۩/g, " ۩").replace(/[۞۩]/g, '<span class="quran-sign">$&</span>');

const KEYS = ["start", "eighth", "quarter", "eighths3", "half", "eighths5", "quarters3", "eighths7"] as const;
/** "نصف", "¾ of": what stands over the number of the hizb. */
export function usePartName() {
  const { t } = useTranslation();
  return (p: Part) => t(`mushaf.part.${p.part < 0 ? "anEighth" : KEYS[p.part]}`);
}
/** "نصف الحزب ١٣", and where a juz begins, its number too. */
export function usePartTitle() {
  const { t } = useTranslation();
  const { n, sep } = useNumber();
  const name = usePartName();
  return (p: Part) => {
    const juz = juzStart(p);
    const hizb = t("mushaf.hizb", { n: n(p.hizb) });
    if (juz) return `${t("home.juz", { n: n(juz) })}${sep}${hizb}`;
    return p.part === 0 ? hizb : `${name(p)} ${hizb}`;
  };
}

/** Over the ayah with which a part of a hizb begins. */
export function PartHead({ part }: { part: Part }) {
  const title = usePartTitle();
  return (
    <div className="flex items-center gap-3 py-2 font-ui text-[14px] font-medium text-accent">
      <span className="h-px flex-1 bg-border" />
      <span className="flex items-center gap-2">
        <span className="quran-sign text-[20px]" aria-hidden="true">
          ۞
        </span>
        {title(part)}
      </span>
      <span className="h-px flex-1 bg-border" />
    </div>
  );
}

/** A word beside the number of an ayah. */
export const Chip = ({ children, title }: { children: ReactNode; title?: string }) => (
  <span className="ms-1 inline-flex h-[22px] items-center whitespace-nowrap rounded-[var(--r-sm)] bg-accent-tint px-2 font-ui text-[13px] font-medium text-accent" title={title}>
    {children}
  </span>
);
/** A sajdah, or a pause without a breath. */
export function SignChip({ kind }: { kind: "sajda" | "sakta" }) {
  const { t } = useTranslation();
  return <Chip title={kind === "sakta" ? t("reader.saktaHint") : undefined}>{t(`reader.${kind}`)}</Chip>;
}
