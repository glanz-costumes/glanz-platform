/**
 * Orders Table Skeleton Loader
 * Loading state UI for orders table
 */

import React from "react";

export function OrdersTableSkeleton() {
  return (
    <div className="rounded-lg border overflow-hidden" style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}>
      <table className="w-full">
        <thead style={{ background: "var(--admin-bg-secondary)" }}>
          <tr>
            {Array.from({ length: 8 }).map((_, i) => (
              <th key={i} className="px-6 py-4">
                <div className="h-4 bg-gray-200 rounded animate-pulse" style={{ background: "var(--admin-border)" }} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y" style={{ borderColor: "var(--admin-border)" }}>
          {Array.from({ length: 10 }).map((_, rowIndex) => (
            <tr key={rowIndex}>
              {Array.from({ length: 8 }).map((_, colIndex) => (
                <td key={colIndex} className="px-6 py-4">
                  <div className="space-y-2">
                    <div className="h-4 bg-gray-200 rounded animate-pulse" style={{ background: "var(--admin-border)" }} />
                    {colIndex === 1 && (
                      <div className="h-3 bg-gray-200 rounded animate-pulse w-20" style={{ background: "var(--admin-border)" }} />
                    )}
                  </div>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
