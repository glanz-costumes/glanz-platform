/**
 * AppShell - Main application layout wrapper
 * 
 * Provides consistent layout structure across all apps:
 * - Sidebar navigation
 * - Topbar header
 * - Main content area
 * - Optional footer
 */

import * as React from "react";
import { cn } from "../../lib/utils";
import { Sidebar, SidebarProps } from "../sidebar";
import { Topbar, TopbarProps } from "../topbar";

export interface AppShellProps extends React.HTMLAttributes<HTMLDivElement> {
  sidebar?: React.ReactNode;
  topbar?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
  sidebarCollapsed?: boolean;
  onSidebarToggle?: () => void;
}

const AppShell = React.forwardRef<HTMLDivElement, AppShellProps>(
  ({ className, sidebar, topbar, footer, children, sidebarCollapsed, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn("flex h-screen w-full overflow-hidden bg-gray-50", className)}
        {...props}
      >
        {sidebar && (
          <div
            className={cn(
              "transition-all duration-200",
              sidebarCollapsed ? "w-16" : "w-64"
            )}
          >
            {sidebar}
          </div>
        )}
        <div className="flex flex-1 flex-col overflow-hidden">
          {topbar && topbar}
          <main
            className="flex-1 overflow-y-auto"
            role="main"
            aria-label="Main content"
          >
            {children}
          </main>
          {footer && (
            <footer className="border-t border-gray-200 bg-white px-6 py-4">
              {footer}
            </footer>
          )}
        </div>
      </div>
    );
  }
);
AppShell.displayName = "AppShell";

export { AppShell };
export type { SidebarProps, TopbarProps };

