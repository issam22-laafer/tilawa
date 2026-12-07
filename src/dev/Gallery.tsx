import { useState } from "react";
import { Bookmark, Download, Heart, Play } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import { Chip, ChipRow } from "@/components/ui/Chip";
import { Checkbox, RadioList, SegmentedControl, Select, Slider, Stepper, Switch } from "@/components/ui/Controls";
import { SearchField } from "@/components/ui/SearchField";
import { Avatar, Badge, ProgressBar, ProgressRing, Skeleton } from "@/components/ui/Display";
import { EmptyState, ErrorState, ListRow, PageHeader, PrevNext, SectionHeader } from "@/components/ui/Page";
import { ConfirmSheet, Sheet } from "@/components/ui/Sheet";
import { toast } from "@/components/ui/Toast";

/** Development-only component gallery (/dev/ui): every building block in one place, in the current theme. */
export default function Gallery() {
  const [seg, setSeg] = useState("a");
  const [chip, setChip] = useState(1);
  const [on, setOn] = useState(true);
  const [check, setCheck] = useState(true);
  const [radio, setRadio] = useState("light");
  const [step, setStep] = useState(33);
  const [slide, setSlide] = useState(32);
  const [sel, setSel] = useState(1);
  const [q, setQ] = useState("");
  const [sheet, setSheet] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const block = "mt-10 space-y-3";
  return (
    <section className="page mx-auto max-w-[var(--w-list)] pb-20">
      <PageHeader title="Component gallery" subtitle="Development builds only" crumbs={[{ to: "/", label: "Home" }, { label: "Gallery" }]} />

      <div className={block}>
        <SectionHeader title="Buttons" more={{ to: "/", label: "See all" }} />
        <div className="flex flex-wrap gap-2">
          <Button variant="primary">Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="tonal">Tonal</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Destructive</Button>
          <Button variant="danger-fill">Delete</Button>
          <Button variant="primary" loading>
            Loading
          </Button>
          <Button variant="primary" disabled>
            Disabled
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm">36</Button>
          <Button size="md">44</Button>
          <Button size="lg" variant="primary">
            52
          </Button>
          <IconButton label="Play">
            <Play size={20} strokeWidth={1.5} />
          </IconButton>
          <IconButton label="Saved" aria-pressed>
            <Bookmark size={20} strokeWidth={1.5} />
          </IconButton>
        </div>
      </div>

      <div className={block}>
        <SectionHeader title="Choice controls" />
        <SegmentedControl label="Segmented" value={seg} onChange={setSeg} options={[{ value: "a", label: "Surahs" }, { value: "b", label: "Juz" }, { value: "c", label: "Saved" }]} />
        <ChipRow label="Chips">
          {["All", "Meccan", "Medinan"].map((c, i) => (
            <Chip key={c} role="radio" selected={chip === i} onClick={() => setChip(i)} check={i > 0}>
              {c}
            </Chip>
          ))}
        </ChipRow>
        <div className="card max-w-md px-4">
          <Switch checked={on} onChange={setOn} label="Show translation" hint="A one-line description" />
        </div>
        <Checkbox checked={check} onChange={setCheck} label="Fajr" />
        <div className="card max-w-md px-4">
          <RadioList label="Theme" value={radio} onChange={setRadio} options={[{ value: "light", label: "Light" }, { value: "sepia", label: "Sepia" }, { value: "dark", label: "Dark" }]} />
        </div>
        <Stepper label="Target" value={step} min={1} max={1000} onChange={setStep} />
        <div className="max-w-md">
          <Slider label="Size" value={slide} min={20} max={56} step={2} onChange={setSlide} />
        </div>
        <div className="max-w-md">
          <Select label="Select" value={sel} onChange={setSel} options={[1, 2, 3].map((v) => ({ value: v, label: `Option ${v}` }))} />
        </div>
        <SearchField className="max-w-md" label="Search" value={q} onValueChange={setQ} kbd="Ctrl K" />
        <input className="input w-full max-w-md" placeholder="e.g. 255" aria-label="Text input" dir="auto" />
        <input className="input w-full max-w-md" aria-invalid="true" defaultValue="300" aria-label="Invalid input" />
      </div>

      <div className={block}>
        <SectionHeader title="Display" />
        <div className="flex flex-wrap items-center gap-2">
          <Badge>Meccan</Badge>
          <Badge tone="neutral">Sahih</Badge>
          <Badge tone="warning">Storage</Badge>
          <Badge tone="danger">Error</Badge>
          <Avatar name="Mishary Alafasy" />
          <ProgressRing value={33} label="Ring">
            8/24
          </ProgressRing>
        </div>
        <ProgressBar value={45} label="Bar" className="max-w-md" />
        <Skeleton className="h-6 w-48" />
        <ul className="tile-list grid gap-3 md:grid-cols-2">
          <ListRow to="/surah/2" num="2" title="Al-Baqarah" subtitle="Medinan · 286 ayahs" />
          <ListRow num="3" title="Ali 'Imran" subtitle="Medinan · 200 ayahs" meta={<Heart size={18} />} />
        </ul>
        <EmptyState icon={Bookmark} title="No saved ayahs yet" text="Tap the bookmark on any ayah to keep it here." action={{ to: "/surah/1", label: "Open the Quran" }} />
        <ErrorState message="Couldn't load the reciters. Check your connection and try again." onRetry={() => {}} offline={false} />
        <ErrorState offline />
        <PrevNext label="Nav" prev={{ to: "/juz/1", caption: "Previous", title: "Juz 1" }} next={{ to: "/juz/3", caption: "Next", title: "Juz 3" }} />
      </div>

      <div className={block}>
        <SectionHeader title="Overlays" />
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setSheet(true)} icon={<Download size={18} />}>
            Sheet
          </Button>
          <Button onClick={() => setConfirm(true)}>Confirm</Button>
          <Button onClick={() => toast("Saved", { action: { label: "Undo", run: () => {} } })}>Toast</Button>
        </div>
      </div>
      <Sheet open={sheet} onOpenChange={setSheet} title="Bottom sheet">
        <p className="text-text-2">A sheet on phones, a side panel on desktop.</p>
      </Sheet>
      <ConfirmSheet open={confirm} onOpenChange={setConfirm} title="Delete this note?" confirmLabel="Delete" danger onConfirm={() => setConfirm(false)}>
        This can't be undone.
      </ConfirmSheet>
    </section>
  );
}
