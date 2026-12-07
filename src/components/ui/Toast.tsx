import { create } from "zustand";
import { X } from "lucide-react";
import i18n from "i18next";

export interface ToastAction {
  label: string;
  run: () => void;
}

interface ToastItem {
  id: number;
  message: string;
  action?: ToastAction;
  secondary?: ToastAction;
  sticky?: boolean;
}

interface ToastState {
  current: ToastItem | null;
  show: (m: string, opts?: { action?: ToastAction; secondary?: ToastAction; sticky?: boolean; id?: number; duration?: number }) => number;
  dismiss: (id?: number) => void;
}

let timer: ReturnType<typeof setTimeout> | undefined;
let seq = 0;

export const useToast = create<ToastState>()((set, get) => ({
  current: null,
  show: (message, opts = {}) => {
    clearTimeout(timer);
    const id = opts.id ?? ++seq;
    set({ current: { id, message, action: opts.action, secondary: opts.secondary, sticky: opts.sticky } });
    // 4 s, 6 s with an action, sticky stays until acted on.
    if (!opts.sticky) timer = setTimeout(() => get().dismiss(id), opts.duration ?? (opts.action ? 6000 : 4000));
    return id;
  },
  dismiss: (id) => {
    if (id === undefined || get().current?.id === id) set({ current: null });
  },
}));

export const toast = (m: string, opts?: Parameters<ToastState["show"]>[1]) => useToast.getState().show(m, opts);

/** Bottom-centre, above the BottomDock (reads --dock-h). */
export function Toaster() {
  const t = useToast((s) => s.current);
  const dismiss = useToast((s) => s.dismiss);
  return (
    <div
      aria-live="polite"
      role="status"
      className="pointer-events-none fixed inset-x-0 z-[65] flex justify-center px-4"
      style={{ bottom: "calc(var(--dock-h, 0px) + 16px)" }}
    >
      {t && (
        <div
          className="toast-in pointer-events-auto flex max-w-[560px] touch-pan-y items-center gap-3 rounded-[var(--r-md)] bg-text py-1.5 ps-4 pe-1.5 text-[15px] text-bg shadow-2"
          // Swipe sideways to dismiss.
          onPointerDown={(e) => {
            const el = e.currentTarget;
            const x0 = e.clientX;
            const move = (ev: PointerEvent) => {
              const dx = ev.clientX - x0;
              el.style.transform = `translateX(${dx}px)`;
              el.style.opacity = String(Math.max(0.2, 1 - Math.abs(dx) / 200));
            };
            const up = (ev: PointerEvent) => {
              removeEventListener("pointermove", move);
              removeEventListener("pointerup", up);
              if (Math.abs(ev.clientX - x0) > 80) dismiss(t.id);
              else {
                el.style.transform = "";
                el.style.opacity = "";
              }
            };
            addEventListener("pointermove", move);
            addEventListener("pointerup", up);
          }}
        >
          <span className="min-w-0 flex-1 py-1.5">{t.message}</span>
          {t.secondary && (
            <button
              type="button"
              className="h-11 shrink-0 rounded-[var(--r-sm)] px-3 text-bg hover:bg-bg/10"
              onClick={() => {
                dismiss(t.id);
                t.secondary!.run();
              }}
            >
              {t.secondary.label}
            </button>
          )}
          {t.action && (
            <button
              type="button"
              className="h-11 shrink-0 rounded-[var(--r-sm)] px-3 font-semibold text-toast-accent hover:bg-bg/10"
              onClick={() => {
                dismiss(t.id);
                t.action!.run();
              }}
            >
              {t.action.label}
            </button>
          )}
          {!t.action && !t.secondary && (
            <button type="button" aria-label={i18n.t("nav.close")} className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--r-sm)] text-bg hover:bg-bg/10" onClick={() => dismiss(t.id)}>
              <X size={16} strokeWidth={1.6} />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
