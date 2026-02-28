"use client";

export function ProductsSkeleton() {
    return (
        <div className="overflow-x-auto">
            <table className="w-full border-collapse">
                <thead>
                    <tr className="border-b" style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}>
                        <th className="w-12 px-4 py-3 text-left">
                            <div className="w-4 h-4 rounded" style={{ background: "var(--admin-border-light)" }} />
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--admin-text-muted)" }}>
                            Product
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--admin-text-muted)" }}>
                            Status
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--admin-text-muted)" }}>
                            Inventory
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--admin-text-muted)" }}>
                            Category
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--admin-text-muted)" }}>
                            Price
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--admin-text-muted)" }}>
                            Updated
                        </th>
                        <th className="w-12 px-4 py-3"></th>
                    </tr>
                </thead>
                <tbody className="divide-y" style={{ background: "var(--admin-bg-card)", borderColor: "var(--admin-border)" }}>
                    {Array.from({ length: 10 }).map((_, i) => (
                        <tr key={i} className="animate-pulse">
                            <td className="px-4 py-3">
                                <div className="w-4 h-4 rounded" style={{ background: "var(--admin-border-light)" }} />
                            </td>
                            <td className="px-4 py-3">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-md" style={{ background: "var(--admin-border-light)" }} />
                                    <div className="flex-1 space-y-2">
                                        <div className="h-4 rounded w-32" style={{ background: "var(--admin-border-light)" }} />
                                        <div className="h-3 rounded w-20" style={{ background: "var(--admin-border-light)" }} />
                                    </div>
                                </div>
                            </td>
                            <td className="px-4 py-3">
                                <div className="h-5 rounded w-16" style={{ background: "var(--admin-border-light)" }} />
                            </td>
                            <td className="px-4 py-3">
                                <div className="h-4 rounded w-20" style={{ background: "var(--admin-border-light)" }} />
                            </td>
                            <td className="px-4 py-3">
                                <div className="h-4 rounded w-24" style={{ background: "var(--admin-border-light)" }} />
                            </td>
                            <td className="px-4 py-3">
                                <div className="h-4 rounded w-16" style={{ background: "var(--admin-border-light)" }} />
                            </td>
                            <td className="px-4 py-3">
                                <div className="h-4 rounded w-20" style={{ background: "var(--admin-border-light)" }} />
                            </td>
                            <td className="px-4 py-3">
                                <div className="w-5 h-5 rounded" style={{ background: "var(--admin-border-light)" }} />
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

