/**
 * Customer Addresses Component
 * Displays customer addresses in a grid
 */

import * as React from "react";
import type { Address } from "@/domain/customers/types";

interface CustomerAddressesProps {
  addresses: Address[];
}

export function CustomerAddresses({ addresses }: CustomerAddressesProps) {
  if (addresses.length === 0) {
    return null;
  }

  return (
    <div
      className="rounded-xl border p-6 mb-6"
      style={{
        background: "var(--admin-bg-card)",
        borderColor: "var(--admin-border)",
        boxShadow: "var(--admin-shadow-sm)",
      }}
    >
      <h2 className="text-lg font-semibold mb-4" style={{ color: "var(--admin-text)" }}>
        Addresses ({addresses.length})
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {addresses.map((address) => (
          <div
            key={address.id}
            className="p-4 rounded-lg border"
            style={{
              background: "var(--admin-bg)",
              borderColor: "var(--admin-border)",
            }}
          >
            <div className="flex items-start justify-between mb-2">
              <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--admin-text-muted)" }}>
                {address.type}
              </span>
              {address.is_default && (
                <span className="text-xs px-2 py-0.5 rounded" style={{ background: "var(--admin-success-light)", color: "var(--admin-success-dark)" }}>
                  Default
                </span>
              )}
            </div>
            <div className="text-sm space-y-1" style={{ color: "var(--admin-text)" }}>
              {address.full_name && <p className="font-medium">{address.full_name}</p>}
              {address.address_line1 && <p>{address.address_line1}</p>}
              {address.address_line2 && <p>{address.address_line2}</p>}
              <p>
                {[address.city, address.state, address.pincode].filter(Boolean).join(", ")}
                {address.country && `, ${address.country}`}
              </p>
              {address.phone && <p className="mt-2" style={{ color: "var(--admin-text-muted)" }}>Phone: {address.phone}</p>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
