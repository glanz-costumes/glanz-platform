"use client";

import { useState, useEffect, useCallback } from "react";
import { Search, X, Filter } from "lucide-react";
import { OrderItemCard } from "@/components/orders/order-item-card";
import { useRouter, usePathname, useSearchParams } from "next/navigation";

import type { Order, OrderItem } from "@glanz/contracts";

export type UserOrderItem = OrderItem & {
    order: Pick<Order, "id" | "status" | "delivered_at"> | null;
    // We need to allow for any because of how supabase returns joined data sometimes,
    // or we can be strict. The query returns order_items with nested order object.
    // The previous code accesses item.order_id (from OrderItem) and item.order?.id.
};

interface OrdersContentProps {
    items: UserOrderItem[];
}

export default function OrdersContent({ items }: OrdersContentProps) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    // Local state for immediate UI feedback
    const [searchQuery, setSearchQuery] = useState(searchParams.get("q") || "");
    const [selectedStatus, setSelectedStatus] = useState<string[]>(
        searchParams.get("status")?.split(",").filter(Boolean) || []
    );
    const [showMobileFilters, setShowMobileFilters] = useState(false);

    // Debounced Search Update
    const updateSearch = useCallback(
        (term: string) => {
            const params = new URLSearchParams(searchParams.toString());
            if (term) {
                params.set("q", term);
            } else {
                params.delete("q");
            }
            router.push(`${pathname}?${params.toString()}`);
        },
        [pathname, router, searchParams]
    );

    // Simple custom debounce
    useEffect(() => {
        const timer = setTimeout(() => {
            if (searchQuery !== (searchParams.get("q") || "")) {
                updateSearch(searchQuery);
            }
        }, 500);
        return () => clearTimeout(timer);
    }, [searchQuery, updateSearch, searchParams]);

    const toggleStatus = (status: string) => {
        const newStatus = selectedStatus.includes(status)
            ? selectedStatus.filter((s) => s !== status)
            : [...selectedStatus, status];

        setSelectedStatus(newStatus);

        // Update URL immediately for filters
        const params = new URLSearchParams(searchParams.toString());
        if (newStatus.length > 0) {
            params.set("status", newStatus.join(","));
        } else {
            params.delete("status");
        }
        router.push(`${pathname}?${params.toString()}`);
    };

    const clearFilters = () => {
        setSelectedStatus([]);
        const params = new URLSearchParams(searchParams.toString());
        params.delete("status");
        router.push(`${pathname}?${params.toString()}`);
    };

    return (
        <div className="min-h-screen bg-gray-50 py-4 lg:py-8">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                {/* Mobile Header
                <div className="lg:hidden flex items-center gap-3 mb-4">
                    <Link href="/account" className="p-1 -ml-1">
                        <ArrowLeft className="w-6 h-6 text-gray-700" />
                    </Link>
                    <h1 className="text-lg font-medium text-gray-900">My Orders</h1>
                </div> */}

                <div className="flex gap-8">
                    {/* Left Sidebar - Filters */}
                    <div
                        className={`
                        w-64 shrink-0 
                        ${showMobileFilters ? "fixed inset-0 z-50 bg-white w-full h-full overflow-y-auto p-4" : "hidden lg:block"}
                    `}
                    >
                        <div
                            className={`
                            ${showMobileFilters ? "" : "bg-white rounded-lg border border-gray-200 shadow-sm sticky top-24 overflow-hidden"}
                        `}
                        >
                            {/* Mobile Close Header */}
                            {showMobileFilters && (
                                <div className="flex items-center justify-between mb-6 lg:hidden">
                                    <h2 className="text-xl font-semibold text-gray-900">Filters</h2>
                                    <button onClick={() => setShowMobileFilters(false)} className="p-2 -mr-2 text-gray-500">
                                        <X className="w-6 h-6" />
                                    </button>
                                </div>
                            )}

                            <div className={showMobileFilters ? "" : "p-5 border-b border-gray-200"}>
                                <div className="flex items-center justify-between mb-4">
                                    <h2
                                        className={`font-semibold text-lg text-gray-900 ${showMobileFilters ? "hidden" : ""}`}
                                    >
                                        Filters
                                    </h2>
                                    {selectedStatus.length > 0 && (
                                        <button
                                            onClick={clearFilters}
                                            className="text-xs font-medium text-primary hover:text-primary/80"
                                        >
                                            Clear All
                                        </button>
                                    )}
                                </div>

                                <div className="space-y-4">
                                    <div>
                                        <h3 className="text-sm font-medium text-gray-900 mb-3">Order Status</h3>
                                        <div className="space-y-2">
                                            {["On the way", "Delivered", "Cancelled", "Returned"].map((status) => (
                                                <label key={status} className="flex items-center gap-3 cursor-pointer py-1">
                                                    <div className="relative flex items-center">
                                                        <input
                                                            type="checkbox"
                                                            className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary/20"
                                                            checked={selectedStatus.includes(status)}
                                                            onChange={() => toggleStatus(status)}
                                                        />
                                                    </div>
                                                    <span className="text-sm text-gray-600">{status}</span>
                                                </label>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Mobile Bottom Action */}
                        {showMobileFilters && (
                            <div className="mt-8 flex gap-3 lg:hidden">
                                <button
                                    onClick={() => {
                                        clearFilters();
                                        setShowMobileFilters(false);
                                    }}
                                    className="flex-1 py-3 border border-gray-300 rounded-lg font-medium text-gray-700"
                                >
                                    Clear
                                </button>
                                <button
                                    onClick={() => setShowMobileFilters(false)}
                                    className="flex-1 py-3 bg-primary text-white rounded-lg font-medium shadow-sm"
                                >
                                    Apply
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Right Content */}
                    <div className="flex-1 space-y-4">
                        {/* Search Bar & Mobile Filter */}
                        <div className="flex gap-3">
                            <div className="relative flex-1">
                                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                    <Search className="h-5 w-5 text-gray-400" />
                                </div>
                                <input
                                    type="text"
                                    placeholder="Search your orders..."
                                    className="block w-full pl-11 pr-4 py-2.5 bg-white border border-gray-200 rounded-lg text-sm shadow-sm placeholder-gray-400
                                             focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                />
                            </div>

                            {/* Mobile Filters Button */}
                            <button
                                onClick={() => setShowMobileFilters(true)}
                                className="lg:hidden flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 rounded-lg text-sm font-medium text-gray-700 shadow-sm whitespace-nowrap active:bg-gray-50"
                            >
                                <Filter className="w-4 h-4" />
                                Filters
                            </button>
                        </div>

                        {/* Orders List */}
                        <div className="space-y-4">
                            {items.length > 0 ? (
                                items.map((item, idx) => (
                                    <OrderItemCard
                                        key={item.id + idx}
                                        orderId={item.order?.id || item.order_id}
                                        item={{
                                            ...item,
                                            status: item.order?.status || "pending",
                                            delivered_at: item.order?.delivered_at || undefined,
                                            product_image_url: item.product_image_url || "",
                                            variant_name: item.variant_name || undefined,
                                        }}
                                    />
                                ))
                            ) : (
                                <div className="bg-white rounded-lg border border-gray-200 p-12 text-center shadow-sm">
                                    <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
                                        <Search className="w-8 h-8 text-gray-300" />
                                    </div>
                                    <h3 className="text-lg font-medium text-gray-900 mb-1">No orders found</h3>
                                    <p className="text-gray-500">Try adjusting your search or filters</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
