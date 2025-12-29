import * as React from "react";
import { cn } from "../lib/utils";
import { Sidebar, SidebarProps } from "./sidebar";
import { Topbar, TopbarProps } from "./topbar";

export interface LayoutProps extends React.HTMLAttributes<HTMLDivElement> {
  sidebar?: React.ReactNode;
  topbar?: React.ReactNode;
  children: React.ReactNode;
}

const Layout = React.forwardRef<HTMLDivElement, LayoutProps>(
  ({ className, sidebar, topbar, children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn("flex h-screen w-full overflow-hidden", className)}
        {...props}
      >
        {sidebar && sidebar}
        <div className="flex flex-1 flex-col overflow-hidden">
          {topbar && topbar}
          <main className="flex-1 overflow-y-auto bg-gray-50 p-6">
            {children}
          </main>
        </div>
      </div>
    );
  }
);
Layout.displayName = "Layout";

export { Layout, Sidebar, Topbar };
export type { SidebarProps, TopbarProps };

