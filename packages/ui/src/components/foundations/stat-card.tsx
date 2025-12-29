/**
 * StatCard - Statistics display card
 * 
 * Used for displaying metrics and statistics in dashboards
 */

import * as React from "react";
import { cn } from "../../lib/utils";
import { Card, CardContent } from "../card";
import { LucideIcon } from "lucide-react";

export interface StatCardProps extends React.HTMLAttributes<HTMLDivElement> {
  title: string;
  value: string | number;
  description?: string;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  icon?: LucideIcon;
  variant?: "default" | "success" | "warning" | "error";
}

const StatCard = React.forwardRef<HTMLDivElement, StatCardProps>(
  ({ className, title, value, description, trend, icon: Icon, variant = "default", ...props }, ref) => {
    const variantColors = {
      default: "text-primary-600",
      success: "text-success-600",
      warning: "text-warning-600",
      error: "text-error-600",
    };

    return (
      <Card ref={ref} className={cn("", className)} {...props}>
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-sm font-medium text-gray-600">{title}</p>
              <p className="text-2xl font-bold text-gray-900">{value}</p>
              {description && (
                <p className="text-xs text-gray-500">{description}</p>
              )}
              {trend && (
                <p
                  className={cn(
                    "text-xs font-medium",
                    trend.isPositive ? "text-success-600" : "text-error-600"
                  )}
                >
                  {trend.isPositive ? "↑" : "↓"} {Math.abs(trend.value)}%
                </p>
              )}
            </div>
            {Icon && (
              <div className={cn("p-3 rounded-lg bg-gray-50", variantColors[variant])}>
                <Icon className="h-6 w-6" />
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }
);
StatCard.displayName = "StatCard";

export { StatCard };

