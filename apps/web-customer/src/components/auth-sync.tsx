/**
 * Auth Sync Component
 * 
 * Synchronizes Supabase auth state with React Query and Zustand
 * - Listens to auth state changes
 * - Updates Zustand store
 * - Invalidates React Query cache
 * - Handles initial auth check with proper hydration
 */

"use client";

import { useEffect, useRef, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { createBrowserClient } from "@glanz/supabase-client";
import { useAuthStore } from "@/stores/use-auth-store";
import { queryKeys } from "@/lib/query-keys";
import type { AuthChangeEvent, Session } from "@supabase/supabase-js";

interface AuthSyncProps {
  children: React.ReactNode;
}

/**
 * AuthSync component
 * Wraps the app to sync authentication state
 */
export function AuthSync({ children }: AuthSyncProps) {
  const queryClient = useQueryClient();
  const { setSession, clearAuth, setInitialized } = useAuthStore();
  const initializedRef = useRef(false);
  const subscriptionRef = useRef<{ unsubscribe: () => void } | null>(null);

  /**
   * Handle auth state changes from Supabase
   * Memoized to prevent re-subscribing
   */
  const handleAuthChange = useCallback(
    async (event: AuthChangeEvent, session: Session | null) => {
      // console.log("[AuthSync] Auth state change:", event, session?.user?.id);

      try {
        switch (event) {
          case "SIGNED_IN":
            if (session) {
              setSession(session);
              // Invalidate queries to refetch user data
              await queryClient.invalidateQueries({ queryKey: queryKeys.auth.all });
              await queryClient.refetchQueries({ queryKey: queryKeys.auth.user(session.user.id) });
            }
            break;

          case "SIGNED_OUT":
            clearAuth();
            queryClient.clear(); // Clear all queries on sign out
            break;

          case "TOKEN_REFRESHED":
            if (session) {
              setSession(session);
              // Refresh user data after token refresh
              await queryClient.invalidateQueries({ queryKey: queryKeys.auth.all });
            }
            break;

          case "USER_UPDATED":
            if (session) {
              setSession(session);
              // Refetch user data when user is updated
              await queryClient.invalidateQueries({ queryKey: queryKeys.auth.user(session.user.id) });
            }
            break;

          case "PASSWORD_RECOVERY":
            // Handle password recovery if needed
            // console.log("[AuthSync] Password recovery initiated");
            break;

          case "INITIAL_SESSION" as any:
            // Handled explicitly during initializeAuth, no-op here to clear console warning
            break;

          default:
            // console.log("[AuthSync] Unhandled auth event:", event);
        }
      } catch (error) {
        // console.error("[AuthSync] Error handling auth change:", error);
      }
    },
    [queryClient, setSession, clearAuth]
  );

  useEffect(() => {
    let isMounted = true;
    const supabase = createBrowserClient();

    /**
     * Initial auth check with hydration from persisted state
     */
    const initializeAuth = async () => {
      if (initializedRef.current) return;
      initializedRef.current = true;

      try {
        // Zustand persist middleware handles hydration automatically
        // We just need to verify the session matches the persisted state

        // Then check actual session from Supabase (source of truth)
        const { data: { user }, error: userError } = await supabase.auth.getUser();
        const { data: { session } } = await supabase.auth.getSession();

        if (userError || !user) {
          // console.error("[AuthSync] Initial session check error:", userError);
          clearAuth();
          setInitialized(true);
          return;
        }

        if (session) {
          setSession(session);
          // Trigger user query to sync with server (will override hydrated state if different)
          // This ensures server state takes precedence over persisted state
          await queryClient.invalidateQueries({ queryKey: queryKeys.auth.all });
          await queryClient.refetchQueries({ queryKey: queryKeys.auth.user(session.user.id) });
        } else {
          // No session - clear any stale persisted state
          // This handles cases where session expired but persisted state remains
          clearAuth();
          // Clear persisted storage too
          if (typeof window !== "undefined") {
            try {
              localStorage.removeItem("glanz-auth-storage");
            } catch {
              // Ignore storage errors
            }
          }
        }

        setInitialized(true);
      } catch (error) {
        // console.error("[AuthSync] Initialization error:", error);
        clearAuth();
        setInitialized(true);
      }
    };

    // Set up auth state change listener (only once)
    if (!subscriptionRef.current) {
      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((event, session) => {
        if (isMounted) {
          handleAuthChange(event, session);
        }
      });
      subscriptionRef.current = subscription;
    }

    // Initialize auth on mount
    initializeAuth();

    // Cleanup
    return () => {
      isMounted = false;
      if (subscriptionRef.current) {
        subscriptionRef.current.unsubscribe();
        subscriptionRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Run only once on mount

  return <>{children}</>;
}
