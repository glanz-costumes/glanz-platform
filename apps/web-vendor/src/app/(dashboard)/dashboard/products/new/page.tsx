/**
 * Add New Product Page - Stepper Form
 */

"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useProductsStore } from "@/stores/use-products-store";
import { ProductImageUpload } from "@/components/product-image-upload";
import { toast } from "@/stores/use-toast-store";

interface VariantForm {
    id: string;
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

export default function NewProductPage() {
    const router = useRouter();
    const { categories, fetchCategories, addProduct } = useProductsStore();

    const [isSubmitting, setIsSubmitting] = React.useState(false);
    const [currentStep, setCurrentStep] = React.useState<StepId>("basic");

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
    const [hasVariants, setHasVariants] = React.useState(false);

    React.useEffect(() => {
        fetchCategories();
    }, [fetchCategories]);

    const currentStepIndex = STEPS.findIndex((s) => s.id === currentStep);
    const isFirstStep = currentStepIndex === 0;
    const isLastStep = currentStepIndex === STEPS.length - 1;

    const validateBasicStep = (): boolean => {
        if (!name.trim()) {
            toast.error("Product name is required");
            return false;
        }
        if (!basePrice || parseFloat(basePrice) < 0) {
            toast.error("Valid base price is required");
            return false;
        }
        if (compareAtPrice && parseFloat(basePrice) > parseFloat(compareAtPrice)) {
            toast.error("Base price cannot be more than MRP price");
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

            // Check base price
            if (!v.price || parseFloat(v.price) < 0) {
                toast.error(`Variant ${variantNum}: Base price is required`);
                return false;
            }

            // Check MRP price (required)
            if (!v.compare_at_price || parseFloat(v.compare_at_price) < 0) {
                toast.error(`Variant ${variantNum}: MRP price is required`);
                return false;
            }

            // Check price vs MRP
            if (parseFloat(v.price) > parseFloat(v.compare_at_price)) {
                toast.error(`Variant ${variantNum}: Base price cannot be more than MRP price`);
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

    const addVariant = () => {
        setVariants([
            ...variants,
            {
                id: crypto.randomUUID(),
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

    const removeVariant = (id: string) => {
        setVariants(variants.filter((v) => v.id !== id));
    };

    const updateVariant = (id: string, field: keyof VariantForm, value: string | boolean) => {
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
            const productData = {
                name: name.trim(),
                description: description.trim() || null,
                short_description: shortDescription.trim() || null,
                category_id: categoryId || null,
                base_price: parseFloat(basePrice),
                compare_at_price: compareAtPrice ? parseFloat(compareAtPrice) : null,
                primary_image_url: productImages[0] || null,
                image_urls: productImages.slice(1),
                gender,
                age_group: ageGroup,
                theme: [],
                tags: tags
                    .split(",")
                    .map((t) => t.trim())
                    .filter(Boolean),
                track_inventory: trackInventory,
                low_stock_threshold: parseInt(lowStockThreshold) || 5,
                is_active: isActive,
                meta_title: metaTitle.trim() || null,
                meta_description: metaDescription.trim() || null,
                variants: hasVariants
                    ? variants.map((v) => ({
                          sku: v.sku || null,
                          name: v.name || null,
                          size: v.size || null,
                          color: v.color || null,
                          style: v.style || null,
                          material: v.material || null,
                          price: parseFloat(v.price || basePrice),
                          compare_at_price: v.compare_at_price ? parseFloat(v.compare_at_price) : null,
                          stock_quantity: parseInt(v.stock_quantity) || 0,
                          is_available: v.is_available,
                          image_url: v.image_url || null,
                      }))
                    : [],
            };

            await addProduct(productData);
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

    return (
        <div>
            {/* Header */}
            <div className="mb-6">
                <Link
                    href="/dashboard/products"
                    className="inline-flex items-center gap-2 text-sm mb-4"
                    style={{ color: "var(--admin-text-muted)" }}
                >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                    Back to Products
                </Link>
                <h1 className="text-2xl font-bold" style={{ color: "var(--admin-text)" }}>
                    Add New Product
                </h1>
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
                                                isActive || isCompleted ? "var(--admin-primary)" : "var(--admin-bg-card)",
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
                                                index < currentStepIndex ? "var(--admin-primary)" : "var(--admin-border)",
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
                                Category
                            </label>
                            <select
                                value={categoryId}
                                onChange={(e) => setCategoryId(e.target.value)}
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

                        {/* Base Price */}
                        <div>
                            <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
                                Base Price (₹) *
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
                                Gender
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
                                Age Group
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

                        {/* Track Inventory */}
                        <div>
                            <label className="flex items-center gap-3 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={trackInventory}
                                    onChange={(e) => setTrackInventory(e.target.checked)}
                                    className="w-4 h-4 rounded"
                                />
                                <span style={{ color: "var(--admin-text)" }}>Track Inventory</span>
                            </label>
                        </div>

                        {/* Low Stock Threshold */}
                        <div>
                            <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
                                Low Stock Alert Threshold
                            </label>
                            <input
                                type="number"
                                value={lowStockThreshold}
                                onChange={(e) => setLowStockThreshold(e.target.value)}
                                min="0"
                                className="w-full px-4 py-2.5 rounded-lg border outline-none"
                                style={inputStyle}
                            />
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
                                            addVariant();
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
                                                Variant {index + 1}
                                            </h3>
                                            <button
                                                type="button"
                                                onClick={() => removeVariant(variant.id)}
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
                                                onChange={(e) => updateVariant(variant.id, "size", e.target.value)}
                                                className="px-3 py-2 rounded-lg border outline-none"
                                                style={inputStyle}
                                            />
                                            <input
                                                type="text"
                                                placeholder="Color"
                                                value={variant.color}
                                                onChange={(e) => updateVariant(variant.id, "color", e.target.value)}
                                                className="px-3 py-2 rounded-lg border outline-none"
                                                style={inputStyle}
                                            />
                                            <input
                                                type="number"
                                                placeholder="Base Price"
                                                value={variant.price}
                                                onChange={(e) => updateVariant(variant.id, "price", e.target.value)}
                                                className="px-3 py-2 rounded-lg border outline-none"
                                                style={inputStyle}
                                            />
                                            <input
                                                type="number"
                                                placeholder="MRP Price"
                                                value={variant.compare_at_price}
                                                onChange={(e) =>
                                                    updateVariant(variant.id, "compare_at_price", e.target.value)
                                                }
                                                className="px-3 py-2 rounded-lg border outline-none"
                                                style={inputStyle}
                                            />
                                            <input
                                                type="number"
                                                placeholder="Stock"
                                                value={variant.stock_quantity}
                                                onChange={(e) =>
                                                    updateVariant(variant.id, "stock_quantity", e.target.value)
                                                }
                                                className="px-3 py-2 rounded-lg border outline-none"
                                                style={inputStyle}
                                            />
                                            <input
                                                type="text"
                                                placeholder="SKU"
                                                value={variant.sku}
                                                onChange={(e) => updateVariant(variant.id, "sku", e.target.value)}
                                                className="px-3 py-2 rounded-lg border outline-none"
                                                style={inputStyle}
                                            />
                                            <input
                                                type="text"
                                                placeholder="Material"
                                                value={variant.material}
                                                onChange={(e) => updateVariant(variant.id, "material", e.target.value)}
                                                className="px-3 py-2 rounded-lg border outline-none"
                                                style={inputStyle}
                                            />
                                            <input
                                                type="text"
                                                placeholder="Style"
                                                value={variant.style}
                                                onChange={(e) => updateVariant(variant.id, "style", e.target.value)}
                                                className="px-3 py-2 rounded-lg border outline-none"
                                                style={inputStyle}
                                            />
                                            <label className="flex items-center gap-2 px-3">
                                                <input
                                                    type="checkbox"
                                                    checked={variant.is_available}
                                                    onChange={(e) =>
                                                        updateVariant(variant.id, "is_available", e.target.checked)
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
                                    onClick={addVariant}
                                    className="flex items-center gap-2 px-4 py-2 rounded-lg"
                                    style={{ border: "1px dashed var(--admin-primary)", color: "var(--admin-primary)" }}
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
                            style={{ background: "var(--admin-primary)" }}
                        >
                            {isSubmitting ? (
                                <>
                                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                    Creating...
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
                                    Create Product
                                </>
                            )}
                        </button>
                    ) : (
                        <button
                            type="button"
                            onClick={goToNextStep}
                            className="px-6 py-2.5 rounded-lg font-medium text-white flex items-center gap-2"
                            style={{ background: "var(--admin-primary)" }}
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
