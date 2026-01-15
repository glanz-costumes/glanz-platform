import { create } from "zustand";

export type SortOption = "newest" | "price_asc" | "price_desc" | "popularity" | "most_viewed";

export type GenderOption = "male" | "female" | "unisex";

interface FilterState {
    selectedCategories: string[];
    selectedGenders: GenderOption[];
    priceRange: [number, number];
    includeOutOfStock: boolean;
    sortOption: SortOption;
    searchQuery: string;
    vendorId: string | null;

    // Actions
    setCategories: (categories: string[]) => void;
    toggleCategory: (category: string) => void;
    setGenders: (genders: GenderOption[]) => void;
    toggleGender: (gender: GenderOption) => void;
    setPriceRange: (range: [number, number]) => void;
    setIncludeOutOfStock: (include: boolean) => void;
    setSortOption: (option: SortOption) => void;
    setSearchQuery: (query: string) => void;
    setVendorId: (vendorId: string | null) => void;
    resetFilters: () => void;
}

const DEFAULT_PRICE_RANGE: [number, number] = [0, 10000];

export const useFilterStore = create<FilterState>((set) => ({
    selectedCategories: [],
    selectedGenders: [],
    priceRange: DEFAULT_PRICE_RANGE,
    includeOutOfStock: false,
    sortOption: "newest",
    searchQuery: "",
    vendorId: null,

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

    setGenders: (genders) => set({ selectedGenders: genders }),

    toggleGender: (gender) =>
        set((state) => {
            const isSelected = state.selectedGenders.includes(gender);
            return {
                selectedGenders: isSelected
                    ? state.selectedGenders.filter((g) => g !== gender)
                    : [...state.selectedGenders, gender],
            };
        }),

    setPriceRange: (range) => set({ priceRange: range }),

    setIncludeOutOfStock: (include) => set({ includeOutOfStock: include }),

    setSortOption: (option) => set({ sortOption: option }),

    setSearchQuery: (query) => set({ searchQuery: query }),

    setVendorId: (vendorId) => set({ vendorId }),

    resetFilters: () =>
        set({
            selectedCategories: [],
            selectedGenders: [],
            priceRange: DEFAULT_PRICE_RANGE,
            includeOutOfStock: false,
            searchQuery: "",
            vendorId: null,
        }),
}));
