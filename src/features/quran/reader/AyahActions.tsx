import { useState, type ComponentType } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import * as Popover from "@radix-ui/react-popover";
import { Bookmark, BookOpen, ChevronDown, Copy, Eye, EyeOff, Flag, Image, Languages, Link2, Mic, NotebookPen, Play } from "lucide-react";
import { Sheet } from "@/components/ui/Sheet";
import { toast } from "@/components/ui/Toast";
import { useLibrary } from "@/features/library/store";
import { bookmarkAt, noteAt } from "@/features/library/savedAt";
import { playSurah } from "@/features/player/engine";
import { usePlayer } from "@/features/player/store";
import { useSettings } from "@/features/settings/store";
import { useNumber } from "@/lib/format";
import { useMediaQuery } from "@/lib/useMediaQuery";
import { useReaderUi } from "./readerUi";
import { ALL, useMemoReveal, warshMemoKey } from "./memo";
import { GradeRow } from "./MemoGrade";
import { open as recite } from "@/features/recite/store";
import { isAt, type WarshAyah, warshToCopy } from "@/lib/warsh";
import { afterClose } from "@/components/ui/Sheet";
import { POPOVER } from "@/components/ui/menuStyle";

export interface AyahRef {
  surah: number;
  ayah: number;
  key: string;
  text: string;
  surahName: string;
  /** The last ayah of the surah in Hafs, and its number of words: what reciting aloud goes by. */
  end: { ayah: number; words: number };
  /** First translation shown for this ayah, if any (for "copy with translation"). */
  translation?: string;
  /** Reading Warsh: `ayah` and `text` are its own; the key, and everything saved, go by its place among the Hafs numbers. */
  warsh?: WarshAyah;
  /** A translation can show under it: in the view ayah by ayah, not on the pages of the mushaf. */
  translatable: boolean;
}

interface Action {
  id: string;
  label: string;
  icon: ComponentType<{ size?: number; strokeWidth?: number; className?: string; fill?: string; "aria-hidden"?: boolean }>;
  active?: boolean;
  run: () => void | Promise<void>;
}

/** The text of an ayah as it is copied and shared. */
const toCopy = (a: AyahRef) => (a.warsh ? warshToCopy(a.text) : a.text);

/** The ayah actions, shared by the action sheet and the mushaf/word popovers. */
export function useAyahActions(a: AyahRef): Action[] {
  const { t } = useTranslation();
  const { n } = useNumber();
  const at = { surah: a.surah, ayah: a.ayah, warsh: a.warsh };
  const bookmarked = useLibrary((s) => !!bookmarkAt(s, at));
  const noteKey = useLibrary((s) => noteAt(s, at));
  const hasNote = !!noteKey;
  const toggleBookmark = useLibrary((s) => s.toggleBookmark);
  const hafs = a.warsh?.from ?? a.ayah;
  const marked = useLibrary((s) => s.readingMark?.surah === a.surah && (a.warsh ? isAt(a.warsh, s.readingMark.ayah) : Math.floor(s.readingMark.ayah) === hafs));
  const setReadingMark = useLibrary((s) => s.setReadingMark);
  const showTranslation = useSettings((s) => s.showTranslation && s.translations.length > 0);
  const ui = useReaderUi((s) => s.set);
  const navigate = useNavigate();
  const url = `${location.origin}/surah/${a.surah}/${a.warsh?.at ?? hafs}`;

  const actions: Action[] = [
    { id: "play", label: t("reader.playFrom"), icon: Play, run: () => void playSurah(a.surah, hafs, { warshAyah: a.warsh?.ayah }) },
    { id: "recite", label: t("recite.fromHere"), icon: Mic, run: () => recite({ surah: a.surah, from: hafs, to: a.end.ayah }, a.end.words) },
    {
      // Memorization from this ayah: mode on, the repeat range starts here, the panel opens.
      id: "memo",
      label: t("memo.testFromHere"),
      icon: EyeOff,
      run: () => {
        const repeat = usePlayer.getState().repeat;
        usePlayer.getState().set({ repeat: { ...repeat, surah: a.surah, from: a.ayah, to: Math.max(repeat.surah === a.surah ? repeat.to : 0, a.ayah + 4) } });
        useSettings.getState().set({ hideText: true });
        ui({ memoOpen: true, memoFrom: a.ayah });
      },
    },
    {
      id: "bookmark",
      label: bookmarked ? t("reader.unbookmark") : t("reader.bookmark"),
      icon: Bookmark,
      active: bookmarked,
      run: () => {
        const was = bookmarkAt(useLibrary.getState(), at);
        const { putBack } = useLibrary.getState();
        toggleBookmark(was?.key ?? a.key);
        // Saved → offer the list; removed → offer undo.
        if (was) toast(t("reader.unbookmarked"), { action: { label: t("common.undo"), run: () => putBack({ bookmark: was }) } });
        else toast(t("reader.bookmarked"), { action: { label: t("reader.viewSaved"), run: () => navigate("/library?tab=saved") } });
      },
    },
    {
      id: "mark",
      label: marked ? t("reader.unmark") : t("reader.markHere"),
      icon: Flag,
      active: marked,
      run: () => {
        const before = useLibrary.getState().readingMark;
        setReadingMark(marked ? null : { surah: a.surah, ayah: a.warsh?.at ?? hafs });
        const undo = { label: t("common.undo"), run: () => useLibrary.setState({ readingMark: before }) };
        toast(marked ? t("reader.unmarked") : t("reader.marked", { place: `${a.surahName} ${n(a.ayah)}` }), { action: undo });
      },
    },
    { id: "tafsir", label: t("hero.tafsir"), icon: BookOpen, run: () => ui({ tafsirRequest: a.warsh ? `${a.surah}:${a.warsh.to}` : a.key }) },
  ];
  if (!showTranslation && a.translatable)
    actions.push({
      id: "translation",
      label: t("reader.translationAction"),
      icon: Languages,
      run: () => {
        // The one chosen before shows at once; the list is there to choose another.
        useSettings.getState().set({ showTranslation: true });
        ui({ translationsOpen: true });
      },
    });
  actions.push(
    { id: "share", label: t("reader.share"), icon: Link2, run: () => shareLink(url, `${a.surahName}: ${n(a.ayah)}`, t("hero.copied")) },
    { id: "image", label: t("reader.image"), icon: Image, run: () => ui({ imageKey: a.key }) },
    { id: "note", label: hasNote ? t("reader.editNote") : t("reader.note"), icon: NotebookPen, active: hasNote, run: () => ui({ noteKey: noteKey ?? a.key }) },
  );
  return actions;
}

async function shareLink(url: string, title: string, copiedLabel: string) {
  if (navigator.share) {
    try {
      await navigator.share({ title, url });
      return;
    } catch {
      return; // cancelled
    }
  }
  await navigator.clipboard.writeText(url);
  toast(copiedLabel);
}

/** "نسخ" with its three forms. */
function CopyRow({ a, onDone, rowClass }: { a: AyahRef; onDone: () => void; rowClass: string }) {
  const text = toCopy(a);
  const { t } = useTranslation();
  const { n } = useNumber();
  const [open, setOpen] = useState(false);
  const ref = `[${a.surahName}: ${n(a.ayah)}${a.warsh ? `، ${t("reader.riwayaOf_warsh")}` : ""}]`;
  const copy = async (what: string) => {
    await navigator.clipboard.writeText(what);
    onDone();
    toast(t("reader.copiedAyah"));
  };
  const sub = "flex min-h-11 w-full items-center ps-9 text-start text-[15px] text-muted hover:text-ink";
  return (
    <li>
      <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className={rowClass}>
        <Copy size={20} strokeWidth={1.6} aria-hidden="true" className="shrink-0" />
        <span className="flex-1">{t("reader.copy")}</span>
        <ChevronDown size={16} strokeWidth={1.6} className={`text-muted transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      {open && (
        <div className="border-b border-rule pb-1">
          <button type="button" className={sub} onClick={() => void copy(text)}>
            {t("reader.copyText")}
          </button>
          <button type="button" className={sub} onClick={() => void copy(`${text} ${ref}`)}>
            {t("reader.copyWithRef")}
          </button>
          {a.translation && (
            <button type="button" className={sub} onClick={() => void copy(`${text} ${ref}\n\n${a.translation}`)}>
              {t("reader.copyWithTranslation")}
            </button>
          )}
        </div>
      )}
    </li>
  );
}

/** In memorization mode the sheet starts with the ayah's own steps: show it, then grade it (the mushaf's way in). */
function MemoActions({ a, onDone, rowClass }: { a: AyahRef; onDone: () => void; rowClass: string }) {
  const { t } = useTranslation();
  const reveal = useMemoReveal((s) => s.reveal);
  const memoKey = a.warsh ? warshMemoKey(a.surah, a.warsh.ayah) : a.key;
  const shownAll = useMemoReveal((s) => (s.shown[memoKey] ?? 0) >= ALL);
  return (
    <div className="border-b border-rule pb-3">
      {!shownAll && (
        <button type="button" className={rowClass} onClick={() => reveal(memoKey, ALL)}>
          <Eye size={20} strokeWidth={1.6} aria-hidden="true" className="shrink-0" />
          {t("memo.revealAyah")}
        </button>
      )}
      <GradeRow verseKey={a.warsh ? `${a.surah}:${a.warsh.from}` : a.key} to={a.warsh?.to} onGraded={onDone} className="pt-3" />
    </div>
  );
}

/** What a reader does most with an ayah: four large buttons on top of the sheet, the rest listed below. */
const QUICK = ["play", "tafsir", "bookmark", "share"];
const OPENS = ["tafsir", "note", "image", "memo", "translation", "recite"];

export function AyahActionList({ a, onDone, quick = false }: { a: AyahRef; onDone: () => void; quick?: boolean }) {
  const all = useAyahActions(a);
  const actions = quick ? all.filter((x) => !QUICK.includes(x.id)) : all;
  // What opens a panel waits until the menu has given its place in the history back: one Back closes the panel, and the
  // next leaves the page.
  const choose = (x: Action) => {
    const later = OPENS.includes(x.id) && (history.state as { sheet?: number } | null)?.sheet != null;
    onDone();
    if (later) afterClose(() => void x.run());
    else void x.run();
  };
  const memoOn = useSettings((s) => s.hideText);
  const row = "flex min-h-12 w-full items-center gap-3 border-b border-rule text-start text-[16px] hover:text-accent";
  // Order: listen · save · tafsir · (translation) · copy · share · image · note
  const first = ["play", "bookmark", "tafsir", "translation"];
  // Already memorizing: "test from here" would only reopen the panel.
  const shown = memoOn ? actions.filter((x) => x.id !== "memo") : actions;
  const item = (x: Action) => (
    <li key={x.id}>
      <button
        type="button"
        onClick={() => {
          choose(x);
        }}
        className={`${row} ${x.active ? "text-accent" : ""}`}
      >
        <x.icon size={20} strokeWidth={1.6} aria-hidden={true} className="shrink-0" fill={x.id === "bookmark" && x.active ? "currentColor" : "none"} />
        {x.label}
      </button>
    </li>
  );
  return (
    <>
      {quick && (
        <ul className="grid grid-cols-4 gap-2 pb-2">
          {QUICK.map((id) => all.find((x) => x.id === id)!).map((x) => (
            <li key={x.id}>
              <button
                type="button"
                onClick={() => {
                  choose(x);
                }}
                className={`press flex h-full min-h-[76px] w-full flex-col items-center justify-start gap-1.5 rounded-[var(--r-md)] px-1 pt-3 pb-2 text-center text-[13px] leading-tight ${x.active ? "bg-accent-tint text-on-tint" : "bg-surface-2 text-text"}`}
              >
                <x.icon size={22} strokeWidth={1.6} aria-hidden={true} className="shrink-0 text-accent" fill={x.id === "bookmark" && x.active ? "currentColor" : "none"} />
                {x.label}
              </button>
            </li>
          ))}
        </ul>
      )}
      {memoOn && <MemoActions a={a} onDone={onDone} rowClass={row} />}
      <ul>
        {shown.filter((x) => first.includes(x.id)).map(item)}
        <CopyRow a={a} onDone={onDone} rowClass={row} />
        {shown.filter((x) => !first.includes(x.id)).map(item)}
      </ul>
    </>
  );
}

/** Ayah action sheet: bottom sheet on phones/touch/short screens, a popover anchored to the button on desktop. */
export function AyahSheet({ resolve }: { resolve: (key: string) => AyahRef | null }) {
  const { t } = useTranslation();
  const { n } = useNumber();
  const sheet = useReaderUi((s) => s.sheet);
  const set = useReaderUi((s) => s.set);
  const asSheet = useMediaQuery("(max-width: 767px), (max-height: 520px), (pointer: coarse)");
  const a = sheet ? resolve(sheet.key) : null;
  const close = () => set({ sheet: null });
  const title = a ? `${a.surahName} · ${t("reader.ayahN", { n: n(a.ayah) })}` : "";

  if (asSheet || !sheet?.rect)
    return (
      <Sheet open={!!a} onOpenChange={(o) => !o && close()} variant="center" title={title}>
        {a && <AyahActionList a={a} onDone={close} quick />}
      </Sheet>
    );

  const virtualRef = { current: { getBoundingClientRect: () => sheet.rect! } };
  return (
    <Popover.Root open={!!a} onOpenChange={(o) => !o && close()}>
      <Popover.Anchor virtualRef={virtualRef} />
      <Popover.Portal>
        <Popover.Content
          side="bottom"
          align="start"
          sideOffset={6}
          collisionPadding={12}
          aria-label={title}
          className={`${POPOVER} w-72 !px-4 !pt-3 !pb-1`}
        >
          <p className="pb-1 text-[13px] text-muted">{title}</p>
          {a && <AyahActionList a={a} onDone={close} />}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
