/**
 * Orders Page (Placeholder)
 */

export default function OrdersPage() {
  return (
    <div>
      <div className="mb-6">
        <h1 
          className="text-2xl font-bold"
          style={{ color: "var(--admin-text)" }}
        >
          Orders
        </h1>
        <p style={{ color: "var(--admin-text-muted)" }}>
          View and manage all platform orders
        </p>
      </div>

      <div 
        className="rounded-xl p-12 text-center"
        style={{ 
          background: "var(--admin-bg-card)",
          boxShadow: "var(--admin-shadow)"
        }}
      >
        <div 
          className="w-16 h-16 mx-auto mb-4 rounded-full flex items-center justify-center"
          style={{ background: "var(--admin-info-light)" }}
        >
          <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="var(--admin-info)">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
          </svg>
        </div>
        <p className="font-medium" style={{ color: "var(--admin-text)" }}>
          Coming Soon
        </p>
        <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
          Order management will be available after vendor and product setup
        </p>
      </div>
    </div>
  );
}
