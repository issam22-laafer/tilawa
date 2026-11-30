import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import * as Dialog from "@radix-ui/react-dialog";
import { Search } from "lucide-react";
import { useUi } from "@/components/ui/uiStore";
import { ICON } from "@/components/ui/IconButton";
import { useChapters, useJuzs, useQuranSearch } from "@/lib/api/quran";
import { useDebounced } from "@/lib/useDebounced";
import { normalizeArabic } from "@/lib/arabic-normalize";
import { useNumber } from "@/lib/format";

interface Item {
  id: string;
  group: "ayah" | "surahs" | "juzs" | "text" | "pages";
  title: string;
  meta?: string;
  to: string;
}

const toLatinDigits = (s: string) => s.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));

export function CommandPalette() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { n } = useNumber();
  const open = useUi((s) => s.paletteOpen);
  const initial = useUi((s) => s.paletteQuery);
  const setOpen = useUi((s) => s.setPaletteOpen);
  const { data: chapters } = useChapters();
  const { data: juzs } = useJuzs();
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const dq = useDebounced(q, 350);
  // Ayah text search only for real Arabic words (not numbers or references).
  const textQuery = /[\u0621-\u064A]{3,}/.test(dq) ? dq.trim() : "";
  const textSearch = useQuranSearch(open ? textQuery : "");

  useEffect(() => {
    if (open) {
      setQ(initial);
      setActive(0);
    }
  }, [open, initial]);


  const items = useMemo<Item[]>(() => {
    const raw = toLatinDigits(q.trim());
    const out: Item[] = [];
    if (!chapters) return out;

    const ref = raw.match(/^(\d{1,3})\s*[:：/.]\s*(\d{1,3})$/);
    if (ref) {
      const s = Number(ref[1]);
      const a = Number(ref[2]);
      const ch = chapters[s - 1];
      if (ch && a >= 1 && a <= ch.verses_count)
        out.push({
          id: `ayah-${s}-${a}`,
          group: "ayah",
          title: t("palette.goAyah", { surah: ch.name_arabic, ayah: n(a) }),
          to: `/surah/${s}/${a}`,
        });
    }

    const nq = normalizeArabic(raw);
    const surahs = chapters.filter((c) => {
      if (!nq) return true;
      if (/^\d+$/.test(nq)) return String(c.id) === nq;
      return normalizeArabic(c.name_arabic).includes(nq) || normalizeArabic(c.name_simple).includes(nq);
    });
    for (const c of surahs.slice(0, nq ? 20 : 8))
      out.push({
        id: `s-${c.id}`,
        group: "surahs",
        title: c.name_arabic,
        meta: `${n(c.id)} · ${c.name_simple}`,
        to: `/surah/${c.id}`,
      });

    const juzMatch = nq.match(/^(?:جزء|الجزء|juz|j)?\s*(\d{1,2})$/);
    if (juzs && juzMatch) {
      const j = juzs.find((x) => x.juz_number === Number(juzMatch[1]));
      if (j) {
        const [s, range] = Object.entries(j.verse_mapping)[0];
        out.push({
          id: `j-${j.juz_number}`,
          group: "juzs",
          title: t("index.juzName", { n: n(j.juz_number) }),
          to: `/surah/${s}/${range.split("-")[0]}`,
        });
      }
    }

    if (textQuery && textSearch.data) {
      for (const m of textSearch.data.matches.slice(0, 5)) {
        const ch = chapters[m.surah - 1];
        out.push({
          id: `t-${m.surah}-${m.ayah}`,
          group: "text",
          title: m.text.length > 90 ? `${m.text.slice(0, 90)}…` : m.text,
          meta: `${ch?.name_arabic ?? m.surah} · ${n(m.ayah)}`,
          to: `/surah/${m.surah}/${m.ayah}`,
        });
      }
      if (textSearch.data.count > 5)
        out.push({
          id: "t-all",
          group: "text",
          title: t("palette.allResults", { n: n(textSearch.data.count) }),
          to: `/quran?mode=text&q=${encodeURIComponent(textQuery)}`,
        });
    }

    const pages = [
      { to: "/quran", key: "nav.quran" },
      { to: "/prayer-times", key: "nav.prayer" },
      { to: "/adhkar", key: "nav.adhkar" },
      { to: "/listen", key: "nav.listen" },
      { to: "/library", key: "nav.library" },
      { to: "/settings", key: "nav.settings" },
      { to: "/tasbih", key: "tasbih.title" },
      { to: "/prayer-times/qibla", key: "prayer.qibla" },
    ];
    for (const p of pages) {
      const label = t(p.key);
      if (!nq || normalizeArabic(label).includes(nq))
        out.push({ id: `p-${p.to}`, group: "pages", title: label, to: p.to });
    }
    return out;
  }, [q, chapters, juzs, t, n, textQuery, textSearch.data]);

  function go(item: Item) {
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
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/20" />
        <Dialog.Content
          aria-describedby={undefined}
          className="surface fixed inset-x-4 top-[10vh] z-50 mx-auto flex max-h-[75vh] max-w-[560px] flex-col p-6"
        >
          <Dialog.Title className="sr-only">{t("nav.search")}</Dialog.Title>
          <label className="flex items-center gap-3 border-b border-ink">
            <Search {...ICON} className="shrink-0 text-muted" aria-hidden="true" />
            <input
              autoFocus
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setActive(0);
              }}
              onKeyDown={onKeyDown}
              placeholder={t("palette.placeholder")}
              aria-label={t("nav.search")}
              role="combobox"
              aria-expanded="true"
              aria-controls="palette-list"
              aria-activedescendant={items[active] ? `pi-${items[active].id}` : undefined}
              className="w-full bg-transparent py-3 text-[17px] text-ink outline-none"
            />
          </label>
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
                    className={`flex cursor-pointer items-baseline justify-between gap-4 rounded-[2px] px-2 py-2 ${
                      i === active ? "text-accent" : "text-ink"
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
