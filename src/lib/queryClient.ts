import { QueryClient } from "@tanstack/react-query";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Offline, a failed request must become an error at once so the UI can say why —
      // otherwise "offlineFirst" pauses the retry and leaves the view loading forever.
      retry: (failures) => navigator.onLine && failures < 2,
      refetchOnWindowFocus: false,
      gcTime: 1000 * 60 * 60 * 24 * 30,
      networkMode: "offlineFirst",
    },
  },
});
