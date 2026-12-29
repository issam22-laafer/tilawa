import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import * as Menu from "@/components/ui/dropdown";
import { Check, ChevronDown, ChevronLeft, ChevronRight, CircleCheck, Maximize2, MoreHorizontal, RotateCcw, Share2, Type, Undo2, X } from "lucide-react";
import { LoadErrorOrOffline } from "@/components/ui/OfflineNote";
import { Button, buttonClass } from "@/components/ui/Button";
import { IconButton, ICON } from "@/components/ui/IconButton";
import { ProgressBar } from "@/components/ui/Display";
import { Sheet, ConfirmSheet, useBackCloses } from "@/components/ui/Sheet";
import { Slider, Switch } from "@/components/ui/Controls";
import { MENU, MENU_ITEM, MENU_ITEM_DANGER, MENU_SEPARATOR } from "@/components/ui/menuStyle";
import { Chip, ChipRow } from "@/components/ui/Chip";
import { toast } from "@/components/ui/Toast";
import NotFound from "./NotFound";
import { CORE, bundledCategory, useHisnChapter, type Dhikr } from "@/features/adhkar/data";
import { useAdhkar, useAdhkarDisplay, useTodayCounts } from "@/features/adhkar/store";
import { useAfterPrayer } from "@/features/adhkar/afterPrayer";
import { completePreset } from "@/features/habits/store";
import { useNumber } from "@/lib/format";
import { useIsMobile } from "@/lib/useIsMobile";
import { AppBarActions } from "@/components/mobile/AppBarActions";
import { haptic } from "@/lib/haptics";
import { BackLink, PageHeader } from "@/components/ui/Page";

/** Round counter with a thin progress ring: tap counts, a long press removes one. */
function Counter({ count, total, onTap, onUndo, label, size = 64 }: { count: number; total: number; onTap: () => void; onUndo: () => void; label: string; size?: number }) {
  const { n } = useNumber();
  const hold = useRef<{ timer: ReturnType<typeof setTimeout>; fired: boolean } | null>(null);
  const done = count >= total;
  const w = size >= 120 ? 4 : 2;
  const r = (size - w) / 2;
  const c = 2 * Math.PI * r;
  return (
    <button
      type="button"
      aria-label={label}
      onPointerDown={() => {
        const h = { fired: false, timer: setTimeout(() => ((h.fired = true), onUndo()), 550) };
        hold.current = h;
      }}
      onPointerUp={() => clearTimeout(hold.current?.timer)}
      onPointerLeave={() => clearTimeout(hold.current?.timer)}
      onContextMenu={(e) => e.preventDefault()}
      onClick={(e) => {
        e.stopPropagation();
        if (!hold.current?.fired) onTap();
      }}
      className={`relative inline-flex shrink-0 select-none items-center justify-center rounded-full tabular-nums transition-transform duration-[var(--dur-press)] active:scale-[.97] ${done ? "bg-accent text-on-accent" : "text-text"}`}
      style={{ width: size, height: size, touchAction: "manipulation" }}
    >
      <svg viewBox={`0 0 ${size} ${size}`} className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" strokeWidth={w} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--accent)"
          strokeWidth={w}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - Math.min(1, count / total))}
          className="transition-[stroke-dashoffset] duration-[var(--dur-fast)]"
        />
      </svg>
      {done ? (
        <Check size={size >= 120 ? 48 : 22} strokeWidth={2} aria-hidden="true" />
      ) : (
        // "٠/٣" isolated left to right, so the count and the total never swap in RTL.
        <bdi dir="ltr" className={`${size >= 120 ? "text-[40px] font-semibold" : "text-[15px] font-medium"} leading-tight`}>
          {/* Untouched: how many times ("×٣"); then the count ("١/٣"). An Arabic zero reads as a stray dot. */}
          {count ? n(count) : "×"}
          <span className={count ? "text-text-2" : ""}>
            {count ? "/" : ""}
            {n(total)}
          </span>
        </bdi>
      )}
    </button>
  );
}

function useDhikrCount(slug: string, d: Dhikr) {
  const { t } = useTranslation();
  const tap = useAdhkar((s) => s.tap);
  const untap = useAdhkar((s) => s.untap);
  const key = `${slug}:${d.id}`;
  return {
    tap: () => {
      const next = tap(key, d.count);
      haptic(next >= d.count ? "success" : "light");
      // The last of them ticks the habit of the same name.
      if (next >= d.count && (slug === "morning" || slug === "evening")) {
        const { counts } = useAdhkar.getState();
        if (bundledCategory(slug, "ar", "").items.every((x) => (counts[`${slug}:${x.id}`] ?? 0) >= x.count)) completePreset(slug);
      }
      return next;
    },
    undo: () => {
      untap(key);
      haptic("light");
      toast(t("adhkar.undone"));
    },
  };
}

function DhikrCard({ d, slug, count, onDone }: { d: Dhikr; slug: string; count: number; onDone: () => void }) {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const display = useAdhkarDisplay();
  const showTr = display.translation ?? lang !== "ar";
  const { tap, undo } = useDhikrCount(slug, d);
  const done = count >= d.count;
  const [open, setOpen] = useState(false);
  const [virtue, setVirtue] = useState(false);
  const count1 = () => {
    if (done) return;
    if (tap() >= d.count) onDone();
  };
  const label = t("adhkar.count", { done: n(count), total: n(d.count) });

  // Done: a compact row with a check and the first words; tapping reopens it.
  if (done && !open)
    return (
      <article id={`dhikr-${d.id}`} className="scroll-mt-[calc(var(--header-h,0px)+64px)]">
        <button type="button" onClick={() => setOpen(true)} className="press flex min-h-14 w-full items-center gap-3 px-4 py-2 text-start hover:bg-surface/70">
          <Check size={20} strokeWidth={2} className="shrink-0 text-success" aria-hidden="true" />
          <span className="min-w-0 flex-1 truncate font-naskh text-[17px] text-text-2" lang="ar" dir="rtl">
            {d.text}
          </span>
          <span className="sr-only">{t("adhkar.reopen")}</span>
        </button>
      </article>
    );

  return (
    <article id={`dhikr-${d.id}`} className="scroll-mt-[calc(var(--header-h,0px)+64px)] p-4 md:p-5">
      <p className="measure font-naskh leading-[2] text-text" style={{ fontSize: display.size }} lang="ar" dir="rtl">
        {d.text}
      </p>
      {showTr && d.translation && lang !== "en" && <p className="mt-3 -mb-2 text-[13px] text-text-3">{t("adhkar.inEnglish")}</p>}
      {showTr && d.translation && (
        <p className="mt-3 max-w-[68ch] text-[15px] leading-[1.65] text-text-2" dir="ltr" lang="en">
          {d.translation}
        </p>
      )}
      {/* One muted "الفضل والمصدر" expander. */}
      {((display.virtue && d.fadl) || (display.source && d.source)) && (
        <div className="mt-3">
          <button type="button" onClick={() => setVirtue((v) => !v)} aria-expanded={virtue} className="inline-flex min-h-11 items-center gap-1 text-[14px] text-text-2 hover:text-text">
            {display.virtue && d.fadl ? t("adhkar.virtueAndSource") : t("adhkar.sourceOnly")}
            <ChevronDown size={16} strokeWidth={1.5} className={`transition-transform ${virtue ? "rotate-180" : ""}`} aria-hidden="true" />
          </button>
          {virtue && (
            <div className="space-y-1 text-[14px] leading-[1.7] text-text-2">
              {display.virtue && d.fadl && <p>{d.fadl}</p>}
              {display.source && d.source && <p className="text-text-3">{d.source}</p>}
            </div>
          )}
        </div>
      )}
      {/* The lower part is a tap target too on phones (one-handed counting). */}
      <div className="-mx-4 -mb-4 mt-2 flex cursor-pointer items-end gap-4 px-4 pt-2 pb-4 md:-mx-5 md:-mb-5 md:px-5 md:pb-5" onClick={count1} style={{ touchAction: "manipulation" }}>
        <div className="min-w-0 flex-1 text-[13px] text-text-3">
          {d.countLabel && <p>{d.countLabel}</p>}
        </div>
        <Counter count={count} total={d.count} onTap={count1} onUndo={undo} label={label} />
      </div>
    </article>
  );
}

/** Focus mode: one dhikr fills the screen, a large counter, tap anywhere to count, arrows to move. */
function FocusMode({ items, slug, counts, onClose }: { items: Dhikr[]; slug: string; counts: Record<string, number>; onClose: () => void }) {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const display = useAdhkarDisplay();
  const [i, setI] = useState(() => Math.max(0, items.findIndex((d) => (counts[`${slug}:${d.id}`] ?? 0) < d.count)));
  const d = items[i];
  const count = counts[`${slug}:${d.id}`] ?? 0;
  const { tap, undo } = useDhikrCount(slug, d);
  const go = (delta: number) => setI((x) => Math.max(0, Math.min(items.length - 1, x + delta)));
  const countOne = () => {
    if (count >= d.count) return;
    if (tap() >= d.count && display.autoAdvance && i < items.length - 1) setTimeout(() => setI((x) => (x === i ? x + 1 : x)), 450);
  };
  useBackCloses(true, true, onClose);
  // Keep the screen awake while counting, where the Wake Lock API exists.
  useEffect(() => {
    let lock: { release: () => Promise<void> } | null = null;
    const nav = navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } };
    void nav.wakeLock?.request("screen").then((l) => (lock = l)).catch(() => {});
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === " " || e.key === "Enter") (e.preventDefault(), countOne());
      else if (e.key === "ArrowLeft") go(lang === "ar" ? 1 : -1);
      else if (e.key === "ArrowRight") go(lang === "ar" ? -1 : 1);
    };
    addEventListener("keydown", onKey);
    return () => {
      removeEventListener("keydown", onKey);
      void lock?.release();
    };
  });
  const Prev = lang === "ar" ? ChevronRight : ChevronLeft;
  const Next = lang === "ar" ? ChevronLeft : ChevronRight;
  return (
    <div className="fixed inset-0 z-[55] flex flex-col bg-bg pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]" role="dialog" aria-modal="true" aria-label={t("adhkar.focus")} data-section="adhkar" onClick={countOne}>
      <div className="flex items-center justify-between p-2" onClick={(e) => e.stopPropagation()}>
        <span className="px-3 text-[14px] tabular-nums text-text-2">{t("adhkar.itemOf", { i: n(i + 1), total: n(items.length) })}</span>
        <Button variant="ghost" size="sm" icon={<X size={18} strokeWidth={1.5} />} onClick={onClose}>
          {t("adhkar.exit")}
        </Button>
      </div>
      <div key={d.id} className="flex min-h-0 flex-1 justify-center overflow-y-auto px-6">
        <p className="my-auto py-2 max-w-[680px] text-center font-naskh leading-[2] text-text" style={{ fontSize: Math.max(display.size, 24) }} lang="ar" dir="rtl">
          {d.text}
        </p>
      </div>
      <div className="flex items-center justify-center gap-6 pb-8" onClick={(e) => e.stopPropagation()}>
        <IconButton label={t("common.previous")} onClick={() => go(-1)} disabled={i === 0}>
          <Prev {...ICON} />
        </IconButton>
        <Counter size={160} count={count} total={d.count} onTap={countOne} onUndo={undo} label={t("adhkar.count", { done: n(count), total: n(d.count) })} />
        <IconButton label={t("common.next")} onClick={() => go(1)} disabled={i === items.length - 1}>
          <Next {...ICON} />
        </IconButton>
      </div>
      <p className="sr-only" aria-live="polite">
        {t("adhkar.count", { done: n(count), total: n(d.count) })}
      </p>
    </div>
  );
}

function DisplaySheet({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const d = useAdhkarDisplay();
  return (
    <Sheet open={open} onOpenChange={onOpenChange} variant="side" title={t("adhkar.display")}>
      <p className="mt-2 flex justify-between text-[14px] font-medium text-text-2">
        <span>{t("settings.textSize")}</span>
        <span className="tabular-nums">{n(d.size)}</span>
      </p>
      <Slider label={t("settings.textSize")} value={d.size} min={18} max={36} step={2} onChange={(v) => d.set({ size: v })} dir={lang === "ar" ? "rtl" : "ltr"} />
      <div className="mt-2 divide-y divide-border">
        <Switch label={t("adhkar.showTranslation")} hint={lang === "en" ? undefined : t("adhkar.translationIn")} checked={d.translation ?? lang !== "ar"} onChange={(v) => d.set({ translation: v })} />
        <Switch label={t("adhkar.showVirtue")} checked={d.virtue} onChange={(v) => d.set({ virtue: v })} />
        <Switch label={t("adhkar.showSource")} checked={d.source} onChange={(v) => d.set({ source: v })} />
        <Switch label={t("adhkar.autoAdvance")} checked={d.autoAdvance} onChange={(v) => d.set({ autoAdvance: v })} />
      </div>
    </Sheet>
  );
}

/** The chosen chip in sight: five don't fit a narrow phone. */
const showChosen = (row: HTMLElement | null) => row?.querySelector('[aria-checked="true"]')?.scrollIntoView({ inline: "nearest", block: "nearest" });

export default function AdhkarCategory() {
  const { slug = "" } = useParams();
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const counts = useTodayCounts();
  const reset = useAdhkar((s) => s.resetCategory);
  const autoAdvance = useAdhkarDisplay((s) => s.autoAdvance);
  const [focus, setFocus] = useState(false);
  const mobile = useIsMobile();
  const [displayOpen, setDisplayOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const core = CORE.find((c) => c.slug === slug);
  const hisnId = core?.hisn ?? (slug.startsWith("hisn-") ? Number(slug.slice(5)) : null);
  const hisn = useHisnChapter(hisnId && Number.isFinite(hisnId) ? hisnId : null, lang);

  const after = useAfterPrayer();
  // What the counts are kept under: the category, or the prayer these are said after.
  const track = slug === "after-prayer" ? after.trackOf(after.prayer) : slug;

  if (!core && hisnId == null) return <NotFound />;

  const cat =
    slug === "morning" || slug === "evening"
      ? bundledCategory(slug, lang, t(core!.key))
      : hisn.data
        ? { slug, title: core ? t(core.key) : hisn.data.title, items: hisn.data.items, attribution: t("adhkar.hisnSource") }
        : null;

  const doneOf = (of: string) => (cat ? cat.items.filter((d) => (counts[`${of}:${d.id}`] ?? 0) >= d.count).length : 0);
  const done = doneOf(track);
  const complete = !!cat && cat.items.length > 0 && done === cat.items.length;

  // Finished one: bring the next unfinished dhikr into view (setting "Move to the next dhikr").
  const next = (after: string) => {
    if (!cat || !autoAdvance) return;
    const i = cat.items.findIndex((d) => d.id === after);
    const target = cat.items.slice(i + 1).find((d) => (useAdhkar.getState().counts[`${track}:${d.id}`] ?? 0) < d.count);
    if (!target) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("reduce-motion");
    setTimeout(() => document.getElementById(`dhikr-${target.id}`)?.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" }), 350);
  };
  const share = async () => {
    const url = location.href;
    if (navigator.share) await navigator.share({ title: cat?.title, url }).catch(() => {});
    else {
      await navigator.clipboard.writeText(url);
      toast(t("common.copied"));
    }
  };
  const evening = slug === "morning";
  // Beside the title on wide screens, in the app bar on phones.
  const actions = (
    <>
      {!mobile && (
        <IconButton label={t("adhkar.focus")} onClick={() => setFocus(true)}>
          <Maximize2 {...ICON} />
        </IconButton>
      )}
      <IconButton label={t("adhkar.display")} onClick={() => setDisplayOpen(true)}>
        <Type {...ICON} />
      </IconButton>
      <Menu.Root>
        <Menu.Trigger asChild>
          <IconButton label={t("reader.more")}>
            <MoreHorizontal {...ICON} />
          </IconButton>
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Content align="end" sideOffset={4} className={MENU}>
            <Menu.Item className={MENU_ITEM} onSelect={share}>
              <Share2 size={20} strokeWidth={1.5} aria-hidden="true" />
              {t("reader.share")}
            </Menu.Item>
            <Menu.Separator className={MENU_SEPARATOR} />
            <Menu.Item className={MENU_ITEM_DANGER} disabled={done === 0} onSelect={() => setConfirmReset(true)}>
              <RotateCcw size={20} strokeWidth={1.5} aria-hidden="true" />
              {t("adhkar.resetToday")}
            </Menu.Item>
          </Menu.Content>
        </Menu.Portal>
      </Menu.Root>
    </>
  );

  return (
    <section className="page mx-auto max-w-[var(--w-reading)]">
      {cat && <title>{`${cat.title} · ${t("adhkar.titleTail")} · ${t("site.name")}`}</title>}
      {cat && <meta name="description" content={t("adhkar.categoryMetaDescription", { title: cat.title })} />}
      <BackLink to="/adhkar" label={t("nav.adhkar")} />
      <PageHeader
        title={cat?.title ?? <span className="skeleton inline-block h-9 w-48" />}
        actions={!mobile && cat && <div className="-me-2 flex">{actions}</div>}
      />
      {cat && <AppBarActions>{actions}</AppBarActions>}
      {cat && (
        <div className="sticky-bar flex items-center gap-4 py-2 md:py-3">
          <span className={`shrink-0 text-[14px] tabular-nums ${complete ? "text-success" : "text-text-2"}`} aria-live="polite">
            {done ? t("adhkar.progressCompleted", { done: n(done), total: n(cat.items.length) }) : t("adhkar.dhikrCount", { count: cat.items.length, n: n(cat.items.length) })}
          </span>
          <ProgressBar value={(done / Math.max(1, cat.items.length)) * 100} label={cat.title} className="flex-1" />
          {mobile && cat.items.length > 0 && (
            <Button variant="tonal" size="sm" icon={<Maximize2 />} onClick={() => setFocus(true)}>
              {t("adhkar.focusShort")}
            </Button>
          )}
        </div>
      )}

      {/* After which prayer: the last one, or another whose adhkar were missed. */}
      {cat && slug === "after-prayer" && (
        <div key={after.prayer} ref={showChosen}>
          <ChipRow label={t("adhkar.whichPrayer")} className="mt-4 -mx-4 px-4">
            {after.prayers.map((p) => {
              const said = doneOf(after.trackOf(p)) === cat.items.length;
              return (
                <Chip key={p} role="radio" selected={after.prayer === p} onClick={() => after.choose(p)}>
                  {t(p === "Dhuhr" && new Date().getDay() === 5 ? "prayer.jumuah" : `prayer.${p.toLowerCase()}`)}
                  {said && <CircleCheck size={16} strokeWidth={1.75} className="text-accent" aria-hidden="true" />}
                  {said && <span className="sr-only">{t("adhkar.doneToday")}</span>}
                </Chip>
              );
            })}
          </ChipRow>
        </div>
      )}

      {!cat && hisn.isPending && (
        <div className="ledger mt-4 grid-cols-1" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="space-y-3 p-4 md:p-5">
              <div className="skeleton h-5 w-full" />
              <div className="skeleton h-5 w-4/5" />
              <div className="skeleton ms-auto h-14 w-14 !rounded-full" />
            </div>
          ))}
        </div>
      )}
      {hisn.isError && !cat && <LoadErrorOrOffline onRetry={() => hisn.refetch()} offlineKey="offline.hisnNotSaved" />}

      {cat && (
        <div className="mt-4">
          {/* One ruled column: each dhikr is a cell; done ones fold into a single line. */}
          <div className="ledger grid-cols-1">
            {cat.items.map((d) => (
              <DhikrCard key={`${track}:${d.id}`} d={d} slug={track} count={counts[`${track}:${d.id}`] ?? 0} onDone={() => next(d.id)} />
            ))}
          </div>
          {complete && (
            <div className="card mt-6 p-4 md:p-5 text-center" role="status">
              <Check size={28} strokeWidth={1.75} className="mx-auto text-success" aria-hidden="true" />
              <p className="mt-3 text-[length:var(--fs-heading)] font-semibold">{t("adhkar.completeTitle", { title: cat.title })}</p>
              {evening && <p className="mt-1 text-[15px] text-text-2">{t("home.eveningAtAsr")}</p>}
              <Link to="/adhkar" className={buttonClass("secondary", "md", "mt-5")}>
                {t("adhkar.backToAll")}
              </Link>
            </div>
          )}
          <p className="pt-4 text-[13px] text-text-3">{cat.attribution}</p>
          <p className="text-[13px] text-text-3">
            <Undo2 size={14} strokeWidth={1.5} className="me-1 inline align-[-2px]" aria-hidden="true" />
            {t("adhkar.undoHint")}
          </p>
        </div>
      )}

      {focus && cat && <FocusMode items={cat.items} slug={track} counts={counts} onClose={() => setFocus(false)} />}
      <DisplaySheet open={displayOpen} onOpenChange={setDisplayOpen} />
      <ConfirmSheet
        open={confirmReset}
        onOpenChange={setConfirmReset}
        danger
        title={t("adhkar.resetToday")}
        confirmLabel={t("adhkar.reset")}
        onConfirm={() => {
          reset(track);
          setConfirmReset(false);
        }}
      >
        {t("adhkar.resetConfirm", { title: slug === "after-prayer" ? `${cat?.title ?? ""} (${t(`prayer.${after.prayer.toLowerCase()}`)})` : (cat?.title ?? "") })}
      </ConfirmSheet>
    </section>
  );
}
