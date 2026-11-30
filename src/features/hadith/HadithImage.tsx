import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ImageStudio, type TextStyle, type Token } from "@/features/image/ImageStudio";
import { useSettings } from "@/features/settings/store";
import { formatNumber } from "@/lib/format";
import { APP_SLUG } from "@/config/app";
import type { Hadith, HadithBook } from "./api";
import { gradeLabel, splitIsnad } from "./meta";

const NASKH: TextStyle = { family: '"Noto Naskh Arabic"', max: 60, min: 24, lineHeight: 1.9 };

/**
 * Hadith image: the whole text (the chain in the accent colour, nothing removed), "book · رقم n", and the
 * status from the data (Bukhari/Muslim: صحيح; otherwise up to two graders), plus the site mark.
 */
export default function HadithImage({ h, book, open, onOpenChange }: { h: Hadith; book: HadithBook; open: boolean; onOpenChange: (o: boolean) => void }) {
  const { t } = useTranslation();
  const digitPref = useSettings((s) => s.digits);
  const digits = digitPref === "latn" ? "latn" : "arab";
  const [withTr, setWithTr] = useState(false);

  const tokens = useMemo<Token[]>(() => {
    const { isnad, matn } = splitIsnad(h.text.trim());
    const words = (s: string, tone: Token["tone"]) => s.split(/\s+/).filter(Boolean).map((text) => ({ text, tone }));
    return [...words(isnad, "accent"), ...words(matn, "ink")];
  }, [h.text]);

  const refLine = `${book.ar} · رقم ${formatNumber(h.number, digits)}`;
  const subLine =
    book.collectionStatus === "sahih"
      ? "صحيح"
      : h.grades.length
        ? h.grades
            .slice(0, 2)
            .map((g) => {
              const l = gradeLabel(g, "ar");
              return `${l.grade} (${l.name})`;
            })
            .join(" · ")
        : undefined;

  return (
    <ImageStudio
      open={open}
      onOpenChange={onOpenChange}
      title={t("hadith.image")}
      tokens={tokens}
      style={NASKH}
      refLine={refLine}
      subLine={subLine}
      fileName={`${APP_SLUG}-${book.key}-${h.number}.png`}
      shareTitle={refLine}
      ariaLabel={refLine}
      defaultSize={h.text.length > 450 ? "story" : h.text.length > 250 ? "portrait" : "square"}
      canTranslate={!!h.translation}
      withTranslation={withTr}
      onWithTranslation={setWithTr}
      translation={h.translation}
    />
  );
}
