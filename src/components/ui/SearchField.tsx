import { forwardRef, useImperativeHandle, useRef, type InputHTMLAttributes, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { Search, X } from "lucide-react";

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "size" | "type"> {
  value: string;
  onValueChange: (v: string) => void;
  /** Accessible name; also used as the placeholder unless one is given. */
  label: string;
  size?: "md" | "lg";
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
  { value, onValueChange, label, size = "md", placeholder, className = "", onKeyDown, ...rest },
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
      className={`flex items-center gap-2.5 rounded-full border border-rule bg-surface px-4 transition-[border-color,box-shadow] focus-within:border-accent focus-within:shadow-[0_0_0_3px_color-mix(in_oklab,var(--accent)_18%,transparent)] ${lg ? "h-12" : "h-11"} ${className}`}
      role="search"
    >
      <Search size={lg ? 20 : 18} strokeWidth={1.6} className="shrink-0 text-muted" aria-hidden="true" />
      <input
        ref={input}
        type="search"
        value={value}
        onChange={(e) => onValueChange(e.target.value)}
        onKeyDown={handleKey}
        aria-label={label}
        placeholder={placeholder ?? label}
        autoComplete="off"
        spellCheck={false}
        enterKeyHint="search"
        className={`search-input h-full min-w-0 flex-1 bg-transparent text-ink outline-none placeholder:text-faint ${lg ? "text-[17px]" : "text-[16px]"}`}
        {...rest}
      />
      {value && (
        <button
          type="button"
          aria-label={t("common.clear")}
          title={t("common.clear")}
          onClick={() => {
            onValueChange("");
            input.current?.focus();
          }}
          className="-me-2 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted hover:bg-ink/[.06] hover:text-ink"
        >
          <X size={lg ? 18 : 16} strokeWidth={1.6} aria-hidden="true" />
        </button>
      )}
    </div>
  );
});
