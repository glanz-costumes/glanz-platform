/**
 * Customer Detail Page
 * UI-only component - Business logic separated to domain layer
 */

"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useCustomerDetail } from "@/domain/customers/hooks/use-customer-detail";
import { CustomerHeader, CustomerAddresses, CustomerOrders } from "@/components/customers";

export default function CustomerDetailPage() {
  const params = useParams();
  const customerId = params.id as string;

  const {
    customer,
    addresses,
    orders,
    loading,
    error,
    ordersPagination,
    setOrdersPage,
  } = useCustomerDetail({
    customerId,
    ordersPage: 1,
    ordersLimit: 50,
  });

  // Loading state
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div
            className="w-8 h-8 border-4 rounded-full animate-spin mx-auto"
            style={{ borderColor: "var(--admin-border)", borderTopColor: "var(--admin-secondary)" }}
          />
          <p className="mt-4 text-sm" style={{ color: "var(--admin-text-muted)" }}>
            Loading customer details...
          </p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="text-center py-16">
        <p className="text-lg font-medium mb-2" style={{ color: "var(--admin-error)" }}>
          {error}
        </p>
        <Link
          href="/dashboard/customers"
          className="text-sm inline-flex items-center gap-1 hover:underline"
          style={{ color: "var(--admin-secondary)" }}
        >
          ← Back to Customers
        </Link>
      </div>
    );
  }

  // Not found state
  if (!customer) {
    return (
      <div className="text-center py-16">
        <p className="text-lg font-medium mb-2" style={{ color: "var(--admin-error)" }}>
          Customer not found
        </p>
        <Link
          href="/dashboard/customers"
          className="text-sm inline-flex items-center gap-1 hover:underline"
          style={{ color: "var(--admin-secondary)" }}
        >
          ← Back to Customers
        </Link>
      </div>
    );
  }

  // Main content
  return (
    <div className="max-w-7xl mx-auto">
      {/* Breadcrumb */}
      <div className="mb-4">
        <Link
          href="/dashboard/customers"
          className="inline-flex items-center gap-1.5 text-sm hover:underline transition-colors"
          style={{ color: "var(--admin-text-muted)" }}
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Customers
        </Link>
      </div>

      {/* Customer Header */}
      <CustomerHeader customer={customer} />

      {/* Customer Addresses */}
      <CustomerAddresses addresses={addresses} />

      {/* Customer Orders */}
      <CustomerOrders
        orders={orders}
        ordersPagination={ordersPagination}
        onPageChange={setOrdersPage}
      />
    </div>
  );
}
