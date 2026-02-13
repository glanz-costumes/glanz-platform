import { create } from "zustand";
import { createBrowserClient } from "@glanz/supabase-client";
import { toast } from "sonner";
import { removePromotion } from "@/actions/promotions";

export interface Promotion {
    id: string;
    product_id: string;
    promotion_type: string;
    start_date: string | null;
    end_date: string | null;
    is_active: boolean;
    created_at: string;
    position: number | null;
    products?: {
        name: string;
        base_price: number;
        primary_image_url?: string | null;
        vendors?: {
            store_name: string;
        } | null;
    } | null;
}

interface PromotionsState {
    // Data
    promotions: Promotion[];
    totalCount: number;
    loading: boolean;

    // Filters
    search: string;
    debouncedSearch: string;
    currentPage: number;
    activeType: string;
    collectionCounts: Record<string, number>;


    // Actions
    setSearch: (search: string) => void;
    setDebouncedSearch: (search: string) => void;
    setCurrentPage: (page: number) => void;
    setActiveType: (type: string) => void;

    // API
    fetchPromotions: () => Promise<void>;
    deletePromotion: (id: string) => Promise<void>;
    addPromotionsBulk: (productIds: string[]) => Promise<void>;
    fetchAllCounts: () => Promise<void>;
}


const ITEMS_PER_PAGE = 10;

export const usePromotionsStore = create<PromotionsState>((set, get) => ({
    promotions: [],
    totalCount: 0,
    loading: false,

    search: "",
    debouncedSearch: "",
    currentPage: 1,
    activeType: "special_deal",
    collectionCounts: {},


    setSearch: (search) => set({ search }),

    setDebouncedSearch: (debouncedSearch) => {
        if (debouncedSearch !== get().debouncedSearch) {
            set({ debouncedSearch, currentPage: 1 });
            get().fetchPromotions();
        }
    },

    setCurrentPage: (currentPage) => {
        set({ currentPage });
        get().fetchPromotions();
    },

    setActiveType: (activeType) => {
        set({ activeType, currentPage: 1 });
        get().fetchPromotions();
    },

    fetchPromotions: async () => {

        const { debouncedSearch, currentPage, activeType } = get();
        set({ loading: true });

        try {
            const supabase = createBrowserClient();
            
            let query = supabase
                .from("promotions")
                .select(
                    `
                    *,
                    products!inner(
                        name,
                        base_price,
                        primary_image_url,
                        vendors(store_name)
                    )
                `,
                    { count: "exact" },
                );

            // Filter by type strictly
            query = query.eq("promotion_type", activeType);


            // Search by name
            if (debouncedSearch.trim()) {
                query = query.ilike("products.name", `%${debouncedSearch.trim()}%`);
            }

            // Ordering
            query = query
                .order("position", { ascending: true })
                .order("created_at", { ascending: false });

            const from = (currentPage - 1) * ITEMS_PER_PAGE;
            query = query.range(from, from + ITEMS_PER_PAGE - 1);

            const { data, count, error } = await query;

            if (error) throw error;

            // Type assertion for the complex join result
            const typedData = (data || []) as unknown as Promotion[];
            set({ promotions: typedData, totalCount: count || 0 });

            // Update collection count for the active type
            set(state => ({
                collectionCounts: {
                    ...state.collectionCounts,
                    [activeType]: count || 0
                }
            }));
        } catch (err: unknown) {

            const message = err instanceof Error ? err.message : "Unknown error";
            toast.error("Failed to load promotions", { description: message });
            // console.error(err);
        } finally {
            set({ loading: false });
        }
    },

    deletePromotion: async (id: string) => {
        try {
            await removePromotion(id);
            set((state) => ({
                promotions: state.promotions.filter((p) => p.id !== id),
                totalCount: state.totalCount - 1,
            }));
            toast.success("Promotion deleted");
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Unknown error";
            toast.error("Failed to delete promotion", { description: message });
            throw err;
        }
    },

    addPromotionsBulk: async (productIds: string[]) => {
        const { activeType } = get();
        try {
            const { addPromotionsBulk: addBulk } = await import("@/actions/promotions");
            const result = await addBulk(productIds, activeType);
            if (result.error) throw new Error(result.error);
            
            toast.success(`${productIds.length} products added successfully`);
            get().fetchPromotions();
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Unknown error";
            toast.error("Failed to add products", { description: message });
        }
    },

    fetchAllCounts: async () => {
        try {
            const supabase = createBrowserClient();
            const { data, error } = await supabase
                .from("promotions")
                .select("promotion_type");
            
            if (error) throw error;

            const counts: Record<string, number> = {};
            data.forEach(p => {
                counts[p.promotion_type] = (counts[p.promotion_type] || 0) + 1;
            });

            set({ collectionCounts: counts });
        } catch (err) {
            // silent fail for counts
        }
    },
}));
