"use client";

import * as React from "react";

/**
 * Promotions – Coming soon (stub for ship).
 * Full promotions UI is not part of core admin ship; link remains in sidebar.
 */
export default function PromotionsPage() {
  return (
    <div className="p-6 flex flex-col items-center justify-center min-h-[50vh]" style={{ color: "var(--admin-text)" }}>
      <h1 className="text-2xl font-bold mb-2">Promotions</h1>
      <p className="text-lg" style={{ color: "var(--admin-text-muted)" }}>
        Coming soon
      </p>
      <p className="text-sm mt-2 max-w-md text-center" style={{ color: "var(--admin-text-muted)" }}>
        Promotions and deals will be available in a future release.
      </p>
    </div>
  );
}
