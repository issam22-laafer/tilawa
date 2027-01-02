import { memo } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ChevronDown, Copy, Share2 } from "lucide-react";
import { IconButton } from "@/components/ui/IconButton";
import { toast } from "@/components/ui/Toast";
import type { HadithBook } from "@/features/hadith/api";
import { GradeBadges, SaveHadithButton } from "@/features/hadith/HadithCard";
import { bookName, gradeLabel } from "@/features/hadith/meta";
import { translationOn, useHadithSettings } from "@/features/hadith/store";
import { asHadith, parts, translationOf } from "@/features/sunan/model";
import { useNumber } from "@/lib/format";
import { duaPath, meaningOf, wordsOf, type Dua } from "./data";

/**
 * One du'a: its words first and large, what they mean, and when it is said; then where it comes from, save / copy / share,
 * and the whole hadith for who asks for it.
 */
export const DuaCard = memo(function DuaCard({ x, slug, index, book, flash }: { x: Dua; slug: string; index: number; book: HadithBook | null; flash: boolean }) {
  const { t } = useTranslation();
  const { n, s: localize, lang } = useNumber();
  const size = useHadithSettings((s) => s.size);
  const translated = translationOn(useHadithSettings((s) => s.showTranslation), lang);
  const words = wordsOf(x);
  const meaning = meaningOf(x, lang);
  const meaningLang = lang === "fr" ? "fr" : "en";
  const translation = translationOf(x, lang);
  const other = x.source;
  const source = other ? localize(`${other.name[lang]} · ${other.site[lang]}`) : book ? `${bookName(book, lang)} · ${t("hadith.numberN", { n: n(x.known ?? x.number ?? 0) })}` : "";
  const hadith = asHadith(x);
  // "Sahih", and by whom when the book isn't one of the two Sahihs.
  const albani = hadith?.grades.find((g) => g.name.includes("Albani"));
  const grade = other ? other.grade[lang] : albani ? Object.values(gradeLabel(albani, lang)).join(" · ") : t("hadith.sahih");
  // What an honest reader should know of its grade.
  const caveat = other?.note?.[lang] ?? (x.differ ? t("sunan.differ") : "");
  const text = [words.join("\n"), ...(lang !== "ar" && translated ? ["", meaning] : []), "", `[${source} · ${grade}]`, ...(caveat ? [caveat] : [])].join("\n");

  const copy = async () => {
    await navigator.clipboard.writeText(text);
    toast(t("duas.copied"));
  };
  const share = async () => {
    const url = `${location.origin}${duaPath(slug, x.id)}`;
    if (navigator.share) return void (await navigator.share({ title: x.title[lang], text, url }).catch(() => {}));
    await navigator.clipboard.writeText(url);
    toast(t("hero.copied"));
  };

  return (
    // As a sunnah's card: on a phone the actions close it; from md up they stand beside the title.
    <article id={x.id} aria-labelledby={`${x.id}-h`} className={`card grid grid-cols-[auto_minmax(0,1fr)_auto] gap-x-3 px-1 pt-5 pb-3 md:gap-x-4 md:px-2 md:py-7 ${flash ? "ayah-flash" : ""}`} style={{ scrollMarginTop: "calc(var(--header-h, 0px) + 16px)" }}>
      <span className="grid h-8 min-w-8 place-items-center rounded-full bg-accent-tint px-1 text-[14px] font-semibold tabular-nums text-on-tint" aria-hidden="true">
        {n(index)}
      </span>
      <h2 id={`${x.id}-h`} className="col-span-2 flex min-h-8 items-center font-display text-[21px] font-bold leading-snug text-text md:col-span-1 md:text-[23px]">
        {x.title[lang]}
      </h2>

      <div className="col-span-3 mt-3 md:col-span-1 md:col-start-2 md:row-start-2">
        <blockquote className="border-s-[3px] border-accent ps-4">
          {words.map((w, i) => (
            <p key={i} className="measure font-naskh font-medium leading-[2.05] text-text [&+&]:mt-2 [&+&]:border-t [&+&]:border-border [&+&]:pt-2" style={{ fontSize: size + 4 }} lang="ar" dir="rtl">
              {w}
            </p>
          ))}
          {translated && (
            <p className="hadith-tr mt-2 max-w-[68ch] text-[16px] leading-[1.65] text-text-2" dir="ltr" lang={meaningLang}>
              {meaning}
            </p>
          )}
        </blockquote>
        <p className="mt-4 max-w-[68ch] text-[16px] leading-[1.75] text-text">{x.how[lang]}</p>
        {caveat && <p className="mt-2 max-w-[68ch] text-[14px] leading-[1.7] text-text-2">{caveat}</p>}
        <details className="group">
          <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1.5 text-[15px] font-medium text-accent [&::-webkit-details-marker]:hidden">
            {t("duas.hadith")}
            <ChevronDown size={18} strokeWidth={1.75} className="transition-transform group-open:rotate-180" aria-hidden="true" />
          </summary>
          <p className="measure pb-2 font-naskh leading-[2] text-text" style={{ fontSize: size }} lang="ar" dir="rtl">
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
          {translated && translation.text && (
            <p className="hadith-tr max-w-[68ch] pb-2 text-[16px] leading-[1.65] text-text-2" dir="ltr" lang={translation.lang}>
              {translation.text}
            </p>
          )}
        </details>
      </div>

      <div className="col-span-2 flex min-h-11 min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1 md:col-span-1 md:col-start-2 md:row-start-3">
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
      <div className="-me-2 flex items-center self-start md:col-start-3 md:row-start-1 md:-mt-1.5">
        {hadith && <SaveHadithButton h={hadith} />}
        <IconButton label={t("duas.copy")} onClick={() => void copy()}>
          <Copy size={20} strokeWidth={1.5} />
        </IconButton>
        <IconButton label={t("duas.share")} onClick={() => void share()}>
          <Share2 size={20} strokeWidth={1.5} />
        </IconButton>
      </div>
    </article>
  );
});
