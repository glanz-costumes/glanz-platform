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

    // Actions
    setSearch: (search: string) => void;
    setDebouncedSearch: (search: string) => void;
    setCurrentPage: (page: number) => void;

    // API
    fetchPromotions: () => Promise<void>;
    deletePromotion: (id: string) => Promise<void>;
}

const ITEMS_PER_PAGE = 10;

export const usePromotionsStore = create<PromotionsState>((set, get) => ({
    promotions: [],
    totalCount: 0,
    loading: false,

    search: "",
    debouncedSearch: "",
    currentPage: 1,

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

    fetchPromotions: async () => {
        const { debouncedSearch, currentPage } = get();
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
                )
                .order("created_at", { ascending: false });

            if (debouncedSearch.trim()) {
                query = query.or(`products.name.ilike.%${debouncedSearch.trim()}%`);
            }

            const from = (currentPage - 1) * ITEMS_PER_PAGE;
            query = query.range(from, from + ITEMS_PER_PAGE - 1);

            const { data, count, error } = await query;

            if (error) throw error;

            // Type assertion for the complex join result
            const typedData = (data || []) as unknown as Promotion[];
            set({ promotions: typedData, totalCount: count || 0 });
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
            // Using the server action for deletion as it might have complex logic/permissions
            // Or we could use supabase client directly if policies allow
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
}));
