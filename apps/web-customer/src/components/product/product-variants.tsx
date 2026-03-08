"use client";

import Image from "next/image";

export interface Variant {
    id: string;
    color: string;
    colorCode: string; // Hex code for UI
    size: string;
    style?: string | null;
    material?: string | null;
    price: number;
    originalPrice?: number;
    stock: number;
    imageUrl?: string | null;
    colorId?: string;
}

interface ProductVariantsProps {
    variants: Variant[];
    selectedVariant: Variant | null;
    onVariantChange: (variant: Variant) => void;
    productImage?: string; // Fallback product image
}

export function ProductVariants({ variants, selectedVariant, onVariantChange, productImage }: ProductVariantsProps) {
    // Group variants by color and size for better display
    const colorGroups = new Map<string, { color: string; colorCode: string; variants: Variant[] }>();
    const sizeGroups = new Map<string, Variant[]>();

    variants.forEach((v) => {
        // Group by color
        const colorKey = v.color || "Default";
        if (!colorGroups.has(colorKey)) {
            colorGroups.set(colorKey, {
                color: colorKey,
                colorCode: v.colorCode,
                variants: [],
            });
        }
        colorGroups.get(colorKey)!.variants.push(v);

        // Group by size
        const sizeKey = v.size || "One Size";
        if (!sizeGroups.has(sizeKey)) {
            sizeGroups.set(sizeKey, []);
        }
        sizeGroups.get(sizeKey)!.push(v);
    });

    const colors = Array.from(colorGroups.values());
    const sizes = Array.from(sizeGroups.keys());
    const styles = Array.from(new Set(variants.map((v) => v.style).filter(Boolean)));
    const materials = Array.from(new Set(variants.map((v) => v.material).filter(Boolean)));

    // Hide color section if all variants have the same "Default" color
    const shouldShowColors = !(colors.length === 1 && colors[0].color === "Default");
    const shouldShowStyles = styles.length > 0;
    const shouldShowMaterials = materials.length > 0;

    // Derived State helpers
    const getVariant = (color: string, size: string, style?: string | null, material?: string | null) => {
        return variants.find((v) => 
            v.color === color && 
            v.size === size &&
            (style ? v.style === style : true) &&
            (material ? v.material === material : true)
        );
    };

    const isOptionAvailable = (color: string, size: string, style?: string | null, material?: string | null) => {
        const variant = getVariant(color, size, style, material);
        return variant && variant.stock > 0;
    };

    // Get image for a color group (prefer variant image, fallback to product image)
    const getColorImage = (colorGroup: { color: string; colorCode: string; variants: Variant[] }) => {
        const variantWithImage = colorGroup.variants.find((v) => v.imageUrl);
        return variantWithImage?.imageUrl || productImage || "";
    };

    // Simplified text-only sizes
    const renderSizeChips = () => {
        return sizes.map((size) => {
            const isSelected = selectedVariant?.size === size;
            const available = selectedVariant ? isOptionAvailable(selectedVariant.color, size, selectedVariant.style, selectedVariant.material) : true;

            return (
                <button
                    key={size}
                    onClick={() => {
                        if (!selectedVariant) return;
                        const match = getVariant(selectedVariant.color, size, selectedVariant.style, selectedVariant.material) ||
                                     getVariant(selectedVariant.color, size, selectedVariant.style, null) ||
                                     getVariant(selectedVariant.color, size, null, null);
                        if (match) onVariantChange(match);
                    }}
                    disabled={!available}
                    className={`
                        min-w-[3.5rem] h-10 px-3 rounded-lg border-2 transition-all flex items-center justify-center
                        ${
                            isSelected
                                ? "border-primary bg-primary/5 text-primary ring-1 ring-primary shadow-sm"
                                : available
                                  ? "border-gray-200 text-gray-700 hover:border-primary/50 hover:bg-gray-50 bg-white"
                                  : "border-gray-100 text-gray-300 cursor-not-allowed bg-gray-50/50"
                        }
                    `}
                    aria-label={`Select size ${size}`}
                    aria-pressed={isSelected}
                >
                    <span className="text-xs sm:text-sm font-bold uppercase tracking-wider">
                        {size}
                    </span>
                </button>
            );
        });
    };

    return (
        <div className="space-y-5 sm:space-y-6">
            {/* Colors - Flipkart style with images */}
            {shouldShowColors && (
                <div>
                    <label className="block text-sm font-bold text-gray-900 mb-3 uppercase tracking-wide">
                        Color: <span className="text-primary capitalize font-normal normal-case">{selectedVariant?.color || "Default"}</span>
                    </label>
                    <div className="flex flex-wrap gap-3">
                        {colors.map((colorGroup) => {
                            const isSelected = selectedVariant?.color === colorGroup.color;
                            const colorImage = getColorImage(colorGroup);
                            const hasImage = !!colorImage;

                            return (
                                <button
                                    key={colorGroup.color}
                                    onClick={() => {
                                        // Try to find variant with same size, style, and material first
                                        const bestMatch =
                                            variants.find(
                                                (v) => 
                                                    v.color === colorGroup.color && 
                                                    v.size === selectedVariant?.size &&
                                                    v.style === selectedVariant?.style &&
                                                    v.material === selectedVariant?.material
                                            ) || 
                                            variants.find(
                                                (v) => v.color === colorGroup.color && v.size === selectedVariant?.size
                                            ) || 
                                            variants.find((v) => v.color === colorGroup.color && v.stock > 0) ||
                                            variants.find((v) => v.color === colorGroup.color);
                                        if (bestMatch) onVariantChange(bestMatch);
                                    }}
                                    className={`group relative transition-all ${
                                        hasImage
                                            ? "w-16 h-16 rounded-lg overflow-hidden border-2"
                                            : "w-12 h-12 rounded-full"
                                    } ${
                                        isSelected
                                            ? hasImage
                                                ? "border-primary ring-2 ring-primary ring-offset-2 scale-105 shadow-lg"
                                                : "ring-2 ring-primary ring-offset-2 scale-110"
                                            : hasImage
                                                ? "border-gray-200 hover:border-primary/50 hover:scale-105"
                                                : "hover:ring-1 hover:ring-gray-300 ring-offset-1"
                                    }`}
                                    title={colorGroup.color}
                                >
                                    {hasImage ? (
                                        <>
                                            <Image
                                                src={colorImage}
                                                alt={colorGroup.color}
                                                fill
                                                className="object-cover"
                                                sizes="64px"
                                            />
                                            {isSelected && (
                                                <div className="absolute inset-0 bg-primary/20 flex items-center justify-center">
                                                    <span className="w-5 h-5 bg-primary text-white rounded-full flex items-center justify-center shadow-lg">
                                                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                                                        </svg>
                                                    </span>
                                                </div>
                                            )}
                                        </>
                                    ) : (
                                        <>
                                            <span
                                                className="w-full h-full rounded-full border border-black/5 shadow-inner block"
                                                style={{ backgroundColor: colorGroup.colorCode || colorGroup.color }}
                                            />
                                            {isSelected && (
                                                <span className="absolute -top-1 -right-1 w-5 h-5 bg-primary text-white rounded-full flex items-center justify-center shadow-lg">
                                                    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                                                    </svg>
                                                </span>
                                            )}
                                        </>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* Sizes - Flipkart style with images */}
            <div>
                <label className="block text-sm font-bold text-gray-900 mb-3 uppercase tracking-wide">
                    Size: <span className="text-primary font-normal normal-case uppercase">{selectedVariant?.size || "One Size"}</span>
                </label>
                <div className="flex flex-wrap gap-2 sm:gap-3">
                    {renderSizeChips()}
                </div>
            </div>

            {/* Style - only show if there are multiple styles */}
            {shouldShowStyles && (
                <div>
                    <label className="block text-sm font-bold text-gray-900 mb-3 uppercase tracking-wide">
                        Style: <span className="text-primary capitalize font-normal normal-case">{selectedVariant?.style || "N/A"}</span>
                    </label>
                    <div className="flex flex-wrap gap-2">
                        {styles.map((style) => {
                            const isSelected = selectedVariant?.style === style;
                            const available = selectedVariant ? isOptionAvailable(selectedVariant.color, selectedVariant.size, style, selectedVariant.material) : true;

                            return (
                                <button
                                    key={style}
                                    onClick={() => {
                                        if (!selectedVariant) return;
                                        // Try to find variant with same color, size, and material first
                                        const match = getVariant(selectedVariant.color, selectedVariant.size, style, selectedVariant.material) ||
                                                     getVariant(selectedVariant.color, selectedVariant.size, style, null) ||
                                                     getVariant(selectedVariant.color, selectedVariant.size, null, null);
                                        if (match) onVariantChange(match);
                                    }}
                                    disabled={!available}
                                    className={`
                                        px-4 py-2 text-xs sm:text-sm font-medium rounded-lg border-2 transition-all capitalize
                                        ${
                                            isSelected
                                                ? "border-primary bg-primary/10 text-primary"
                                                : available
                                                  ? "border-gray-100 text-gray-700 hover:border-primary/30 hover:bg-gray-50 bg-white"
                                                  : "border-gray-50 text-gray-300 cursor-not-allowed bg-gray-50/50"
                                        }
                                    `}
                                >
                                    {style}
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* Material - only show if there are multiple materials */}
            {shouldShowMaterials && (
                <div>
                    <label className="block text-sm font-bold text-gray-900 mb-3 uppercase tracking-wide">
                        Material: <span className="text-primary capitalize font-normal normal-case">{selectedVariant?.material || "N/A"}</span>
                    </label>
                    <div className="flex flex-wrap gap-2">
                        {materials.map((material) => {
                            const isSelected = selectedVariant?.material === material;
                            const available = selectedVariant ? isOptionAvailable(selectedVariant.color, selectedVariant.size, selectedVariant.style, material) : true;

                            return (
                                <button
                                    key={material}
                                    onClick={() => {
                                        if (!selectedVariant) return;
                                        // Try to find variant with same color, size, and style first
                                        const match = getVariant(selectedVariant.color, selectedVariant.size, selectedVariant.style, material) ||
                                                     getVariant(selectedVariant.color, selectedVariant.size, null, material) ||
                                                     getVariant(selectedVariant.color, selectedVariant.size, null, null);
                                        if (match) onVariantChange(match);
                                    }}
                                    disabled={!available}
                                    className={`
                                        px-4 py-2 text-xs sm:text-sm font-medium rounded-lg border-2 transition-all capitalize
                                        ${
                                            isSelected
                                                ? "border-primary bg-primary/10 text-primary"
                                                : available
                                                  ? "border-gray-100 text-gray-700 hover:border-primary/30 hover:bg-gray-50 bg-white"
                                                  : "border-gray-50 text-gray-300 cursor-not-allowed bg-gray-50/50"
                                        }
                                    `}
                                >
                                    {material}
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}
