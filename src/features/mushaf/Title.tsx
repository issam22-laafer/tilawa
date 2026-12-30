import { Bookmark, Flag, NotebookPen } from "lucide-react";
import type { CSSProperties } from "react";

/** The vine at each end of the title: stems (stroked) and leaves (filled), the upper half; the lower one mirrors it. */
const VINE = {
  stems: "M595 0C625-25 650-46 705-60C716-63 722-70 726-82M738-68C728-42 730-20 742 0M948 0C966-18 981-40 980-65C975-95 946-108 946-138C950-178 990-198 1020-178M980-65C1000-92 1022-98 1050-120C1080-180 1130-245 1230-245",
  leaves: "M718-208C752-206 786-180 786-146C810-162 842-166 882-156C842-130 802-126 772-118C756-105 754-88 742-65C726-56 708-72 714-86C742-95 760-130 760-150C760-180 740-196 718-208ZM738 0C780-10 800-35 848-35C866-36 864-50 850-59C835-68 828-80 824-94C850-76 870-70 892-76C912-72 922-56 913-45C916-25 935-10 952 0ZM898-133C920-140 936-152 946-174C954-140 956-124 964-106C938-118 920-130 898-133ZM1000-108C1012-124 1036-122 1048-112C1090-124 1134-140 1156-196C1172-150 1152-128 1126-100C1112-114 1086-114 1062-104C1040-92 1012-94 1000-108ZM1022-162m-17 0a17 17 0 1 0 34 0a17 17 0 1 0-34 0",
};

function Vine({ className, style }: { className: string; style?: CSSProperties }) {
  const half = (
    <>
      <path d={VINE.stems} fill="none" stroke="currentColor" vectorEffect="non-scaling-stroke" />
      <path d={VINE.leaves} fill="currentColor" />
    </>
  );
  return (
    <svg viewBox="600 -245 630 490" preserveAspectRatio="none" aria-hidden="true" className={`absolute inset-y-0 h-full ${className}`} style={style}>
      {half}
      <g transform="scale(1 -1)">{half}</g>
    </svg>
  );
}

/** The title of a surah in the space of one line of a page, and at the head of every page: the name between two vines, with where it stands. */
export function TitleLine({ name, height, start, end, startNote, endNote }: { name: string; height: number; start: string; end: string; /** What begins here, over the number of its juz or hizb. */ startNote?: string; endNote?: string }) {
  const side = (text: string, note?: string) => (
    <span className="relative min-w-0">
      {note && height >= 28 && <span dir="auto" className="block text-center text-[0.92em] leading-[1.35] font-medium text-accent">{note} </span>}
      <span dir="auto" className={note && height >= 28 ? "block text-center leading-[1.35]" : ""}>{text}</span>
    </span>
  );
  // Sizes follow the width of the line itself (cqw), so a larger interface or a narrow screen never pushes the hizb into the vines.
  const vine = { width: `min(${Math.min(58, height * 1.4)}px, 16cqw)` };
  return (
    <div className="@container w-full">
      <div className="relative grid w-full grid-cols-[1fr_auto_1fr] items-center text-center text-[length:min(13px,3.6cqw)] whitespace-nowrap text-text-2" style={{ height, paddingInline: `calc(${vine.width} - 4px)` }}>
        <span className="absolute inset-0 text-accent" aria-hidden="true">
          <Vine className="left-0" style={vine} />
          <Vine className="right-0 -scale-x-100" style={vine} />
        </span>
        {side(start, startNote)}
        <h2 lang="ar" dir="rtl" className="relative px-1 font-surah leading-none text-text" style={{ fontSize: `min(${Math.min(24, height * 0.52)}px, 6.7cqw)` }}>
          {name}
        </h2>
        {side(end, endNote)}
      </div>
    </div>
  );
}

/** What the reader left on an ayah, over its number: they take no room in the line. */
export function NumberMarks({ marked, saved, note }: { marked?: boolean; saved?: boolean; note?: boolean }) {
  if (!marked && !saved && !note) return null;
  return (
    <span className="pointer-events-none absolute inset-x-0 -top-[0.42em] flex justify-center text-accent" style={{ wordSpacing: 0 }} aria-hidden="true">
      {marked && <Flag size="0.45em" fill="currentColor" />}
      {saved && <Bookmark size="0.45em" fill="currentColor" />}
      {note && <NotebookPen size="0.45em" />}
    </span>
  );
}
