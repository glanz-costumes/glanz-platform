/**
 * Orders Table Component
 * Main table display for orders list
 * Optimized with React.memo and proper event handling
 */

import React, { useMemo, useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createBrowserClient } from "@glanz/supabase-client";
import { ConfirmDialog } from "@/components/confirm-dialog";
import type { OrderListItem as Order, SortField, SortOrder } from "@/domain/orders/types";
import { OrderStatusBadge } from "./order-status-badge";
import { PaymentStatusBadge } from "./payment-status-badge";
import { formatCurrency, formatDate } from "@/domain/orders/utils";

interface OrdersTableProps {
  orders: Order[];
  sortField: SortField;
  sortOrder: SortOrder;
  onSort: (field: SortField) => void;
  onDelete?: () => void; // Callback to refresh orders after deletion
}

interface TableHeaderProps {
  label: string;
  sortField: SortField;
  currentSortField: SortField;
  currentSortOrder: SortOrder;
  onSort: () => void;
}

const TableHeader: React.FC<TableHeaderProps> = React.memo(({
  label,
  sortField,
  currentSortField,
  currentSortOrder,
  onSort,
}) => {
  const isActive = currentSortField === sortField;

  return (
    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--admin-text-muted)" }}>
      <button
        onClick={onSort}
        className="flex items-center gap-1.5 hover:opacity-70 transition-opacity focus:outline-none focus:ring-2 focus:ring-offset-1 rounded"
        aria-label={`Sort by ${label} ${isActive && currentSortOrder === "asc" ? "descending" : "ascending"}`}
      >
        {label}
        {isActive && (
          <span className="text-xs" aria-hidden="true">
            {currentSortOrder === "asc" ? "↑" : "↓"}
          </span>
        )}
      </button>
    </th>
  );
});

TableHeader.displayName = "TableHeader";

interface OrderRowProps {
  order: Order;
  onRowClick: (orderId: string) => void;
  onDeleteClick: (orderId: string, orderNumber: string) => void;
}

const OrderRow: React.FC<OrderRowProps> = React.memo(({ order, onRowClick, onDeleteClick }) => {
  const [showDropdown, setShowDropdown] = useState(false);
  const [dropdownPosition, setDropdownPosition] = useState<{ top: number; right: number } | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const primaryPayment = order.payments?.[0] || null;
  const isRazorpayPaid = primaryPayment?.gateway === "razorpay" && primaryPayment?.status === "completed";

  // Calculate dropdown position when opened
  useEffect(() => {
    if (showDropdown && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      setDropdownPosition({
        top: rect.bottom + 4,
        right: window.innerWidth - rect.right,
      });
    } else {
      setDropdownPosition(null);
    }
  }, [showDropdown]);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        buttonRef.current && !buttonRef.current.contains(event.target as Node) &&
        dropdownRef.current && !dropdownRef.current.contains(event.target as Node)
      ) {
        setShowDropdown(false);
      }
    }

    if (showDropdown) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [showDropdown]);

  const handleRowClick = React.useCallback(() => {
    onRowClick(order.id);
  }, [order.id, onRowClick]);

  const handleLinkClick = React.useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
  }, []);

  const handleMenuClick = React.useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    setShowDropdown((prev) => !prev);
  }, []);

  const handleViewClick = React.useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    setShowDropdown(false);
    router.push(`/dashboard/orders/${order.id}`);
  }, [order.id, router]);

  const handleDeleteClick = React.useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    setShowDropdown(false);
    onDeleteClick(order.id, order.order_number);
  }, [order.id, order.order_number, onDeleteClick]);

  return (
    <tr
        className="hover:bg-opacity-50 transition-colors cursor-pointer border-b"
        style={{ 
          background: "transparent",
          borderColor: "var(--admin-border)",
        }}
        onClick={handleRowClick}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            handleRowClick();
          }
        }}
        aria-label={`View order ${order.order_number}`}
      >
        <td className="px-4 py-3 text-sm whitespace-nowrap" style={{ color: "var(--admin-text-muted)" }}>
          {formatDate(order.created_at)}
        </td>
        <td className="px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="font-semibold text-sm" style={{ color: "var(--admin-secondary)" }}>
              {order.order_number}
            </div>
            {order.applied_coupon_id && (
              <span 
                className="text-[10px] px-1.5 py-0.5 rounded font-bold uppercase"
                style={{ background: "var(--admin-success-light)", color: "var(--admin-success-dark)" }}
                title="Coupon Applied"
              >
                Coupon
              </span>
            )}
          </div>
          <div className="text-xs mt-0.5" style={{ color: "var(--admin-text-muted)" }}>
            {order.items_count} item{order.items_count !== 1 ? "s" : ""}
          </div>
        </td>
        <td className="px-4 py-3">
          <div className="font-medium text-sm truncate max-w-[180px]" title={order.vendor.store_name}>
            {order.vendor.store_name}
          </div>
          <div className="text-xs mt-0.5 truncate max-w-[180px]" style={{ color: "var(--admin-text-muted)" }} title={order.vendor.email}>
            {order.vendor.email}
          </div>
        </td>
        <td className="px-4 py-3">
          <div className="font-medium text-sm truncate max-w-[180px]" title={order.customer.full_name}>
            {order.customer.full_name}
          </div>
          <div className="text-xs mt-0.5 truncate max-w-[180px]" style={{ color: "var(--admin-text-muted)" }} title={order.customer.email}>
            {order.customer.email}
          </div>
        </td>
        <td className="px-4 py-3">
          <div className="font-semibold text-sm">{formatCurrency(order.total_amount)}</div>
          {order.commission_amount > 0 && (
            <div className="text-xs mt-0.5" style={{ color: "var(--admin-text-muted)" }}>
              Comm: {formatCurrency(order.commission_amount)}
            </div>
          )}
        </td>
        <td className="px-4 py-3">
          <OrderStatusBadge status={order.status} />
        </td>
        <td className="px-4 py-3">
          <PaymentStatusBadge payment={primaryPayment} />
        </td>
        <td className="px-4 py-3">
          <div className="relative inline-block">
            <button
              ref={buttonRef}
              onClick={handleMenuClick}
              className="p-1.5 rounded hover:bg-opacity-20 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-1"
              style={{ 
                color: "var(--admin-text-muted)",
                background: showDropdown ? "var(--admin-bg-secondary)" : "transparent"
              }}
              aria-label={`Actions for order ${order.order_number}`}
              aria-expanded={showDropdown}
              aria-haspopup="true"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
              </svg>
            </button>
            {showDropdown && dropdownPosition && typeof window !== 'undefined' && createPortal(
              <div
                ref={dropdownRef}
                className="fixed w-44 rounded-lg shadow-xl z-[9999] py-1.5 min-w-[120px]"
                style={{ 
                  background: "var(--admin-bg-card)",
                  border: "1px solid var(--admin-border)",
                  boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)",
                  top: `${dropdownPosition.top}px`,
                  right: `${dropdownPosition.right}px`,
                }}
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  onClick={handleViewClick}
                  className="w-full text-left px-4 py-2.5 text-sm font-medium hover:opacity-80 transition-all"
                  style={{ 
                    color: "var(--admin-text)",
                    background: "transparent"
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = "var(--admin-bg-secondary)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = "transparent";
                  }}
                >
                  View
                </button>
                <div className="h-px my-1" style={{ background: "var(--admin-border)" }} />
                <button
                  onClick={handleDeleteClick}
                  className="w-full text-left px-4 py-2.5 text-sm font-medium hover:opacity-80 transition-all"
                  style={{ 
                    color: "var(--admin-error)",
                    background: "transparent"
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = "var(--admin-error-light)";
                    e.currentTarget.style.opacity = "0.9";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = "transparent";
                    e.currentTarget.style.opacity = "1";
                  }}
                >
                  Delete
                </button>
              </div>,
              document.body
            )}
          </div>
        </td>
      </tr>
  );
});

OrderRow.displayName = "OrderRow";

export const OrdersTable: React.FC<OrdersTableProps> = React.memo(({ orders, sortField, sortOrder, onSort, onDelete }) => {
  const router = useRouter();
  const [deleteConfirm, setDeleteConfirm] = useState<{ orderId: string; orderNumber: string } | null>(null);

  const handleRowClick = React.useCallback((orderId: string) => {
    router.push(`/dashboard/orders/${orderId}`);
  }, [router]);

  const handleSort = React.useCallback((field: SortField) => {
    onSort(field);
  }, [onSort]);

  const handleDeleteClick = React.useCallback((orderId: string, orderNumber: string) => {
    setDeleteConfirm({ orderId, orderNumber });
  }, []);

  const handleDeleteConfirm = React.useCallback(async () => {
    if (!deleteConfirm) return;

    try {
      const supabase = createBrowserClient();
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      const { data: { session } } = await supabase.auth.getSession();
      if (userError || !user || !session?.access_token) {
        toast.error("Session expired. Please login again.");
        setDeleteConfirm(null);
        return;
      }

      const response = await fetch(`/api/orders/${deleteConfirm.orderId}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to delete order");
      }

      toast.success(`Order ${deleteConfirm.orderNumber} deleted successfully`);
      setDeleteConfirm(null);
      
      // Refresh orders list
      if (onDelete) {
        onDelete();
      }
    } catch (error: any) {
      console.error("Delete order error:", error);
      toast.error(error.message || "Failed to delete order");
      setDeleteConfirm(null);
    }
  }, [deleteConfirm, onDelete]);

  const tableHeaders = useMemo(
    () => [
      { label: "Date", field: "created_at" as SortField },
      { label: "Order Number", field: null },
      { label: "Vendor", field: "vendor" as SortField },
      { label: "Customer", field: null },
      { label: "Amount", field: "total_amount" as SortField },
      { label: "Status", field: "status" as SortField },
      { label: "Payment", field: null },
      { label: "Actions", field: null },
    ],
    []
  );

  return (
    <div className="rounded-lg border" style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}>
      <div className="overflow-x-auto overflow-y-visible">
        <table className="w-full" role="table" aria-label="Orders table">
          <thead>
            <tr className="border-b" style={{ background: "var(--admin-bg-secondary)", borderColor: "var(--admin-border)" }}>
              {tableHeaders.map((header, index) =>
                header.field ? (
                  <TableHeader
                    key={header.field}
                    label={header.label}
                    sortField={header.field}
                    currentSortField={sortField}
                    currentSortOrder={sortOrder}
                    onSort={() => handleSort(header.field!)}
                  />
                ) : (
                  <th
                    key={index}
                    className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider"
                    style={{ color: "var(--admin-text-muted)" }}
                  >
                    {header.label}
                  </th>
                )
              )}
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <OrderRow key={order.id} order={order} onRowClick={handleRowClick} onDeleteClick={handleDeleteClick} />
            ))}
          </tbody>
        </table>
      </div>
      {deleteConfirm && (
        <ConfirmDialog
          open={true}
          title="Delete Order"
          message={`Are you sure you want to delete order ${deleteConfirm.orderNumber}? This action cannot be undone.`}
          confirmText="Delete"
          cancelText="Cancel"
          variant="danger"
          onConfirm={handleDeleteConfirm}
          onCancel={() => setDeleteConfirm(null)}
        />
      )}
    </div>
  );
});

OrdersTable.displayName = "OrdersTable";
