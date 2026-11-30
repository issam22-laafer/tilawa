import { create } from "zustand";

interface UiState {
  paletteOpen: boolean;
  paletteQuery: string;
  cityOpen: boolean;
  openPalette: (q?: string) => void;
  setPaletteOpen: (o: boolean) => void;
  setCityOpen: (o: boolean) => void;
}

export const useUi = create<UiState>()((set) => ({
  paletteOpen: false,
  paletteQuery: "",
  cityOpen: false,
  openPalette: (q = "") => set({ paletteOpen: true, paletteQuery: q }),
  setPaletteOpen: (paletteOpen) => set({ paletteOpen }),
  setCityOpen: (cityOpen) => set({ cityOpen }),
}));
