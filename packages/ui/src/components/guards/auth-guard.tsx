/**
 * AuthGuard - Protects routes requiring authentication
 * 
 * Redirects to login if user is not authenticated
 */

import * as React from "react";
import { createBrowserClient, getSession } from "@glanz/supabase-client";

export interface AuthGuardProps {
  children: React.ReactNode;
  redirectTo?: string;
  fallback?: React.ReactNode;
  onUnauthenticated?: () => void;
}

export function AuthGuard({
  children,
  redirectTo = "/auth/signin",
  fallback,
  onUnauthenticated,
}: AuthGuardProps) {
  const [isAuthenticated, setIsAuthenticated] = React.useState<boolean | null>(
    null
  );
  const supabase = createBrowserClient();

  React.useEffect(() => {
    async function checkAuth() {
      const { data } = await getSession(supabase);
      if (data?.session) {
        setIsAuthenticated(true);
      } else {
        setIsAuthenticated(false);
        if (onUnauthenticated) {
          onUnauthenticated();
        } else if (typeof window !== "undefined") {
          window.location.href = redirectTo;
        }
      }
    }

    checkAuth();
  }, [redirectTo, supabase, onUnauthenticated]);

  if (isAuthenticated === null) {
    return fallback || <div>Loading...</div>;
  }

  if (!isAuthenticated) {
    return null;
  }

  return <>{children}</>;
}

