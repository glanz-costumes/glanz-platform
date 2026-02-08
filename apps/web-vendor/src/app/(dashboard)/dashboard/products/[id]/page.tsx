/**
 * Edit Product Page - Single Page Form (Same as Add Page)
 */

"use client";

import * as React from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { useProductsStore, ProductVariant } from "@/stores/use-products-store";
import { ProductImageUpload, VariantImageUpload, FormSection } from "@/components/products";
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

    const { categories, fetchCategories, getProduct, updateProduct, addVariant: addVariantToStore, updateVariant: updateVariantInStore, deleteVariant } =
        useProductsStore();

    const [loading, setLoading] = React.useState(true);
    const [isSubmitting, setIsSubmitting] = React.useState(false);
    const [productData, setProductData] = React.useState<{ id: string; name: string; description?: string | null; short_description?: string | null; category_id?: string | null; base_price?: number; compare_at_price?: number | null; images?: string[]; variants?: unknown[] } | null>(null);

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
                category_id: categoryId || null,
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
                await addVariantToStore(productId, {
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
                await updateVariantInStore(productId, variant.id, {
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

    if (loading) {
        return (
            <div className="pf-page flex items-center justify-center min-h-[320px]">
                <div className="w-8 h-8 border-2 rounded-full animate-spin border-[var(--admin-secondary)] border-t-transparent" />
            </div>
        );
    }

    return (
        <div className="pf-page">
            <header className="pf-header">
                <div>
                    <Link href="/dashboard/products" className="pf-back">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
                        </svg>
                        Products
                    </Link>
                    <h1 className="pf-title">{productData?.name || "Edit product"}</h1>
                </div>
                <div className="pf-actions">
                    <Link href="/dashboard/products" className="pf-btn-secondary">Cancel</Link>
                    <button type="button" onClick={handleSubmit} disabled={isSubmitting} className="pf-btn-primary">
                        {isSubmitting ? (
                            <span className="flex items-center gap-2">
                                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                </svg>
                                Saving…
                            </span>
                        ) : "Save changes"}
                    </button>
                </div>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-0">
                    <FormSection title="Media" description="First image is the main product image. Up to 8 images.">
                        <ProductImageUpload images={productImages} onChange={setProductImages} maxImages={8} />
                    </FormSection>

                    <FormSection title="Product information" description="Basic details customers will see.">
                        <div className="pf-field">
                            <label className="pf-label">Product name <span style={{ color: "var(--admin-error)" }}>*</span></label>
                            <input type="text" value={name} onChange={(e) => setName(e.target.value)} required placeholder="e.g. Silk Saree" className="pf-input" />
                        </div>
                        <div className="pf-field">
                            <label className="pf-label">Short description</label>
                            <input type="text" value={shortDescription} onChange={(e) => setShortDescription(e.target.value)} placeholder="Brief product description" className="pf-input" />
                        </div>
                        <div className="pf-field">
                            <label className="pf-label">Description</label>
                            <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={5} placeholder="Detailed product description" className="pf-textarea" />
                        </div>
                    </FormSection>

                    <FormSection title="Pricing">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                            <div className="pf-field">
                                <label className="pf-label">Selling price <span style={{ color: "var(--admin-error)" }}>*</span></label>
                                <div className="relative">
                                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm" style={{ color: "var(--admin-text-muted)" }}>Rs</span>
                                    <input type="number" value={basePrice} onChange={(e) => setBasePrice(e.target.value)} required min="0" step="0.01" placeholder="0" className="pf-input pl-8" />
                                </div>
                            </div>
                            <div className="pf-field">
                                <label className="pf-label">Compare at price (MRP)</label>
                                <div className="relative">
                                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm" style={{ color: "var(--admin-text-muted)" }}>Rs</span>
                                    <input type="number" value={compareAtPrice} onChange={(e) => setCompareAtPrice(e.target.value)} min="0" step="0.01" placeholder="0" className="pf-input pl-8" />
                                </div>
                                <p className="pf-hint">Shows customers how much they save</p>
                            </div>
                        </div>
                    </FormSection>

                    <FormSection
                        title="Variants"
                        description="Add size, color, or other options. Each variant can have its own price and stock."
                        headerAction={
                            <label className="pf-check-item">
                                <input type="checkbox" checked={hasVariants} onChange={(e) => { setHasVariants(e.target.checked); if (e.target.checked && variants.length === 0) handleAddVariant(); }} />
                                <span>This product has variants</span>
                            </label>
                        }
                    >
                        {hasVariants ? (
                            <div className="space-y-4">
                                {variants.map((variant, index) => (
                                    <div key={variant.id} className="pf-variant-card">
                                        <div className="pf-variant-header">
                                            <span className="pf-variant-title">Variant {index + 1}{variant.isNew && <span className="font-normal text-[var(--admin-text-muted)] ml-1">(new)</span>}</span>
                                            <button type="button" onClick={() => handleRemoveVariant(variant.id, variant.isNew)} className="text-sm font-medium px-2.5 py-1 rounded-md transition-colors hover:bg-[var(--admin-error-light)]" style={{ color: "var(--admin-error)" }}>Remove</button>
                                        </div>
                                        <div className="pf-variant-grid">
                                            <input type="text" placeholder="Size" value={variant.size} onChange={(e) => handleVariantChange(variant.id, "size", e.target.value)} className="pf-input" />
                                            <input type="text" placeholder="Color" value={variant.color} onChange={(e) => handleVariantChange(variant.id, "color", e.target.value)} className="pf-input" />
                                            <input type="number" placeholder="Price" value={variant.price} onChange={(e) => handleVariantChange(variant.id, "price", e.target.value)} className="pf-input" min="0" step="0.01" />
                                            <input type="number" placeholder="MRP" value={variant.compare_at_price} onChange={(e) => handleVariantChange(variant.id, "compare_at_price", e.target.value)} className="pf-input" min="0" step="0.01" />
                                            <input type="number" placeholder="Stock" value={variant.stock_quantity} onChange={(e) => handleVariantChange(variant.id, "stock_quantity", e.target.value)} className="pf-input" min="0" />
                                            <input type="text" placeholder="SKU" value={variant.sku} onChange={(e) => handleVariantChange(variant.id, "sku", e.target.value)} className="pf-input" />
                                            <input type="text" placeholder="Material" value={variant.material} onChange={(e) => handleVariantChange(variant.id, "material", e.target.value)} className="pf-input" />
                                            <input type="text" placeholder="Style" value={variant.style} onChange={(e) => handleVariantChange(variant.id, "style", e.target.value)} className="pf-input" />
                                        </div>
                                        <div className="mt-4 flex items-center justify-between gap-4 flex-wrap">
                                            <label className="pf-check-item">
                                                <input type="checkbox" checked={variant.is_available} onChange={(e) => handleVariantChange(variant.id, "is_available", e.target.checked)} />
                                                <span>Available for purchase</span>
                                            </label>
                                            <VariantImageUpload imageUrl={variant.image_url} onChange={(url) => handleVariantChange(variant.id, "image_url", url)} />
                                        </div>
                                    </div>
                                ))}
                                <button type="button" onClick={handleAddVariant} className="pf-add-variant">
                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
                                    Add variant
                                </button>
                            </div>
                        ) : (
                            <div className="text-center py-12">
                                <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>Enable variants to add size, color, and other options.</p>
                            </div>
                        )}
                    </FormSection>

                    <FormSection title="Search engine listing" description="Optional. Improves how your product appears in search.">
                        <div className="pf-field">
                            <label className="pf-label">Page title</label>
                            <input type="text" value={metaTitle} onChange={(e) => setMetaTitle(e.target.value)} placeholder="Defaults to product name" className="pf-input" />
                            <p className="pf-hint">{metaTitle.length}/60 characters</p>
                        </div>
                        <div className="pf-field">
                            <label className="pf-label">Meta description</label>
                            <textarea value={metaDescription} onChange={(e) => setMetaDescription(e.target.value)} rows={3} placeholder="Brief description for search" className="pf-textarea" />
                            <p className="pf-hint">{metaDescription.length}/160 characters</p>
                        </div>
                    </FormSection>
                </div>

                <div className="space-y-0">
                    <FormSection title="Status">
                        <select value={isActive ? "active" : "draft"} onChange={(e) => setIsActive(e.target.value === "active")} className="pf-select">
                            <option value="active">Active</option>
                            <option value="draft">Draft</option>
                        </select>
                    </FormSection>

                    <FormSection title="Organization" description="Category and filters for your product.">
                        <div className="pf-field">
                            <label className="pf-label">Category <span style={{ color: "var(--admin-error)" }}>*</span></label>
                            <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} required className="pf-select">
                                <option value="">Select category</option>
                                {categories.map((cat) => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
                            </select>
                        </div>
                        <div className="pf-field">
                            <label className="pf-label">Gender</label>
                            <div className="pf-check-group">
                                {["male", "female", "unisex"].map((g) => (
                                    <label key={g} className="pf-check-item">
                                        <input type="checkbox" checked={gender.includes(g)} onChange={(e) => { if (e.target.checked) setGender([...gender, g]); else setGender(gender.filter((x) => x !== g)); }} />
                                        <span className="capitalize">{g}</span>
                                    </label>
                                ))}
                            </div>
                        </div>
                        <div className="pf-field">
                            <label className="pf-label">Age group</label>
                            <div className="pf-check-group">
                                {["child", "teen", "adult"].map((a) => (
                                    <label key={a} className="pf-check-item">
                                        <input type="checkbox" checked={ageGroup.includes(a)} onChange={(e) => { if (e.target.checked) setAgeGroup([...ageGroup, a]); else setAgeGroup(ageGroup.filter((x) => x !== a)); }} />
                                        <span className="capitalize">{a}</span>
                                    </label>
                                ))}
                            </div>
                        </div>
                        <div className="pf-field">
                            <label className="pf-label">Tags</label>
                            <input type="text" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="e.g. wedding, traditional, silk" className="pf-input" />
                            <p className="pf-hint">Separate with commas</p>
                        </div>
                    </FormSection>

                    <FormSection title="Inventory">
                        <label className="pf-check-item">
                            <input type="checkbox" checked={trackInventory} onChange={(e) => setTrackInventory(e.target.checked)} />
                            <span>Track quantity</span>
                        </label>
                        {trackInventory && (
                            <div className="pf-field mt-4">
                                <label className="pf-label">Low stock alert</label>
                                <input type="number" value={lowStockThreshold} onChange={(e) => setLowStockThreshold(e.target.value)} min="0" className="pf-input" />
                            </div>
                        )}
                    </FormSection>
                </div>
            </div>
        </div>
    );
}
