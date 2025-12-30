/**
 * Settings Page (Placeholder)
 */

export default function SettingsPage() {
  return (
    <div>
      <div className="mb-6">
        <h1 
          className="text-2xl font-bold"
          style={{ color: "var(--admin-text)" }}
        >
          Settings
        </h1>
        <p style={{ color: "var(--admin-text-muted)" }}>
          Platform configuration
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
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
        </div>
        <p className="font-medium" style={{ color: "var(--admin-text)" }}>
          Coming Soon
        </p>
        <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
          Platform settings will be available soon
        </p>
      </div>
    </div>
  );
}
