import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import * as Dropdown from "@radix-ui/react-dropdown-menu";
import { Bookmark, BookOpen, Copy, Image, Link2, MoreHorizontal, NotebookPen, Play } from "lucide-react";
import { IconButton, ICON } from "@/components/ui/IconButton";
import { toast } from "@/components/ui/Toast";
import { useLibrary } from "@/features/library/store";
import { playSurah } from "@/features/player/engine";
import { useNumber } from "@/lib/format";
import { useReaderUi } from "./readerUi";

/** Hover-capable pointer (mouse/trackpad): inline icons. Otherwise (phones, tablets): a "⋯" menu. */
const HOVER = typeof window !== "undefined" ? matchMedia("(hover: hover) and (pointer: fine)") : ({ matches: true } as MediaQueryList);

export interface AyahRef {
  surah: number;
  ayah: number;
  key: string;
  text: string;
  surahName: string;
}

export function useAyahActions(a: AyahRef) {
  const { t } = useTranslation();
  const { n } = useNumber();
  const bookmarked = useLibrary((s) => s.bookmarks.some((b) => b.key === a.key));
  const hasNote = useLibrary((s) => !!s.notes[a.key]);
  const toggleBookmark = useLibrary((s) => s.toggleBookmark);
  const ui = useReaderUi((s) => s.set);
  const url = `${location.origin}/surah/${a.surah}/${a.ayah}`;

  return [
    { id: "play", label: t("reader.playFrom"), icon: Play, run: () => void playSurah(a.surah, a.ayah) },
    {
      id: "bookmark",
      label: bookmarked ? t("reader.unbookmark") : t("reader.bookmark"),
      icon: Bookmark,
      active: bookmarked,
      run: () => {
        toggleBookmark(a.key);
        toast(bookmarked ? t("reader.unbookmarked") : t("reader.bookmarked"));
      },
    },
    { id: "note", label: t("reader.note"), icon: NotebookPen, active: hasNote, run: () => ui({ noteKey: a.key }) },
    {
      id: "copy",
      label: t("reader.copy"),
      icon: Copy,
      run: async () => {
        await navigator.clipboard.writeText(`${a.text} [${a.surahName}: ${n(a.ayah)}]`);
        toast(t("reader.copied"));
      },
    },
    {
      id: "share",
      label: t("reader.share"),
      icon: Link2,
      run: async () => {
        if (navigator.share) {
          try {
            await navigator.share({ title: `${a.surahName}: ${a.ayah}`, url });
          } catch {
            /* cancelled */
          }
        } else {
          await navigator.clipboard.writeText(url);
          toast(t("hero.copied"));
        }
      },
    },
    { id: "image", label: t("reader.image"), icon: Image, run: () => ui({ imageKey: a.key }) },
    { id: "tafsir", label: t("hero.tafsir"), icon: BookOpen, run: () => ui({ tafsirKey: a.key }) },
  ];
}

/**
 * Light placeholder rendered for every ayah: the full action set (8 buttons with tooltips)
 * mounts only for the ayah being hovered, focused or tapped. Keeps long surahs fast.
 */
export function AyahActionsPlaceholder({ onActivate }: { onActivate: (how: "menu" | "focus") => void }) {
  const { t } = useTranslation();
  return (
    <div className="mt-3 flex h-10 items-center justify-end">
      <button
        type="button"
        aria-label={t("reader.actions")}
        title={t("reader.actions")}
        className="inline-flex h-10 w-10 items-center justify-center text-muted hover:text-ink hoverable:sr-only hoverable:focus:not-sr-only"
        onClick={() => onActivate("menu")}
        onFocus={() => HOVER.matches && onActivate("focus")}
      >
        <MoreHorizontal {...ICON} />
      </button>
    </div>
  );
}

/** Desktop: icons revealed on hover/focus. Mobile: one "more" menu. */
export function AyahActions({ ayah, initial }: { ayah: AyahRef; initial?: "menu" | "focus" | null }) {
  const { t } = useTranslation();
  const actions = useAyahActions(ayah);
  const rowRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (initial === "focus") rowRef.current?.querySelector<HTMLElement>("button")?.focus();
  }, [initial]);
  const isMobile = !HOVER.matches;
  return (
    <div className="mt-3 flex h-10 items-center justify-end">
      <div ref={rowRef} className="hidden items-center opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100 hoverable:flex">
        {actions.map((a) => (
          <IconButton key={a.id} label={a.label} onClick={a.run} aria-pressed={a.active} className={a.active ? "text-accent" : ""}>
            <a.icon {...ICON} size={18} fill={a.id === "bookmark" && a.active ? "currentColor" : "none"} />
          </IconButton>
        ))}
      </div>
      <Dropdown.Root defaultOpen={initial === "menu" && isMobile}>
        <Dropdown.Trigger asChild>
          <IconButton label={t("reader.actions")} className="hoverable:hidden">
            <MoreHorizontal {...ICON} />
          </IconButton>
        </Dropdown.Trigger>
        <Dropdown.Portal>
          <Dropdown.Content
            align="end"
            sideOffset={4}
            collisionPadding={12}
            className="surface z-50 max-h-[var(--radix-dropdown-menu-content-available-height)] min-w-48 overflow-y-auto py-1"
          >
            {actions.map((a) => (
              <Dropdown.Item
                key={a.id}
                onSelect={a.run}
                className={`flex cursor-pointer items-center gap-3 px-4 py-2.5 outline-none data-[highlighted]:text-accent ${a.active ? "text-accent" : "text-ink"}`}
              >
                <a.icon {...ICON} size={18} aria-hidden="true" />
                {a.label}
              </Dropdown.Item>
            ))}
          </Dropdown.Content>
        </Dropdown.Portal>
      </Dropdown.Root>
    </div>
  );
}
