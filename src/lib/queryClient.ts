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
