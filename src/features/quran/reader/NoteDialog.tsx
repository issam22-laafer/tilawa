import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Sheet } from "@/components/ui/Sheet";
import { Button } from "@/components/ui/Button";
import { toast } from "@/components/ui/Toast";
import { useLibrary } from "@/features/library/store";
import { useNumber } from "@/lib/format";
import { useReaderUi } from "./readerUi";

export function NoteDialog({ surahName, numberOf }: { surahName: string; /** The number to show for a key (Warsh counts differently). */ numberOf?: (key: string) => number }) {
  const { t } = useTranslation();
  const { n } = useNumber();
  const key = useReaderUi((s) => s.noteKey);
  const setUi = useReaderUi((s) => s.set);
  const existing = useLibrary((s) => (key ? s.notes[key]?.text : undefined));
  const setNote = useLibrary((s) => s.setNote);
  const [text, setText] = useState("");

  useEffect(() => setText(existing ?? ""), [key, existing]);

  const close = () => setUi({ noteKey: null });
  const ayah = key ? (numberOf?.(key) ?? Math.floor(Number(key.split(":")[1]))) : 0;
  // Closed by Back or a tap outside: what was written is kept, not lost.
  const leave = () => {
    if (key && text.trim() && text !== (existing ?? "")) {
      const before = existing ?? "";
      setNote(key, text);
      toast(t("reader.noteSaved"), { action: { label: t("common.undo"), run: () => setNote(key, before) } });
    }
    close();
  };

  return (
    <Sheet
      open={!!key}
      onOpenChange={(o) => !o && leave()}
      variant="center"
      title={`${t("reader.note")} · ${surahName} ${n(ayah)}`}
      footer={
        <div className="flex justify-end gap-3">
          {existing && (
            <Button
              variant="danger"
              onClick={() => {
                setNote(key!, "");
                close();
              }}
            >
              {t("common.delete")}
            </Button>
          )}
          <Button
            variant="primary"
            onClick={() => {
              setNote(key!, text);
              toast(t("reader.noteSaved"));
              close();
            }}
          >
            {t("common.save")}
          </Button>
        </div>
      }
    >
      <textarea
        data-autofocus
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={6}
        aria-label={t("reader.note")}
        placeholder={t("reader.notePlaceholder")}
        className="w-full resize-y border-b border-ink bg-transparent py-2 leading-[1.8] outline-none focus:border-accent"
      />
    </Sheet>
  );
}
