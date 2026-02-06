/**
 * Auth Provider - Client-side authentication state management
 */

"use client";

import * as React from "react";
import { createBrowserClient } from "@glanz/supabase-client";
import { SessionTimeoutModal } from "@/components/session-timeout-modal";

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
  const [showTimeoutWarning, setShowTimeoutWarning] = React.useState(false);
  const [timeoutSeconds, setTimeoutSeconds] = React.useState(0);
  const lastActivityRef = React.useRef<number>(Date.now());
  const warningTimerRef = React.useRef<NodeJS.Timeout | null>(null);
  const timeoutTimerRef = React.useRef<NodeJS.Timeout | null>(null);

  const SESSION_TIMEOUT_MS = 8 * 60 * 60 * 1000; // 8 hours – typical workday, no constant logout
  const WARNING_TIME_MS = 15 * 60 * 1000; // 15 minutes before timeout

  React.useEffect(() => {
    checkUser();
  }, []);

  const checkUser = async () => {
    try {
      const supabase = createBrowserClient();
      
      const { data: { user: authUser } } = await supabase.auth.getUser();
      
      if (!authUser) {
        setUser(null);
        setIsLoading(false);
        return;
      }

      // Get user role from database
      const { data: userData } = await supabase
        .from("users")
        .select("id, role, email, full_name")
        .eq("id", authUser.id)
        .single();

      if (userData) {
        setUser({
          id: userData.id,
          email: userData.email,
          role: userData.role,
          fullName: userData.full_name || "",
        });
      } else {
        setUser(null);
      }
    } catch (error) {
      console.error("Auth check error:", error);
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

  // Session timeout management (moved after signOut definition)
  React.useEffect(() => {
    if (!user) {
      // Clear timers if user logs out
      if (warningTimerRef.current) clearInterval(warningTimerRef.current);
      if (timeoutTimerRef.current) clearInterval(timeoutTimerRef.current);
      setShowTimeoutWarning(false);
      return;
    }

    // Update last activity on user interaction
    const updateActivity = () => {
      lastActivityRef.current = Date.now();
      if (showTimeoutWarning) {
        setShowTimeoutWarning(false);
      }
    };

    // Track user activity
    const events = ['mousedown', 'keydown', 'scroll', 'touchstart'];
    events.forEach((event) => {
      window.addEventListener(event, updateActivity, true);
    });

    // Check for timeout
    const checkTimeout = () => {
      const timeSinceActivity = Date.now() - lastActivityRef.current;
      const timeUntilTimeout = SESSION_TIMEOUT_MS - timeSinceActivity;

      if (timeSinceActivity >= SESSION_TIMEOUT_MS) {
        // Session expired
        signOut();
      } else if (timeSinceActivity >= SESSION_TIMEOUT_MS - WARNING_TIME_MS) {
        // Show warning
        const secondsRemaining = Math.floor(timeUntilTimeout / 1000);
        setTimeoutSeconds(secondsRemaining);
        setShowTimeoutWarning(true);
      }
    };

    // Check every minute
    const interval = setInterval(checkTimeout, 60000);
    checkTimeout(); // Initial check

    return () => {
      events.forEach((event) => {
        window.removeEventListener(event, updateActivity, true);
      });
      clearInterval(interval);
    };
  }, [user, showTimeoutWarning, signOut]);

  const extendSession = () => {
    lastActivityRef.current = Date.now();
    setShowTimeoutWarning(false);
  };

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
      <SessionTimeoutModal
        open={showTimeoutWarning}
        secondsRemaining={timeoutSeconds}
        onExtend={extendSession}
        onLogout={signOut}
      />
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return React.useContext(AuthContext);
}
