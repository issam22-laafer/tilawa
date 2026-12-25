import { forwardRef, useImperativeHandle, useRef, type InputHTMLAttributes, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { Mic, Search, X } from "lucide-react";
import { open as recite } from "@/features/recite/store";

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "size" | "type"> {
  value: string;
  onValueChange: (v: string) => void;
  /** Accessible name; also used as the placeholder unless one is given. */
  label: string;
  size?: "md" | "lg";
  /** Desktop key hint shown at the end while empty (e.g. "Ctrl K"). */
  kbd?: string;
  /** "underline": the preview's hero search (a 1.5px line that turns accent on focus). Default: a pill field. */
  variant?: "pill" | "underline";
  /** A microphone while empty: recite, and the surah opens at that ayah. Called after it starts. */
  onRecite?: () => void;
}

/**
 * For dialogs: Escape while a search field has text should clear it, not close the dialog.
 * Pass as Dialog.Content `onEscapeKeyDown` (Radix handles Escape before the input sees it).
 */
export function keepOpenWhileClearing(e: KeyboardEvent | globalThis.KeyboardEvent) {
  const el = document.activeElement;
  if (el instanceof HTMLInputElement && el.classList.contains("search-input") && el.value) e.preventDefault();
}

/**
 * The platform's one search input: a filled, rounded field (the card surface, hairline, a focus ring in
 * the section hue), a search icon at the start, and a quiet clear button at the end once there is text.
 * Escape clears first; a second Escape is left to the surrounding dialog.
 */
export const SearchField = forwardRef<HTMLInputElement, Props>(function SearchField(
  { value, onValueChange, label, size = "md", placeholder, className = "", onKeyDown, kbd, variant = "pill", onRecite, ...rest },
  ref,
) {
  const { t } = useTranslation();
  const input = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => input.current!);
  const lg = size === "lg";

  function handleKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Escape" && value) {
      e.preventDefault();
      e.stopPropagation(); // keep the dialog open; just clear
      onValueChange("");
    }
    onKeyDown?.(e);
  }

  return (
    <div
      className={`flex items-center gap-2.5 transition-[border-color,box-shadow] focus-within:border-accent ${
        variant === "underline"
          ? `border-b-[1.5px] border-border-input ${lg ? "h-14 text-[18px]" : "h-12"}`
          : `rounded-full border border-border-input ps-4 pe-1.5 focus-within:shadow-[0_0_0_3px_var(--accent-tint)] ${lg ? "h-12" : "h-11"}`
      } ${className}`}
      role="search"
    >
      <Search size={20} strokeWidth={1.5} className="shrink-0 text-text-2" aria-hidden="true" />
      <input
        ref={input}
        type="search"
        inputMode="search"
        value={value}
        onChange={(e) => onValueChange(e.target.value)}
        onKeyDown={handleKey}
        aria-label={label}
        placeholder={placeholder ?? label}
        autoComplete="off"
        spellCheck={false}
        enterKeyHint="search"
        className="search-input h-full min-w-0 flex-1 bg-transparent text-[16px] text-text outline-none placeholder:text-text-3"
        {...rest}
      />
      {!value && kbd && (
        <kbd className="me-1.5 hidden shrink-0 rounded-[6px] border border-border px-1.5 py-0.5 font-ui text-[13px] text-text-3 hoverable:inline" dir="ltr">
          {kbd}
        </kbd>
      )}
      {!value && onRecite && (
        <button
          type="button"
          data-section="adhkar"
          aria-label={t("recite.find")}
          title={t("recite.find")}
          onClick={() => {
            recite();
            onRecite();
          }}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-accent hover:bg-accent-tint"
        >
          <Mic size={20} strokeWidth={1.5} aria-hidden="true" />
        </button>
      )}
      {value && (
        <button
          type="button"
          aria-label={t("common.clear")}
          title={t("common.clear")}
          onClick={() => {
            onValueChange("");
            input.current?.focus();
          }}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-text-2 hover:bg-surface-2 hover:text-text"
        >
          <X size={18} strokeWidth={1.5} aria-hidden="true" />
        </button>
      )}
    </div>
  );
});
