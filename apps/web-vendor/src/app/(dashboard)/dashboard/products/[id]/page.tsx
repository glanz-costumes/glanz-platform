/**
 * Edit Product Page - Single Page Form (Same as Add Page)
 */

"use client";

import * as React from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { useProductsStore, ProductVariant } from "@/stores/use-products-store";
import { ProductImageUpload } from "@/components/product-image-upload";
import { toast } from "@/stores/use-toast-store";

interface VariantForm {
    id: string;
    isNew?: boolean;
    sku: string;
    name: string;
    size: string;
    color: string;
    style: string;
    material: string;
    price: string;
    compare_at_price: string;
    stock_quantity: string;
    is_available: boolean;
    image_url: string;
}

export default function EditProductPage() {
    const router = useRouter();
    const params = useParams();
    const productId = params.id as string;

    const { categories, fetchCategories, getProduct, updateProduct, addVariant, updateVariant, deleteVariant } =
        useProductsStore();

    const [loading, setLoading] = React.useState(true);
    const [isSubmitting, setIsSubmitting] = React.useState(false);
    const [productData, setProductData] = React.useState<any>(null);

    // Form state
    const [name, setName] = React.useState("");
    const [description, setDescription] = React.useState("");
    const [shortDescription, setShortDescription] = React.useState("");
    const [categoryId, setCategoryId] = React.useState("");
    const [basePrice, setBasePrice] = React.useState("");
    const [compareAtPrice, setCompareAtPrice] = React.useState("");
    const [productImages, setProductImages] = React.useState<string[]>([]);
    const [gender, setGender] = React.useState<string[]>([]);
    const [ageGroup, setAgeGroup] = React.useState<string[]>([]);
    const [tags, setTags] = React.useState("");
    const [trackInventory, setTrackInventory] = React.useState(true);
    const [lowStockThreshold, setLowStockThreshold] = React.useState("5");
    const [isActive, setIsActive] = React.useState(true);
    const [metaTitle, setMetaTitle] = React.useState("");
    const [metaDescription, setMetaDescription] = React.useState("");

    // Variants
    const [variants, setVariants] = React.useState<VariantForm[]>([]);
    const [deletedVariantIds, setDeletedVariantIds] = React.useState<string[]>([]);
    const [hasVariants, setHasVariants] = React.useState(false);

    // Load product data
    React.useEffect(() => {
        async function loadProduct() {
            setLoading(true);
            try {
                await fetchCategories();
                const product = await getProduct(productId);

                if (!product) {
                    toast.error("Product not found or you don't have access");
                    router.push("/dashboard/products");
                    return;
                }

                setProductData(product);
                setName(product.name || "");
                setDescription(product.description || "");
                setShortDescription(product.short_description || "");
                setCategoryId(product.category_id || "");
                setBasePrice(product.base_price?.toString() || "");
                setCompareAtPrice(product.compare_at_price?.toString() || "");

                // Load images
                const allImages: string[] = [];
                if (product.primary_image_url) allImages.push(product.primary_image_url);
                if (product.image_urls && product.image_urls.length > 0) {
                    allImages.push(...product.image_urls);
                }
                setProductImages(allImages);

                setGender(product.gender || []);
                setAgeGroup(product.age_group || []);
                setTags((product.tags || []).join(", "));
                setTrackInventory(product.track_inventory ?? true);
                setLowStockThreshold(product.low_stock_threshold?.toString() || "5");
                setIsActive(product.is_active ?? true);
                setMetaTitle(product.meta_title || "");
                setMetaDescription(product.meta_description || "");

                // Load variants (filter out deleted ones)
                const activeVariants = (product.variants || []).filter((v: ProductVariant) => !v.is_deleted);
                if (activeVariants.length > 0) {
                    setHasVariants(true);
                    setVariants(
                        activeVariants.map((v: ProductVariant) => ({
                            id: v.id,
                            sku: v.sku || "",
                            name: v.name || "",
                            size: v.size || "",
                            color: v.color || "",
                            style: v.style || "",
                            material: v.material || "",
                            price: v.price?.toString() || "",
                            compare_at_price: v.compare_at_price?.toString() || "",
                            stock_quantity: v.stock_quantity?.toString() || "0",
                            is_available: v.is_available ?? true,
                            image_url: v.image_url || "",
                        }))
                    );
                }
            } catch (error) {
                console.error("Failed to load product:", error);
                router.push("/dashboard/products");
            } finally {
                setLoading(false);
            }
        }
        loadProduct();
    }, [productId, fetchCategories, getProduct, router]);

    const validateForm = (): boolean => {
        if (!name.trim()) {
            toast.error("Product name is required");
            return false;
        }
        if (!categoryId) {
            toast.error("Please select a category");
            return false;
        }
        if (!basePrice || parseFloat(basePrice) < 0) {
            toast.error("Valid selling price is required");
            return false;
        }
        if (compareAtPrice && parseFloat(basePrice) > parseFloat(compareAtPrice)) {
            toast.error("Selling price cannot be more than MRP price");
            return false;
        }
        if (productImages.length === 0) {
            toast.error("At least 1 product image is required");
            return false;
        }
        if (gender.length === 0) {
            toast.error("Please select at least one gender");
            return false;
        }
        if (ageGroup.length === 0) {
            toast.error("Please select at least one age group");
            return false;
        }
        return true;
    };

    const validateVariants = (): boolean => {
        if (!hasVariants || variants.length === 0) return true;

        for (let i = 0; i < variants.length; i++) {
            const v = variants[i];
            const variantNum = i + 1;

            // Check required attribute (at least one of size, color, material, style)
            if (!v.size && !v.color && !v.material && !v.style) {
                toast.error(`Variant ${variantNum}: At least one of Size, Color, Material, or Style is required`);
                return false;
            }

            // Check stock
            if (!v.stock_quantity || parseInt(v.stock_quantity) < 0) {
                toast.error(`Variant ${variantNum}: Stock quantity is required`);
                return false;
            }

            // Check selling price
            if (!v.price || parseFloat(v.price) < 0) {
                toast.error(`Variant ${variantNum}: Selling price is required`);
                return false;
            }

            // Check MRP price (required)
            if (!v.compare_at_price || parseFloat(v.compare_at_price) < 0) {
                toast.error(`Variant ${variantNum}: MRP price is required`);
                return false;
            }

            // Check price vs MRP
            if (parseFloat(v.price) > parseFloat(v.compare_at_price)) {
                toast.error(`Variant ${variantNum}: Selling price cannot be more than MRP price`);
                return false;
            }
        }
        return true;
    };

    const addVariant = () => {
        setVariants([
            ...variants,
            {
                id: crypto.randomUUID(),
                isNew: true,
                sku: "",
                name: "",
                size: "",
                color: "",
                style: "",
                material: "",
                price: basePrice,
                compare_at_price: compareAtPrice,
                stock_quantity: "0",
                is_available: true,
                image_url: "",
            },
        ]);
    };

    const removeVariant = (id: string, isNew?: boolean) => {
        setVariants(variants.filter((v) => v.id !== id));
        if (!isNew) {
            setDeletedVariantIds([...deletedVariantIds, id]);
        }
    };

    const updateVariant = (id: string, field: keyof VariantForm, value: string | boolean) => {
        setVariants(variants.map((v) => (v.id === id ? { ...v, [field]: value } : v)));
    };

    const handleSubmit = async () => {
        if (!validateForm()) {
            return;
        }

        if (!validateVariants()) {
            return;
        }

        setIsSubmitting(true);

        try {
            // Update product
            await updateProduct(productId, {
                name: name.trim(),
                description: description.trim() || null,
                short_description: shortDescription.trim() || null,
                category_id: categoryId,
                base_price: parseFloat(basePrice),
                compare_at_price: compareAtPrice ? parseFloat(compareAtPrice) : null,
                primary_image_url: productImages[0] || null,
                image_urls: productImages.slice(1),
                gender,
                age_group: ageGroup,
                tags: tags
                    .split(",")
                    .map((t) => t.trim())
                    .filter(Boolean),
                track_inventory: trackInventory,
                low_stock_threshold: parseInt(lowStockThreshold) || 5,
                is_active: isActive,
                meta_title: metaTitle.trim() || null,
                meta_description: metaDescription.trim() || null,
            });

            // Delete removed variants
            for (const variantId of deletedVariantIds) {
                await deleteVariant(productId, variantId);
            }

            // Create new variants
            for (const variant of variants.filter((v) => v.isNew)) {
                await addVariant(productId, {
                    sku: variant.sku || null,
                    name: variant.name || null,
                    size: variant.size || null,
                    color: variant.color || null,
                    style: variant.style || null,
                    material: variant.material || null,
                    price: parseFloat(variant.price || basePrice),
                    compare_at_price: variant.compare_at_price ? parseFloat(variant.compare_at_price) : null,
                    stock_quantity: parseInt(variant.stock_quantity) || 0,
                    is_available: variant.is_available,
                    image_url: variant.image_url || null,
                });
            }

            // Update existing variants
            for (const variant of variants.filter((v) => !v.isNew)) {
                await updateVariant(productId, variant.id, {
                    sku: variant.sku || null,
                    name: variant.name || null,
                    size: variant.size || null,
                    color: variant.color || null,
                    style: variant.style || null,
                    material: variant.material || null,
                    price: parseFloat(variant.price || basePrice),
                    compare_at_price: variant.compare_at_price ? parseFloat(variant.compare_at_price) : null,
                    stock_quantity: parseInt(variant.stock_quantity) || 0,
                    is_available: variant.is_available,
                    image_url: variant.image_url || null,
                });
            }

            router.push("/dashboard/products");
        } catch {
            // Error handled in store
        } finally {
            setIsSubmitting(false);
        }
    };

    const inputStyle = {
        borderColor: "var(--admin-border)",
        background: "var(--admin-bg)",
        color: "var(--admin-text)",
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div
                    className="w-8 h-8 border-4 rounded-full animate-spin"
                    style={{ borderColor: "var(--admin-border)", borderTopColor: "var(--admin-secondary)" }}
                />
            </div>
        );
    }

    return (
        <div>
            {/* Header - Shopify Style */}
            <div className="mb-6 pb-4 border-b" style={{ borderColor: "var(--admin-border)" }}>
                <div className="flex items-center justify-between">
                    <div>
                        <Link
                            href="/dashboard/products"
                            className="inline-flex items-center gap-1.5 text-sm mb-2 hover:opacity-80 transition-opacity"
                            style={{ color: "var(--admin-text-muted)" }}
                        >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
                            </svg>
                            Products
                        </Link>
                        <h1 className="text-2xl font-semibold" style={{ color: "var(--admin-text)" }}>
                            {productData?.name || "Edit product"}
                        </h1>
                    </div>
                    <div className="flex items-center gap-3">
                        <Link
                            href="/dashboard/products"
                            className="px-4 py-2 text-sm font-medium rounded border transition-all hover:bg-gray-50"
                            style={{
                                borderColor: "var(--admin-border)",
                                color: "var(--admin-text)",
                            }}
                        >
                            Cancel
                        </Link>
                        <button
                            type="button"
                            onClick={handleSubmit}
                            disabled={isSubmitting}
                            className="px-4 py-2 text-sm font-medium rounded text-white disabled:opacity-50 disabled:cursor-not-allowed transition-all hover:opacity-90"
                            style={{ background: "var(--admin-secondary)" }}
                        >
                            {isSubmitting ? (
                                <span className="flex items-center gap-2">
                                    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                    Saving...
                                </span>
                            ) : (
                                "Save"
                            )}
                        </button>
                    </div>
                </div>
            </div>

            {/* Main Content - Shopify Style Two Column Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Main Form Column */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Product Images Section */}
                    <div className="border rounded-lg bg-white" style={{ borderColor: "var(--admin-border)", boxShadow: "0 1px 3px 0 rgba(0, 0, 0, 0.1)" }}>
                        <div className="px-5 py-4 border-b" style={{ borderColor: "var(--admin-border)" }}>
                            <h2 className="text-sm font-semibold" style={{ color: "var(--admin-text)" }}>
                                Media
                            </h2>
                        </div>
                        <div className="p-5">
                            <ProductImageUpload images={productImages} onChange={setProductImages} maxImages={8} />
                        </div>
                    </div>

                    {/* Product Information Section */}
                    <div className="border rounded-lg bg-white" style={{ borderColor: "var(--admin-border)", boxShadow: "0 1px 3px 0 rgba(0, 0, 0, 0.1)" }}>
                        <div className="px-5 py-4 border-b" style={{ borderColor: "var(--admin-border)" }}>
                            <h2 className="text-sm font-semibold" style={{ color: "var(--admin-text)" }}>
                                Product information
                            </h2>
                        </div>
                        <div className="p-5 space-y-5">
                            {/* Product Name */}
                            <div>
                                <label className="block text-xs font-medium mb-1.5 uppercase tracking-wide" style={{ color: "var(--admin-text-muted)" }}>
                                    Product name <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    required
                                    placeholder="e.g. Silk Saree"
                                    className="w-full px-3 py-2 text-sm rounded border outline-none transition-all"
                                    style={{
                                        ...inputStyle,
                                        borderColor: "var(--admin-border)",
                                        background: "#FFFFFF",
                                    }}
                                    onFocus={(e) => {
                                        e.target.style.borderColor = "var(--admin-secondary)";
                                        e.target.style.boxShadow = "0 0 0 1px var(--admin-secondary)";
                                    }}
                                    onBlur={(e) => {
                                        e.target.style.borderColor = "var(--admin-border)";
                                        e.target.style.boxShadow = "none";
                                    }}
                                />
                            </div>

                            {/* Short Description */}
                            <div>
                                <label className="block text-xs font-medium mb-1.5 uppercase tracking-wide" style={{ color: "var(--admin-text-muted)" }}>
                                    Short description
                                </label>
                                <input
                                    type="text"
                                    value={shortDescription}
                                    onChange={(e) => setShortDescription(e.target.value)}
                                    placeholder="Brief product description"
                                    className="w-full px-3 py-2 text-sm rounded border outline-none transition-all"
                                    style={{
                                        ...inputStyle,
                                        borderColor: "var(--admin-border)",
                                        background: "#FFFFFF",
                                    }}
                                    onFocus={(e) => {
                                        e.target.style.borderColor = "var(--admin-secondary)";
                                        e.target.style.boxShadow = "0 0 0 1px var(--admin-secondary)";
                                    }}
                                    onBlur={(e) => {
                                        e.target.style.borderColor = "var(--admin-border)";
                                        e.target.style.boxShadow = "none";
                                    }}
                                />
                            </div>

                            {/* Description */}
                            <div>
                                <label className="block text-xs font-medium mb-1.5 uppercase tracking-wide" style={{ color: "var(--admin-text-muted)" }}>
                                    Description
                                </label>
                                <textarea
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    rows={6}
                                    placeholder="Detailed product description"
                                    className="w-full px-3 py-2 text-sm rounded border outline-none resize-none transition-all"
                                    style={{
                                        ...inputStyle,
                                        borderColor: "var(--admin-border)",
                                        background: "#FFFFFF",
                                    }}
                                    onFocus={(e) => {
                                        e.target.style.borderColor = "var(--admin-secondary)";
                                        e.target.style.boxShadow = "0 0 0 1px var(--admin-secondary)";
                                    }}
                                    onBlur={(e) => {
                                        e.target.style.borderColor = "var(--admin-border)";
                                        e.target.style.boxShadow = "none";
                                    }}
                                />
                            </div>
                        </div>
                    </div>

                    {/* Pricing Section */}
                    <div className="border rounded-lg bg-white" style={{ borderColor: "var(--admin-border)", boxShadow: "0 1px 3px 0 rgba(0, 0, 0, 0.1)" }}>
                        <div className="px-5 py-4 border-b" style={{ borderColor: "var(--admin-border)" }}>
                            <h2 className="text-sm font-semibold" style={{ color: "var(--admin-text)" }}>
                                Pricing
                            </h2>
                        </div>
                        <div className="p-5 space-y-5">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                                {/* Selling Price */}
                                <div>
                                    <label className="block text-xs font-medium mb-1.5 uppercase tracking-wide" style={{ color: "var(--admin-text-muted)" }}>
                                        Selling price <span className="text-red-500">*</span>
                                    </label>
                                    <div className="relative">
                                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium" style={{ color: "var(--admin-text-muted)" }}>
                                            ₹
                                        </span>
                                        <input
                                            type="number"
                                            value={basePrice}
                                            onChange={(e) => setBasePrice(e.target.value)}
                                            required
                                            min="0"
                                            step="0.01"
                                            placeholder="0.00"
                                            className="w-full pl-8 pr-3 py-2 text-sm rounded border outline-none transition-all"
                                            style={{
                                                ...inputStyle,
                                                borderColor: "var(--admin-border)",
                                                background: "#FFFFFF",
                                            }}
                                            onFocus={(e) => {
                                                e.target.style.borderColor = "var(--admin-secondary)";
                                                e.target.style.boxShadow = "0 0 0 1px var(--admin-secondary)";
                                            }}
                                            onBlur={(e) => {
                                                e.target.style.borderColor = "var(--admin-border)";
                                                e.target.style.boxShadow = "none";
                                            }}
                                        />
                                    </div>
                                </div>

                                {/* MRP Price */}
                                <div>
                                    <label className="block text-xs font-medium mb-1.5 uppercase tracking-wide" style={{ color: "var(--admin-text-muted)" }}>
                                        Compare at price
                                    </label>
                                    <div className="relative">
                                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium" style={{ color: "var(--admin-text-muted)" }}>
                                            ₹
                                        </span>
                                        <input
                                            type="number"
                                            value={compareAtPrice}
                                            onChange={(e) => setCompareAtPrice(e.target.value)}
                                            min="0"
                                            step="0.01"
                                            placeholder="0.00"
                                            className="w-full pl-8 pr-3 py-2 text-sm rounded border outline-none transition-all"
                                            style={{
                                                ...inputStyle,
                                                borderColor: "var(--admin-border)",
                                                background: "#FFFFFF",
                                            }}
                                            onFocus={(e) => {
                                                e.target.style.borderColor = "var(--admin-secondary)";
                                                e.target.style.boxShadow = "0 0 0 1px var(--admin-secondary)";
                                            }}
                                            onBlur={(e) => {
                                                e.target.style.borderColor = "var(--admin-border)";
                                                e.target.style.boxShadow = "none";
                                            }}
                                        />
                                    </div>
                                    <p className="text-xs mt-1.5" style={{ color: "var(--admin-text-muted)" }}>
                                        Show customers how much they&apos;re saving
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Variants Section */}
                    <div className="border rounded-lg bg-white" style={{ borderColor: "var(--admin-border)", boxShadow: "0 1px 3px 0 rgba(0, 0, 0, 0.1)" }}>
                        <div className="px-5 py-4 border-b" style={{ borderColor: "var(--admin-border)" }}>
                            <div className="flex items-center justify-between">
                                <h2 className="text-sm font-semibold" style={{ color: "var(--admin-text)" }}>
                                    Variants
                                </h2>
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={hasVariants}
                                        onChange={(e) => {
                                            setHasVariants(e.target.checked);
                                            if (e.target.checked && variants.length === 0) {
                                                addVariant();
                                            }
                                        }}
                                        className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                    />
                                    <span className="text-sm font-medium" style={{ color: "var(--admin-text)" }}>This product has variants</span>
                                </label>
                            </div>
                        </div>
                        <div className="p-5">
                            {hasVariants ? (
                                <div className="space-y-4">
                                    {variants.map((variant, index) => (
                                        <div
                                            key={variant.id}
                                            className="p-4 rounded-lg border"
                                            style={{ borderColor: "var(--admin-border)", background: "#F9FAFB" }}
                                        >
                                            <div className="flex items-center justify-between mb-4">
                                                <h3 className="text-sm font-semibold" style={{ color: "var(--admin-text)" }}>
                                                    Variant {index + 1}
                                                    {variant.isNew && <span className="text-xs ml-2 text-gray-500">(new)</span>}
                                                </h3>
                                                <button
                                                    type="button"
                                                    onClick={() => removeVariant(variant.id, variant.isNew)}
                                                    className="text-xs px-2.5 py-1 rounded border transition-colors hover:bg-red-50"
                                                    style={{
                                                        color: "var(--admin-accent)",
                                                        borderColor: "var(--admin-border)",
                                                    }}
                                                >
                                                    Remove
                                                </button>
                                            </div>
                                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                                <input
                                                    type="text"
                                                    placeholder="Size"
                                                    value={variant.size}
                                                    onChange={(e) => updateVariant(variant.id, "size", e.target.value)}
                                                    className="px-3 py-2 text-sm rounded border outline-none transition-all"
                                                    style={{
                                                        ...inputStyle,
                                                        borderColor: "var(--admin-border)",
                                                        background: "#FFFFFF",
                                                    }}
                                                    onFocus={(e) => {
                                                        e.target.style.borderColor = "var(--admin-secondary)";
                                                        e.target.style.boxShadow = "0 0 0 1px var(--admin-secondary)";
                                                    }}
                                                    onBlur={(e) => {
                                                        e.target.style.borderColor = "var(--admin-border)";
                                                        e.target.style.boxShadow = "none";
                                                    }}
                                                />
                                                <input
                                                    type="text"
                                                    placeholder="Color"
                                                    value={variant.color}
                                                    onChange={(e) => updateVariant(variant.id, "color", e.target.value)}
                                                    className="px-3 py-2 text-sm rounded border outline-none transition-all"
                                                    style={{
                                                        ...inputStyle,
                                                        borderColor: "var(--admin-border)",
                                                        background: "#FFFFFF",
                                                    }}
                                                    onFocus={(e) => {
                                                        e.target.style.borderColor = "var(--admin-secondary)";
                                                        e.target.style.boxShadow = "0 0 0 1px var(--admin-secondary)";
                                                    }}
                                                    onBlur={(e) => {
                                                        e.target.style.borderColor = "var(--admin-border)";
                                                        e.target.style.boxShadow = "none";
                                                    }}
                                                />
                                                <input
                                                    type="number"
                                                    placeholder="Selling Price"
                                                    value={variant.price}
                                                    onChange={(e) => updateVariant(variant.id, "price", e.target.value)}
                                                    className="px-3 py-2 text-sm rounded border outline-none transition-all"
                                                    style={{
                                                        ...inputStyle,
                                                        borderColor: "var(--admin-border)",
                                                        background: "#FFFFFF",
                                                    }}
                                                    onFocus={(e) => {
                                                        e.target.style.borderColor = "var(--admin-secondary)";
                                                        e.target.style.boxShadow = "0 0 0 1px var(--admin-secondary)";
                                                    }}
                                                    onBlur={(e) => {
                                                        e.target.style.borderColor = "var(--admin-border)";
                                                        e.target.style.boxShadow = "none";
                                                    }}
                                                />
                                                <input
                                                    type="number"
                                                    placeholder="MRP Price"
                                                    value={variant.compare_at_price}
                                                    onChange={(e) =>
                                                        updateVariant(variant.id, "compare_at_price", e.target.value)
                                                    }
                                                    className="px-3 py-2 text-sm rounded border outline-none transition-all"
                                                    style={{
                                                        ...inputStyle,
                                                        borderColor: "var(--admin-border)",
                                                        background: "#FFFFFF",
                                                    }}
                                                    onFocus={(e) => {
                                                        e.target.style.borderColor = "var(--admin-secondary)";
                                                        e.target.style.boxShadow = "0 0 0 1px var(--admin-secondary)";
                                                    }}
                                                    onBlur={(e) => {
                                                        e.target.style.borderColor = "var(--admin-border)";
                                                        e.target.style.boxShadow = "none";
                                                    }}
                                                />
                                                <input
                                                    type="number"
                                                    placeholder="Stock"
                                                    value={variant.stock_quantity}
                                                    onChange={(e) =>
                                                        updateVariant(variant.id, "stock_quantity", e.target.value)
                                                    }
                                                    className="px-3 py-2 text-sm rounded border outline-none transition-all"
                                                    style={{
                                                        ...inputStyle,
                                                        borderColor: "var(--admin-border)",
                                                        background: "#FFFFFF",
                                                    }}
                                                    onFocus={(e) => {
                                                        e.target.style.borderColor = "var(--admin-secondary)";
                                                        e.target.style.boxShadow = "0 0 0 1px var(--admin-secondary)";
                                                    }}
                                                    onBlur={(e) => {
                                                        e.target.style.borderColor = "var(--admin-border)";
                                                        e.target.style.boxShadow = "none";
                                                    }}
                                                />
                                                <input
                                                    type="text"
                                                    placeholder="SKU"
                                                    value={variant.sku}
                                                    onChange={(e) => updateVariant(variant.id, "sku", e.target.value)}
                                                    className="px-3 py-2 text-sm rounded border outline-none transition-all"
                                                    style={{
                                                        ...inputStyle,
                                                        borderColor: "var(--admin-border)",
                                                        background: "#FFFFFF",
                                                    }}
                                                    onFocus={(e) => {
                                                        e.target.style.borderColor = "var(--admin-secondary)";
                                                        e.target.style.boxShadow = "0 0 0 1px var(--admin-secondary)";
                                                    }}
                                                    onBlur={(e) => {
                                                        e.target.style.borderColor = "var(--admin-border)";
                                                        e.target.style.boxShadow = "none";
                                                    }}
                                                />
                                                <input
                                                    type="text"
                                                    placeholder="Material"
                                                    value={variant.material}
                                                    onChange={(e) => updateVariant(variant.id, "material", e.target.value)}
                                                    className="px-3 py-2 text-sm rounded border outline-none transition-all"
                                                    style={{
                                                        ...inputStyle,
                                                        borderColor: "var(--admin-border)",
                                                        background: "#FFFFFF",
                                                    }}
                                                    onFocus={(e) => {
                                                        e.target.style.borderColor = "var(--admin-secondary)";
                                                        e.target.style.boxShadow = "0 0 0 1px var(--admin-secondary)";
                                                    }}
                                                    onBlur={(e) => {
                                                        e.target.style.borderColor = "var(--admin-border)";
                                                        e.target.style.boxShadow = "none";
                                                    }}
                                                />
                                                <input
                                                    type="text"
                                                    placeholder="Style"
                                                    value={variant.style}
                                                    onChange={(e) => updateVariant(variant.id, "style", e.target.value)}
                                                    className="px-3 py-2 text-sm rounded border outline-none transition-all"
                                                    style={{
                                                        ...inputStyle,
                                                        borderColor: "var(--admin-border)",
                                                        background: "#FFFFFF",
                                                    }}
                                                    onFocus={(e) => {
                                                        e.target.style.borderColor = "var(--admin-secondary)";
                                                        e.target.style.boxShadow = "0 0 0 1px var(--admin-secondary)";
                                                    }}
                                                    onBlur={(e) => {
                                                        e.target.style.borderColor = "var(--admin-border)";
                                                        e.target.style.boxShadow = "none";
                                                    }}
                                                />
                                            </div>
                                            <div className="mt-3">
                                                <label className="flex items-center gap-2 cursor-pointer">
                                                    <input
                                                        type="checkbox"
                                                        checked={variant.is_available}
                                                        onChange={(e) =>
                                                            updateVariant(variant.id, "is_available", e.target.checked)
                                                        }
                                                        className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                                    />
                                                    <span className="text-sm font-medium" style={{ color: "var(--admin-text)" }}>
                                                        Available for purchase
                                                    </span>
                                                </label>
                                            </div>
                                        </div>
                                    ))}
                                    <button
                                        type="button"
                                        onClick={addVariant}
                                        className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-dashed transition-all hover:bg-gray-50 font-medium"
                                        style={{
                                            borderColor: "var(--admin-border)",
                                            color: "var(--admin-text)",
                                            background: "#FFFFFF",
                                        }}
                                    >
                                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                                        </svg>
                                        Add variant
                                    </button>
                                </div>
                            ) : (
                                <div className="text-center py-12">
                                    <svg className="w-12 h-12 mx-auto mb-3 opacity-50" style={{ color: "var(--admin-text-muted)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                                    </svg>
                                    <p className="text-sm font-medium" style={{ color: "var(--admin-text-muted)" }}>
                                        Enable variants to add size, color, and other options
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* SEO Section */}
                    <div className="border rounded-lg bg-white" style={{ borderColor: "var(--admin-border)", boxShadow: "0 1px 3px 0 rgba(0, 0, 0, 0.1)" }}>
                        <div className="px-5 py-4 border-b" style={{ borderColor: "var(--admin-border)" }}>
                            <h2 className="text-sm font-semibold" style={{ color: "var(--admin-text)" }}>
                                Search engine listing
                            </h2>
                        </div>
                        <div className="p-5 space-y-5">
                            <div>
                                <label className="block text-xs font-medium mb-1.5 uppercase tracking-wide" style={{ color: "var(--admin-text-muted)" }}>
                                    Page title
                                </label>
                                <input
                                    type="text"
                                    value={metaTitle}
                                    onChange={(e) => setMetaTitle(e.target.value)}
                                    placeholder="Defaults to product name"
                                    className="w-full px-3 py-2 text-sm rounded border outline-none transition-all"
                                    style={{
                                        ...inputStyle,
                                        borderColor: "var(--admin-border)",
                                        background: "#FFFFFF",
                                    }}
                                    onFocus={(e) => {
                                        e.target.style.borderColor = "var(--admin-secondary)";
                                        e.target.style.boxShadow = "0 0 0 1px var(--admin-secondary)";
                                    }}
                                    onBlur={(e) => {
                                        e.target.style.borderColor = "var(--admin-border)";
                                        e.target.style.boxShadow = "none";
                                    }}
                                />
                                <p className="text-xs mt-1.5" style={{ color: "var(--admin-text-muted)" }}>
                                    {metaTitle.length}/60 characters
                                </p>
                            </div>

                            <div>
                                <label className="block text-xs font-medium mb-1.5 uppercase tracking-wide" style={{ color: "var(--admin-text-muted)" }}>
                                    Meta description
                                </label>
                                <textarea
                                    value={metaDescription}
                                    onChange={(e) => setMetaDescription(e.target.value)}
                                    rows={3}
                                    placeholder="A brief description of the product"
                                    className="w-full px-3 py-2 text-sm rounded border outline-none resize-none transition-all"
                                    style={{
                                        ...inputStyle,
                                        borderColor: "var(--admin-border)",
                                        background: "#FFFFFF",
                                    }}
                                    onFocus={(e) => {
                                        e.target.style.borderColor = "var(--admin-secondary)";
                                        e.target.style.boxShadow = "0 0 0 1px var(--admin-secondary)";
                                    }}
                                    onBlur={(e) => {
                                        e.target.style.borderColor = "var(--admin-border)";
                                        e.target.style.boxShadow = "none";
                                    }}
                                />
                                <p className="text-xs mt-1.5" style={{ color: "var(--admin-text-muted)" }}>
                                    {metaDescription.length}/160 characters
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Sidebar - Shopify Style */}
                <div className="space-y-6">
                    {/* Status */}
                    <div className="border rounded-lg bg-white" style={{ borderColor: "var(--admin-border)", boxShadow: "0 1px 3px 0 rgba(0, 0, 0, 0.1)" }}>
                        <div className="px-5 py-4 border-b" style={{ borderColor: "var(--admin-border)" }}>
                            <h2 className="text-sm font-semibold" style={{ color: "var(--admin-text)" }}>
                                Status
                            </h2>
                        </div>
                        <div className="p-5">
                            <select
                                value={isActive ? "active" : "draft"}
                                onChange={(e) => setIsActive(e.target.value === "active")}
                                className="w-full px-3 py-2 text-sm rounded border outline-none transition-all"
                                style={{
                                    ...inputStyle,
                                    borderColor: "var(--admin-border)",
                                    background: "#FFFFFF",
                                }}
                                onFocus={(e) => {
                                    e.target.style.borderColor = "var(--admin-secondary)";
                                    e.target.style.boxShadow = "0 0 0 1px var(--admin-secondary)";
                                }}
                                onBlur={(e) => {
                                    e.target.style.borderColor = "var(--admin-border)";
                                    e.target.style.boxShadow = "none";
                                }}
                            >
                                <option value="active">Active</option>
                                <option value="draft">Draft</option>
                            </select>
                        </div>
                    </div>

                    {/* Product Organization */}
                    <div className="border rounded-lg bg-white" style={{ borderColor: "var(--admin-border)", boxShadow: "0 1px 3px 0 rgba(0, 0, 0, 0.1)" }}>
                        <div className="px-5 py-4 border-b" style={{ borderColor: "var(--admin-border)" }}>
                            <h2 className="text-sm font-semibold" style={{ color: "var(--admin-text)" }}>
                                Product organization
                            </h2>
                        </div>
                        <div className="p-5 space-y-5">
                            {/* Category */}
                            <div>
                                <label className="block text-xs font-medium mb-1.5 uppercase tracking-wide" style={{ color: "var(--admin-text-muted)" }}>
                                    Category <span className="text-red-500">*</span>
                                </label>
                                <select
                                    value={categoryId}
                                    onChange={(e) => setCategoryId(e.target.value)}
                                    required
                                    className="w-full px-3 py-2 text-sm rounded border outline-none transition-all"
                                    style={{
                                        ...inputStyle,
                                        borderColor: "var(--admin-border)",
                                        background: "#FFFFFF",
                                    }}
                                    onFocus={(e) => {
                                        e.target.style.borderColor = "var(--admin-secondary)";
                                        e.target.style.boxShadow = "0 0 0 1px var(--admin-secondary)";
                                    }}
                                    onBlur={(e) => {
                                        e.target.style.borderColor = "var(--admin-border)";
                                        e.target.style.boxShadow = "none";
                                    }}
                                >
                                    <option value="">Select category</option>
                                    {categories.map((cat) => (
                                        <option key={cat.id} value={cat.id}>
                                            {cat.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {/* Gender */}
                            <div>
                                <label className="block text-xs font-medium mb-2 uppercase tracking-wide" style={{ color: "var(--admin-text-muted)" }}>
                                    Gender
                                </label>
                                <div className="space-y-2">
                                    {["male", "female", "unisex"].map((g) => (
                                        <label key={g} className="flex items-center gap-2 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={gender.includes(g)}
                                                onChange={(e) => {
                                                    if (e.target.checked) {
                                                        setGender([...gender, g]);
                                                    } else {
                                                        setGender(gender.filter((x) => x !== g));
                                                    }
                                                }}
                                                className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                            />
                                            <span className="text-sm capitalize font-medium" style={{ color: "var(--admin-text)" }}>
                                                {g}
                                            </span>
                                        </label>
                                    ))}
                                </div>
                            </div>

                            {/* Age Group */}
                            <div>
                                <label className="block text-xs font-medium mb-2 uppercase tracking-wide" style={{ color: "var(--admin-text-muted)" }}>
                                    Age group
                                </label>
                                <div className="space-y-2">
                                    {["child", "teen", "adult"].map((a) => (
                                        <label key={a} className="flex items-center gap-2 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={ageGroup.includes(a)}
                                                onChange={(e) => {
                                                    if (e.target.checked) {
                                                        setAgeGroup([...ageGroup, a]);
                                                    } else {
                                                        setAgeGroup(ageGroup.filter((x) => x !== a));
                                                    }
                                                }}
                                                className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                            />
                                            <span className="text-sm capitalize font-medium" style={{ color: "var(--admin-text)" }}>
                                                {a}
                                            </span>
                                        </label>
                                    ))}
                                </div>
                            </div>

                            {/* Tags */}
                            <div>
                                <label className="block text-xs font-medium mb-1.5 uppercase tracking-wide" style={{ color: "var(--admin-text-muted)" }}>
                                    Tags
                                </label>
                                <input
                                    type="text"
                                    value={tags}
                                    onChange={(e) => setTags(e.target.value)}
                                    placeholder="e.g. wedding, traditional, silk"
                                    className="w-full px-3 py-2 text-sm rounded border outline-none transition-all"
                                    style={{
                                        ...inputStyle,
                                        borderColor: "var(--admin-border)",
                                        background: "#FFFFFF",
                                    }}
                                    onFocus={(e) => {
                                        e.target.style.borderColor = "var(--admin-secondary)";
                                        e.target.style.boxShadow = "0 0 0 1px var(--admin-secondary)";
                                    }}
                                    onBlur={(e) => {
                                        e.target.style.borderColor = "var(--admin-border)";
                                        e.target.style.boxShadow = "none";
                                    }}
                                />
                                <p className="text-xs mt-1.5" style={{ color: "var(--admin-text-muted)" }}>
                                    Separate tags with commas
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Inventory */}
                    <div className="border rounded-lg bg-white" style={{ borderColor: "var(--admin-border)", boxShadow: "0 1px 3px 0 rgba(0, 0, 0, 0.1)" }}>
                        <div className="px-5 py-4 border-b" style={{ borderColor: "var(--admin-border)" }}>
                            <h2 className="text-sm font-semibold" style={{ color: "var(--admin-text)" }}>
                                Inventory
                            </h2>
                        </div>
                        <div className="p-5 space-y-4">
                            <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={trackInventory}
                                    onChange={(e) => setTrackInventory(e.target.checked)}
                                    className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                />
                                <span className="text-sm font-medium" style={{ color: "var(--admin-text)" }}>
                                    Track quantity
                                </span>
                            </label>
                            {trackInventory && (
                                <div>
                                    <label className="block text-xs font-medium mb-1.5 uppercase tracking-wide" style={{ color: "var(--admin-text-muted)" }}>
                                        Low stock alert threshold
                                    </label>
                                    <input
                                        type="number"
                                        value={lowStockThreshold}
                                        onChange={(e) => setLowStockThreshold(e.target.value)}
                                        min="0"
                                        className="w-full px-3 py-2 text-sm rounded border outline-none transition-all"
                                        style={{
                                            ...inputStyle,
                                            borderColor: "var(--admin-border)",
                                            background: "#FFFFFF",
                                        }}
                                        onFocus={(e) => {
                                            e.target.style.borderColor = "var(--admin-secondary)";
                                            e.target.style.boxShadow = "0 0 0 1px var(--admin-secondary)";
                                        }}
                                        onBlur={(e) => {
                                            e.target.style.borderColor = "var(--admin-border)";
                                            e.target.style.boxShadow = "none";
                                        }}
                                    />
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
