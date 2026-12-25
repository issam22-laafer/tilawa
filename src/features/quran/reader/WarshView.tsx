import { memo } from "react";
import { useTranslation } from "react-i18next";
import { Bookmark, Copy, Flag } from "lucide-react";
import { toast } from "@/components/ui/Toast";
import { useLibrary } from "@/features/library/store";
import { LINE_HEIGHT, useSettings } from "@/features/settings/store";
import { ayahNumber, useNumber } from "@/lib/format";
import { WARSH_FONT, warshAt, type WarshAyah } from "@/lib/warsh";

/**
 * The surah in the riwayah of Warsh, for reading: ayah by ayah or continuous. `data-key` carries the Hafs number, so the
 * reader's links, last place, keys and bookmarks work as they do for Hafs.
 */
export const WarshView = memo(function WarshView({ verses, surah, surahName, mode, flashAyah }: { verses: WarshAyah[]; surah: number; surahName: string; mode: "ayah" | "mushaf"; flashAyah: number | null }) {
  const fontSize = useSettings((s) => s.quranSize);
  const lineSpacing = useSettings((s) => s.lineSpacing) ?? "normal";
  const style = { fontFamily: WARSH_FONT, fontSize, lineHeight: LINE_HEIGHT[lineSpacing] };
  const flash = flashAyah ? warshAt(verses, flashAyah) : null;

  if (mode === "ayah")
    return (
      <div>
        {verses.map((v) => (
          <Ayah key={v.ayah} v={v} surah={surah} surahName={surahName} flash={v === flash} style={style} />
        ))}
      </div>
    );

  const pages = new Map<number, WarshAyah[]>();
  for (const v of verses) pages.set(v.page, [...(pages.get(v.page) ?? []), v]);
  return (
    <div className="mx-auto max-w-[760px] pt-6">
      {[...pages].map(([page, list]) => (
        <Page key={page} page={page} list={list} surah={surah} flash={flash} style={style} />
      ))}
    </div>
  );
});

/** Where the other Hafs ayahs begin that this one covers: links to them land here. */
const Anchors = ({ v, surah }: { v: WarshAyah; surah: number }) => Array.from({ length: v.to - v.from }, (_, i) => <span key={i} data-key={`${surah}:${v.from + i + 1}`} />);
const Marker = ({ ayah }: { ayah: number }) => <span className="whitespace-nowrap text-ornament">{`\u00a0${ayahNumber(ayah)}`}</span>;

function Page({ page, list, surah, flash, style }: { page: number; list: WarshAyah[]; surah: number; flash: WarshAyah | null; style: React.CSSProperties }) {
  const { n } = useNumber();
  return (
    <section data-page={page} aria-label={n(page)}>
      <p className="quran-text text-justify text-ink [text-align-last:center]" style={style} lang="ar" dir="rtl">
        {list.map((v) => (
          <span key={v.ayah} data-key={`${surah}:${v.from}`} className={v === flash ? "ayah-flash" : ""}>
            <Anchors v={v} surah={surah} />
            {v.text}
            <Marker ayah={v.ayah} />{" "}
          </span>
        ))}
      </p>
      <div className="my-10 flex items-center gap-4 text-[13px] text-muted" aria-hidden="true">
        <span className="h-px flex-1 bg-rule" />
        {n(page)}
        <span className="h-px flex-1 bg-rule" />
      </div>
    </section>
  );
}

function Ayah({ v, surah, surahName, flash, style }: { v: WarshAyah; surah: number; surahName: string; flash: boolean; style: React.CSSProperties }) {
  const { t } = useTranslation();
  const { n } = useNumber();
  const key = `${surah}:${v.from}`;
  const saved = useLibrary((s) => s.bookmarks.some((b) => b.key === key));
  const marked = useLibrary((s) => s.readingMark?.surah === surah && s.readingMark.ayah >= v.from && s.readingMark.ayah <= v.to);
  const toggle = useLibrary((s) => s.toggleBookmark);
  const btn = "inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-surface-2 hover:text-text pointer-coarse:h-11 pointer-coarse:w-11";
  return (
    <article data-key={key} className={`ayah relative -mx-3 border-b border-border px-3 pt-3 pb-6 ${flash ? "ayah-flash" : ""}`} style={{ contentVisibility: "auto", containIntrinsicSize: "auto 180px" }}>
      <Anchors v={v} surah={surah} />
      <div className="mb-1 flex min-h-9 items-center justify-between gap-2 font-ui">
        <span className="flex items-center gap-2 text-[13px] tabular-nums text-text-3">
          <span dir="ltr">
            {n(surah)}:{n(v.ayah)}
          </span>
          {marked && <Flag size={15} strokeWidth={1.75} fill="currentColor" className="text-accent" aria-label={t("reader.readingMark")} />}
        </span>
        <span className="-me-2 flex items-center text-text-2">
          <button type="button" className={btn} onClick={() => void copyWarsh(v, surahName, n(v.ayah), t("reader.riwayaOf_warsh")).then(() => toast(t("reader.copiedAyah")))} aria-label={t("common.copy")} title={t("common.copy")}>
            <Copy size={17} strokeWidth={1.5} aria-hidden="true" />
          </button>
          <button
            type="button"
            className={`${btn} ${saved ? "text-accent" : ""}`}
            aria-pressed={saved}
            aria-label={t(saved ? "reader.unbookmark" : "reader.bookmark")}
            title={t(saved ? "reader.unbookmark" : "reader.bookmark")}
            onClick={() => {
              toggle(key);
              toast(t(saved ? "reader.unbookmarked" : "reader.bookmarked"), { action: { label: t("common.undo"), run: () => toggle(key) } });
            }}
          >
            <Bookmark size={18} strokeWidth={1.5} fill={saved ? "currentColor" : "none"} aria-hidden="true" />
          </button>
        </span>
      </div>
      <p className="quran-text text-text" style={style} lang="ar" dir="rtl">
        {v.text}
        <Marker ayah={v.ayah} />
      </p>
    </article>
  );
}

export const copyWarsh = (v: WarshAyah, surahName: string, number: string, riwaya: string) => navigator.clipboard.writeText(`${v.text} [${surahName}: ${number}، ${riwaya}]`);
