/**
 * Customer Orders Component
 * Displays customer order history with expandable details
 */

import * as React from "react";
import Link from "next/link";
import { OrderStatusBadge } from "@/components/orders/order-status-badge";
import type { CustomerOrder } from "@/domain/customers/types";
import { formatCurrency, formatDate } from "@/domain/customers/utils";

interface CustomerOrdersProps {
  orders: CustomerOrder[];
  ordersPagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  onPageChange: (page: number) => void;
}

export function CustomerOrders({ orders, ordersPagination, onPageChange }: CustomerOrdersProps) {
  const [expandedOrderId, setExpandedOrderId] = React.useState<string | null>(null);

  const toggleOrderExpansion = (orderId: string) => {
    setExpandedOrderId(expandedOrderId === orderId ? null : orderId);
  };

  return (
    <div
      className="rounded-xl border"
      style={{
        background: "var(--admin-bg-card)",
        borderColor: "var(--admin-border)",
        boxShadow: "var(--admin-shadow-sm)",
      }}
    >
      <div className="p-6 border-b flex items-center justify-between" style={{ borderColor: "var(--admin-border)" }}>
        <h2 className="text-lg font-semibold" style={{ color: "var(--admin-text)" }}>
          Order History ({ordersPagination.total > 0 ? ordersPagination.total : orders.length})
        </h2>
        {ordersPagination.totalPages > 1 && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => onPageChange(Math.max(1, ordersPagination.page - 1))}
              disabled={ordersPagination.page === 1}
              className="px-3 py-1.5 rounded-lg text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              style={{
                background: ordersPagination.page === 1 ? "transparent" : "var(--admin-bg)",
                border: "1px solid var(--admin-border)",
                color: "var(--admin-text)",
              }}
            >
              Previous
            </button>
            <span className="text-sm px-3" style={{ color: "var(--admin-text-muted)" }}>
              Page {ordersPagination.page} of {ordersPagination.totalPages}
            </span>
            <button
              onClick={() => onPageChange(Math.min(ordersPagination.totalPages, ordersPagination.page + 1))}
              disabled={ordersPagination.page === ordersPagination.totalPages}
              className="px-3 py-1.5 rounded-lg text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              style={{
                background: ordersPagination.page === ordersPagination.totalPages ? "transparent" : "var(--admin-bg)",
                border: "1px solid var(--admin-border)",
                color: "var(--admin-text)",
              }}
            >
              Next
            </button>
          </div>
        )}
      </div>

      {orders.length === 0 ? (
        <div className="p-12 text-center">
          <p className="text-lg font-medium mb-2" style={{ color: "var(--admin-text-muted)" }}>
            No orders yet
          </p>
          <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
            This customer hasn&apos;t placed any orders
          </p>
        </div>
      ) : (
        <div className="divide-y" style={{ borderColor: "var(--admin-border)" }}>
          {orders.map((order) => (
            <div key={order.id}>
              {/* Order Header - Clickable */}
              <button
                onClick={() => toggleOrderExpansion(order.id)}
                className="w-full p-6 flex items-center justify-between hover:bg-opacity-50 transition-colors text-left"
                style={{ background: "transparent" }}
              >
                <div className="flex-1 grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide mb-1" style={{ color: "var(--admin-text-muted)" }}>
                      Order
                    </p>
                    <Link
                      href={`/dashboard/orders/${order.id}`}
                      onClick={(e) => e.stopPropagation()}
                      className="font-semibold hover:underline"
                      style={{ color: "var(--admin-secondary)" }}
                    >
                      {order.order_number}
                    </Link>
                    <p className="text-xs mt-1" style={{ color: "var(--admin-text-muted)" }}>
                      {formatDate(order.created_at)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide mb-1" style={{ color: "var(--admin-text-muted)" }}>
                      Status
                    </p>
                    <OrderStatusBadge status={order.status} />
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide mb-1" style={{ color: "var(--admin-text-muted)" }}>
                      Vendor
                    </p>
                    {order.vendor ? (
                      <Link
                        href={`/dashboard/vendors/${order.vendor.id}`}
                        onClick={(e) => e.stopPropagation()}
                        className="text-sm hover:underline"
                        style={{ color: "var(--admin-secondary)" }}
                      >
                        {order.vendor.store_name}
                      </Link>
                    ) : (
                      <span className="text-sm" style={{ color: "var(--admin-text-muted)" }}>N/A</span>
                    )}
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide mb-1" style={{ color: "var(--admin-text-muted)" }}>
                      Total
                    </p>
                    <p className="text-lg font-semibold" style={{ color: "var(--admin-text)" }}>
                      {formatCurrency(order.total_amount)}
                    </p>
                    <p className="text-xs mt-1" style={{ color: "var(--admin-text-muted)" }}>
                      {order.items_count} item{order.items_count !== 1 ? "s" : ""}
                    </p>
                  </div>
                </div>
                <div className="ml-4">
                  <svg
                    className={`w-5 h-5 transition-transform ${expandedOrderId === order.id ? "rotate-180" : ""}`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    style={{ color: "var(--admin-text-muted)" }}
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </button>

              {/* Expanded Order Details */}
              {expandedOrderId === order.id && (
                <div className="px-6 pb-6 border-t" style={{ borderColor: "var(--admin-border)" }}>
                  <div className="pt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Order Summary */}
                    <div>
                      <h3 className="text-sm font-semibold uppercase tracking-wide mb-3" style={{ color: "var(--admin-text-muted)" }}>
                        Order Summary
                      </h3>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span style={{ color: "var(--admin-text-muted)" }}>Subtotal:</span>
                          <span style={{ color: "var(--admin-text)" }}>{formatCurrency(order.subtotal)}</span>
                        </div>
                        {order.tax_amount > 0 && (
                          <div className="flex justify-between">
                            <span style={{ color: "var(--admin-text-muted)" }}>Tax:</span>
                            <span style={{ color: "var(--admin-text)" }}>{formatCurrency(order.tax_amount)}</span>
                          </div>
                        )}
                        {order.shipping_amount > 0 && (
                          <div className="flex justify-between">
                            <span style={{ color: "var(--admin-text-muted)" }}>Shipping:</span>
                            <span style={{ color: "var(--admin-text)" }}>{formatCurrency(order.shipping_amount)}</span>
                          </div>
                        )}
                        {order.discount_amount > 0 && (
                          <div className="flex justify-between">
                            <span style={{ color: "var(--admin-text-muted)" }}>Discount:</span>
                            <span style={{ color: "var(--admin-success-dark)" }}>-{formatCurrency(order.discount_amount)}</span>
                          </div>
                        )}
                        <div className="flex justify-between pt-2 border-t" style={{ borderColor: "var(--admin-border)" }}>
                          <span className="font-semibold" style={{ color: "var(--admin-text)" }}>Total:</span>
                          <span className="font-semibold text-lg" style={{ color: "var(--admin-text)" }}>
                            {formatCurrency(order.total_amount)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Order Timeline */}
                    <div>
                      <h3 className="text-sm font-semibold uppercase tracking-wide mb-3" style={{ color: "var(--admin-text-muted)" }}>
                        Timeline
                      </h3>
                      <div className="space-y-2 text-sm">
                        <div>
                          <span style={{ color: "var(--admin-text-muted)" }}>Placed:</span>{" "}
                          <span style={{ color: "var(--admin-text)" }}>{formatDate(order.created_at)}</span>
                        </div>
                        {order.shipped_at && (
                          <div>
                            <span style={{ color: "var(--admin-text-muted)" }}>Shipped:</span>{" "}
                            <span style={{ color: "var(--admin-text)" }}>{formatDate(order.shipped_at)}</span>
                          </div>
                        )}
                        {order.delivered_at && (
                          <div>
                            <span style={{ color: "var(--admin-text-muted)" }}>Delivered:</span>{" "}
                            <span style={{ color: "var(--admin-text)" }}>{formatDate(order.delivered_at)}</span>
                          </div>
                        )}
                        {order.status === "cancelled" && (
                          <div>
                            <span style={{ color: "var(--admin-text-muted)" }}>Status:</span>{" "}
                            <span style={{ color: "var(--admin-error)" }}>Cancelled</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* View Full Order Button */}
                  <div className="mt-6 pt-6 border-t" style={{ borderColor: "var(--admin-border)" }}>
                    <Link
                      href={`/dashboard/orders/${order.id}`}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors hover:opacity-90"
                      style={{
                        background: "var(--admin-secondary)",
                        color: "#fff",
                      }}
                    >
                      View Full Order Details
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </Link>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
