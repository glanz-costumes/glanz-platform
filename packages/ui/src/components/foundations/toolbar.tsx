/**
 * Toolbar - Action toolbar component
 * 
 * Provides consistent toolbar for list pages with:
 * - Search
 * - Filters
 * - Bulk actions
 */

import * as React from "react";
import { cn } from "../../lib/utils";
import { Input } from "../input";
import { Button } from "../button";
import { Separator } from "../separator";

export interface ToolbarProps extends React.HTMLAttributes<HTMLDivElement> {
  search?: {
    placeholder?: string;
    value: string;
    onChange: (value: string) => void;
  };
  filters?: React.ReactNode;
  actions?: React.ReactNode;
  bulkActions?: React.ReactNode;
}

const Toolbar = React.forwardRef<HTMLDivElement, ToolbarProps>(
  ({ className, search, filters, actions, bulkActions, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          "flex flex-col gap-4 border-b border-gray-200 bg-white px-6 py-4",
          className
        )}
        {...props}
      >
        <div className="flex items-center justify-between gap-4">
          <div className="flex flex-1 items-center gap-4">
            {search && (
              <div className="w-full max-w-sm">
                <Input
                  type="search"
                  placeholder={search.placeholder || "Search..."}
                  value={search.value}
                  onChange={(e) => search.onChange(e.target.value)}
                  className="w-full"
                />
              </div>
            )}
            {filters && <div className="flex items-center gap-2">{filters}</div>}
          </div>
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </div>
        {bulkActions && (
          <>
            <Separator />
            <div className="flex items-center gap-2">{bulkActions}</div>
          </>
        )}
      </div>
    );
  }
);
Toolbar.displayName = "Toolbar";

export { Toolbar };

