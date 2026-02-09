"use client";

export interface Variant {
    id: string;
    color: string;
    colorCode: string; // Hex code for UI
    size: string;
    price: number;
    originalPrice?: number;
    stock: number;
}

interface ProductVariantsProps {
    variants: Variant[];
    selectedVariant: Variant | null;
    onVariantChange: (variant: Variant) => void;
}

export function ProductVariants({ variants, selectedVariant, onVariantChange }: ProductVariantsProps) {
    // Derive unique options
    const colors = Array.from(new Set(variants.map((v) => JSON.stringify({ name: v.color, code: v.colorCode })))).map((s) =>
        JSON.parse(s),
    );
    const sizes = Array.from(new Set(variants.map((v) => v.size)));

    // Hide color section if all variants have the same "Default" color
    const shouldShowColors = !(colors.length === 1 && colors[0].name === "Default");

    // Derived State helpers
    const getVariant = (color: string, size: string) => {
        return variants.find((v) => v.color === color && v.size === size);
    };

    const isOptionAvailable = (color: string, size: string) => {
        const variant = getVariant(color, size);
        return variant && variant.stock > 0;
    };

    return (
        <div className="space-y-4 sm:space-y-6">
            {/* Colors - only show if there are multiple colors or color is not "Default" */}
            {shouldShowColors && (
                <div>
                    <label className="block text-xs sm:text-sm font-medium text-gray-900 mb-2 sm:mb-3">
                        Color: <span className="text-gray-500 capitalize font-normal">{selectedVariant?.color}</span>
                    </label>
                    <div className="flex flex-wrap gap-3">
                        {colors.map((color) => {
                            const isSelected = selectedVariant?.color === color.name;
                            return (
                                <button
                                    key={color.name}
                                    onClick={() => {
                                        const bestMatch =
                                            variants.find(
                                                (v) => v.color === color.name && v.size === selectedVariant?.size,
                                            ) || variants.find((v) => v.color === color.name);
                                        if (bestMatch) onVariantChange(bestMatch);
                                    }}
                                    className={`group relative w-10 h-10 rounded-full flex items-center justify-center transition-all p-1 ${
                                        isSelected
                                            ? "ring-2 ring-primary ring-offset-2 scale-110"
                                            : "hover:ring-1 hover:ring-gray-300 ring-offset-1"
                                    }`}
                                    title={color.name}
                                >
                                    <span
                                        className="w-full h-full rounded-full border border-black/5 shadow-inner"
                                        style={{ backgroundColor: color.code || color.name }}
                                    />
                                    {isSelected && (
                                        <span className="absolute -top-1 -right-1 w-4 h-4 bg-primary text-white rounded-full flex items-center justify-center shadow-sm">
                                            <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                                            </svg>
                                        </span>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* Sizes */}
            <div>
                <div className="flex justify-between mb-2 sm:mb-3">
                    <label className="text-xs sm:text-sm font-medium text-gray-900">
                        Size: <span className="text-gray-500 font-normal uppercase">{selectedVariant?.size}</span>
                    </label>
                    {/* <button className="text-xs text-[var(--primary)] underline">Size Guide</button> */}
                </div>
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                    {sizes.map((size) => {
                        const isSelected = selectedVariant?.size === size;
                        const available = selectedVariant ? isOptionAvailable(selectedVariant.color, size) : true;

                        return (
                            <button
                                key={size}
                                onClick={() => {
                                    if (!selectedVariant) return;
                                    const match = getVariant(selectedVariant.color, size);
                                    if (match) onVariantChange(match);
                                }}
                                disabled={!available}
                                className={`
                                    py-3 text-xs sm:text-sm font-bold rounded-xl border-2 transition-all uppercase tracking-wider
                                    ${
                                        isSelected
                                            ? "border-primary bg-primary text-white shadow-lg shadow-primary/20"
                                            : available
                                              ? "border-gray-100 text-gray-900 hover:border-primary/30 hover:bg-gray-50 bg-white"
                                              : "border-gray-50 text-gray-300 cursor-not-allowed bg-gray-50/50"
                                    }
                                `}
                            >
                                {size}
                            </button>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
