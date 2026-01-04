import { create } from "zustand";

export type SortOption = "newest" | "price_asc" | "price_desc" | "popularity";

interface FilterState {
    selectedCategories: string[];
    priceRange: [number, number];
    inStockOnly: boolean;
    sortOption: SortOption;
    searchQuery: string;

    // Actions
    setCategories: (categories: string[]) => void;
    toggleCategory: (category: string) => void;
    setPriceRange: (range: [number, number]) => void;
    setInStockOnly: (inStock: boolean) => void;
    setSortOption: (option: SortOption) => void;
    setSearchQuery: (query: string) => void;
    resetFilters: () => void;
}

const DEFAULT_PRICE_RANGE: [number, number] = [0, 10000];

export const useFilterStore = create<FilterState>((set) => ({
    selectedCategories: [],
    priceRange: DEFAULT_PRICE_RANGE,
    inStockOnly: false,
    sortOption: "newest",
    searchQuery: "",

    setCategories: (categories) => set({ selectedCategories: categories }),

    toggleCategory: (category) =>
        set((state) => {
            const isSelected = state.selectedCategories.includes(category);
            return {
                selectedCategories: isSelected
                    ? state.selectedCategories.filter((c) => c !== category)
                    : [...state.selectedCategories, category],
            };
        }),

    setPriceRange: (range) => set({ priceRange: range }),

    setInStockOnly: (inStock) => set({ inStockOnly: inStock }),

    setSortOption: (option) => set({ sortOption: option }),

    setSearchQuery: (query) => set({ searchQuery: query }),

    resetFilters: () =>
        set({
            selectedCategories: [],
            priceRange: DEFAULT_PRICE_RANGE,
            inStockOnly: false,
            searchQuery: "",
        }),
}));
