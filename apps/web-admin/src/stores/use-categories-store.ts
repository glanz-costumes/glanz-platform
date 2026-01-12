import { create } from "zustand";
import { createBrowserClient } from "@glanz/supabase-client";
import { toast } from "sonner";

export interface Category {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    image_url: string | null;
    parent_id: string | null;
    event_type: string | null;
    is_active: boolean;
    created_at: string;
}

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
            const { data } = await supabase
                .from("categories")
                .select("id, name, slug, description, image_url, parent_id, event_type, is_active, is_deleted, created_at, updated_at")
                .eq("is_deleted", false)
                .order("name");
            set({ allCategories: data || [] });
        } catch (err) {
            console.error("Failed to load all categories:", err);
        }
    },

    // API Actions
    fetchCategories: async () => {
        const { debouncedSearch, eventFilter, statusFilter, parentFilter, currentPage } = get();
        set({ loading: true });

        try {
            const supabase = createBrowserClient();
            let query = supabase
                .from("categories")
                .select("id, name, slug, description, image_url, parent_id, event_type, is_active, is_deleted, created_at, updated_at", { count: "exact" })
                .eq("is_deleted", false)
                .order("name", { ascending: true });

            if (eventFilter) query = query.eq("event_type", eventFilter);
            if (statusFilter !== "") query = query.eq("is_active", statusFilter === "true");
            if (parentFilter === "root") {
                query = query.is("parent_id", null);
            } else if (parentFilter) {
                query = query.eq("parent_id", parentFilter);
            }
            if (debouncedSearch.trim()) {
                query = query.or(`name.ilike.%${debouncedSearch.trim()}%,description.ilike.%${debouncedSearch.trim()}%`);
            }

            const from = (currentPage - 1) * ITEMS_PER_PAGE;
            query = query.range(from, from + ITEMS_PER_PAGE - 1);

            const { data, count } = await query;
            set({ categories: data || [], totalCount: count || 0 });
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
            const { data, error } = await supabase
                .from("categories")
                .select("id, name, slug, description, image_url, parent_id, event_type, is_active, is_deleted, created_at, updated_at")
                .eq("id", id)
                .single();
            if (error) throw error;
            return data;
        } catch (err) {
            console.error("Failed to fetch category:", err);
            return null;
        }
    },

    addCategory: async (categoryData: Partial<Category>) => {
        try {
            const supabase = createBrowserClient();
            const {
                data: { session },
            } = await supabase.auth.getSession();
            if (!session?.access_token) throw new Error("Session expired");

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
            const {
                data: { session },
            } = await supabase.auth.getSession();
            if (!session?.access_token) throw new Error("Session expired");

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
            const {
                data: { session },
            } = await supabase.auth.getSession();
            if (!session?.access_token) throw new Error("Session expired");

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
