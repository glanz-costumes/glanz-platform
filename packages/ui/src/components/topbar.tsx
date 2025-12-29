import * as React from "react";
import { cn } from "../lib/utils";
import { Separator } from "./separator";

export interface TopbarProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

const Topbar = React.forwardRef<HTMLDivElement, TopbarProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <header
        ref={ref}
        className={cn(
          "flex h-16 items-center border-b border-gray-200 bg-white px-6",
          className
        )}
        {...props}
      >
        {children}
      </header>
    );
  }
);
Topbar.displayName = "Topbar";

const TopbarLeft = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, children, ...props }, ref) => {
  return (
    <div
      ref={ref}
      className={cn("flex flex-1 items-center gap-4", className)}
      {...props}
    >
      {children}
    </div>
  );
});
TopbarLeft.displayName = "TopbarLeft";

const TopbarRight = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, children, ...props }, ref) => {
  return (
    <div
      ref={ref}
      className={cn("flex items-center gap-4", className)}
      {...props}
    >
      {children}
    </div>
  );
});
TopbarRight.displayName = "TopbarRight";

const TopbarTitle = React.forwardRef<
  HTMLHeadingElement,
  React.HTMLAttributes<HTMLHeadingElement>
>(({ className, children, ...props }, ref) => {
  return (
    <h1
      ref={ref}
      className={cn("text-lg font-semibold", className)}
      {...props}
    >
      {children}
    </h1>
  );
});
TopbarTitle.displayName = "TopbarTitle";

export { Topbar, TopbarLeft, TopbarRight, TopbarTitle };

