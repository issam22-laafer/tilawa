import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Sheet, afterClose } from "@/components/ui/Sheet";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Controls";
import { useChapters } from "@/lib/api/quran";
import { useNumber } from "@/lib/format";
import { toast } from "@/components/ui/Toast";
import { useIsMobile } from "@/lib/useIsMobile";
import { pageStartKey } from "@/lib/quran-local";
import { loadQuarters } from "@/lib/quarters";
import { loadWarsh, warshAt, type WarshAyah } from "@/lib/warsh";
import { Flag } from "lucide-react";
import { useLibrary } from "@/features/library/store";
import { useSettings } from "@/features/settings/store";

export type JumpTo = { surah: number; ayah: number } | { juz: number } | { page: number };

/** "انتقل إلى": surah + ayah, juz, hizb, or mushaf page — keyboard friendly. */
export function JumpSheet({ open, onOpenChange, surah, ayah, at, warsh, onJump }: { open: boolean; onOpenChange: (o: boolean) => void; surah: number; ayah: number; /** The juz and page on screen. */ at?: { juz: number; page: number; hizb?: number }; /** Its numbers and pages, when that text is shown. */ warsh?: WarshAyah[][]; /** The mushaf goes there itself; `ayah` is a Hafs number. */ onJump?: (to: JumpTo) => void }) {
  const { t } = useTranslation();
  const { n, lang, s: localize } = useNumber();
  const navigate = useNavigate();
  const mobile = useIsMobile();
  const { data: chapters } = useChapters();
  const riwaya = useSettings((x) => x.riwaya);
  const flag = useLibrary((x) => x.readingMark);
  const flagChapter = flag && chapters?.[flag.surah - 1];
  const [s, setS] = useState(surah);
  const [a, setA] = useState(String(ayah));
  const [juz, setJuz] = useState(1);
  const [hizb, setHizb] = useState(1);
  const [page, setPage] = useState("");

  useEffect(() => {
    if (open) {
      setS(surah);
      setA(String(ayah));
      setJuz(at?.juz ?? 1);
      setHizb(at?.hizb ?? (at ? at.juz * 2 - 1 : 1));
      setPage(at ? String(at.page) : "");
    }
    // Where the reader is when the panel opens, not while it is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const count = warsh?.[s - 1].length ?? chapters?.[s - 1]?.verses_count ?? 1;
  const go = (to: string, jump: JumpTo) => {
    // On a phone Back leads to the list of surahs, not through every place jumped to.
    if (onJump) onJump(jump);
    else afterClose(() => navigate(to, { replace: mobile }));
    onOpenChange(false);
  };
  // Kept in ASCII digits, shown in the digits chosen; either may be typed.
  const toHizb = async () => {
    const [quarters, text] = await Promise.all([loadQuarters(), riwaya === "warsh" ? loadWarsh() : null]);
    const first = Object.entries(quarters[riwaya]).find(([, eighth]) => eighth === (hizb - 1) * 8)![0];
    const [su, own] = first.split(":").map(Number);
    const place = text ? text.surahs[su - 1][own - 1].at : own;
    go(`/surah/${su}/${place}`, { surah: su, ayah: place });
  };
  const typed = (v: string) => v.replace(/[^\d٠-٩]/g, "").replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
  const shown = (v: string) => (v ? localize(v) : "");
  const input = "input w-full text-[16px] tabular-nums";

  return (
    <Sheet open={open} onOpenChange={onOpenChange} variant="center" title={t("jump.title")}>
      {flag && flagChapter && (
        <button
          type="button"
          className="press mb-5 flex min-h-14 w-full items-center gap-3 rounded-[var(--r-lg)] bg-accent-tint px-4 py-2 text-start text-on-tint"
          onClick={() => go(`/surah/${flag.surah}/${flag.ayah}`, { surah: flag.surah, ayah: flag.ayah })}
        >
          <Flag size={20} strokeWidth={1.6} fill="currentColor" className="shrink-0" aria-hidden="true" />
          <span className="min-w-0">
            <span className="block text-[13px]">{t("flag.go")}</span>
            <span className="block truncate text-[16px] font-medium">
              {lang === "ar" ? flagChapter.name_arabic : flagChapter.name_simple}: {n(warsh ? warshAt(warsh[flag.surah - 1], flag.ayah).ayah : Math.floor(flag.ayah))}
            </span>
          </span>
        </button>
      )}
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          const ay = Math.min(count, Math.max(1, Number(a) || 1));
          const place = warsh?.[s - 1][ay - 1].at ?? ay;
          go(`/surah/${s}/${place}`, { surah: s, ayah: place });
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

      {/* A juz, a hizb, a page: one line each, its button at the end. */}
      <div className="mt-6 grid gap-5 border-t border-rule pt-5 sm:grid-cols-2">
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            go(`/juz/${juz}`, { juz });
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
            void toHizb().catch(() => toast(t("common.loadError")));
          }}
        >
          <p className="text-[13px] text-muted">{t("jump.hizb")}</p>
          <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
            <Select<number> label={t("jump.hizb")} value={hizb} onChange={setHizb} options={Array.from({ length: 60 }, (_, i) => ({ value: i + 1, label: t("mushaf.hizb", { n: n(i + 1) }) }))} />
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
            if (onJump) return go("", { page: p });
            const w = warsh?.findIndex((list) => list[list.length - 1].page >= p) ?? -1;
            if (warsh && w >= 0) return go(`/surah/${w + 1}/${warsh[w].find((v) => v.page >= p)!.at}`, { page: p });
            void pageStartKey(p).then((key) => go(`/surah/${key.replace(":", "/")}`, { page: p }));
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
export function ShortcutsSheet({ open, onOpenChange, book = false }: { open: boolean; onOpenChange: (o: boolean) => void; /** Of the mushaf, which turns pages. */ book?: boolean }) {
  const { t } = useTranslation();
  const rows: [string, string][] = [
    ["Space", t("keys.play")],
    ...(book
      ? ([["← / →", t("keys.page")]] as [string, string][])
      : ([
          ["← / →", t("keys.ayah")],
          ["T", t("keys.tafsir")],
          ["B", t("keys.bookmark")],
          ["C", t("keys.copy")],
        ] as [string, string][])),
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
