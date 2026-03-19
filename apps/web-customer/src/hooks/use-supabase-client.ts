'use client';

import { useMemo } from 'react';
import { createBrowserClient } from '@glanz/supabase-client';
import type { SupabaseClient } from '@supabase/supabase-js';

// Singleton instance
let supabaseInstance: SupabaseClient | null = null;

/**
 * Hook to get a memoized Supabase client
 * Ensures only one client instance is created per app
 */
export function useSupabaseClient() {
  return useMemo(() => {
    if (!supabaseInstance) {
      supabaseInstance = createBrowserClient();
    }
    return supabaseInstance;
  }, []);
}
