import { useSettings } from "@/features/settings/store";

/**
 * Short vibrations for touch feedback (Android; iOS Safari has no Vibration API, so it's a no-op).
 * Respects the "Vibration" setting.
 */
const PATTERNS = { light: 8, medium: 15, success: [20, 60, 20], warning: [30, 60, 30] } as const;
export type HapticKind = keyof typeof PATTERNS;

export function haptic(kind: HapticKind = "light") {
  if (!useSettings.getState().haptics) return;
  try {
    navigator.vibrate?.(PATTERNS[kind] as number | number[]);
  } catch {
    /* unsupported */
  }
}
