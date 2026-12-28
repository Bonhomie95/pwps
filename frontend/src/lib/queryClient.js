import { QueryClient } from '@tanstack/react-query'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      gcTime: 30 * 60 * 1000,
      refetchOnWindowFocus: false,
      // Retrying a 401/403/404 just delays the error the user needs to see.
      retry: (failureCount, error) => {
        const status = error?.response?.status
        if (status && status >= 400 && status < 500) return false
        return failureCount < 2
      },
    },
    // Sent at once even when the device seems offline, so a press always gets an answer. The
    // default waits for a connection without a word, and sends the action whenever it returns.
    mutations: { retry: false, networkMode: 'always' },
  },
})
