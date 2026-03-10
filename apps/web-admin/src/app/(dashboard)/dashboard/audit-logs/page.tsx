/**
 * Audit Logs Viewer Page
 * View and filter all audit logs for order operations, commission recalculations, and settlement changes
 */

"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { createBrowserClient } from "@glanz/supabase-client";

interface AuditLog {
  id: string;
  user_id: string | null;
  action: string;
  resource_type: string;
  resource_id: string | null;
  changes: Record<string, any> | null;
  ip_address: string | null;
  user_agent: string | null;
  metadata: Record<string, any>;
  created_at: string;
  user?: {
    id: string;
    full_name: string | null;
    email: string;
  } | null;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
}

const ITEMS_PER_PAGE = 50;

// Action badge component
function ActionBadge({ action }: { action: string }) {
  const actionColors: Record<string, { bg: string; color: string; label: string }> = {
    order_status_updated: { 
      bg: "var(--admin-info-light)", 
      color: "var(--admin-info-dark)",
      label: "Status Updated"
    },
    order_notes_updated: { 
      bg: "var(--admin-warning-light)", 
      color: "var(--admin-warning-dark)",
      label: "Notes Updated"
    },
    order_viewed: { 
      bg: "var(--admin-bg)", 
      color: "var(--admin-text-muted)",
      label: "Order Viewed"
    },
    commission_recalculated: { 
      bg: "var(--admin-success-light)", 
      color: "var(--admin-success-dark)",
      label: "Commission Recalculated"
    },
    settlement_status_changed: { 
      bg: "var(--admin-error-light)", 
      color: "var(--admin-error-dark)",
      label: "Settlement Changed"
    },
  };

  const colors = actionColors[action] || { 
    bg: "var(--admin-bg)", 
    color: "var(--admin-text)",
    label: action.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase())
  };

  return (
    <span
      className="px-2.5 py-1 rounded-full text-xs font-medium"
      style={{ background: colors.bg, color: colors.color }}
    >
      {colors.label}
    </span>
  );
}

// Format date/time
function formatDateTime(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

// Format changes for display
function formatChanges(changes: Record<string, any> | null): string {
  if (!changes || Object.keys(changes).length === 0) {
    return "No changes";
  }

  const changeStrings = Object.entries(changes).map(([key, value]) => {
    if (value && typeof value === "object" && "from" in value && "to" in value) {
      const fromValue = value.from === null ? "null" : value.from;
      const toValue = value.to === null ? "null" : value.to;
      return `${key}: ${fromValue} → ${toValue}`;
    }
    return `${key}: ${JSON.stringify(value)}`;
  });

  return changeStrings.join(", ");
}

export default function AuditLogsPage() {
  const [auditLogs, setAuditLogs] = React.useState<AuditLog[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [pagination, setPagination] = React.useState<Pagination>({
    page: 1,
    limit: ITEMS_PER_PAGE,
    total: 0,
    total_pages: 0,
  });

  // Filters
  const [resourceTypeFilter, setResourceTypeFilter] = React.useState("");
  const [resourceIdFilter, setResourceIdFilter] = React.useState("");
  const [actionFilter, setActionFilter] = React.useState("");
  const [startDateFilter, setStartDateFilter] = React.useState("");
  const [endDateFilter, setEndDateFilter] = React.useState("");
  const [expandedLogId, setExpandedLogId] = React.useState<string | null>(null);

  React.useEffect(() => {
    fetchAuditLogs();
  }, [pagination.page, resourceTypeFilter, resourceIdFilter, actionFilter, startDateFilter, endDateFilter]);

  const getAuthToken = async () => {
    const supabase = createBrowserClient();
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    const { data: { session } } = await supabase.auth.getSession();
    if (userError || !user) return null;
    return session?.access_token;
  };

  const fetchAuditLogs = async () => {
    try {
      setLoading(true);
      const token = await getAuthToken();
      if (!token) {
        toast.error("Session expired. Please login again.");
        return;
      }

      const params = new URLSearchParams({
        page: pagination.page.toString(),
        limit: pagination.limit.toString(),
      });

      if (resourceTypeFilter) params.append("resource_type", resourceTypeFilter);
      if (resourceIdFilter) params.append("resource_id", resourceIdFilter);
      if (actionFilter) params.append("action", actionFilter);
      if (startDateFilter) params.append("start_date", startDateFilter);
      if (endDateFilter) params.append("end_date", endDateFilter);

      const response = await fetch(`/api/audit-logs?${params.toString()}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to fetch audit logs");
      }

      const data = await response.json();
      setAuditLogs(data.audit_logs || []);
      setPagination(data.pagination || pagination);
    } catch (error: any) {
      console.error("Error fetching audit logs:", error);
      toast.error(error.message || "Failed to fetch audit logs");
    } finally {
      setLoading(false);
    }
  };

  const handleResetFilters = () => {
    setResourceTypeFilter("");
    setResourceIdFilter("");
    setActionFilter("");
    setStartDateFilter("");
    setEndDateFilter("");
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  return (
    <div className="p-6" style={{ color: "var(--admin-text)" }}>
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold mb-2">Audit Logs</h1>
        <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
          View and filter audit logs for order operations, commission recalculations, and settlement changes
        </p>
      </div>

      {/* Filters */}
      <div className="mb-6 p-4 rounded-lg border" style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {/* Resource Type Filter */}
          <div>
            <label className="block text-sm font-medium mb-1">Resource Type</label>
            <select
              value={resourceTypeFilter}
              onChange={(e) => {
                setResourceTypeFilter(e.target.value);
                setPagination((prev) => ({ ...prev, page: 1 }));
              }}
              className="w-full px-3 py-2 rounded-lg border text-sm"
              style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
            >
              <option value="">All</option>
              <option value="order">Order</option>
            </select>
          </div>

          {/* Action Filter */}
          <div>
            <label className="block text-sm font-medium mb-1">Action</label>
            <select
              value={actionFilter}
              onChange={(e) => {
                setActionFilter(e.target.value);
                setPagination((prev) => ({ ...prev, page: 1 }));
              }}
              className="w-full px-3 py-2 rounded-lg border text-sm"
              style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
            >
              <option value="">All Actions</option>
              <option value="order_status_updated">Status Updated</option>
              <option value="order_notes_updated">Notes Updated</option>
              <option value="order_viewed">Order Viewed</option>
              <option value="commission_recalculated">Commission Recalculated</option>
              <option value="settlement_status_changed">Settlement Changed</option>
            </select>
          </div>

          {/* Resource ID Filter */}
          <div>
            <label className="block text-sm font-medium mb-1">Resource ID</label>
            <input
              type="text"
              value={resourceIdFilter}
              onChange={(e) => {
                setResourceIdFilter(e.target.value);
                setPagination((prev) => ({ ...prev, page: 1 }));
              }}
              placeholder="Order ID..."
              className="w-full px-3 py-2 rounded-lg border text-sm"
              style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
            />
          </div>

          {/* Start Date Filter */}
          <div>
            <label className="block text-sm font-medium mb-1">Start Date</label>
            <input
              type="date"
              value={startDateFilter}
              onChange={(e) => {
                setStartDateFilter(e.target.value);
                setPagination((prev) => ({ ...prev, page: 1 }));
              }}
              onClick={(e) => e.currentTarget.showPicker()}
              className="w-full px-3 py-2 rounded-lg border text-sm"
              style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
            />
          </div>

          {/* End Date Filter */}
          <div>
            <label className="block text-sm font-medium mb-1">End Date</label>
            <input
              type="date"
              value={endDateFilter}
              onChange={(e) => {
                setEndDateFilter(e.target.value);
                setPagination((prev) => ({ ...prev, page: 1 }));
              }}
              onClick={(e) => e.currentTarget.showPicker()}
              className="w-full px-3 py-2 rounded-lg border text-sm"
              style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
            />
          </div>
        </div>

        {/* Reset Filters Button */}
        {(resourceTypeFilter || resourceIdFilter || actionFilter || startDateFilter || endDateFilter) && (
          <div className="mt-4">
            <button
              onClick={handleResetFilters}
              className="px-4 py-2 rounded-lg text-sm font-medium"
              style={{ 
                background: "var(--admin-secondary)", 
                color: "white" 
              }}
            >
              Reset Filters
            </button>
          </div>
        )}
      </div>

      {/* Audit Logs Table */}
      {loading ? (
        <div className="text-center py-12">
          <p style={{ color: "var(--admin-text-muted)" }}>Loading audit logs...</p>
        </div>
      ) : auditLogs.length === 0 ? (
        <div className="text-center py-12">
          <p style={{ color: "var(--admin-text-muted)" }}>No audit logs found</p>
        </div>
      ) : (
        <>
          <div className="rounded-lg border overflow-hidden" style={{ borderColor: "var(--admin-border)" }}>
            <table className="w-full">
              <thead style={{ background: "var(--admin-bg-secondary)" }}>
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase" style={{ color: "var(--admin-text-muted)" }}>
                    Timestamp
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase" style={{ color: "var(--admin-text-muted)" }}>
                    Action
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase" style={{ color: "var(--admin-text-muted)" }}>
                    User
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase" style={{ color: "var(--admin-text-muted)" }}>
                    Resource
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase" style={{ color: "var(--admin-text-muted)" }}>
                    Changes
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase" style={{ color: "var(--admin-text-muted)" }}>
                    IP Address
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase" style={{ color: "var(--admin-text-muted)" }}>
                    Details
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: "var(--admin-border)" }}>
                {auditLogs.map((log) => (
                  <React.Fragment key={log.id}>
                    <tr className="hover:bg-opacity-50" style={{ background: expandedLogId === log.id ? "var(--admin-bg-secondary)" : "transparent" }}>
                      <td className="px-4 py-3 text-sm">
                        {formatDateTime(log.created_at)}
                      </td>
                      <td className="px-4 py-3">
                        <ActionBadge action={log.action} />
                      </td>
                      <td className="px-4 py-3 text-sm">
                        {log.user ? (
                          <div>
                            <div className="font-medium">{log.user.full_name || "Unknown"}</div>
                            <div className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                              {log.user.email}
                            </div>
                          </div>
                        ) : (
                          <span style={{ color: "var(--admin-text-muted)" }}>System</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <div>
                          <div className="font-medium">{log.resource_type}</div>
                          {log.resource_id && (
                            <div className="text-xs font-mono" style={{ color: "var(--admin-text-muted)" }}>
                              {log.resource_id.substring(0, 8)}...
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm max-w-xs truncate" style={{ color: "var(--admin-text-muted)" }}>
                        {formatChanges(log.changes)}
                      </td>
                      <td className="px-4 py-3 text-xs font-mono" style={{ color: "var(--admin-text-muted)" }}>
                        {log.ip_address || "N/A"}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => setExpandedLogId(expandedLogId === log.id ? null : log.id)}
                          className="text-sm font-medium px-3 py-1 rounded"
                          style={{ 
                            background: expandedLogId === log.id ? "var(--admin-secondary)" : "var(--admin-bg-secondary)",
                            color: expandedLogId === log.id ? "white" : "var(--admin-text)"
                          }}
                        >
                          {expandedLogId === log.id ? "Hide" : "Show"}
                        </button>
                      </td>
                    </tr>
                    {expandedLogId === log.id && (
                      <tr>
                        <td colSpan={7} className="px-4 py-4" style={{ background: "var(--admin-bg-secondary)" }}>
                          <div className="space-y-3">
                            <div>
                              <h4 className="text-sm font-semibold mb-2">Full Details</h4>
                              <div className="grid grid-cols-2 gap-4 text-sm">
                                <div>
                                  <span className="font-medium">User Agent:</span>
                                  <p className="mt-1 font-mono text-xs break-all" style={{ color: "var(--admin-text-muted)" }}>
                                    {log.user_agent || "N/A"}
                                  </p>
                                </div>
                                <div>
                                  <span className="font-medium">User ID:</span>
                                  <p className="mt-1 font-mono text-xs" style={{ color: "var(--admin-text-muted)" }}>
                                    {log.user_id || "N/A"}
                                  </p>
                                </div>
                              </div>
                            </div>
                            <div>
                              <span className="font-medium">Changes (JSON):</span>
                              <pre className="mt-1 p-3 rounded text-xs overflow-auto font-mono" style={{ background: "var(--admin-bg)", color: "var(--admin-text-muted)" }}>
                                {JSON.stringify(log.changes, null, 2)}
                              </pre>
                            </div>
                            {log.metadata && Object.keys(log.metadata).length > 0 && (
                              <div>
                                <span className="font-medium">Metadata:</span>
                                <pre className="mt-1 p-3 rounded text-xs overflow-auto font-mono" style={{ background: "var(--admin-bg)", color: "var(--admin-text-muted)" }}>
                                  {JSON.stringify(log.metadata, null, 2)}
                                </pre>
                              </div>
                            )}
                            {log.resource_id && log.resource_type === "order" && (
                              <div>
                                <Link
                                  href={`/dashboard/orders/${log.resource_id}`}
                                  className="text-sm font-medium inline-block"
                                  style={{ color: "var(--admin-secondary)" }}
                                >
                                  View Order →
                                </Link>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {pagination.total_pages > 1 && (
            <div className="mt-6 flex items-center justify-between">
              <div className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
                Showing {((pagination.page - 1) * pagination.limit) + 1} to {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} entries
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setPagination((prev) => ({ ...prev, page: prev.page - 1 }))}
                  disabled={pagination.page === 1}
                  className="px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{ 
                    background: pagination.page === 1 ? "var(--admin-bg-secondary)" : "var(--admin-secondary)",
                    color: pagination.page === 1 ? "var(--admin-text-muted)" : "white"
                  }}
                >
                  Previous
                </button>
                <button
                  onClick={() => setPagination((prev) => ({ ...prev, page: prev.page + 1 }))}
                  disabled={pagination.page >= pagination.total_pages}
                  className="px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{ 
                    background: pagination.page >= pagination.total_pages ? "var(--admin-bg-secondary)" : "var(--admin-secondary)",
                    color: pagination.page >= pagination.total_pages ? "var(--admin-text-muted)" : "white"
                  }}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
