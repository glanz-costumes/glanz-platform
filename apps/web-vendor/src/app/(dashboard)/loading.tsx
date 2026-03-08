/**
 * Loading UI for dashboard pages
 * Shows while page data is being fetched
 */

export default function DashboardLoading() {
    return (
        <div className="flex items-center justify-center min-h-[400px]">
            <div className="flex flex-col items-center gap-4">
                <div
                    className="w-12 h-12 border-4 rounded-full animate-spin"
                    style={{
                        borderTopColor: "var(--admin-secondary)",
                        borderRightColor: "var(--admin-border)",
                        borderBottomColor: "var(--admin-border)",
                        borderLeftColor: "var(--admin-border)",
                    }}
                />
                <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
                    Loading...
                </p>
            </div>
        </div>
    );
}
