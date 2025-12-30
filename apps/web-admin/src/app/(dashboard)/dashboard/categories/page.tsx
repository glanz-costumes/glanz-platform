/**
 * Categories Page (Placeholder)
 */

export default function CategoriesPage() {
  return (
    <div>
      <div className="mb-6">
        <h1 
          className="text-2xl font-bold"
          style={{ color: "var(--admin-text)" }}
        >
          Categories
        </h1>
        <p style={{ color: "var(--admin-text-muted)" }}>
          Manage product categories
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
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
          </svg>
        </div>
        <p className="font-medium" style={{ color: "var(--admin-text)" }}>
          Coming Soon
        </p>
        <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
          Category management will be available after vendor setup is complete
        </p>
      </div>
    </div>
  );
}
