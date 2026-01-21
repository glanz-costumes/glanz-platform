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
                    <div className="flex flex-wrap gap-2 sm:gap-3">
                        {colors.map((color) => {
                            const isSelected = selectedVariant?.color === color.name;
                            return (
                                <button
                                    key={color.name}
                                    onClick={() => {
                                        // Try to find a variant with this color and current size, default to first available size
                                        const bestMatch =
                                            variants.find(
                                                (v) => v.color === color.name && v.size === selectedVariant?.size,
                                            ) || variants.find((v) => v.color === color.name);
                                        if (bestMatch) onVariantChange(bestMatch);
                                    }}
                                    className={`group border border-gray-400relative w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center transition-all ${
                                        isSelected
                                            ? "ring-2 ring-(--primary) ring-offset-2"
                                            : "hover:ring-1 hover:ring-gray-300"
                                    }`}
                                    title={color.name}
                                >
                                    <span
                                        className="w-full h-full rounded-full border border-gray-200"
                                        style={{ backgroundColor: color.name }}
                                    />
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
                <div className="grid grid-cols-5 sm:grid-cols-6 gap-2 sm:gap-3">
                    {sizes.map((size) => {
                        const isSelected = selectedVariant?.size === size;
                        // Check availability for currently selected color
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
                                    py-2 sm:py-2.5 text-xs sm:text-sm font-medium rounded-lg border border-gray-400 transition-all uppercase
                                    ${
                                        isSelected
                                            ? "border-(--primary) bg-(--primary) text-white shadow-md shadow-(--primary)/20"
                                            : available
                                              ? "border-gray-200 text-gray-900 hover:border-gray-300 bg-white"
                                              : "border-gray-100 text-gray-300 cursor-not-allowed bg-gray-50 bg-diagonal-stripes"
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
