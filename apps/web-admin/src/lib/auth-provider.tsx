/**
 * Auth Provider - Client-side authentication state management
 */

"use client";

import * as React from "react";
import { createBrowserClient } from "@glanz/supabase-client";

interface AuthUser {
  id: string;
  email: string;
  role: string;
  fullName: string;
}

interface AuthContextType {
  user: AuthUser | null;
  isLoading: boolean;
  isAdmin: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = React.createContext<AuthContextType>({
  user: null,
  isLoading: true,
  isAdmin: false,
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);

  const clearCorruptedAuthState = React.useCallback(async () => {
    const supabase = createBrowserClient();

    try {
      // Clear local session first to stop repeated refresh attempts.
      await supabase.auth.signOut({ scope: "local" });
    } catch {
      // Ignore sign-out errors during recovery.
    }

    if (typeof window !== "undefined") {
      // Remove any stale Supabase auth token keys left in localStorage.
      Object.keys(window.localStorage)
        .filter((key) => key.startsWith("sb-") && key.endsWith("-auth-token"))
        .forEach((key) => window.localStorage.removeItem(key));
    }
  }, []);

  React.useEffect(() => {
    checkUser();
  }, []);

  const checkUser = async () => {
    try {
      setIsLoading(true);
      const supabase = createBrowserClient();
      
      // console.log("[Auth] Checking session...");
      const { data: { user: authUser }, error: authError } = await supabase.auth.getUser();
      
      if (authError) {
        const authErrorMessage = authError.message.toLowerCase();
        const isInvalidRefreshToken =
          authErrorMessage.includes("invalid refresh token") ||
          authErrorMessage.includes("refresh token not found");

        if (isInvalidRefreshToken) {
          await clearCorruptedAuthState();
          setUser(null);
          setIsLoading(false);
          return;
        }

        // "Auth session missing!" is expected when no user is logged in — not a real error
        if (authError.message !== "Auth session missing!") {
          // console.error("[Auth] getUser error:", authError.message);
        }
      }

      if (!authUser) {
        // console.log("[Auth] No active session found");
        setUser(null);
        setIsLoading(false);
        return;
      }

      // console.log("[Auth] Session found for:", authUser.email, " (ID:", authUser.id, ")");

      // Get user role from database
      const { data: userData, error: userError } = await supabase
        .from("users")
        .select("id, role, email, full_name")
        .eq("id", authUser.id)
        .single();

      if (userError) {
        // console.error("[Auth] Failed to fetch user data for", authUser.id, userError.message);
        // If user record is missing, it's a critical error for admin panel
        setUser(null);
      } else if (userData) {
        // console.log("[Auth] User data loaded. Role:", userData.role);
        setUser({
          id: userData.id,
          email: userData.email,
          role: userData.role,
          fullName: userData.full_name || "",
        });
      } else {
        // console.warn("[Auth] User record not found in database for", authUser.id);
        setUser(null);
      }
    } catch (error: any) {
      // console.error("[Auth] checkUser exception:", error.message);
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  const signOut = React.useCallback(async () => {
    const supabase = createBrowserClient();
    await supabase.auth.signOut();
    setUser(null);
    window.location.href = "/login";
  }, []);

  return (
    <AuthContext.Provider 
      value={{ 
        user, 
        isLoading, 
        isAdmin: user?.role === "admin",
        signOut 
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return React.useContext(AuthContext);
}
