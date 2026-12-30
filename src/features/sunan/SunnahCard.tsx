import { memo } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Copy, Share2 } from "lucide-react";
import { IconButton } from "@/components/ui/IconButton";
import { buttonClass } from "@/components/ui/Button";
import { toast } from "@/components/ui/Toast";
import type { HadithBook } from "@/features/hadith/api";
import { GradeBadges, SaveHadithButton } from "@/features/hadith/HadithCard";
import { bookName, gradeLabel } from "@/features/hadith/meta";
import { translationOn, useHadithSettings } from "@/features/hadith/store";
import { useNumber } from "@/lib/format";
import { asHadith, parts, sunnahPath, translationOf, type Sunnah } from "./data";
import { READ } from "./look";

/**
 * One sunnah: what to do (ours, in the language of the site), then its hadith as the book has it with the words to say
 * coloured, then where it comes from, and save / copy / share.
 */
export const SunnahCard = memo(function SunnahCard({ x, slug, index, book, flash }: { x: Sunnah; slug: string; index: number; book: HadithBook | null; flash: boolean }) {
  const { t } = useTranslation();
  const { n, s: localize, lang } = useNumber();
  const size = useHadithSettings((s) => s.size);
  const translation = translationOf(x, lang);
  const translated = translationOn(useHadithSettings((s) => s.showTranslation), lang) && translation.text !== "";
  const other = x.source;
  const source = other ? localize(`${other.name[lang]} · ${other.site[lang]}`) : book ? `${bookName(book, lang)} · ${t("hadith.numberN", { n: n(x.known ?? x.number ?? 0) })}` : "";
  const arabic = `${x.text}${x.rest ? " …" : ""}`;
  const hadith = asHadith(x);
  // "Sahih", and by whom when the book isn't one of the two Sahihs.
  const albani = hadith?.grades.find((g) => g.name.includes("Albani"));
  const grade = other ? other.grade[lang] : albani ? Object.values(gradeLabel(albani, lang)).join(" · ") : t("hadith.sahih");
  // What an honest reader should know of its grade.
  const caveat = other?.note?.[lang] ?? (x.differ ? t("sunan.differ") : "");
  const text = [x.title[lang], x.how[lang], "", arabic, ...(translated && lang !== "ar" ? ["", translation.text] : []), `[${source} · ${grade}]`, ...(caveat ? [caveat] : [])].join("\n");

  const copy = async () => {
    await navigator.clipboard.writeText(text);
    toast(t("sunan.copied"));
  };
  const share = async () => {
    const url = `${location.origin}${sunnahPath(slug, x.id)}`;
    if (navigator.share) return void (await navigator.share({ title: x.title[lang], text, url }).catch(() => {}));
    await navigator.clipboard.writeText(url);
    toast(t("hero.copied"));
  };

  return (
    <article id={x.id} aria-labelledby={`${x.id}-h`} className={`rounded-[var(--r-lg)] border border-border bg-surface p-4 md:p-6 ${flash ? "ayah-flash" : ""}`} style={{ scrollMarginTop: "calc(var(--header-h, 0px) + 16px)" }}>
      <div className="flex items-start gap-3">
        <span className="mt-0.5 grid h-8 min-w-8 shrink-0 place-items-center rounded-full bg-accent-tint px-1 text-[14px] font-semibold tabular-nums text-on-tint" aria-hidden="true">
          {n(index)}
        </span>
        <div className="min-w-0 flex-1">
          <h2 id={`${x.id}-h`} className="font-display text-[21px] font-bold leading-snug text-text md:text-[23px]">
            {x.title[lang]}
          </h2>
          <p className="mt-1.5 text-[16px] leading-[1.75] text-text">{x.how[lang]}</p>
        </div>
      </div>

      <blockquote className="mt-4 border-t border-border pt-3">
        <p className="measure font-naskh leading-[2] text-text" style={{ fontSize: size }} lang="ar" dir="rtl">
          {parts(x).map((p, i) =>
            p.say ? (
              <strong key={i} className="font-semibold text-accent">
                {p.text}
              </strong>
            ) : (
              p.text
            ),
          )}
          {x.rest && " …"}
        </p>
        {translated && (
          <p className="hadith-tr mt-3 max-w-[68ch] text-[16px] leading-[1.65] text-text-2" dir="ltr" lang={translation.lang}>
            {translation.text}
          </p>
        )}
      </blockquote>

      {READ[`${slug}/${x.id}`] && (
        <Link to={READ[`${slug}/${x.id}`]} className={buttonClass("secondary", "md", "mt-4")}>
          {t("sunan.read")}
        </Link>
      )}
      {caveat && <p className="mt-3 max-w-[68ch] text-[14px] leading-[1.7] text-text-2">{caveat}</p>}

      <div className="mt-3 flex min-h-11 flex-wrap items-center justify-between gap-x-3">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1">
          {other && (
            <>
              <a href={other.url} target="_blank" rel="noreferrer" aria-label={`${source}. ${t("sunan.openSource")}`} className="-my-2 inline-flex min-h-11 items-center text-[14px] font-medium text-text-2 underline decoration-border-input underline-offset-4 hover:text-accent">
                {source}
              </a>
              <span className="inline-flex h-6 items-center rounded-full border border-[color-mix(in_oklab,var(--accent)_55%,transparent)] px-2.5 text-[13px] font-medium text-accent">{other.grade[lang]}</span>
            </>
          )}
          {book && hadith && (
            <>
              <Link to={`/hadith/${x.book}/${x.number}`} aria-label={`${source}. ${t("sunan.openHadith")}`} className="-my-2 inline-flex min-h-11 items-center text-[14px] font-medium text-text-2 underline decoration-border-input underline-offset-4 hover:text-accent">
                {source}
              </Link>
              <GradeBadges h={hadith} book={book} />
            </>
          )}
        </div>
        <div className="-me-2 ms-auto flex items-center">
          {hadith && <SaveHadithButton h={hadith} />}
          <IconButton label={t("sunan.copy")} onClick={() => void copy()}>
            <Copy size={20} strokeWidth={1.5} />
          </IconButton>
          <IconButton label={t("sunan.share")} onClick={() => void share()}>
            <Share2 size={20} strokeWidth={1.5} />
          </IconButton>
        </div>
      </div>
    </article>
  );
});
