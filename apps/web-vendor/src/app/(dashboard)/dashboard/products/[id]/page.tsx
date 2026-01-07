/**
 * Edit Product Page - Stepper Form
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

const STEPS = [
    { id: "basic", label: "Basic Info", description: "Name, price, images" },
    { id: "variants", label: "Variants", description: "Size, color options" },
    { id: "seo", label: "SEO", description: "Meta tags" },
] as const;

type StepId = (typeof STEPS)[number]["id"];

export default function EditProductPage() {
    const router = useRouter();
    const params = useParams();
    const productId = params.id as string;

    const { categories, fetchCategories, getProduct, updateProduct, addVariant, updateVariant, deleteVariant } =
        useProductsStore();

    const [loading, setLoading] = React.useState(true);
    const [isSubmitting, setIsSubmitting] = React.useState(false);
    const [currentStep, setCurrentStep] = React.useState<StepId>("basic");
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

    const currentStepIndex = STEPS.findIndex((s) => s.id === currentStep);
    const isFirstStep = currentStepIndex === 0;
    const isLastStep = currentStepIndex === STEPS.length - 1;

    const validateBasicStep = (): boolean => {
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

            if (!v.size && !v.color && !v.material && !v.style) {
                toast.error(`Variant ${variantNum}: At least one of Size, Color, Material, or Style is required`);
                return false;
            }

            if (!v.stock_quantity || parseInt(v.stock_quantity) < 0) {
                toast.error(`Variant ${variantNum}: Stock quantity is required`);
                return false;
            }

            if (!v.price || parseFloat(v.price) < 0) {
                toast.error(`Variant ${variantNum}: Selling price is required`);
                return false;
            }

            if (!v.compare_at_price || parseFloat(v.compare_at_price) < 0) {
                toast.error(`Variant ${variantNum}: MRP price is required`);
                return false;
            }

            if (parseFloat(v.price) > parseFloat(v.compare_at_price)) {
                toast.error(`Variant ${variantNum}: Selling price cannot be more than MRP price`);
                return false;
            }
        }
        return true;
    };

    const goToNextStep = () => {
        if (currentStep === "basic" && !validateBasicStep()) {
            return;
        }
        if (currentStep === "variants" && !validateVariants()) {
            return;
        }
        const nextIndex = currentStepIndex + 1;
        if (nextIndex < STEPS.length) {
            setCurrentStep(STEPS[nextIndex].id);
        }
    };

    const goToPrevStep = () => {
        const prevIndex = currentStepIndex - 1;
        if (prevIndex >= 0) {
            setCurrentStep(STEPS[prevIndex].id);
        }
    };

    const handleAddVariant = () => {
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

    const handleRemoveVariant = (id: string, isNew?: boolean) => {
        setVariants(variants.filter((v) => v.id !== id));
        if (!isNew) {
            setDeletedVariantIds([...deletedVariantIds, id]);
        }
    };

    const handleVariantChange = (id: string, field: keyof VariantForm, value: string | boolean) => {
        setVariants(variants.map((v) => (v.id === id ? { ...v, [field]: value } : v)));
    };

    const handleSubmit = async () => {
        if (!validateBasicStep()) {
            setCurrentStep("basic");
            return;
        }

        if (!validateVariants()) {
            setCurrentStep("variants");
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
                                color: "var(--admin-text)"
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

            {/* Stepper */}
            <div className="mb-8">
                <div className="flex items-center justify-between">
                    {STEPS.map((step, index) => {
                        const isActive = step.id === currentStep;
                        const isCompleted = index < currentStepIndex;

                        return (
                            <React.Fragment key={step.id}>
                                <div className="flex items-center gap-3">
                                    <div
                                        className="w-10 h-10 rounded-full flex items-center justify-center font-semibold text-sm transition-all"
                                        style={{
                                            background:
                                                isActive || isCompleted ? "var(--admin-secondary)" : "var(--admin-bg-card)",
                                            color: isActive || isCompleted ? "#fff" : "var(--admin-text-muted)",
                                            border: isActive || isCompleted ? "none" : "2px solid var(--admin-border)",
                                        }}
                                    >
                                        {isCompleted ? (
                                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    strokeWidth={2}
                                                    d="M5 13l4 4L19 7"
                                                />
                                            </svg>
                                        ) : (
                                            index + 1
                                        )}
                                    </div>
                                    <div className="hidden sm:block">
                                        <p
                                            className="font-medium text-sm"
                                            style={{ color: isActive ? "var(--admin-text)" : "var(--admin-text-muted)" }}
                                        >
                                            {step.label}
                                        </p>
                                        <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                                            {step.description}
                                        </p>
                                    </div>
                                </div>
                                {index < STEPS.length - 1 && (
                                    <div
                                        className="flex-1 h-0.5 mx-4"
                                        style={{
                                            background:
                                                index < currentStepIndex ? "var(--admin-secondary)" : "var(--admin-border)",
                                        }}
                                    />
                                )}
                            </React.Fragment>
                        );
                    })}
                </div>
            </div>

            {/* Step Content */}
            <div
                className="rounded-xl p-6 mb-6"
                style={{ background: "var(--admin-bg-card)", boxShadow: "var(--admin-shadow)" }}
            >
                {/* Basic Info Step */}
                {currentStep === "basic" && (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {/* Product Images */}
                        <div className="lg:col-span-2">
                            <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
                                Product Images *
                            </label>
                            <ProductImageUpload images={productImages} onChange={setProductImages} maxImages={8} />
                        </div>

                        {/* Name */}
                        <div className="lg:col-span-2">
                            <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
                                Product Name *
                            </label>
                            <input
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                required
                                placeholder="Enter product name"
                                className="w-full px-4 py-2.5 rounded-lg border outline-none"
                                style={inputStyle}
                            />
                        </div>

                        {/* Short Description */}
                        <div className="lg:col-span-2">
                            <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
                                Short Description
                            </label>
                            <input
                                type="text"
                                value={shortDescription}
                                onChange={(e) => setShortDescription(e.target.value)}
                                placeholder="Brief product description"
                                className="w-full px-4 py-2.5 rounded-lg border outline-none"
                                style={inputStyle}
                            />
                        </div>

                        {/* Description */}
                        <div className="lg:col-span-2">
                            <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
                                Full Description
                            </label>
                            <textarea
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                rows={4}
                                placeholder="Detailed product description"
                                className="w-full px-4 py-2.5 rounded-lg border outline-none resize-none"
                                style={inputStyle}
                            />
                        </div>

                        {/* Category */}
                        <div>
                            <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
                                Category *
                            </label>
                            <select
                                value={categoryId}
                                onChange={(e) => setCategoryId(e.target.value)}
                                required
                                className="w-full px-4 py-2.5 rounded-lg border outline-none"
                                style={inputStyle}
                            >
                                <option value="">Select category</option>
                                {categories.map((cat) => (
                                    <option key={cat.id} value={cat.id}>
                                        {cat.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Status */}
                        <div>
                            <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
                                Status
                            </label>
                            <select
                                value={isActive ? "active" : "inactive"}
                                onChange={(e) => setIsActive(e.target.value === "active")}
                                className="w-full px-4 py-2.5 rounded-lg border outline-none"
                                style={inputStyle}
                            >
                                <option value="active">Active</option>
                                <option value="inactive">Inactive</option>
                            </select>
                        </div>

                        {/* Selling Price */}
                        <div>
                            <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
                                Selling Price (₹) *
                            </label>
                            <input
                                type="number"
                                value={basePrice}
                                onChange={(e) => setBasePrice(e.target.value)}
                                required
                                min="0"
                                step="0.01"
                                placeholder="0.00"
                                className="w-full px-4 py-2.5 rounded-lg border outline-none"
                                style={inputStyle}
                            />
                        </div>

                        {/* MRP Price */}
                        <div>
                            <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
                                MRP Price (₹)
                            </label>
                            <input
                                type="number"
                                value={compareAtPrice}
                                onChange={(e) => setCompareAtPrice(e.target.value)}
                                min="0"
                                step="0.01"
                                placeholder="Original price (optional)"
                                className="w-full px-4 py-2.5 rounded-lg border outline-none"
                                style={inputStyle}
                            />
                        </div>

                        {/* Gender */}
                        <div>
                            <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
                                Gender *
                            </label>
                            <div className="flex flex-wrap gap-3">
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
                                            className="w-4 h-4 rounded"
                                        />
                                        <span className="capitalize" style={{ color: "var(--admin-text)" }}>
                                            {g}
                                        </span>
                                    </label>
                                ))}
                            </div>
                        </div>

                        {/* Age Group */}
                        <div>
                            <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
                                Age Group *
                            </label>
                            <div className="flex flex-wrap gap-3">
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
                                            className="w-4 h-4 rounded"
                                        />
                                        <span className="capitalize" style={{ color: "var(--admin-text)" }}>
                                            {a}
                                        </span>
                                    </label>
                                ))}
                            </div>
                        </div>

                        {/* Tags */}
                        <div className="lg:col-span-2">
                            <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
                                Tags
                            </label>
                            <input
                                type="text"
                                value={tags}
                                onChange={(e) => setTags(e.target.value)}
                                placeholder="wedding, traditional, silk (comma separated)"
                                className="w-full px-4 py-2.5 rounded-lg border outline-none"
                                style={inputStyle}
                            />
                        </div>

                        {/* Stock Management Section */}
                        <div className="lg:col-span-2 p-4 rounded-lg" style={{ background: "var(--admin-bg)", border: "1px solid var(--admin-border)" }}>
                            <h3 className="text-sm font-semibold mb-4" style={{ color: "var(--admin-text)" }}>
                                📦 Stock Management
                            </h3>
                            
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                                {/* Track Inventory */}
                                <div>
                                    <label className="flex items-center gap-3 cursor-pointer mb-2">
                                        <input
                                            type="checkbox"
                                            checked={trackInventory}
                                            onChange={(e) => setTrackInventory(e.target.checked)}
                                            className="w-4 h-4 rounded"
                                        />
                                        <span className="font-medium" style={{ color: "var(--admin-text)" }}>Track Inventory</span>
                                    </label>
                                    <p className="text-xs ml-7" style={{ color: "var(--admin-text-muted)" }}>
                                        Enable automatic stock tracking
                                    </p>
                                </div>

                                {/* Low Stock Threshold */}
                                <div>
                                    <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
                                        Low Stock Alert Threshold
                                    </label>
                                    <div className="relative">
                                        <input
                                            type="number"
                                            value={lowStockThreshold}
                                            onChange={(e) => setLowStockThreshold(e.target.value)}
                                            min="0"
                                            className="w-full px-4 py-2.5 rounded-lg border outline-none"
                                            style={inputStyle}
                                            placeholder="5"
                                        />
                                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs" style={{ color: "var(--admin-text-muted)" }}>
                                            units
                                        </span>
                                    </div>
                                    <p className="text-xs mt-1" style={{ color: "var(--admin-text-muted)" }}>
                                        Get notified when stock falls below this number
                                    </p>
                                </div>
                            </div>

                            {/* Stock Summary */}
                            {!hasVariants && trackInventory && productData && (
                                <div className="mt-4 p-3 rounded-lg" style={{ background: "var(--admin-bg-card)" }}>
                                    <div className="flex items-center justify-between">
                                        <span className="text-sm font-medium" style={{ color: "var(--admin-text-muted)" }}>
                                            Total Stock:
                                        </span>
                                        <span className="text-lg font-bold" style={{ color: "var(--admin-text)" }}>
                                            {productData.total_stock || 0} units
                                        </span>
                                    </div>
                                    {productData.total_stock !== undefined && productData.low_stock_threshold && (
                                        <div className="mt-2">
                                            {productData.total_stock === 0 ? (
                                                <span className="text-xs px-2 py-1 rounded-full" style={{ background: "var(--admin-accent-light)", color: "var(--admin-accent)" }}>
                                                    ⚠️ Out of Stock
                                                </span>
                                            ) : productData.total_stock <= productData.low_stock_threshold ? (
                                                <span className="text-xs px-2 py-1 rounded-full" style={{ background: "#FEF3C7", color: "#D97706" }}>
                                                    ⚠️ Low Stock Alert
                                                </span>
                                            ) : (
                                                <span className="text-xs px-2 py-1 rounded-full" style={{ background: "#D1FAE5", color: "#059669" }}>
                                                    ✓ In Stock
                                                </span>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Variants Step */}
                {currentStep === "variants" && (
                    <div>
                        <div className="flex items-center justify-between mb-6">
                            <div>
                                <h2 className="text-lg font-semibold" style={{ color: "var(--admin-text)" }}>
                                    Product Variants
                                </h2>
                                <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
                                    Add size, color, style variations
                                </p>
                            </div>
                            <label className="flex items-center gap-3 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={hasVariants}
                                    onChange={(e) => {
                                        setHasVariants(e.target.checked);
                                        if (e.target.checked && variants.length === 0) {
                                            handleAddVariant();
                                        }
                                    }}
                                    className="w-4 h-4 rounded"
                                />
                                <span style={{ color: "var(--admin-text)" }}>This product has variants</span>
                            </label>
                        </div>

                        {hasVariants && (
                            <>
                                {variants.map((variant, index) => (
                                    <div
                                        key={variant.id}
                                        className="p-4 rounded-lg mb-4"
                                        style={{ border: "1px solid var(--admin-border)" }}
                                    >
                                        <div className="flex items-center justify-between mb-4">
                                            <h3 className="font-medium" style={{ color: "var(--admin-text)" }}>
                                                Variant {index + 1}{" "}
                                                {variant.isNew && <span className="text-xs">(new)</span>}
                                            </h3>
                                            <button
                                                type="button"
                                                onClick={() => handleRemoveVariant(variant.id, variant.isNew)}
                                                className="text-sm"
                                                style={{ color: "var(--admin-danger)" }}
                                            >
                                                Remove
                                            </button>
                                        </div>
                                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                            <input
                                                type="text"
                                                placeholder="Size"
                                                value={variant.size}
                                                onChange={(e) => handleVariantChange(variant.id, "size", e.target.value)}
                                                className="px-3 py-2 rounded-lg border outline-none"
                                                style={inputStyle}
                                            />
                                            <input
                                                type="text"
                                                placeholder="Color"
                                                value={variant.color}
                                                onChange={(e) => handleVariantChange(variant.id, "color", e.target.value)}
                                                className="px-3 py-2 rounded-lg border outline-none"
                                                style={inputStyle}
                                            />
                                            <input
                                                type="number"
                                                placeholder="Selling Price"
                                                value={variant.price}
                                                onChange={(e) => handleVariantChange(variant.id, "price", e.target.value)}
                                                className="px-3 py-2 rounded-lg border outline-none"
                                                style={inputStyle}
                                            />
                                            <input
                                                type="number"
                                                placeholder="MRP Price"
                                                value={variant.compare_at_price}
                                                onChange={(e) =>
                                                    handleVariantChange(variant.id, "compare_at_price", e.target.value)
                                                }
                                                className="px-3 py-2 rounded-lg border outline-none"
                                                style={inputStyle}
                                            />
                                            {/* Stock Quantity with Quick Actions */}
                                            <div className="relative">
                                                <label className="block text-xs font-medium mb-1" style={{ color: "var(--admin-text-muted)" }}>
                                                    Stock Quantity *
                                                </label>
                                                <div className="flex items-center gap-1">
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            const current = parseInt(variant.stock_quantity || "0");
                                                            handleVariantChange(variant.id, "stock_quantity", Math.max(0, current - 1).toString());
                                                        }}
                                                        className="px-2 py-2 rounded-l-lg border border-r-0 transition-all hover:opacity-80"
                                                        style={{ 
                                                            borderColor: "var(--admin-border)",
                                                            background: "var(--admin-bg)",
                                                            color: "var(--admin-text)"
                                                        }}
                                                        title="Decrease stock"
                                                    >
                                                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
                                                        </svg>
                                                    </button>
                                                    <input
                                                        type="number"
                                                        placeholder="0"
                                                        value={variant.stock_quantity}
                                                        onChange={(e) =>
                                                            handleVariantChange(variant.id, "stock_quantity", e.target.value)
                                                        }
                                                        min="0"
                                                        className="flex-1 px-3 py-2 border-y outline-none text-center"
                                                        style={inputStyle}
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            const current = parseInt(variant.stock_quantity || "0");
                                                            handleVariantChange(variant.id, "stock_quantity", (current + 1).toString());
                                                        }}
                                                        className="px-2 py-2 rounded-r-lg border border-l-0 transition-all hover:opacity-80"
                                                        style={{ 
                                                            borderColor: "var(--admin-border)",
                                                            background: "var(--admin-bg)",
                                                            color: "var(--admin-text)"
                                                        }}
                                                        title="Increase stock"
                                                    >
                                                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                                        </svg>
                                                    </button>
                                                </div>
                                                {/* Stock Status Indicator */}
                                                {variant.stock_quantity && (
                                                    <div className="mt-1">
                                                        {parseInt(variant.stock_quantity) === 0 ? (
                                                            <span className="text-xs px-2 py-0.5 rounded" style={{ background: "var(--admin-accent-light)", color: "var(--admin-accent)" }}>
                                                                Out of Stock
                                                            </span>
                                                        ) : parseInt(variant.stock_quantity) <= 5 ? (
                                                            <span className="text-xs px-2 py-0.5 rounded" style={{ background: "#FEF3C7", color: "#D97706" }}>
                                                                Low Stock
                                                            </span>
                                                        ) : (
                                                            <span className="text-xs px-2 py-0.5 rounded" style={{ background: "#D1FAE5", color: "#059669" }}>
                                                                In Stock
                                                            </span>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                            <input
                                                type="text"
                                                placeholder="SKU"
                                                value={variant.sku}
                                                onChange={(e) => handleVariantChange(variant.id, "sku", e.target.value)}
                                                className="px-3 py-2 rounded-lg border outline-none"
                                                style={inputStyle}
                                            />
                                            <input
                                                type="text"
                                                placeholder="Material"
                                                value={variant.material}
                                                onChange={(e) =>
                                                    handleVariantChange(variant.id, "material", e.target.value)
                                                }
                                                className="px-3 py-2 rounded-lg border outline-none"
                                                style={inputStyle}
                                            />
                                            <input
                                                type="text"
                                                placeholder="Style"
                                                value={variant.style}
                                                onChange={(e) => handleVariantChange(variant.id, "style", e.target.value)}
                                                className="px-3 py-2 rounded-lg border outline-none"
                                                style={inputStyle}
                                            />
                                            <label className="flex items-center gap-2 px-3">
                                                <input
                                                    type="checkbox"
                                                    checked={variant.is_available}
                                                    onChange={(e) =>
                                                        handleVariantChange(variant.id, "is_available", e.target.checked)
                                                    }
                                                    className="w-4 h-4"
                                                />
                                                <span className="text-sm" style={{ color: "var(--admin-text)" }}>
                                                    Available
                                                </span>
                                            </label>
                                        </div>
                                    </div>
                                ))}

                                <button
                                    type="button"
                                    onClick={handleAddVariant}
                                    className="flex items-center gap-2 px-4 py-2 rounded-lg"
                                    style={{ border: "1px dashed var(--admin-secondary)", color: "var(--admin-secondary)" }}
                                >
                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2}
                                            d="M12 4v16m8-8H4"
                                        />
                                    </svg>
                                    Add Variant
                                </button>
                            </>
                        )}

                        {!hasVariants && (
                            <div
                                className="text-center py-12 rounded-lg"
                                style={{ background: "var(--admin-bg)", border: "1px dashed var(--admin-border)" }}
                            >
                                <p style={{ color: "var(--admin-text-muted)" }}>
                                    Enable variants to add size, color, and other options
                                </p>
                            </div>
                        )}
                    </div>
                )}

                {/* SEO Step */}
                {currentStep === "seo" && (
                    <div className="space-y-6">
                        <div>
                            <h2 className="text-lg font-semibold mb-4" style={{ color: "var(--admin-text)" }}>
                                Search Engine Optimization
                            </h2>
                            <p className="text-sm mb-6" style={{ color: "var(--admin-text-muted)" }}>
                                Improve your product&apos;s visibility in search results
                            </p>
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
                                Meta Title
                            </label>
                            <input
                                type="text"
                                value={metaTitle}
                                onChange={(e) => setMetaTitle(e.target.value)}
                                placeholder="SEO title (defaults to product name)"
                                className="w-full px-4 py-2.5 rounded-lg border outline-none"
                                style={inputStyle}
                            />
                            <p className="text-xs mt-1" style={{ color: "var(--admin-text-muted)" }}>
                                {metaTitle.length}/60 characters recommended
                            </p>
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
                                Meta Description
                            </label>
                            <textarea
                                value={metaDescription}
                                onChange={(e) => setMetaDescription(e.target.value)}
                                rows={3}
                                placeholder="SEO description for search engines"
                                className="w-full px-4 py-2.5 rounded-lg border outline-none resize-none"
                                style={inputStyle}
                            />
                            <p className="text-xs mt-1" style={{ color: "var(--admin-text-muted)" }}>
                                {metaDescription.length}/160 characters recommended
                            </p>
                        </div>
                    </div>
                )}
            </div>

            {/* Navigation Buttons */}
            <div className="flex justify-between">
                <div>
                    {!isFirstStep && (
                        <button
                            type="button"
                            onClick={goToPrevStep}
                            className="px-6 py-2.5 rounded-lg font-medium flex items-center gap-2"
                            style={{ border: "1px solid var(--admin-border)", color: "var(--admin-text)" }}
                        >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                            </svg>
                            Previous
                        </button>
                    )}
                </div>

                <div className="flex gap-4">
                    <Link
                        href="/dashboard/products"
                        className="px-6 py-2.5 rounded-lg font-medium"
                        style={{ border: "1px solid var(--admin-border)", color: "var(--admin-text)" }}
                    >
                        Cancel
                    </Link>

                    {isLastStep ? (
                        <button
                            type="button"
                            onClick={handleSubmit}
                            disabled={isSubmitting}
                            className="px-6 py-2.5 rounded-lg font-medium text-white disabled:opacity-50 flex items-center gap-2"
                                    style={{ background: "var(--admin-secondary)" }}
                        >
                            {isSubmitting ? (
                                <>
                                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                    Saving...
                                </>
                            ) : (
                                <>
                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2}
                                            d="M5 13l4 4L19 7"
                                        />
                                    </svg>
                                    Save Changes
                                </>
                            )}
                        </button>
                    ) : (
                        <button
                            type="button"
                            onClick={goToNextStep}
                            className="px-6 py-2.5 rounded-lg font-medium text-white flex items-center gap-2"
                                    style={{ background: "var(--admin-secondary)" }}
                        >
                            Next
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                            </svg>
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
