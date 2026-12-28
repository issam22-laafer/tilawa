import { QueryClient } from "@tanstack/react-query";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Offline, a failed request must become an error at once so the UI can say why —
      // otherwise "offlineFirst" pauses the retry and leaves the view loading forever.
      retry: (failures) => navigator.onLine && failures < 2,
      refetchOnWindowFocus: false,
      // Not a number of days: browsers hold timers up to 24.8 days, and a longer one fires at once, which dropped
      // every answer read back from the device before it was used. Their age is limited where they are saved (main.tsx).
      gcTime: Infinity,
      networkMode: "offlineFirst",
    },
  },
});

/**
 * Settles once the answers saved on the device are read back (main.tsx). Code that asks the client directly waits for
 * it: a request made earlier fails offline although its answer is saved, and that failure then replaces the saved copy.
 */
export const { promise: restored, resolve: markRestored } = (() => {
  let resolve!: () => void;
  const promise = new Promise<void>((r) => (resolve = r));
  return { promise, resolve };
})();
