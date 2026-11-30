import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Sheet } from "@/components/ui/Sheet";
import { Switch, TextToggle } from "@/components/ui/Controls";
import { toast } from "@/components/ui/Toast";
import { useReaderUi } from "@/features/quran/reader/readerUi";
import { useSettings } from "@/features/settings/store";
import { getJson } from "@/lib/api/http";
import { cleanTranslation, QURAN_COM, type Chapter, type Verse } from "@/lib/api/quran";
import { formatNumber } from "@/lib/format";
import { APP_NAME, APP_SLUG } from "@/config/app";

type Template = "paper" | "night" | "white";
type Size = "square" | "portrait" | "story";

const PALETTES: Record<Template, { bg: string; ink: string; muted: string; accent: string; rule: string }> = {
  paper: { bg: "#F6F2EA", ink: "#1E1C18", muted: "#6E675D", accent: "#2B5D4A", rule: "#E2DACB" },
  night: { bg: "#141412", ink: "#ECE6D9", muted: "#A49D8F", accent: "#86BFA2", rule: "#2B2925" },
  white: { bg: "#FFFFFF", ink: "#1E1C18", muted: "#6E675D", accent: "#2B5D4A", rule: "#E2DACB" },
};
const SIZES: Record<Size, [number, number]> = { square: [1080, 1080], portrait: [1080, 1350], story: [1080, 1920] };

interface Token {
  text: string;
  color: string;
}

function wrap(ctx: CanvasRenderingContext2D, tokens: Token[], maxWidth: number): Token[][] {
  const lines: Token[][] = [];
  let line: Token[] = [];
  let width = 0;
  const space = ctx.measureText(" ").width;
  for (const tk of tokens) {
    const w = ctx.measureText(tk.text).width;
    if (line.length && width + space + w > maxWidth) {
      lines.push(line);
      line = [];
      width = 0;
    }
    width += (line.length ? space : 0) + w;
    line.push(tk);
  }
  if (line.length) lines.push(line);
  return lines;
}

function wrapPlain(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  return wrap(ctx, text.split(/\s+/).map((t) => ({ text: t, color: "" })), maxWidth).map((l) => l.map((t) => t.text).join(" "));
}

/** Draw a line of tokens right-to-left, centred, so the accent marker keeps its own colour. */
function drawRtlLine(ctx: CanvasRenderingContext2D, line: Token[], cx: number, y: number) {
  const space = ctx.measureText(" ").width;
  const widths = line.map((t) => ctx.measureText(t.text).width);
  const total = widths.reduce((a, b) => a + b, 0) + space * (line.length - 1);
  let x = cx + total / 2;
  ctx.textAlign = "right";
  line.forEach((t, i) => {
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, x, y);
    x -= widths[i] + space;
  });
}

function draw(
  canvas: HTMLCanvasElement,
  opts: { template: Template; size: Size; text: string; ayah: number; ref: string; translation?: string; mark: string; digits: "arab" | "latn" },
) {
  const [W, H] = SIZES[opts.size];
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const p = PALETTES[opts.template];
  ctx.fillStyle = p.bg;
  ctx.fillRect(0, 0, W, H);

  const pad = 96;
  const top = opts.size === "story" ? 220 : 150;
  const bottom = opts.size === "story" ? 260 : 190;
  const maxW = W - pad * 2;
  const availH = H - top - bottom;

  const tokens: Token[] = [
    ...opts.text.split(/\s+/).map((t) => ({ text: t, color: p.ink })),
    { text: `﴿${formatNumber(opts.ayah, opts.digits)}﴾`, color: p.accent },
  ];

  // Fit: the largest Quran size whose wrapped text (plus translation) fits the frame.
  const trSize = 30;
  let size = 96;
  let lines: Token[][] = [];
  let trLines: string[] = [];
  for (; size >= 28; size -= 2) {
    ctx.font = `${size}px "Amiri Quran"`;
    ctx.direction = "rtl";
    lines = wrap(ctx, tokens, maxW);
    let h = lines.length * size * 2;
    if (opts.translation) {
      ctx.font = `${trSize}px "IBM Plex Sans Arabic"`;
      ctx.direction = "ltr";
      trLines = wrapPlain(ctx, opts.translation, maxW);
      h += 48 + trLines.length * trSize * 1.6;
    }
    if (h <= availH) break;
  }

  const blockH = lines.length * size * 2 + (opts.translation ? 48 + trLines.length * trSize * 1.6 : 0);
  let y = top + (availH - blockH) / 2 + size * 1.25;
  ctx.font = `${size}px "Amiri Quran"`;
  ctx.direction = "rtl";
  ctx.textBaseline = "alphabetic";
  for (const line of lines) {
    drawRtlLine(ctx, line, W / 2, y);
    y += size * 2;
  }
  if (opts.translation) {
    y += 48 - size * 0.75;
    ctx.font = `${trSize}px "IBM Plex Sans Arabic"`;
    ctx.direction = "ltr";
    ctx.textAlign = "center";
    ctx.fillStyle = p.muted;
    for (const l of trLines) {
      ctx.fillText(l, W / 2, y);
      y += trSize * 1.6;
    }
  }

  // Reference and site mark, separated by a 1px rule (scaled for the 1080px canvas).
  const refY = H - bottom + 40;
  ctx.fillStyle = p.rule;
  ctx.fillRect(W / 2 - 60, refY - 70, 120, 2);
  ctx.direction = "rtl";
  ctx.textAlign = "center";
  ctx.fillStyle = p.muted;
  ctx.font = `700 40px "Amiri"`;
  ctx.fillText(opts.ref, W / 2, refY);
  ctx.font = `700 30px "Amiri"`;
  ctx.fillStyle = p.accent;
  ctx.fillText(opts.mark, W / 2, H - 60);
}

export default function ImageDialog({ chapter, verses }: { chapter: Chapter; verses: Verse[] }) {
  const { t } = useTranslation();
  const key = useReaderUi((s) => s.imageKey);
  const setUi = useReaderUi((s) => s.set);
  const lang = useSettings((s) => s.lang);
  const digitPref = useSettings((s) => s.digits);
  const selectedTr = useSettings((s) => s.translations);
  const digits = digitPref === "latn" ? "latn" : "arab";
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [template, setTemplate] = useState<Template>("paper");
  const [size, setSize] = useState<Size>("square");
  const [withTr, setWithTr] = useState(false);
  const [ready, setReady] = useState(false);
  const ayah = key ? Number(key.split(":")[1]) : 0;
  const verse = verses[ayah - 1];
  const trId = selectedTr[0] ?? (lang === "fr" ? 31 : 20);

  const tr = useQuery({
    queryKey: ["verse-translation", key, trId],
    enabled: withTr && !!key,
    queryFn: () =>
      getJson<{ translations: { text: string }[] }>(`${QURAN_COM}/translations/${trId}/by_ayah/${key}`).then((d) =>
        cleanTranslation(d.translations[0]?.text ?? ""),
      ),
    staleTime: Infinity,
  });

  // Never draw before the fonts are in, or the canvas falls back to a system face.
  useEffect(() => {
    Promise.all([
      document.fonts.load('48px "Amiri Quran"'),
      document.fonts.load('700 40px "Amiri"'),
      document.fonts.load('30px "IBM Plex Sans Arabic"'),
    ])
      .then(() => document.fonts.ready)
      .then(() => setReady(true));
  }, []);

  useEffect(() => {
    if (!ready || !verse || !canvasRef.current) return;
    draw(canvasRef.current, {
      template,
      size,
      text: verse.text_uthmani,
      ayah,
      ref: `سورة ${chapter.name_arabic} · ${formatNumber(ayah, digits)}`,
      translation: withTr ? tr.data : undefined,
      mark: APP_NAME.ar,
      digits,
    });
  }, [ready, verse, template, size, withTr, tr.data, ayah, chapter, digits]);

  const blob = () => new Promise<Blob>((res) => canvasRef.current!.toBlob((b) => res(b!), "image/png"));
  const fileName = `${APP_SLUG}-${chapter.id}-${ayah}.png`;

  async function download() {
    const url = URL.createObjectURL(await blob());
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  async function copy() {
    try {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob() })]);
      toast(t("image.copied"));
    } catch {
      toast(t("image.copyFailed"));
    }
  }
  async function share() {
    const file = new File([await blob()], fileName, { type: "image/png" });
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: `${chapter.name_arabic} ${ayah}` });
      } catch {
        /* cancelled */
      }
    } else void download();
  }

  const canShareFiles = typeof navigator !== "undefined" && "canShare" in navigator;
  const btn = "rounded-[4px] px-4 py-2";

  return (
    <Sheet open={!!key} onOpenChange={(o) => !o && setUi({ imageKey: null })} title={t("reader.image")} variant="center" widthClass="md:max-w-[720px]">
      <div className="grid gap-6 md:grid-cols-[1fr_220px]">
        <div className="flex items-center justify-center border border-rule bg-rule/30 p-3">
          <canvas
            ref={canvasRef}
            className="h-auto max-h-[52vh] w-auto max-w-full"
            role="img"
            aria-label={verse ? `${chapter.name_arabic} ${ayah}` : ""}
          />
        </div>
        <div className="space-y-5 text-[15px]">
          <div>
            <div className="mb-1 text-[13px] text-muted">{t("image.template")}</div>
            <TextToggle<Template>
              label={t("image.template")}
              value={template}
              onChange={setTemplate}
              options={[
                { value: "paper", label: t("image.paper") },
                { value: "night", label: t("image.night") },
                { value: "white", label: t("image.white") },
              ]}
            />
          </div>
          <div>
            <div className="mb-1 text-[13px] text-muted">{t("image.size")}</div>
            <TextToggle<Size>
              label={t("image.size")}
              value={size}
              onChange={setSize}
              options={[
                { value: "square", label: "1:1" },
                { value: "portrait", label: "4:5" },
                { value: "story", label: "9:16" },
              ]}
            />
          </div>
          <Switch checked={withTr} onChange={setWithTr} label={t("image.withTranslation")} />
          <div className="flex flex-wrap gap-2 pt-2">
            <button type="button" className={`${btn} bg-ink text-bg`} onClick={download} disabled={!ready}>
              {t("image.download")}
            </button>
            <button type="button" className={`${btn} border border-rule`} onClick={copy} disabled={!ready}>
              {t("image.copy")}
            </button>
            {canShareFiles && (
              <button type="button" className={`${btn} border border-rule`} onClick={share} disabled={!ready}>
                {t("reader.share")}
              </button>
            )}
          </div>
        </div>
      </div>
    </Sheet>
  );
}
