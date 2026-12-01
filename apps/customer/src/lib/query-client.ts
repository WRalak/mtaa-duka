import { QueryClient } from '@tanstack/react-query';

/** Low-bandwidth defaults: keep data for a while, retry gently, don't refetch on every focus. */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, gcTime: 10 * 60_000, retry: 2, refetchOnWindowFocus: false },
    mutations: { retry: 0 },
  },
});
