"use client";
import { QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Toaster } from "sonner";
import { USER_KEY } from "@/hooks/use-data";
import { ApiError } from "@/lib/api";
import { useTheme } from "@/lib/preferences";

const isClientError = (error: unknown) => error instanceof ApiError && error.status >= 400 && error.status < 500;

function createClient() {
  const client: QueryClient = new QueryClient({
    queryCache: new QueryCache({
      // The session ended elsewhere: marking the user signed out sends them to the login page.
      onError: (error) => {
        if (error instanceof ApiError && error.status === 401) client.setQueryData(USER_KEY, null);
      },
    }),
    defaultOptions: { queries: { staleTime: 30_000, retry: (count, error) => count < 1 && !isClientError(error) } },
  });
  return client;
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(createClient);
  const { theme } = useTheme();
  useEffect(() => {
    // Not available on plain http addresses or in some private windows; the app works without it.
    navigator.serviceWorker?.register("/sw.js", { updateViaCache: "none" }).catch(() => {});
  }, []);
  return (
    <QueryClientProvider client={client}>
      {children}
      <Toaster theme={theme} position="top-center" richColors />
    </QueryClientProvider>
  );
}
