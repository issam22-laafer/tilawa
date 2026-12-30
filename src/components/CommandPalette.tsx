import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { SearchField, keepOpenWhileClearing } from "@/components/ui/SearchField";
import * as Dialog from "@radix-ui/react-dialog";
import { CornerDownLeft, EyeOff, Languages, MapPin, Palette, Play } from "lucide-react";
import { useUi } from "@/components/ui/uiStore";
import { useDebounced } from "@/lib/useDebounced";
import { normalizeArabic } from "@/lib/arabic-normalize";
import { useSearchItems, textQueryOf, type SearchItem } from "@/features/search/useSearchItems";
import { resolveTheme, useSettings, type Lang, type Theme } from "@/features/settings/store";
import { usePlayer } from "@/features/player/store";
import { toggle } from "@/features/player/engine";
import { useBackCloses } from "@/components/ui/Sheet";
import { useMediaQuery } from "@/lib/useMediaQuery";

type PaletteItem = (SearchItem | { id: string; group: "actions" | "recent"; title: string; family?: string; meta?: string; to?: string; run?: () => void; icon?: typeof Play }) & {
  run?: () => void;
  icon?: typeof Play;
};

const RECENT_KEY = "rahiquna-palette-recent";
const readRecent = (): { id: string; title: string; family?: string; to: string }[] => {
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
    return Array.isArray(kept) ? kept : [];
  } catch {
    return [];
  }
};

const THEMES: Theme[] = ["light", "sepia", "dark"];
const LANG_ORDER: Lang[] = ["ar", "en", "fr"];

/**
 * Ctrl K / ⌘K (and "/"): a 640px dialog 15% from the top. Groups: Go to, Surahs, Ayah references, the Quran
 * text, Actions (theme, language, city, resume audio, memorization) and Recent. An ARIA combobox + listbox:
 * Up/Down move, Enter opens, Esc closes, hover sets the active row.
 */
export function CommandPalette() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const open = useUi((s) => s.paletteOpen);
  const initial = useUi((s) => s.paletteQuery);
  const setOpen = useUi((s) => s.setPaletteOpen);
  // Like every sheet: on phones the Back button closes it first.
  useBackCloses(open, useMediaQuery("(max-width: 767px)"), () => setOpen(false));
  const setCityOpen = useUi((s) => s.setCityOpen);
  const settings = useSettings();
  const loaded = usePlayer((s) => s.status !== "idle" && s.surah != null);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const dq = useDebounced(q, 250);
  const found = useSearchItems(q, open ? textQueryOf(dq) : "");

  useEffect(() => {
    if (open) {
      setQ(initial);
      setActive(0);
    }
  }, [open, initial]);

  const items = useMemo<PaletteItem[]>(() => {
    const nq = normalizeArabic(q.trim()).toLowerCase();
    const actions: PaletteItem[] = [
      {
        id: "a-theme",
        group: "actions",
        icon: Palette,
        title: t("palette.actTheme"),
        // From the theme on screen ("system" is light or dark), so the first use always changes something.
        run: () => settings.setTheme(THEMES[(THEMES.indexOf(resolveTheme(settings.theme)) + 1) % THEMES.length]),
      },
      {
        id: "a-lang",
        group: "actions",
        icon: Languages,
        title: t("palette.actLang"),
        run: () => settings.setLang(LANG_ORDER[(LANG_ORDER.indexOf(settings.lang) + 1) % LANG_ORDER.length]),
      },
      { id: "a-city", group: "actions", icon: MapPin, title: t("palette.actCity"), run: () => setCityOpen(true) },
      ...(loaded ? [{ id: "a-audio", group: "actions" as const, icon: Play, title: t("palette.actAudio"), run: () => toggle() }] : []),
      { id: "a-memo", group: "actions", icon: EyeOff, title: t("palette.actMemo"), to: "/continue?memo=1" },
    ];
    const matchedActions = nq ? actions.filter((a) => normalizeArabic(a.title).toLowerCase().includes(nq)) : [];
    if (!nq) {
      const recent: PaletteItem[] = readRecent().map((r) => ({ ...r, id: `r-${r.id}`, group: "recent" }));
      return [...recent, ...actions, ...found.filter((f) => f.group === "pages")];
    }
    return [...found.filter((f) => f.group !== "pages"), ...matchedActions, ...found.filter((f) => f.group === "pages")];
  }, [q, found, t, settings, loaded, setCityOpen]);

  function go(item: PaletteItem) {
    setOpen(false);
    if (item.to) {
      if (item.group !== "actions" && item.group !== "recent") {
        const list = [{ id: item.id, title: item.title, family: item.family, to: item.to }, ...readRecent().filter((r) => r.id !== item.id)].slice(0, 5);
        localStorage.setItem(RECENT_KEY, JSON.stringify(list));
      }
      navigate(item.to);
    } else item.run?.();
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, items.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && items[active]) {
      e.preventDefault();
      go(items[active]);
    }
  }

  // Keep the active row in view.
  useEffect(() => {
    document.getElementById(`pi-${items[active]?.id}`)?.scrollIntoView({ block: "nearest" });
  }, [active, items]);

  let lastGroup: string | null = null;

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="sheet-backdrop fixed inset-0 z-[70] bg-[var(--backdrop)]" />
        <Dialog.Content
          onEscapeKeyDown={keepOpenWhileClearing}
          aria-describedby={undefined}
          className="float-panel fixed inset-x-4 top-[15vh] z-[70] mx-auto flex max-h-[70vh] max-w-[640px] flex-col overflow-hidden rounded-[var(--r-xl)] border border-border bg-surface shadow-2 outline-none"
        >
          <Dialog.Title className="sr-only">{t("nav.search")}</Dialog.Title>
          <div className="border-b border-border p-2">
            <SearchField
              autoFocus
              size="lg"
              value={q}
              onValueChange={(v) => {
                setQ(v);
                setActive(0);
              }}
              onKeyDown={onKeyDown}
              label={t("nav.search")}
              placeholder={t("palette.placeholder")}
              role="combobox"
              aria-expanded="true"
              aria-controls="palette-list"
              aria-activedescendant={items[active] ? `pi-${items[active].id}` : undefined}
              onRecite={() => setOpen(false)}
              className="!h-14 !border-transparent !shadow-none"
            />
          </div>
          <ul id="palette-list" role="listbox" aria-label={t("nav.search")} className="min-h-0 flex-1 overflow-y-auto p-2">
            {!q && (
              <li role="presentation" className="flex flex-wrap items-center gap-2 px-2 pt-1 pb-2 text-[13px] text-text-3">
                <span>{t("palette.try")}</span>
                {["kahf", "2:255", t("palette.hintMorning")].map((h) => (
                  <button key={h} type="button" onClick={() => setQ(h)} className="rounded-[var(--r-sm)] border border-border px-2 py-0.5 text-text-2 hover:bg-surface-2 pointer-coarse:min-h-11 pointer-coarse:px-3" dir="auto">
                    {h}
                  </button>
                ))}
              </li>
            )}
            {items.length === 0 && <li className="px-3 py-6 text-center text-text-2">{t("palette.noResults")}</li>}
            {items.map((it, i) => {
              const header = it.group !== lastGroup ? it.group : null;
              lastGroup = it.group;
              const Icon = it.icon;
              return (
                <li key={it.id} role="presentation">
                  {header && <div className="px-3 pb-1 pt-3 text-[13px] font-medium text-text-3">{t(`palette.${header}`)}</div>}
                  <div
                    id={`pi-${it.id}`}
                    role="option"
                    aria-selected={i === active}
                    onMouseEnter={() => setActive(i)}
                    onClick={() => go(it)}
                    className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-[var(--r-md)] px-3 py-2 ${i === active ? "bg-surface-2" : ""}`}
                  >
                    {Icon && <Icon size={20} strokeWidth={1.5} className="shrink-0 text-text-2" aria-hidden="true" />}
                    <span
                      className={`min-w-0 flex-1 truncate ${it.group === "surahs" ? "font-quran text-[20px] leading-[1.6]" : it.group === "text" && it.id !== "t-all" ? "quran-text text-[18px] leading-[1.9]" : "text-[15px]"} text-text`}
                      lang={it.group === "text" || it.group === "surahs" ? "ar" : undefined}
                      dir={it.group === "text" || it.group === "surahs" ? "rtl" : undefined}
                      style={{ fontFamily: it.family }}
                    >
                      {it.title}
                    </span>
                    {it.meta && <span className="shrink-0 text-[13px] text-text-3">{it.meta}</span>}
                    {i === active && <CornerDownLeft size={16} strokeWidth={1.5} className="shrink-0 text-text-3 max-sm:hidden" aria-hidden="true" />}
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="hidden border-t border-border px-4 py-2 text-[13px] text-text-3 sm:block">{t("palette.hint")}</p>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
