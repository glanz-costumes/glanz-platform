/**
 * Customer Header Component
 * Displays customer information and statistics
 */

import * as React from "react";
import type { Customer } from "@/domain/customers/types";
import { formatCurrency, formatDate } from "@/domain/customers/utils";

interface CustomerHeaderProps {
  customer: Customer;
}

export function CustomerHeader({ customer }: CustomerHeaderProps) {
  return (
    <div
      className="rounded-xl border p-6 mb-6"
      style={{
        background: "var(--admin-bg-card)",
        borderColor: "var(--admin-border)",
        boxShadow: "var(--admin-shadow-sm)",
      }}
    >
      <div className="flex flex-col sm:flex-row sm:items-start gap-6">
        {/* Avatar */}
        <div className="flex-shrink-0">
          {customer.avatar_url ? (
            <img
              src={customer.avatar_url}
              alt={customer.full_name || "Customer"}
              className="w-20 h-20 rounded-full object-cover border-2"
              style={{ borderColor: "var(--admin-border)" }}
            />
          ) : (
            <div
              className="w-20 h-20 rounded-full flex items-center justify-center text-2xl font-bold text-white"
              style={{ background: "var(--admin-secondary)" }}
            >
              {(customer.full_name || customer.email || "C")[0].toUpperCase()}
            </div>
          )}
        </div>

        {/* Customer Info */}
        <div className="flex-1">
          <h1 className="text-2xl font-bold mb-2" style={{ color: "var(--admin-text)" }}>
            {customer.full_name || "No Name"}
          </h1>
          <div className="space-y-2 mb-4">
            <div className="flex items-center gap-2">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" style={{ color: "var(--admin-text-muted)" }}>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
              <span className="text-sm" style={{ color: "var(--admin-text)" }}>{customer.email}</span>
            </div>
            {customer.phone && (
              <div className="flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" style={{ color: "var(--admin-text-muted)" }}>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                </svg>
                <span className="text-sm" style={{ color: "var(--admin-text)" }}>{customer.phone}</span>
              </div>
            )}
            <div className="flex items-center gap-2">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" style={{ color: "var(--admin-text-muted)" }}>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <span className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
                Joined {formatDate(customer.created_at)}
              </span>
            </div>
          </div>
        </div>

        {/* Statistics */}
        <div className="grid grid-cols-3 gap-4 sm:gap-6">
          <div className="text-center">
            <p className="text-2xl font-bold mb-1" style={{ color: "var(--admin-text)" }}>
              {customer.total_orders}
            </p>
            <p className="text-xs uppercase tracking-wide" style={{ color: "var(--admin-text-muted)" }}>
              Orders
            </p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold mb-1" style={{ color: "var(--admin-text)" }}>
              {formatCurrency(customer.total_spent)}
            </p>
            <p className="text-xs uppercase tracking-wide" style={{ color: "var(--admin-text-muted)" }}>
              Total Spent
            </p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold mb-1" style={{ color: "var(--admin-text)" }}>
              {formatCurrency(customer.average_order_value)}
            </p>
            <p className="text-xs uppercase tracking-wide" style={{ color: "var(--admin-text-muted)" }}>
              Avg. Order
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
