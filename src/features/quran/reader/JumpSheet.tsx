import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Sheet, afterClose } from "@/components/ui/Sheet";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Controls";
import { useChapters } from "@/lib/api/quran";
import { useNumber } from "@/lib/format";
import { useIsMobile } from "@/lib/useIsMobile";
import { pageStartKey } from "@/lib/quran-local";
import type { WarshAyah } from "@/lib/warsh";

/** "انتقل إلى": surah + ayah, juz, or mushaf page — keyboard friendly. */
export function JumpSheet({ open, onOpenChange, surah, ayah, at, warsh }: { open: boolean; onOpenChange: (o: boolean) => void; surah: number; ayah: number; /** The juz and page on screen. */ at?: { juz: number; page: number }; /** Its numbers and pages, when that text is shown. */ warsh?: WarshAyah[][] }) {
  const { t } = useTranslation();
  const { n, lang, s: localize } = useNumber();
  const navigate = useNavigate();
  const mobile = useIsMobile();
  const { data: chapters } = useChapters();
  const [s, setS] = useState(surah);
  const [a, setA] = useState(String(ayah));
  const [juz, setJuz] = useState(1);
  const [page, setPage] = useState("");

  useEffect(() => {
    if (open) {
      setS(surah);
      setA(String(ayah));
      setJuz(at?.juz ?? 1);
      setPage(at ? String(at.page) : "");
    }
    // Where the reader is when the panel opens, not while it is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const count = warsh?.[s - 1].length ?? chapters?.[s - 1]?.verses_count ?? 1;
  const go = (to: string) => {
    // On a phone Back leads to the list of surahs, not through every place jumped to.
    afterClose(() => navigate(to, { replace: mobile }));
    onOpenChange(false);
  };
  // Kept in ASCII digits, shown in the digits chosen; either may be typed.
  const typed = (v: string) => v.replace(/[^\d٠-٩]/g, "").replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
  const shown = (v: string) => (v ? localize(v) : "");
  const input = "input w-full text-[16px] tabular-nums";

  return (
    <Sheet open={open} onOpenChange={onOpenChange} variant="center" title={t("jump.title")}>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          const ay = Math.min(count, Math.max(1, Number(a) || 1));
          go(`/surah/${s}/${warsh?.[s - 1][ay - 1].from ?? ay}`);
        }}
      >
        <p className="text-[13px] text-muted">{t("jump.surahAyah")}</p>
        <div className="grid grid-cols-[1fr_7rem] gap-3">
          <Select<number>
            label={t("jump.surah")}
            value={s}
            onChange={(v) => {
              setS(v);
              // Another surah: from its beginning.
              if (v !== s) setA("1");
            }}
            options={(chapters ?? []).map((c) => ({ value: c.id, label: `${n(c.id)}. ${lang === "ar" ? c.name_arabic : c.name_simple}` }))}
          />
          <input
            className={input}
            inputMode="numeric"
            aria-label={t("jump.ayah")}
            placeholder={`${n(1)}–${n(count)}`}
            value={shown(a)}
            // Ready to type over: the ayah on screen is there only as a start.
            onFocus={(e) => e.target.select()}
            onChange={(e) => setA(typed(e.target.value))}
          />
        </div>
        <Button type="submit" variant="primary" full>
          {t("jump.go")}
        </Button>
      </form>

      {/* A juz, a page: one line each, its button at the end. */}
      <div className="mt-6 grid gap-5 border-t border-rule pt-5 sm:grid-cols-2">
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            go(`/juz/${juz}`);
          }}
        >
          <p className="text-[13px] text-muted">{t("jump.juz")}</p>
          <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
            <Select<number> label={t("jump.juz")} value={juz} onChange={setJuz} options={Array.from({ length: 30 }, (_, i) => ({ value: i + 1, label: t("index.juzName", { n: n(i + 1) }) }))} />
            <Button type="submit" className="!h-11">
              {t("jump.go")}
            </Button>
          </div>
        </form>
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            const p = Math.min(604, Math.max(1, Number(page) || 1));
            const w = warsh?.findIndex((list) => list[list.length - 1].page >= p) ?? -1;
            if (warsh && w >= 0) return go(`/surah/${w + 1}/${warsh[w].find((v) => v.page >= p)!.from}`);
            void pageStartKey(p).then((key) => go(`/surah/${key.replace(":", "/")}`));
          }}
        >
          <p className="text-[13px] text-muted">{t("jump.page")}</p>
          <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
            <input className={input} inputMode="numeric" aria-label={t("jump.page")} placeholder={`${n(1)}–${n(604)}`} value={shown(page)} onFocus={(e) => e.target.select()} onChange={(e) => setPage(typed(e.target.value))} />
            <Button type="submit" className="!h-11">
              {t("jump.go")}
            </Button>
          </div>
        </form>
      </div>
    </Sheet>
  );
}

/** Reader keyboard shortcuts (opened with "?"). */
export function ShortcutsSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { t } = useTranslation();
  const rows: [string, string][] = [
    ["Space", t("keys.play")],
    ["← / →", t("keys.ayah")],
    ["T", t("keys.tafsir")],
    ["B", t("keys.bookmark")],
    ["C", t("keys.copy")],
    ["/", t("keys.search")],
    ["G", t("keys.jump")],
    ["Esc", t("keys.close")],
    ["?", t("keys.help")],
  ];
  return (
    <Sheet open={open} onOpenChange={onOpenChange} variant="center" title={t("keys.title")}>
      <dl>
        {rows.map(([k, v]) => (
          <div key={k} className="flex items-center justify-between border-b border-rule py-2.5">
            <dt>{v}</dt>
            <dd>
              <kbd className="rounded-[4px] border border-line px-2 py-0.5 font-ui text-[13px]" dir="ltr">
                {k}
              </kbd>
            </dd>
          </div>
        ))}
      </dl>
    </Sheet>
  );
}
