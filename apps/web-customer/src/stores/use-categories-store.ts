import { create } from "zustand";
import { createClient } from "@supabase/supabase-js";
import { Category, getCategories } from "@glanz/supabase-client";

interface CategoriesState {
    categories: Category[];
    loading: boolean;
    hasMore: boolean;
    offset: number;
    sortBy: "name" | "product_count";
    error: string | null;

    // Actions
    setCategories: (categories: Category[]) => void;
    fetchMoreCategories: () => Promise<void>;
    reset: () => void;
}

// We need a browser client for client-side fetching
const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);

const PAGE_SIZE = 24;

export const useCategoriesStore = create<CategoriesState>((set, get) => ({
    categories: [],
    loading: false,
    hasMore: true,
    offset: 0,
    sortBy: "product_count", // Default sort
    error: null,

    setCategories: (categories) => {
        set({
            categories,
            offset: categories.length,
            hasMore: categories.length >= PAGE_SIZE, // Rough estimate specific to initial load
        });
    },

    fetchMoreCategories: async () => {
        const { loading, hasMore, offset, sortBy } = get();
        if (loading || !hasMore) return;

        set({ loading: true, error: null });

        try {
            const { data, error } = await getCategories(supabase, null, undefined, PAGE_SIZE, offset, sortBy);

            if (error) {
                // throw error; // or handle it
                set({ error: "Failed to fetch categories" });
                return;
            }

            if (data) {
                set((state) => ({
                    categories: [...state.categories, ...data],
                    offset: state.offset + data.length,
                    hasMore: data.length >= PAGE_SIZE,
                }));
            } else {
                set({ hasMore: false });
            }
        } catch (error) {
            console.error(error);
            set({ error: "An error occurred" });
        } finally {
            set({ loading: false });
        }
    },

    reset: () =>
        set({
            categories: [],
            loading: false,
            hasMore: true,
            offset: 0,
            error: null,
        }),
}));
