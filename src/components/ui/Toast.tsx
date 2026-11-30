import { create } from "zustand";

interface ToastState {
  message: string | null;
  show: (m: string) => void;
}

let timer: ReturnType<typeof setTimeout> | undefined;

export const useToast = create<ToastState>()((set) => ({
  message: null,
  show: (message) => {
    clearTimeout(timer);
    set({ message });
    timer = setTimeout(() => set({ message: null }), 2200);
  },
}));

export const toast = (m: string) => useToast.getState().show(m);

/** One quiet line, bottom-centre, above the player bar. */
export function Toaster() {
  const message = useToast((s) => s.message);
  return (
    <div
      role="status"
      aria-live="polite"
      className={`pointer-events-none fixed inset-x-0 bottom-24 z-[65] flex justify-center transition-opacity ${message ? "opacity-100" : "opacity-0"}`}
    >
      {message && <span className="surface px-4 py-2 text-[14px] text-ink">{message}</span>}
    </div>
  );
}
