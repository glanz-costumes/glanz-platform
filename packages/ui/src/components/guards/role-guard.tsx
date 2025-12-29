/**
 * RoleGuard - Protects routes requiring specific roles
 * 
 * Redirects if user doesn't have required role
 */

import * as React from "react";
import { createBrowserClient, getUser } from "@glanz/supabase-client";
import { UserRole } from "@glanz/contracts";
import { ErrorState } from "../foundations/error-state";

export interface RoleGuardProps {
  children: React.ReactNode;
  allowedRoles: UserRole[];
  redirectTo?: string;
  fallback?: React.ReactNode;
  onUnauthorized?: () => void;
}

export function RoleGuard({
  children,
  allowedRoles,
  redirectTo,
  fallback,
  onUnauthorized,
}: RoleGuardProps) {
  const [hasAccess, setHasAccess] = React.useState<boolean | null>(null);
  const [userRole, setUserRole] = React.useState<UserRole | null>(null);
  const supabase = createBrowserClient();

  React.useEffect(() => {
    async function checkRole() {
      const { data: userData } = await getUser(supabase);
      if (!userData?.user) {
        setHasAccess(false);
        if (onUnauthorized) {
          onUnauthorized();
        } else if (redirectTo && typeof window !== "undefined") {
          window.location.href = redirectTo;
        }
        return;
      }

      // Get user role from public.users table
      const { data: profile } = await supabase
        .from("users")
        .select("role")
        .eq("id", userData.user.id)
        .single();

      if (profile) {
        const role = profile.role as UserRole;
        setUserRole(role);
        setHasAccess(allowedRoles.includes(role));

        if (!allowedRoles.includes(role)) {
          if (onUnauthorized) {
            onUnauthorized();
          } else if (redirectTo && typeof window !== "undefined") {
            window.location.href = redirectTo;
          }
        }
      } else {
        setHasAccess(false);
      }
    }

    checkRole();
  }, [redirectTo, supabase, allowedRoles, onUnauthorized]);

  if (hasAccess === null) {
    return fallback || <div>Loading...</div>;
  }

  if (!hasAccess) {
    return (
      <ErrorState
        title="Access Denied"
        message={`You need one of the following roles: ${allowedRoles.join(", ")}`}
      />
    );
  }

  return <>{children}</>;
}

