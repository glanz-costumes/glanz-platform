"use client";

export function ProductsSkeleton() {
    return (
        <div className="overflow-x-auto">
            <table className="w-full border-collapse">
                <thead>
                    <tr className="border-b border-gray-200 bg-gray-50">
                        <th className="w-12 px-4 py-3 text-left">
                            <div className="w-4 h-4 bg-gray-200 rounded" />
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                            Product
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                            Status
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                            Inventory
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                            Category
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                            Price
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                            Updated
                        </th>
                        <th className="w-12 px-4 py-3"></th>
                    </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                    {Array.from({ length: 10 }).map((_, i) => (
                        <tr key={i} className="animate-pulse">
                            <td className="px-4 py-3">
                                <div className="w-4 h-4 bg-gray-200 rounded" />
                            </td>
                            <td className="px-4 py-3">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 bg-gray-200 rounded-md" />
                                    <div className="flex-1 space-y-2">
                                        <div className="h-4 bg-gray-200 rounded w-32" />
                                        <div className="h-3 bg-gray-200 rounded w-20" />
                                    </div>
                                </div>
                            </td>
                            <td className="px-4 py-3">
                                <div className="h-5 bg-gray-200 rounded w-16" />
                            </td>
                            <td className="px-4 py-3">
                                <div className="h-4 bg-gray-200 rounded w-20" />
                            </td>
                            <td className="px-4 py-3">
                                <div className="h-4 bg-gray-200 rounded w-24" />
                            </td>
                            <td className="px-4 py-3">
                                <div className="h-4 bg-gray-200 rounded w-16" />
                            </td>
                            <td className="px-4 py-3">
                                <div className="h-4 bg-gray-200 rounded w-20" />
                            </td>
                            <td className="px-4 py-3">
                                <div className="w-5 h-5 bg-gray-200 rounded" />
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

