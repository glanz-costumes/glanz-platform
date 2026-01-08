/**
 * Auth Provider - Professional, MNC-level authentication state management
 * 
 * Features:
 * - Robust error handling
 * - Exponential backoff retry logic
 * - Proper state synchronization
 * - Support for all user roles (customer, vendor, admin)
 */

"use client";

import * as React from "react";
import { createBrowserClient } from "@glanz/supabase-client";
import { UserRole } from "@glanz/contracts";
import { pollForUserRecord, ensureUserRecord, refreshSessionIfNeeded } from "./auth-utils";
import { toast } from "sonner";

interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
  fullName: string;
  phone?: string | null;
  avatarUrl?: string | null;
  isEmailVerified: boolean;
  isPhoneVerified: boolean;
}

interface AuthContextType {
  user: AuthUser | null;
  isLoading: boolean;
  isCustomer: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = React.createContext<AuthContextType>({
  user: null,
  isLoading: true,
  isCustomer: false,
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);

  const checkUser = React.useCallback(async () => {
    let timeoutId: NodeJS.Timeout | null = null;
    
    try {
      setIsLoading(true);
      const supabase = createBrowserClient();

      // Check session first (faster than getUser)
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      
      if (sessionError) {
        console.error("[Auth] Session check error:", sessionError);
        setUser(null);
        setIsLoading(false);
        return;
      }
      
      if (!session) {
        setUser(null);
        setIsLoading(false);
        return;
      }

      // Set timeout for better UX (10 seconds for slow networks)
      timeoutId = setTimeout(() => {
        console.warn("[Auth] Auth check taking too long, setting loading to false");
        setIsLoading(false);
      }, 10000);

      // Use professional polling utility with exponential backoff
      let profileData = await pollForUserRecord(supabase, session.user.id, {
        maxWait: 5000, // Wait up to 5 seconds for database trigger
        interval: 200,
        exponentialBackoff: true,
      });

      // If user record not found, try to ensure it exists (for OAuth users)
      if (!profileData && session.user) {
        console.log("[Auth] User record not found, attempting to ensure it exists...");
        profileData = await ensureUserRecord(supabase, {
          id: session.user.id,
          email: session.user.email,
          user_metadata: session.user.user_metadata,
          email_confirmed_at: session.user.email_confirmed_at,
        });
      }

      if (timeoutId) clearTimeout(timeoutId);

      if (!profileData) {
        // User record doesn't exist and couldn't be created
        console.warn("[Auth] User profile not found after all attempts:", {
          authUserId: session.user.id,
          email: session.user.email,
        });
        
        setUser(null);
        setIsLoading(false);
        
        // Final background retry after 3 seconds (non-blocking)
        setTimeout(async () => {
          try {
            const retryData = await pollForUserRecord(supabase, session.user.id, {
              maxWait: 2000,
              interval: 300,
            });
            
            if (retryData) {
              setUser({
                id: retryData.id,
                email: retryData.email,
                role: retryData.role as UserRole,
                fullName: retryData.full_name || "",
                phone: retryData.phone,
                avatarUrl: retryData.avatar_url,
                isEmailVerified: retryData.is_email_verified,
                isPhoneVerified: retryData.is_phone_verified,
              });
            }
          } catch (err) {
            console.error("[Auth] Background retry failed:", err);
          }
        }, 3000);
        
        return;
      }

      // Successfully found user record
      // Allow any authenticated user (customer, vendor, admin) to use customer website
      setUser({
        id: profileData.id,
        email: profileData.email,
        role: profileData.role as UserRole,
        fullName: profileData.full_name || "",
        phone: profileData.phone,
        avatarUrl: profileData.avatar_url,
        isEmailVerified: profileData.is_email_verified,
        isPhoneVerified: profileData.is_phone_verified,
      });
      setIsLoading(false);
    } catch (error) {
      console.error("[Auth] Auth check error:", error);
      if (timeoutId) clearTimeout(timeoutId);
      setUser(null);
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let isMounted = true;
    let timeoutId: NodeJS.Timeout | null = null;

    const initializeAuth = async () => {
      await checkUser();
    };

    initializeAuth();

    // Listen to auth state changes
    const supabase = createBrowserClient();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!isMounted) return;
      
      console.log("[Auth] Auth state change:", event, session?.user?.id);
      
      if (event === "SIGNED_IN") {
        // For SIGNED_IN, use polling to wait for user record (handles trigger delay)
        // This is especially important for new OAuth users
        if (isMounted && session?.user) {
          // Small delay to allow trigger to start
          await new Promise(resolve => setTimeout(resolve, 300));
          if (isMounted) {
            await checkUser();
          }
        }
      } else if (event === "TOKEN_REFRESHED") {
        // For token refresh, check immediately
        if (isMounted) {
          await checkUser();
        }
      } else if (event === "SIGNED_OUT") {
        if (isMounted) {
          setUser(null);
          setIsLoading(false);
        }
      }
    });

    return () => {
      isMounted = false;
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
      subscription.unsubscribe();
    };
  }, [checkUser]);

  // Proactive session refresh monitoring
  // Checks every 2 minutes and refreshes session 5 minutes before expiration
  React.useEffect(() => {
    let intervalId: NodeJS.Timeout | null = null;
    let isMounted = true;

    const monitorSession = async () => {
      if (!isMounted) return;

      try {
        const supabase = createBrowserClient();
        const { refreshed, expiresAt, isExpired } = await refreshSessionIfNeeded(supabase);

        if (isExpired) {
          // Session has expired - clear user state and notify
          console.warn("[Auth] Session expired, clearing user state");
          setUser(null);
          setIsLoading(false);
          
          // Show notification to user
          toast.error("Your session has expired. Please log in again.", {
            duration: 5000,
          });

          // If we're on a protected page, redirect to login
          if (typeof window !== "undefined" && !window.location.pathname.startsWith("/login") && !window.location.pathname.startsWith("/signup")) {
            // Small delay to allow toast to show
            setTimeout(() => {
              window.location.href = `/login?redirect=${encodeURIComponent(window.location.pathname)}`;
            }, 1000);
          }
        } else if (refreshed) {
          // Session was refreshed - update user state to ensure consistency
          // The TOKEN_REFRESHED event will trigger checkUser, but we can also call it here
          // to ensure immediate state update
          if (isMounted) {
            await checkUser();
          }
        }
      } catch (error) {
        console.error("[Auth] Session monitoring error:", error);
      }
    };

    // Start monitoring immediately, then every 2 minutes
    monitorSession();
    intervalId = setInterval(monitorSession, 2 * 60 * 1000); // 2 minutes

    return () => {
      isMounted = false;
      if (intervalId) {
        clearInterval(intervalId);
      }
    };
  }, [checkUser]);

  const signOut = async () => {
    try {
      const supabase = createBrowserClient();
      await supabase.auth.signOut();
      setUser(null);
      setIsLoading(false);
      // Use window.location for full page reload to clear all state
      window.location.href = "/login";
    } catch (error) {
      console.error("[Auth] Sign out error:", error);
      // Still clear local state even if sign out fails
      setUser(null);
      setIsLoading(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isCustomer: !!user, // All authenticated users (customer, vendor, admin) can use customer features
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return React.useContext(AuthContext);
}

