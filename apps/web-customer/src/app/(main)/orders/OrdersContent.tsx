"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import { Search, X, Filter, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { OrderItemCard } from "@/components/orders/order-item-card";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import { useOrderRealtime } from "@/hooks/use-order-realtime";

import type { Order, OrderItem } from "@glanz/contracts";

export type UserOrderItem = OrderItem & {
    order: Pick<Order, "id" | "status" | "delivered_at"> | null;
    product?: {
        slug: string;
        image_urls?: string[];
        primary_image_url?: string;
    };
    variant?: {
        id?: string;
        color?: string | null;
        image_url?: string | null;
    } | null;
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
    const { user: authUser } = useAuth();

    // Surgical real-time status updates for the entire list
    useOrderRealtime({
        userId: authUser?.id,
        onUpdate: (payload) => {
            if (payload.id) {
                setItems((prev) =>
                    prev.map((item) => {
                        // Check both possible ID locations to be safe
                        const matches = item.order?.id === payload.id || item.order_id === payload.id || item.id === payload.id;
                        if (matches) {
                            return {
                                ...item,
                                ...payload,
                                order: item.order ? { ...item.order, ...payload } : item.order,
                            };
                        }
                        return item;
                    }),
                );
            }
        },
    });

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
        <div className="min-h-screen py-6 sm:py-10 bg-gray-50/50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                {/* Header Section */}
                <div className="mb-8 sm:mb-10">
                    <h1 className="text-[clamp(1.25rem,4vw,2.25rem)] font-black font-playfair-custom text-gray-900 tracking-tight leading-none">My Orders</h1>
                    <p className="text-gray-500 text-[9px] sm:text-xs font-black uppercase tracking-[0.15em] mt-1.5 sm:mt-2 opacity-60">Track and manage your purchases</p>
                </div>

                <div className="flex flex-col lg:flex-row gap-6 sm:gap-10">
                    {/* Left Sidebar - Filters */}
                    <div
                        className={`
                        w-72 shrink-0 
                        ${showMobileFilters ? "fixed inset-0 z-50 bg-white w-full h-full overflow-y-auto p-4" : "hidden lg:block"}
                    `}
                    >
                        <div
                            className={`
                            ${showMobileFilters ? "" : "bg-white rounded-[2rem] border border-gray-100 shadow-sm sticky top-24 overflow-hidden p-8"}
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

                            <div className={showMobileFilters ? "" : ""}>
                                <div className="flex items-center justify-between mb-8">
                                    <h2
                                        className={`font-black text-[10px] uppercase tracking-widest text-gray-400 leading-none ${showMobileFilters ? "hidden" : ""}`}
                                    >
                                        Filters
                                    </h2>
                                    {selectedStatus.length > 0 && (
                                        <button
                                            onClick={clearFilters}
                                            className="text-[10px] font-black text-blue-600 hover:text-blue-700 uppercase tracking-widest leading-none"
                                        >
                                            Reset
                                        </button>
                                    )}
                                </div>

                                <div className="space-y-6">
                                    <div>
                                        <h3 className="text-[10px] font-black text-gray-900 mb-4 sm:mb-5 uppercase tracking-widest leading-none">Order Status</h3>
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
                                                    className="flex items-center gap-2 sm:gap-3 cursor-pointer py-1"
                                                >
                                                    <div className="relative flex items-center">
                                                        <input
                                                            type="checkbox"
                                                            className="h-3.5 w-3.5 sm:h-4 sm:w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500/20 cursor-pointer"
                                                            checked={selectedStatus.includes(status.value)}
                                                            onChange={() => toggleStatus(status.value)}
                                                        />
                                                    </div>
                                                    <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest leading-none group-hover:text-gray-900 transition-colors">
                                                        {status.label}
                                                    </span>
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
                                    placeholder="SEARCH YOUR ORDERS..."
                                    className="block w-full pl-10 sm:pl-12 pr-4 sm:pr-6 py-3 sm:py-4 border border-gray-100 bg-white rounded-xl sm:rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-sm placeholder-gray-300 leading-none
                                             focus:outline-none focus:border-blue-500/30 focus:ring-4 focus:ring-blue-500/5 transition-all"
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
                        <div className="space-y-6">
                            {items.length > 0 ? (
                                <>
                                    <div className="bg-white rounded-[2rem] border border-gray-100 shadow-sm overflow-hidden">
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
                                                        variant_id: item.variant_id || undefined,
                                                        slug: item.product?.slug || "",
                                                        variant: item.variant || undefined,
                                                        product: item.product,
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
                                <div className="bg-white rounded-2xl sm:rounded-[2rem] border border-gray-100 p-12 sm:p-16 lg:p-24 text-center shadow-sm">
                                    <div className="w-16 h-16 sm:w-20 sm:h-20 bg-neutral-50 rounded-full flex items-center justify-center mx-auto mb-6 sm:mb-8">
                                        <Search className="w-6 h-6 sm:w-8 sm:h-8 text-gray-200" />
                                    </div>
                                    <h3 className="text-[clamp(1.5rem,5vw,3rem)] font-black font-playfair-custom text-gray-900 mb-2 leading-tight">No orders found</h3>
                                    <p className="text-xs sm:text-sm md:text-base text-gray-500 mb-6 sm:mb-8 max-w-xs mx-auto">
                                        We couldn't find any orders matching your current filters. Try adjusting them.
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
