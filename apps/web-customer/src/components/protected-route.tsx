/**
 * Protected Route Component
 * Wraps pages that require customer authentication
 */

"use client";

import * as React from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth-provider";

interface ProtectedRouteProps {
  children: React.ReactNode;
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isLoading, isCustomer } = useAuth();

  React.useEffect(() => {
    if (!isLoading && !isCustomer) {
      const redirectUrl = encodeURIComponent(pathname);
      router.push(`/auth/signin?redirect=${redirectUrl}`);
    }
  }, [isLoading, isCustomer, router, pathname]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--background)]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-gray-200 border-t-[var(--primary)] rounded-full animate-spin mx-auto"></div>
          <p className="mt-4 text-sm text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isCustomer) {
    return null;
  }

  return <>{children}</>;
}

