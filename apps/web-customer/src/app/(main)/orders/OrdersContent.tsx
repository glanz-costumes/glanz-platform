"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import { Search, X, Filter, Loader2 } from "lucide-react";
import { OrderItemCard } from "@/components/orders/order-item-card";
import { useRouter, usePathname, useSearchParams } from "next/navigation";

import type { Order, OrderItem } from "@glanz/contracts";

export type UserOrderItem = OrderItem & {
    order: Pick<Order, "id" | "status" | "delivered_at"> | null;
    product?: {
        slug: string;
    };
};

interface OrdersContentProps {
    items: UserOrderItem[];
}

const ITEMS_PER_PAGE = 8;

export default function OrdersContent({ items: initialItems }: OrdersContentProps) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    // Local state for immediate UI feedback
    const [searchQuery, setSearchQuery] = useState(searchParams.get("q") || "");
    const [selectedStatus, setSelectedStatus] = useState<string[]>(
        searchParams.get("status")?.split(",").filter(Boolean) || [],
    );
    const [showMobileFilters, setShowMobileFilters] = useState(false);

    // Infinite scroll state
    const [items, setItems] = useState<UserOrderItem[]>(initialItems);
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(initialItems.length >= ITEMS_PER_PAGE);
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const sentinelRef = useRef<HTMLDivElement>(null);

    // Sync with server-side props when filters change
    useEffect(() => {
        setItems(initialItems);
        setPage(1);
        setHasMore(initialItems.length >= ITEMS_PER_PAGE);
    }, [initialItems]);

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
        [pathname, router, searchParams],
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

    const loadMore = useCallback(async () => {
        if (isLoadingMore || !hasMore) return;

        setIsLoadingMore(true);
        const nextPage = page + 1;

        try {
            const params = new URLSearchParams(searchParams.toString());
            params.set("page", nextPage.toString());
            params.set("limit", ITEMS_PER_PAGE.toString());

            // Explicitly ensure filters are passed if not in searchParams (though searchParams should be up to date)
            if (searchQuery) params.set("search", searchQuery);
            if (selectedStatus.length > 0) params.set("status", selectedStatus.join(","));

            const response = await fetch(`/api/order-items?${params.toString()}`);
            const data = await response.json();

            if (data.items && data.items.length > 0) {
                setItems((prev) => {
                    // Filter out duplicates based on ID just in case
                    const existingIds = new Set(prev.map((i) => i.id));
                    const newItems = data.items.filter((i: UserOrderItem) => !existingIds.has(i.id));
                    return [...prev, ...newItems];
                });
                setPage(nextPage);
                setHasMore(data.items.length === ITEMS_PER_PAGE);
            } else {
                setHasMore(false);
            }
        } catch (error) {
            console.error("Error loading more orders:", error);
        } finally {
            setIsLoadingMore(false);
        }
    }, [page, hasMore, isLoadingMore, searchParams, searchQuery, selectedStatus]);

    // Intersection Observer
    useEffect(() => {
        const sentinel = sentinelRef.current;
        if (!sentinel) return;

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting && hasMore && !isLoadingMore) {
                    loadMore();
                }
            },
            { rootMargin: "100px" },
        );

        observer.observe(sentinel);
        return () => observer.disconnect();
    }, [loadMore, hasMore, isLoadingMore]);

    return (
        <div className="min-h-screen py-3 sm:py-4 lg:py-8">
            <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
                <div className="flex gap-4 sm:gap-8">
                    {/* Left Sidebar - Filters */}
                    <div
                        className={`
                        w-64 shrink-0 
                        ${showMobileFilters ? "fixed inset-0 z-50 bg-white w-full h-full overflow-y-auto p-4" : "hidden lg:block"}
                    `}
                    >
                        <div
                            className={`
                            ${showMobileFilters ? "" : "rounded-lg border border-gray-200 shadow-sm sticky top-24 overflow-hidden"}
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
                                            {[
                                                { value: "placed", label: "Placed" },
                                                { value: "shipped", label: "On the way" },
                                                { value: "delivered", label: "Delivered" },
                                                { value: "cancelled", label: "Cancelled" },
                                                { value: "returned", label: "Returned" },
                                                { value: "failed", label: "Failed" },
                                            ].map((status) => (
                                                <label
                                                    key={status.value}
                                                    className="flex items-center gap-3 cursor-pointer py-1"
                                                >
                                                    <div className="relative flex items-center">
                                                        <input
                                                            type="checkbox"
                                                            className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary/20"
                                                            checked={selectedStatus.includes(status.value)}
                                                            onChange={() => toggleStatus(status.value)}
                                                        />
                                                    </div>
                                                    <span className="text-sm text-gray-600">{status.label}</span>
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
                    <div className="flex-1 space-y-3 sm:space-y-4">
                        {/* Search Bar & Mobile Filter */}
                        <div className="flex gap-3">
                            <div className="relative flex-1">
                                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                    <Search className="h-5 w-5 text-gray-400" />
                                </div>
                                <input
                                    type="text"
                                    placeholder="Search your orders..."
                                    className="block w-full pl-10 sm:pl-11 pr-3 sm:pr-4 py-2 sm:py-2.5 border border-gray-200 bg-background rounded-lg text-sm shadow-sm placeholder-gray-400
                                             focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                />
                            </div>

                            {/* Mobile Filters Button */}
                            <button
                                onClick={() => setShowMobileFilters(true)}
                                className="lg:hidden flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-2.5 border border-gray-200 rounded-lg text-sm font-medium text-gray-700 shadow-sm whitespace-nowrap active:bg-gray-50"
                            >
                                <Filter className="w-4 h-4" />
                                <span className="hidden xs:inline">Filters</span>
                            </button>
                        </div>

                        {/* Orders List */}
                        <div className="space-y-3 sm:space-y-4">
                            {items.length > 0 ? (
                                <>
                                    <div className="bg-background rounded-lg border border-gray-200 shadow-sm overflow-hidden">
                                        <div className="divide-y divide-gray-100">
                                            {items.map((item, idx) => (
                                                <OrderItemCard
                                                    key={item.id + "-" + idx}
                                                    orderId={item.order?.id || item.order_id}
                                                    item={{
                                                        ...item,
                                                        status: item.order?.status || "pending",
                                                        delivered_at: item.order?.delivered_at || undefined,
                                                        product_image_url: item.product_image_url || "",
                                                        variant_name: item.variant_name || undefined,
                                                        slug: item.product?.slug || "",
                                                    }}
                                                />
                                            ))}
                                        </div>
                                    </div>

                                    {/* Sentinel for infinite scroll */}
                                    <div ref={sentinelRef} className="w-full flex justify-center p-4">
                                        {isLoadingMore && (
                                            <div className="flex gap-2">
                                                <div className="w-2 h-2 bg-primary/40 rounded-full animate-pulse"></div>
                                                <div className="w-2 h-2 bg-primary/60 rounded-full animate-pulse [animation-delay:0.2s]"></div>
                                                <div className="w-2 h-2 bg-primary/40 rounded-full animate-pulse [animation-delay:0.4s]"></div>
                                            </div>
                                        )}
                                    </div>
                                </>
                            ) : (
                                <div className="rounded-lg border border-gray-200 p-8 sm:p-12 text-center shadow-sm">
                                    <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center mx-auto mb-3 sm:mb-4">
                                        <Search className="w-6 h-6 sm:w-8 sm:h-8 text-gray-300" />
                                    </div>
                                    <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-1">No orders found</h3>
                                    <p className="text-sm sm:text-base text-gray-500">
                                        Try adjusting your search or filters
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
