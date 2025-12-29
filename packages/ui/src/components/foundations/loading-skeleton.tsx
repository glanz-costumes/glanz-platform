/**
 * LoadingSkeleton - Loading state component
 * 
 * Displays skeleton loaders while data is loading
 * Mandatory pattern for all screens
 */

import * as React from "react";
import { cn } from "../../lib/utils";

export interface LoadingSkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "text" | "circular" | "rectangular" | "table";
  lines?: number;
  className?: string;
}

const LoadingSkeleton = React.forwardRef<HTMLDivElement, LoadingSkeletonProps>(
  ({ variant = "text", lines = 3, className, ...props }, ref) => {
    if (variant === "table") {
      return (
        <div ref={ref} className={cn("space-y-3", className)} {...props}>
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex gap-4">
              <div className="h-12 flex-1 animate-pulse rounded bg-gray-200" />
              <div className="h-12 w-32 animate-pulse rounded bg-gray-200" />
              <div className="h-12 w-24 animate-pulse rounded bg-gray-200" />
            </div>
          ))}
        </div>
      );
    }

    if (variant === "circular") {
      return (
        <div
          ref={ref}
          className={cn("h-12 w-12 animate-pulse rounded-full bg-gray-200", className)}
          {...props}
        />
      );
    }

    if (variant === "rectangular") {
      return (
        <div
          ref={ref}
          className={cn("h-32 w-full animate-pulse rounded bg-gray-200", className)}
          {...props}
        />
      );
    }

    // Text variant (default)
    return (
      <div ref={ref} className={cn("space-y-2", className)} {...props}>
        {Array.from({ length: lines }).map((_, i) => (
          <div
            key={i}
            className={cn(
              "h-4 animate-pulse rounded bg-gray-200",
              i === lines - 1 ? "w-3/4" : "w-full"
            )}
          />
        ))}
      </div>
    );
  }
);
LoadingSkeleton.displayName = "LoadingSkeleton";

export { LoadingSkeleton };

