/**
 * Audit Logging Utility for Order Operations
 * 
 * Provides non-blocking audit logging for order management actions.
 * Critical for MNC-level compliance, financial accountability, and security.
 * 
 * Usage:
 * ```ts
 * await logOrderAuditEvent(
 *   userId,
 *   "order_status_updated",
 *   orderId,
 *   { status: { from: "pending", to: "shipped" } },
 *   request
 * );
 * ```
 */

import { NextRequest } from "next/server";
import { createAdminClient } from "@glanz/supabase-client";
import { getClientIP } from "./server-auth-utils";

export type OrderAuditAction =
  | "order_status_updated"
  | "order_notes_updated"
  | "order_viewed"
  | "commission_recalculated"
  | "settlement_status_changed"
  | "settlement_created"
  | "settlement_collected"
  | "order_deleted";

export interface OrderAuditChanges {
  status?: { from: string; to: string };
  admin_notes?: { from: string | null; to: string | null };
  shipped_at?: { from: string | null; to: string | null };
  delivered_at?: { from: string | null; to: string | null };
  tracking_number?: { from: string | null; to: string | null };
  tracking_url?: { from: string | null; to: string | null };
  [key: string]: { from: any; to: any } | undefined;
}

export interface OrderAuditMetadata {
  order_number?: string;
  vendor_id?: string;
  customer_id?: string;
  total_amount?: number;
  commission_amount?: number;
  vendor_payable?: number;
  settlement_id?: string | null;
  [key: string]: unknown;
}

/**
 * Log an audit event for order operations
 * 
 * Non-blocking: Errors are logged but don't fail the operation
 * 
 * @param userId - Admin user ID who performed the action
 * @param action - Type of action performed
 * @param orderId - Order ID being modified
 * @param changes - Before/after values for changed fields
 * @param request - NextRequest object for IP and user agent
 * @param metadata - Additional order metadata (order_number, vendor_id, etc.)
 */
export async function logOrderAuditEvent(
  userId: string,
  action: OrderAuditAction,
  orderId: string,
  changes: OrderAuditChanges,
  request: NextRequest,
  metadata?: OrderAuditMetadata
): Promise<void> {
  try {
    const supabase = createAdminClient();
    const ipAddress = getClientIP(request);
    const userAgent = request.headers.get("user-agent") || "unknown";

    await supabase.from("audit_logs").insert({
      user_id: userId,
      action: action,
      resource_type: "order",
      resource_id: orderId,
      changes: changes as Record<string, unknown>,
      ip_address: ipAddress,
      user_agent: userAgent,
      metadata: metadata || {},
    });
  } catch (error) {
    // Non-blocking: Log error but don't fail the operation
    console.error(`Failed to log order audit event [${action}] for order ${orderId}:`, error);
  }
}

/**
 * Helper to build changes object for status updates
 */
export function buildStatusChangeChanges(
  currentOrder: { status: string; admin_notes?: string | null },
  newStatus?: string,
  newAdminNotes?: string | null
): OrderAuditChanges {
  const changes: OrderAuditChanges = {};

  if (newStatus && newStatus !== currentOrder.status) {
    changes.status = {
      from: currentOrder.status,
      to: newStatus,
    };
  }

  if (newAdminNotes !== undefined && newAdminNotes !== currentOrder.admin_notes) {
    changes.admin_notes = {
      from: currentOrder.admin_notes ?? null,
      to: newAdminNotes ?? null,
    };
  }

  return changes;
}
