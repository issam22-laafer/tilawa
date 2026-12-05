import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { SearchField, keepOpenWhileClearing } from "@/components/ui/SearchField";
import * as Dialog from "@radix-ui/react-dialog";
import { useUi } from "@/components/ui/uiStore";
import { useDebounced } from "@/lib/useDebounced";
import { useSearchItems, textQueryOf, type SearchItem } from "@/features/search/useSearchItems";

export function CommandPalette() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const open = useUi((s) => s.paletteOpen);
  const initial = useUi((s) => s.paletteQuery);
  const setOpen = useUi((s) => s.setPaletteOpen);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const dq = useDebounced(q, 350);
  const items = useSearchItems(q, open ? textQueryOf(dq) : "");

  useEffect(() => {
    if (open) {
      setQ(initial);
      setActive(0);
    }
  }, [open, initial]);


  function go(item: SearchItem) {
    setOpen(false);
    navigate(item.to);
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

  let lastGroup: string | null = null;

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[var(--backdrop)]" />
        <Dialog.Content
          onEscapeKeyDown={keepOpenWhileClearing}
          aria-describedby={undefined}
          className="surface fixed inset-x-4 top-[10vh] z-50 mx-auto flex max-h-[75vh] max-w-[560px] flex-col p-6"
        >
          <Dialog.Title className="sr-only">{t("nav.search")}</Dialog.Title>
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
          />
          <ul id="palette-list" role="listbox" className="-mx-2 mt-3 overflow-y-auto">
            {items.length === 0 && <li className="px-2 py-4 text-muted">{t("palette.noResults")}</li>}
            {items.map((it, i) => {
              const header = it.group !== lastGroup && it.group !== "ayah" ? it.group : null;
              lastGroup = it.group;
              return (
                <li key={it.id} role="presentation">
                  {header && (
                    <div className="px-2 pb-1 pt-4 text-[13px] text-muted">{t(`palette.${header}`)}</div>
                  )}
                  <div
                    id={`pi-${it.id}`}
                    role="option"
                    aria-selected={i === active}
                    onMouseEnter={() => setActive(i)}
                    onClick={() => go(it)}
                    className={`flex min-h-10 cursor-pointer items-baseline justify-between gap-4 rounded-[8px] px-2 py-2 ${
                      i === active ? "bg-ink/[.06] text-accent" : "text-ink"
                    }`}
                  >
                    <span
                      className={
                        it.group === "surahs" ? "font-display text-[20px] font-bold" : it.group === "text" && it.id !== "t-all" ? "quran-text text-[18px] leading-[1.9]" : ""
                      }
                      lang={it.group === "text" ? "ar" : undefined}
                    >
                      {it.title}
                    </span>
                    {it.meta && <span className="text-[13px] text-muted">{it.meta}</span>}
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 hidden text-[13px] text-faint sm:block">{t("palette.hint")}</p>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
