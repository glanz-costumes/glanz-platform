import { create } from "zustand";

export type SortOption = "newest" | "price_asc" | "price_desc" | "popularity" | "most_viewed";

export type GenderOption = "male" | "female" | "unisex";

export type AgeGroupOption = "child" | "teen" | "adult";

interface FilterState {
    selectedCategories: string[];
    selectedGenders: GenderOption[];
    selectedAgeGroups: AgeGroupOption[];
    priceRange: [number, number];
    includeOutOfStock: boolean;
    showDeals: boolean;
    sortOption: SortOption;
    searchQuery: string;
    minRating: number | null;
    vendorId: string | null;

    // Actions
    setCategories: (categories: string[]) => void;
    toggleCategory: (category: string) => void;
    setGenders: (genders: GenderOption[]) => void;
    toggleGender: (gender: GenderOption) => void;
    setAgeGroups: (ageGroups: AgeGroupOption[]) => void;
    toggleAgeGroup: (ageGroup: AgeGroupOption) => void;
    setPriceRange: (range: [number, number]) => void;
    setIncludeOutOfStock: (include: boolean) => void;
    setShowDeals: (show: boolean) => void;
    setSortOption: (option: SortOption) => void;
    setSearchQuery: (query: string) => void;
    setMinRating: (rating: number | null) => void;
    setVendorId: (id: string | null) => void;

    resetFilters: () => void;
}

const DEFAULT_PRICE_RANGE: [number, number] = [0, 10000];

export const useFilterStore = create<FilterState>((set) => ({
    selectedCategories: [],
    selectedGenders: [],
    selectedAgeGroups: [],
    priceRange: DEFAULT_PRICE_RANGE,
    includeOutOfStock: true, // Default to showing out of stock products
    showDeals: false,
    sortOption: "newest",
    searchQuery: "",
    minRating: null,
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

    setAgeGroups: (ageGroups) => set({ selectedAgeGroups: ageGroups }),

    toggleAgeGroup: (ageGroup) =>
        set((state) => {
            const isSelected = state.selectedAgeGroups.includes(ageGroup);
            return {
                selectedAgeGroups: isSelected
                    ? state.selectedAgeGroups.filter((a) => a !== ageGroup)
                    : [...state.selectedAgeGroups, ageGroup],
            };
        }),

    setPriceRange: (range) => set({ priceRange: range }),

    setIncludeOutOfStock: (include) => set({ includeOutOfStock: include }),

    setShowDeals: (show) => set({ showDeals: show }),

    setSortOption: (option) => set({ sortOption: option }),

    setSearchQuery: (query) => set({ searchQuery: query }),
    
    setMinRating: (rating) => set({ minRating: rating }),
    
    setVendorId: (id) => set({ vendorId: id }),

    resetFilters: () =>
        set({
            selectedCategories: [],
            selectedGenders: [],
            selectedAgeGroups: [],
            priceRange: DEFAULT_PRICE_RANGE,
            includeOutOfStock: true, // Default to showing out of stock products
            showDeals: false,
            searchQuery: "",
            minRating: null,
            vendorId: null,
        }),
}));
