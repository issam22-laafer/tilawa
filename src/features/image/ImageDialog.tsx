import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useReaderUi } from "@/features/quran/reader/readerUi";
import { useSettings } from "@/features/settings/store";
import { getJson } from "@/lib/api/http";
import { cleanTranslation, QURAN_COM, type Chapter, type Verse } from "@/lib/api/quran";
import { formatNumber } from "@/lib/format";
import { APP_SLUG } from "@/config/app";
import { ImageStudio, type TextStyle, type Token } from "./ImageStudio";

const QURAN_STYLE: TextStyle = { family: '"Amiri Quran"', max: 96, min: 28, lineHeight: 2 };

/** Ayah image: the ayah with its marker in accent, "سورة … · n", optional translation. */
export default function ImageDialog({ chapter, verses }: { chapter: Chapter; verses: Verse[] }) {
  const { t } = useTranslation();
  const key = useReaderUi((s) => s.imageKey);
  const setUi = useReaderUi((s) => s.set);
  const lang = useSettings((s) => s.lang);
  const digitPref = useSettings((s) => s.digits);
  const selectedTr = useSettings((s) => s.translations);
  const digits = digitPref === "latn" ? "latn" : "arab";
  const [withTr, setWithTr] = useState(false);
  const ayah = key ? Number(key.split(":")[1]) : 0;
  const verse = verses[ayah - 1];
  const trId = selectedTr[0] ?? (lang === "fr" ? 31 : 20);

  const tr = useQuery({
    queryKey: ["verse-translation", key, trId],
    enabled: withTr && !!key,
    queryFn: () =>
      getJson<{ translations: { text: string }[] }>(`${QURAN_COM}/translations/${trId}/by_ayah/${key}`).then((d) => cleanTranslation(d.translations[0]?.text ?? "")),
    staleTime: Infinity,
  });

  const tokens = useMemo<Token[]>(
    () => (verse ? [...verse.text_uthmani.split(/\s+/).map((w) => ({ text: w, tone: "ink" as const })), { text: `﴿${formatNumber(ayah, digits)}﴾`, tone: "accent" as const }] : []),
    [verse, ayah, digits],
  );

  return (
    <ImageStudio
      open={!!key}
      onOpenChange={(o) => !o && setUi({ imageKey: null })}
      title={t("reader.image")}
      tokens={tokens}
      style={QURAN_STYLE}
      refLine={`سورة ${chapter.name_arabic} · ${formatNumber(ayah, digits)}`}
      fileName={`${APP_SLUG}-${chapter.id}-${ayah}.png`}
      shareTitle={`${chapter.name_arabic} ${ayah}`}
      ariaLabel={verse ? `${chapter.name_arabic} ${ayah}` : ""}
      canTranslate
      withTranslation={withTr}
      onWithTranslation={setWithTr}
      translation={tr.data}
    />
  );
}
