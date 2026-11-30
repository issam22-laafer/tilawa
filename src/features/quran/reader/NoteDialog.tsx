import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Sheet } from "@/components/ui/Sheet";
import { toast } from "@/components/ui/Toast";
import { useLibrary } from "@/features/library/store";
import { useNumber } from "@/lib/format";
import { useReaderUi } from "./readerUi";

export function NoteDialog({ surahName }: { surahName: string }) {
  const { t } = useTranslation();
  const { n } = useNumber();
  const key = useReaderUi((s) => s.noteKey);
  const setUi = useReaderUi((s) => s.set);
  const existing = useLibrary((s) => (key ? s.notes[key]?.text : undefined));
  const setNote = useLibrary((s) => s.setNote);
  const [text, setText] = useState("");

  useEffect(() => setText(existing ?? ""), [key, existing]);

  const close = () => setUi({ noteKey: null });
  const ayah = key ? Number(key.split(":")[1]) : 0;

  return (
    <Sheet open={!!key} onOpenChange={(o) => !o && close()} variant="center" title={`${t("reader.note")} · ${surahName} ${n(ayah)}`}>
      <textarea
        data-autofocus
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={6}
        aria-label={t("reader.note")}
        placeholder={t("reader.notePlaceholder")}
        className="w-full resize-y border-b border-ink bg-transparent py-2 leading-[1.8] outline-none focus:border-accent"
      />
      <div className="mt-5 flex justify-end gap-3">
        {existing && (
          <button
            type="button"
            className="rounded-[4px] px-4 py-2 text-error hover:underline"
            onClick={() => {
              setNote(key!, "");
              close();
            }}
          >
            {t("common.delete")}
          </button>
        )}
        <button
          type="button"
          className="rounded-[4px] bg-ink px-5 py-2 text-bg"
          onClick={() => {
            setNote(key!, text);
            toast(t("reader.noteSaved"));
            close();
          }}
        >
          {t("common.save")}
        </button>
      </div>
    </Sheet>
  );
}
