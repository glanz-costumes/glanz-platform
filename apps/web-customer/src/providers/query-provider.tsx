/**
 * Query Client Provider - TanStack Query Setup
 * 
 * MNC-level React Query configuration
 * - Optimal caching strategies
 * - Error handling
 * - Devtools integration
 */

"use client";

import { QueryClient, QueryClientProvider as TanstackQueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { useState, type ReactNode } from "react";

interface QueryClientProviderProps {
  children: ReactNode;
}

/**
 * Create a QueryClient with production-grade configuration
 */
function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Stale time: how long data is considered fresh
        // 2 minutes prevents redundant refetches during normal browsing
        staleTime: 2 * 60 * 1000,
        
        // Cache time: how long unused data stays in cache
        gcTime: 10 * 60 * 1000, // 10 minutes (formerly cacheTime)
        
        // Retry configuration
        retry: (failureCount, error: unknown) => {
          // Don't retry on 4xx errors (client errors) - especially auth errors
          const errorStatus = (error as { status?: number })?.status;
          if (errorStatus && errorStatus >= 400 && errorStatus < 500) {
            // Specifically don't retry on auth failures (401, 403)
            if (errorStatus === 401 || errorStatus === 403) {
              return false;
            }
            // Don't retry other 4xx errors
            return false;
          }
          // Retry up to 2 times for 5xx and network errors
          return failureCount < 2;
        },
        retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
        
        // Refetch configuration
        refetchOnWindowFocus: false, // Don't refetch on window focus (better UX)
        refetchOnMount: true, // Refetch when component mounts
        refetchOnReconnect: true, // Refetch when internet reconnects
        
        // Error handling
        throwOnError: false, // Don't throw errors, handle them in components
      },
      mutations: {
        // Retry mutations once
        retry: 1,
        // Throw errors so components can handle them
        throwOnError: true,
      },
    },
  });
}

/**
 * QueryClientProvider component
 * Provides React Query context to the app
 */
export function QueryClientProvider({ children }: QueryClientProviderProps) {
  // Create QueryClient once per app instance
  // This ensures we don't lose cache on hot reloads in development
  const [queryClient] = useState(() => createQueryClient());

  return (
    <TanstackQueryClientProvider client={queryClient}>
      {children}
      {/* Devtools only in development */}
      {process.env.NODE_ENV === "development" && (
        <ReactQueryDevtools initialIsOpen={false} />
      )}
    </TanstackQueryClientProvider>
  );
}
