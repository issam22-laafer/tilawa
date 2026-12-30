import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { buttonClass } from "@/components/ui/Button";
import { Copy, Download, Share2 } from "lucide-react";
import { Sheet } from "@/components/ui/Sheet";
import { Button } from "@/components/ui/Button";
import { SegmentedControl, Switch } from "@/components/ui/Controls";
import { toast } from "@/components/ui/Toast";
import { BRAND } from "@/config/brand";

/**
 * Shareable image of a text (ayah or hadith), drawn on a canvas: three templates, three sizes, the
 * source line and the site mark always included. The text is drawn whole — if it can't fit even at
 * the smallest size, the studio says so instead of saving a cut-off image.
 */
export type Template = "paper" | "night" | "white";
export type Size = "square" | "portrait" | "story";
export type Tone = "ink" | "muted" | "accent";
export interface Token {
  text: string;
  tone: Tone;
}
export interface TextStyle {
  family: string; // CSS font family, e.g. '"Amiri Quran"'
  max: number;
  min: number;
  lineHeight: number; // × font size
}

/** Image palettes live in the tokens file (--img-*); white is the paper palette on a white page. */
function palette(template: Template): Record<Tone | "bg" | "rule", string> {
  const css = getComputedStyle(document.documentElement);
  const v = (name: string) => css.getPropertyValue(`--img-${name}`).trim();
  const base = template === "night" ? "night" : "paper";
  return {
    bg: v(template === "white" ? "white-bg" : `${base}-bg`),
    ink: v(`${base}-ink`),
    muted: v(`${base}-muted`),
    accent: v(`${base}-accent`),
    rule: v(`${base}-rule`),
  };
}
const SIZES: Record<Size, [number, number]> = { square: [1080, 1080], portrait: [1080, 1350], story: [1080, 1920] };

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
  // The ayah number never sits alone on the last line: the last word comes down with it.
  const last = lines[lines.length - 1];
  const before = lines[lines.length - 2];
  if (last?.length === 1 && last[0].tone === "accent" && before?.length > 2) last.unshift(before.pop()!);
  return lines;
}

const wrapPlain = (ctx: CanvasRenderingContext2D, text: string, maxWidth: number) =>
  wrap(ctx, text.split(/\s+/).map((t) => ({ text: t, tone: "muted" as Tone })), maxWidth).map((l) => l.map((t) => t.text).join(" "));

/** Right-to-left, centred, each token in its own colour. */
function drawRtlLine(ctx: CanvasRenderingContext2D, line: Token[], palette: Record<string, string>, cx: number, y: number) {
  const space = ctx.measureText(" ").width;
  const widths = line.map((t) => ctx.measureText(t.text).width);
  const total = widths.reduce((a, b) => a + b, 0) + space * (line.length - 1);
  let x = cx + total / 2;
  ctx.textAlign = "right";
  line.forEach((t, i) => {
    ctx.fillStyle = palette[t.tone];
    ctx.fillText(t.text, x, y);
    x -= widths[i] + space;
  });
}

/** Draws and returns whether the whole text fit. */
function draw(
  canvas: HTMLCanvasElement,
  o: { template: Template; size: Size; tokens: Token[]; style: TextStyle; refLine: string; subLine?: string; translation?: string; mark: string },
): boolean {
  const [W, H] = SIZES[o.size];
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const p = palette(o.template);
  ctx.fillStyle = p.bg;
  ctx.fillRect(0, 0, W, H);

  const pad = 96;
  const top = o.size === "story" ? 220 : 100;
  const bottom = (o.size === "story" ? 260 : 190) + (o.subLine ? 44 : 0);
  const maxW = W - pad * 2;
  // The source block below starts BAND above `bottom`: the text ends before it.
  const BAND = 60;
  const availH = H - top - bottom - BAND;
  const trSize = 30;

  // The largest size whose wrapped text (plus translation) fits the frame.
  let size = o.style.max;
  let lines: Token[][] = [];
  let trLines: string[] = [];
  let h = Infinity;
  for (; size >= o.style.min; size -= 2) {
    ctx.font = `${size}px ${o.style.family}`;
    ctx.direction = "rtl";
    lines = wrap(ctx, o.tokens, maxW);
    h = lines.length * size * o.style.lineHeight;
    if (o.translation) {
      ctx.font = `${trSize}px "IBM Plex Sans Arabic"`;
      ctx.direction = "ltr";
      trLines = wrapPlain(ctx, o.translation, maxW);
      h += 48 + trLines.length * trSize * 1.6;
    }
    if (h <= availH) break;
  }
  size = Math.max(size, o.style.min);
  const fits = h <= availH;

  let y = top + Math.max(0, (availH - h) / 2) + size * (o.style.lineHeight * 0.62);
  ctx.font = `${size}px ${o.style.family}`;
  ctx.direction = "rtl";
  ctx.textBaseline = "alphabetic";
  for (const line of lines) {
    drawRtlLine(ctx, line, p, W / 2, y);
    y += size * o.style.lineHeight;
  }
  if (o.translation) {
    y += 48 - size * 0.6;
    ctx.font = `${trSize}px "IBM Plex Sans Arabic", "Noto Naskh Arabic"`;
    ctx.direction = "ltr";
    ctx.textAlign = "center";
    ctx.fillStyle = p.muted;
    for (const l of trLines) {
      ctx.fillText(l, W / 2, y);
      y += trSize * 1.6;
    }
  }

  // Source, optional status line, then the site mark — on a solid band so a long text never covers them.
  const refY = H - bottom + 40;
  ctx.fillStyle = p.bg;
  ctx.fillRect(0, refY - 40 - BAND, W, H - refY + 40 + BAND);
  ctx.fillStyle = p.rule;
  ctx.fillRect(W / 2 - 60, refY - 70, 120, 2);
  ctx.direction = "rtl";
  ctx.textAlign = "center";
  ctx.fillStyle = p.muted;
  ctx.font = `700 40px "Amiri"`;
  ctx.fillText(o.refLine, W / 2, refY);
  if (o.subLine) {
    ctx.font = `30px "IBM Plex Sans Arabic"`;
    ctx.fillText(o.subLine, W / 2, refY + 50);
  }
  ctx.font = `700 30px "Amiri"`;
  ctx.fillStyle = p.accent;
  ctx.fillText(o.mark, W / 2, H - 60);
  return fits;
}

export function ImageStudio({
  open,
  onOpenChange,
  title,
  tokens,
  style,
  refLine,
  subLine,
  fileName,
  shareTitle,
  ariaLabel,
  translation,
  canTranslate = false,
  withTranslation = false,
  onWithTranslation,
  defaultSize = "square",
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  tokens: Token[];
  style: TextStyle;
  refLine: string;
  subLine?: string;
  fileName: string;
  shareTitle: string;
  ariaLabel: string;
  translation?: string;
  canTranslate?: boolean;
  withTranslation?: boolean;
  onWithTranslation?: (on: boolean) => void;
  defaultSize?: Size;
}) {
  const { t } = useTranslation();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [template, setTemplate] = useState<Template>("paper");
  const [size, setSize] = useState<Size>(defaultSize);
  const [ready, setReady] = useState(false);
  const [fits, setFits] = useState(true);
  const family = style.family;

  // Never draw before the fonts are in, or the canvas falls back to a system face.
  useEffect(() => {
    // With letters of both scripts, the dot of 23:44 in Warsh and a pause sign: a font comes in parts, and only those of the text given are loaded.
    const text = "aé0 سورة ٠\u2022\u06DA";
    Promise.all([
      document.fonts.load(`48px ${family}`, text),
      document.fonts.load('700 40px "Amiri"', text),
      document.fonts.load('30px "IBM Plex Sans Arabic"', text),
    ])
      .then(() => document.fonts.ready)
      .then(() => setReady(true));
  }, [family]);

  useEffect(() => {
    if (!open || !ready || !canvasRef.current || !tokens.length) return;
    setFits(
      draw(canvasRef.current, { template, size, tokens, style, refLine, subLine, translation: withTranslation ? translation : undefined, mark: `${BRAND.nameAr} · ${BRAND.domain}` }),
    );
  }, [open, ready, template, size, tokens, style, refLine, subLine, translation, withTranslation]);

  const blob = () => new Promise<Blob>((res) => canvasRef.current!.toBlob((b) => res(b!), "image/png"));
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
        await navigator.share({ files: [file], title: shareTitle });
      } catch {
        /* cancelled */
      }
    } else void download();
  }
  const canShareFiles = typeof navigator !== "undefined" && "canShare" in navigator;
  const disabled = !ready || !fits;

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      variant="center"
      widthClass="md:max-w-[760px]"
      footer={
        // Always in reach, whatever the image's height.
        <div className="flex gap-2 max-md:[&>button]:flex-1 max-md:[&>button]:px-2 md:justify-end">
          <Button variant="primary" icon={<Download size={18} strokeWidth={1.7} />} onClick={download} disabled={disabled}>
            {t("image.download")}
          </Button>
          <Button icon={<Copy size={18} strokeWidth={1.6} />} onClick={copy} disabled={disabled}>
            {t("image.copy")}
          </Button>
          {canShareFiles && (
            <Button icon={<Share2 size={18} strokeWidth={1.6} />} onClick={share} disabled={disabled}>
              {t("reader.share")}
            </Button>
          )}
        </div>
      }
    >
      <div className="grid gap-6 md:grid-cols-[1fr_230px]">
        <div className="flex items-center justify-center rounded-[8px] border border-rule bg-ink/[.03] p-3">
          <canvas ref={canvasRef} className="h-auto max-h-[38dvh] w-auto md:max-h-[52vh] max-w-full" role="img" aria-label={ariaLabel} />
        </div>
        <div className="space-y-5 text-[15px]">
          <div>
            <div className="mb-1.5 text-[13px] text-muted">{t("image.template")}</div>
            <SegmentedControl<Template>
              size="sm"
              stretch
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
            <div className="mb-1.5 text-[13px] text-muted">{t("image.size")}</div>
            <SegmentedControl<Size>
              size="sm"
              stretch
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
          {canTranslate && onWithTranslation && <Switch checked={withTranslation} onChange={onWithTranslation} label={t("image.withTranslation")} />}
          {!fits && (
            <p className="rounded-[8px] border border-rule p-3 text-[13px] leading-[1.7] text-muted" role="status">
              {size === "story" ? t("image.tooLong") : t("image.tooLongTry")}
              {size !== "story" && (
                <button type="button" className={buttonClass("ghost", "sm", "ms-1")} onClick={() => setSize("story")}>
                  9:16
                </button>
              )}
            </p>
          )}
        </div>
      </div>
    </Sheet>
  );
}
