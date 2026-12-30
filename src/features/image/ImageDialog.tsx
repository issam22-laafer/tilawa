import { useMemo, useState } from "react";
import { splitWords } from "@/lib/quran-words";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useReaderUi } from "@/features/quran/reader/readerUi";
import { QURAN_FONT_FAMILY, useSettings } from "@/features/settings/store";
import { getJson } from "@/lib/api/http";
import { cleanTranslation, QURAN_COM, type Chapter, type Verse } from "@/lib/api/quran";
import { formatNumber, ayahNumber } from "@/lib/format";
import { WARSH_FONT, type WarshAyah } from "@/lib/warsh";
import { APP_SLUG } from "@/config/app";
import { ImageStudio, type TextStyle, type Token } from "./ImageStudio";

const QURAN_STYLE: TextStyle = { family: QURAN_FONT_FAMILY["amiri-quran"], max: 96, min: 28, lineHeight: 2 };
const WARSH_STYLE: TextStyle = { ...QURAN_STYLE, family: WARSH_FONT };

/** Ayah image: the ayah with its marker in accent, "سورة … · n", optional translation. */
export default function ImageDialog({ chapter, verses, warsh, oneToOne = false }: { chapter: Chapter; verses: Verse[]; /** Reading Warsh: the ayah as it is there. */ warsh?: WarshAyah; /** The same words as one Hafs ayah, so its translation fits. */ oneToOne?: boolean }) {
  const { t } = useTranslation();
  const key = useReaderUi((s) => s.imageKey);
  const setUi = useReaderUi((s) => s.set);
  const lang = useSettings((s) => s.lang);
  const digitPref = useSettings((s) => s.digits);
  const selectedTr = useSettings((s) => s.translations);
  const digits = digitPref === "latn" ? "latn" : "arab";
  const [withTr, setWithTr] = useState(false);
  const ayah = key ? Math.floor(Number(key.split(":")[1])) : 0;
  const verse = verses[ayah - 1];
  const trId = selectedTr[0] ?? (lang === "fr" ? 31 : 20);

  const tr = useQuery({
    queryKey: ["verse-translation", key, trId],
    enabled: withTr && !!key,
    queryFn: () =>
      getJson<{ translations: { text: string }[] }>(`${QURAN_COM}/translations/${trId}/by_ayah/${chapter.id}:${ayah}`).then((d) => cleanTranslation(d.translations[0]?.text ?? "")),
    staleTime: Infinity,
  });

  const tokens = useMemo<Token[]>(
    () =>
      warsh
        ? // Its font draws the number inside the ayah mark.
          [...splitWords(warsh.text).map((w) => ({ text: w, tone: "ink" as const })), { text: ayahNumber(warsh.ayah), tone: "accent" as const }]
        : (verse ? [...splitWords(verse.text_uthmani).map((w) => ({ text: w, tone: "ink" as const })), { text: `﴿${ayahNumber(ayah)}﴾`, tone: "accent" as const }] : []),
    [verse, ayah, warsh],
  );

  return (
    <ImageStudio
      open={!!key}
      onOpenChange={(o) => !o && setUi({ imageKey: null })}
      title={t("reader.image")}
      tokens={tokens}
      style={warsh ? WARSH_STYLE : QURAN_STYLE}
      refLine={`سورة ${chapter.name_arabic} ${formatNumber(warsh?.ayah ?? ayah, digits)}${warsh ? " برواية ورش" : ""}`}
      fileName={`${APP_SLUG}-${chapter.id}-${warsh ? `${warsh.ayah}-warsh` : ayah}.png`}
      shareTitle={`${chapter.name_arabic} ${warsh?.ayah ?? ayah}`}
      ariaLabel={verse ? `${chapter.name_arabic} ${warsh?.ayah ?? ayah}` : ""}
      canTranslate={!warsh || oneToOne}
      withTranslation={withTr && (!warsh || oneToOne)}
      onWithTranslation={setWithTr}
      translation={tr.data}
    />
  );
}
