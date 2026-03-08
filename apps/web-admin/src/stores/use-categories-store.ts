import { create } from "zustand";
import { createBrowserClient } from "@glanz/supabase-client";
import { toast } from "sonner";
import type { Category } from "@/lib/categories";

export type { Category };

interface CategoriesState {
    // Data
    categories: Category[];
    allCategories: Category[];
    totalCount: number;
    loading: boolean;

    // Filters
    search: string;
    debouncedSearch: string;
    eventFilter: string;
    statusFilter: string;
    parentFilter: string;
    currentPage: number;

    // Actions
    setSearch: (search: string) => void;
    setDebouncedSearch: (search: string) => void; // Called by component effect
    setEventFilter: (filter: string) => void;
    setStatusFilter: (filter: string) => void;
    setParentFilter: (filter: string) => void;
    setCurrentPage: (page: number) => void;

    // API
    fetchCategories: () => Promise<void>;
    fetchAllCategories: () => Promise<void>;
    getCategory: (id: string) => Promise<Category | null>;
    addCategory: (data: Partial<Category>) => Promise<Category>;
    updateCategory: (id: string, data: Partial<Category>) => Promise<Category>;
    deleteCategory: (id: string) => Promise<void>;

    // Optimistic Updates / Helpers
    removeCategoryCallback: (id: string) => void;
    updateCategoryCallback: (id: string, updates: Partial<Category>) => void;
}

const ITEMS_PER_PAGE = 15;

export const useCategoriesStore = create<CategoriesState>((set, get) => ({
    categories: [],
    allCategories: [],
    totalCount: 0,
    loading: false,

    search: "",
    debouncedSearch: "",
    eventFilter: "",
    statusFilter: "",
    parentFilter: "",
    currentPage: 1,

    setSearch: (search) => set({ search }),

    setDebouncedSearch: (debouncedSearch) => {
        // Only trigger fetch if it changed
        if (debouncedSearch !== get().debouncedSearch) {
            set({ debouncedSearch, currentPage: 1 }); // Reset page on new search
            get().fetchCategories();
        }
    },

    setEventFilter: (eventFilter) => {
        set({ eventFilter, currentPage: 1 });
        get().fetchCategories();
    },

    setStatusFilter: (statusFilter) => {
        set({ statusFilter, currentPage: 1 });
        get().fetchCategories();
    },

    setParentFilter: (parentFilter) => {
        set({ parentFilter, currentPage: 1 });
        get().fetchCategories();
    },

    setCurrentPage: (currentPage) => {
        set({ currentPage });
        get().fetchCategories();
    },

    fetchAllCategories: async () => {
        try {
            const supabase = createBrowserClient();
            const { data: { user }, error: userError } = await supabase.auth.getUser();
            const { data: { session } } = await supabase.auth.getSession();
            if (userError || !user || !session?.access_token) return;
            const res = await fetch("/api/categories?all=true&limit=500", {
                headers: { Authorization: `Bearer ${session.access_token}` },
            });
            if (!res.ok) throw new Error("Failed to fetch");
            const json = await res.json();
            set({ allCategories: json.categories || [] });
        } catch (err) {
            console.error("Failed to load all categories:", err);
        }
    },

    fetchCategories: async () => {
        const { debouncedSearch, eventFilter, statusFilter, parentFilter, currentPage } = get();
        set({ loading: true });

        try {
            const supabase = createBrowserClient();
            const { data: { user }, error: userError } = await supabase.auth.getUser();
            const { data: { session } } = await supabase.auth.getSession();
            if (userError || !user || !session?.access_token) {
                set({ loading: false });
                return;
            }
            const params = new URLSearchParams();
            params.set("page", String(currentPage));
            params.set("limit", String(ITEMS_PER_PAGE));
            if (debouncedSearch.trim()) params.set("search", debouncedSearch.trim());
            if (eventFilter) params.set("event_type", eventFilter);
            if (statusFilter !== "") params.set("is_active", statusFilter);
            if (parentFilter === "root") params.set("parent_id", "null");
            else if (parentFilter) params.set("parent_id", parentFilter);

            const res = await fetch(`/api/categories?${params.toString()}`, {
                headers: { Authorization: `Bearer ${session.access_token}` },
            });
            if (!res.ok) throw new Error("Failed to fetch categories");
            const json = await res.json();
            set({ categories: json.categories || [], totalCount: json.total ?? 0 });
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Unknown error";
            toast.error("Failed to load categories", { description: message });
        } finally {
            set({ loading: false });
        }
    },

    getCategory: async (id: string) => {
        try {
            const supabase = createBrowserClient();
            const { data: { user }, error: userError } = await supabase.auth.getUser();
            const { data: { session } } = await supabase.auth.getSession();
            if (userError || !user || !session?.access_token) return null;
            const res = await fetch(`/api/categories/${id}`, {
                headers: { Authorization: `Bearer ${session.access_token}` },
            });
            if (!res.ok) return null;
            const json = await res.json();
            return json.category ?? null;
        } catch (err) {
            console.error("Failed to fetch category:", err);
            return null;
        }
    },

    addCategory: async (categoryData: Partial<Category>) => {
        try {
            const supabase = createBrowserClient();
            const { data: { user }, error: userError } = await supabase.auth.getUser();
            const {
                data: { session },
            } = await supabase.auth.getSession();
            if (userError || !user || !session?.access_token) throw new Error("Session expired");

            const response = await fetch("/api/categories", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${session.access_token}`,
                },
                body: JSON.stringify(categoryData),
            });

            const result = await response.json();
            if (!response.ok) throw new Error(result.error);

            toast.success("Category created successfully");
            return result;
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Unknown error";
            toast.error("Failed to create category", { description: message });
            throw err;
        }
    },

    updateCategory: async (id: string, updates: Partial<Category>) => {
        try {
            const supabase = createBrowserClient();
            const { data: { user }, error: userError } = await supabase.auth.getUser();
            const {
                data: { session },
            } = await supabase.auth.getSession();
            if (userError || !user || !session?.access_token) throw new Error("Session expired");

            const response = await fetch(`/api/categories/${id}`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${session.access_token}`,
                },
                body: JSON.stringify(updates),
            });

            const result = await response.json();
            if (!response.ok) throw new Error(result.error);

            // Optimistic or real update of local list state
            set((state) => ({
                categories: state.categories.map((c) => (c.id === id ? { ...c, ...updates } : c)),
                allCategories: state.allCategories.map((c) => (c.id === id ? { ...c, ...updates } : c)),
            }));

            toast.success("Category updated");
            return result;
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Unknown error";
            toast.error("Failed to update category", { description: message });
            throw err;
        }
    },

    deleteCategory: async (id: string) => {
        try {
            const supabase = createBrowserClient();
            const { data: { user }, error: userError } = await supabase.auth.getUser();
            const {
                data: { session },
            } = await supabase.auth.getSession();
            if (userError || !user || !session?.access_token) throw new Error("Session expired");

            const response = await fetch(`/api/categories/${id}`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${session.access_token}` },
            });

            if (!response.ok) throw new Error((await response.json()).error);

            set((state) => ({
                categories: state.categories.filter((c) => c.id !== id),
                totalCount: state.totalCount - 1,
            }));

            toast.success("Category deleted");
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Unknown error";
            toast.error("Failed to delete category", { description: message });
            throw err;
        }
    },

    // Updates local state after a successful mutation in the UI component
    removeCategoryCallback: (id) => {
        set((state) => ({
            categories: state.categories.filter((c) => c.id !== id),
            totalCount: state.totalCount - 1,
        }));
    },

    updateCategoryCallback: (id, updates) => {
        set((state) => ({
            categories: state.categories.map((c) => (c.id === id ? { ...c, ...updates } : c)),
            allCategories: state.allCategories.map((c) => (c.id === id ? { ...c, ...updates } : c)),
        }));
    },
}));
