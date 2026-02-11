/**
 * Edit Product Page - shadcn-based form mirroring the Add page
 */

"use client";

import * as React from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Loader2, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  useProductsStore,
  type ProductVariant,
} from "@/stores/use-products-store";
import { useUpdateProductMutation } from "@/lib/hooks/use-products-query";
import {
  ProductImageUpload,
  VariantImageUpload,
  SizeChartBuilder,
  SizeChartUpload,
  FormSection,
  SearchableCategorySelect,
} from "@/components/products";
import type { SizeChartRow, SizeChartColumn } from "@/domain/products";
import { toast } from "@/stores/use-toast-store";
import { productKeys, useProductQuery, useCategoriesQuery } from "@/lib/hooks/use-products-query";
import { ProductsService } from "@/domain/products";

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
  const queryClient = useQueryClient();

  // Use React Query mutation for product update (handles cache invalidation)
  const updateProductMutation = useUpdateProductMutation();

  // Use React Query for product and categories (cached, instant)
  const { data: product, isLoading: productLoading, error: productError } = useProductQuery(productId);
  const { data: categoriesData } = useCategoriesQuery();
  const categories = categoriesData || [];

  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [productData, setProductData] = React.useState<{
    id: string;
    name: string;
    description?: string | null;
    short_description?: string | null;
    category_id?: string | null;
    base_price?: number;
    compare_at_price?: number | null;
    primary_image_url?: string | null;
    image_urls?: string[] | null;
    gender?: string[];
    age_group?: string[];
    tags?: string[];
    track_inventory?: boolean | null;
    low_stock_threshold?: number | null;
    is_active?: boolean | null;
    meta_title?: string | null;
    meta_description?: string | null;
    variants?: ProductVariant[];
  } | null>(null);

  // Form state
  const [name, setName] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [shortDescription, setShortDescription] = React.useState("");
  const [categoryId, setCategoryId] = React.useState("");
  const [basePrice, setBasePrice] = React.useState("");
  const [compareAtPrice, setCompareAtPrice] = React.useState("");
  const [productImages, setProductImages] = React.useState<string[]>([]);
  const [sizeChartUrl, setSizeChartUrl] = React.useState("");
  const [sizeChartColumns, setSizeChartColumns] =
    React.useState<SizeChartColumn[]>([]);
  const [sizeChartRows, setSizeChartRows] = React.useState<SizeChartRow[]>([]);
  const [sizeChartGuidelines, setSizeChartGuidelines] =
    React.useState("");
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
  const [originalVariants, setOriginalVariants] = React.useState<Map<string, ProductVariant>>(new Map());
  const [deletedVariantIds, setDeletedVariantIds] = React.useState<string[]>(
    [],
  );
  const [hasVariants, setHasVariants] = React.useState(false);
  const [variantColorsInput, setVariantColorsInput] = React.useState("");
  const [variantSizesInput, setVariantSizesInput] = React.useState("");

  // Load product data into form when React Query data is available
  React.useEffect(() => {
    if (!product) {
      if (productError) {
        toast.error("Product not found or you don't have access");
        router.push("/dashboard/products");
      }
      return;
    }

    setProductData(product as any);
        setName(product.name || "");
        setDescription(product.description || "");
        setShortDescription(product.short_description || "");
        setCategoryId(product.category_id || "");
        setBasePrice(product.base_price?.toString() || "");
        setCompareAtPrice(product.compare_at_price?.toString() || "");

        const allImages: string[] = [];
        if (product.primary_image_url) allImages.push(product.primary_image_url);
        if (product.image_urls && product.image_urls.length > 0) {
          allImages.push(...product.image_urls);
        }
        setProductImages(allImages);
        // Size chart (optional)
        setSizeChartUrl((product as any).size_chart_url || "");
        const table = ((product as any).size_chart_table as SizeChartRow[]) || [];
        const cols = ((product as any).size_chart_columns as SizeChartColumn[]) || [];
        setSizeChartRows(table);
        if (cols.length > 0) {
          setSizeChartColumns(cols);
        } else if (table.length > 0) {
          const dynamicKeys = Object.keys(table[0]).filter((k) => k !== "size");
          setSizeChartColumns(
            dynamicKeys.map((key) => ({
              key,
              label: key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
            })),
          );
        }
    setSizeChartGuidelines((product as any).size_chart_guidelines || "");

    setGender(product.gender || []);
    setAgeGroup(product.age_group || []);
    setTags((product.tags || []).join(", "));
    setTrackInventory(product.track_inventory ?? true);
    setLowStockThreshold(
      product.low_stock_threshold?.toString() || "5",
    );
    setIsActive(product.is_active ?? true);
    setMetaTitle(product.meta_title || "");
    setMetaDescription(product.meta_description || "");

    const activeVariants = (product.variants || []).filter(
      (v: ProductVariant) => !v.is_deleted,
    );
    if (activeVariants.length > 0) {
      setHasVariants(true);
      // Store original variants for comparison
      const originalMap = new Map<string, ProductVariant>();
      activeVariants.forEach((v) => {
        originalMap.set(v.id, { ...v });
      });
      setOriginalVariants(originalMap);
      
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
        })),
      );
    }
  }, [product, productError, router]);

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

      if (!v.size && !v.color && !v.material && !v.style) {
        toast.error(
          `Variant ${variantNum}: At least one of Size, Color, Material, or Style is required`,
        );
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
        toast.error(
          `Variant ${variantNum}: Selling price cannot be more than MRP price`,
        );
        return false;
      }
    }
    return true;
  };

  const handleAddVariant = () => {
    setVariants((prev) => [
      ...prev,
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
        stock_quantity: "",
        is_available: true,
        image_url: "",
      },
    ]);
  };

  const handleRemoveVariant = (id: string, isNew?: boolean) => {
    setVariants((prev) => prev.filter((v) => v.id !== id));
    if (!isNew) {
      setDeletedVariantIds((prev) => [...prev, id]);
    }
  };

  const handleVariantChange = (
    id: string,
    field: keyof VariantForm,
    value: string | boolean,
  ) => {
    setVariants((prev) =>
      prev.map((v) => (v.id === id ? { ...v, [field]: value } : v)),
    );
  };

  const generateVariantsFromMatrix = () => {
    const colors = variantColorsInput
      .split(",")
      .map((c) => c.trim())
      .filter(Boolean);
    const sizes = variantSizesInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    if (colors.length === 0 && sizes.length === 0) {
      toast.error("Add at least one color or one size to generate variants");
      return;
    }

    setHasVariants(true);

    let createdCount = 0;

    setVariants((prev) => {
      const isPlaceholder = (v: VariantForm) =>
        !v.size && !v.color && !v.material && !v.style && !v.sku && !v.image_url;

      const base = prev.filter((v) => !isPlaceholder(v));

      const existingKeys = new Set(
        base.map(
          (v) =>
            `${(v.color || "").toLowerCase()}|${(v.size || "").toLowerCase()}`,
        ),
      );

      const next = [...base];

      const colorList = colors.length > 0 ? colors : [""];
      const sizeList = sizes.length > 0 ? sizes : [""];

      for (const color of colorList) {
        for (const size of sizeList) {
          const key = `${color.toLowerCase()}|${size.toLowerCase()}`;
          if (existingKeys.has(key)) continue;

          next.push({
            id: crypto.randomUUID(),
            isNew: true,
            sku: "",
            name: "",
            size,
            color,
            style: "",
            material: "",
            price: basePrice,
            compare_at_price: compareAtPrice,
            stock_quantity: "1",
            is_available: true,
            image_url: "",
          });
        }
      }

      createdCount = next.length - base.length;
      return next;
    });

    if (createdCount === 0) {
      toast.info("All variants already exist for the selected colors/sizes");
    } else {
      toast.success("Variants generated from colors and sizes");
    }
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;
    if (!validateVariants()) return;

    setIsSubmitting(true);
    try {
      // Update product using React Query mutation (silent - we'll show our own toast)
      await updateProductMutation.mutateAsync({
        id: productId,
        updates: {
        name: name.trim(),
        description: description.trim() || null,
        short_description: shortDescription.trim() || null,
        category_id: categoryId || null,
        base_price: parseFloat(basePrice),
        compare_at_price: compareAtPrice ? parseFloat(compareAtPrice) : null,
        primary_image_url: productImages[0] || null,
        image_urls: productImages.slice(1),
        size_chart_url: sizeChartUrl || null,
        size_chart_table:
          sizeChartRows.length > 0 ? sizeChartRows : null,
        size_chart_columns:
          sizeChartColumns.length > 0 ? sizeChartColumns : null,
        size_chart_guidelines:
          sizeChartGuidelines.trim() || null,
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
        },
      });

      // Handle variants silently (no individual toasts)
      const variantPromises: Promise<unknown>[] = [];

      // Delete variants
      for (const variantId of deletedVariantIds) {
        variantPromises.push(
          ProductsService.deleteVariant(productId, variantId).catch((err) => {
            console.error("Failed to delete variant:", err);
            throw err;
          })
        );
      }

      // Add new variants
      for (const variant of variants.filter((v) => v.isNew)) {
        variantPromises.push(
          ProductsService.addVariant(productId, {
            sku: variant.sku || null,
            name: variant.name || null,
            size: variant.size || null,
            color: variant.color || null,
            style: variant.style || null,
            material: variant.material || null,
            price: parseFloat(variant.price || basePrice),
            compare_at_price: variant.compare_at_price
              ? parseFloat(variant.compare_at_price)
              : null,
            stock_quantity: parseInt(variant.stock_quantity) || 0,
            is_available: variant.is_available,
            image_url: variant.image_url || null,
          }).catch((err) => {
            console.error("Failed to add variant:", err);
            throw err;
          })
        );
      }

      // Update only changed variants
      for (const variant of variants.filter((v) => !v.isNew)) {
        const original = originalVariants.get(variant.id);
        if (!original) continue;

        // Compare current form data with original to detect changes
        const hasChanges =
          (variant.sku || "") !== (original.sku || "") ||
          (variant.name || "") !== (original.name || "") ||
          (variant.size || "") !== (original.size || "") ||
          (variant.color || "") !== (original.color || "") ||
          (variant.style || "") !== (original.style || "") ||
          (variant.material || "") !== (original.material || "") ||
          parseFloat(variant.price || basePrice) !== original.price ||
          (variant.compare_at_price ? parseFloat(variant.compare_at_price) : null) !== original.compare_at_price ||
          parseInt(variant.stock_quantity) !== original.stock_quantity ||
          variant.is_available !== original.is_available ||
          (variant.image_url || "") !== (original.image_url || "");

        if (hasChanges) {
          variantPromises.push(
            ProductsService.updateVariant(productId, variant.id, {
              sku: variant.sku || null,
              name: variant.name || null,
              size: variant.size || null,
              color: variant.color || null,
              style: variant.style || null,
              material: variant.material || null,
              price: parseFloat(variant.price || basePrice),
              compare_at_price: variant.compare_at_price
                ? parseFloat(variant.compare_at_price)
                : null,
              stock_quantity: parseInt(variant.stock_quantity) || 0,
              is_available: variant.is_available,
              image_url: variant.image_url || null,
            }).catch((err) => {
              console.error("Failed to update variant:", err);
              throw err;
            })
          );
        }
      }

      // Execute all variant operations in parallel
      if (variantPromises.length > 0) {
        await Promise.all(variantPromises);
      }

      // Invalidate caches and wait for refetch
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: productKeys.lists() }),
        queryClient.invalidateQueries({
          queryKey: productKeys.detail(productId),
        }),
      ]);

      // Show single success toast
      toast.success("Product updated successfully");

      // Small delay to ensure cache is updated before redirect
      await new Promise((resolve) => setTimeout(resolve, 100));

      router.push("/dashboard/products");
    } catch {
      // error handled upstream
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleMultiValue = (
    current: string[],
    value: string,
    checked: boolean,
  ) => {
    if (checked) {
      return current.includes(value) ? current : [...current, value];
    }
    return current.filter((x) => x !== value);
  };

  const steps = [
    { id: 0, label: "Basics" },
    { id: 1, label: "Media & size" },
    { id: 2, label: "Pricing & variants" },
    { id: 3, label: "SEO" },
  ] as const;

  const [currentStep, setCurrentStep] = React.useState(0);

  const goToStep = (index: number) => {
    setCurrentStep(Math.min(Math.max(index, 0), steps.length - 1));
  };

  if (productLoading) {
    return (
      <div className="flex min-h-[320px] items-center justify-center p-8">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!product) {
    return null; // Error handling already done in useEffect
  }

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 p-4 md:p-6">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon-sm"
            asChild
            className="rounded-full"
          >
            <Link href="/dashboard/products" aria-label="Back to products">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">
              {productData?.name || "Edit product"}
            </h1>
            <p className="text-sm text-muted-foreground">
              Update product details, variants, and inventory.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" asChild>
            <Link href="/dashboard/products">Cancel</Link>
          </Button>
          <Button type="button" onClick={handleSubmit} disabled={isSubmitting}>
            {isSubmitting && (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            )}
            Save changes
          </Button>
        </div>
      </div>

      {/* Horizontal stepper */}
      <div className="mt-2 mb-2 flex flex-col gap-2">
        <div className="rounded-xl border bg-background px-3 py-2 flex items-center justify-between gap-2">
          {steps.map((step, index) => {
            const isActive = currentStep === index;
            const isCompleted = index < currentStep;
            return (
              <button
                key={step.id}
                type="button"
                className="flex flex-1 items-center gap-2 px-2 py-1 rounded-lg text-left transition-colors"
                onClick={() => goToStep(index)}
              >
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                    isActive
                      ? "bg-[var(--admin-secondary)] text-white"
                      : isCompleted
                      ? "bg-[var(--admin-secondary)]/10 text-[var(--admin-secondary)]"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {index + 1}
                </span>
                <span
                  className={`text-xs sm:text-sm font-medium ${
                    isActive ? "text-[var(--admin-text)]" : "text-muted-foreground"
                  }`}
                >
                  {step.label}
                </span>
              </button>
            );
          })}
        </div>
        <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
          <span>
            Step {currentStep + 1} of {steps.length}
          </span>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="border-none px-3 py-1.5 text-xs font-medium text-[var(--admin-secondary)] hover:bg-[var(--admin-secondary)]/5"
              onClick={() => goToStep(currentStep - 1)}
              disabled={currentStep === 0}
            >
              Back
            </Button>
            <Button
              type="button"
              variant="default"
              size="sm"
              className="px-3 py-1.5 text-xs font-medium bg-[var(--admin-secondary)] hover:bg-[var(--admin-secondary-dark,#1d3d74)] text-white border-none shadow-sm disabled:opacity-60"
              onClick={() => goToStep(currentStep + 1)}
              disabled={currentStep === steps.length - 1}
            >
              Next
            </Button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        {/* Left column */}
        <div className="space-y-6">
          {currentStep === 1 && (
          <Card>
            <CardHeader>
              <CardTitle>Media</CardTitle>
              <CardDescription>
                First image is the main product image. Up to 8 images.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <ProductImageUpload
                  images={productImages}
                  onChange={setProductImages}
                  maxImages={8}
                />
                <SizeChartUpload
                  imageUrl={sizeChartUrl}
                  onChange={setSizeChartUrl}
                />
                <div className="pt-2 border-t" style={{ borderColor: "var(--admin-border)" }}>
                  <SizeChartBuilder
                    columns={sizeChartColumns}
                    onColumnsChange={setSizeChartColumns}
                    rows={sizeChartRows}
                    onRowsChange={setSizeChartRows}
                    guidelines={sizeChartGuidelines}
                    onGuidelinesChange={setSizeChartGuidelines}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
          )}

          {currentStep === 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Product information</CardTitle>
              <CardDescription>
                Basic details customers will see.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">
                  Product name <span className="text-destructive">*</span>
                </label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Silk Saree"
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Short description</label>
                <Input
                  value={shortDescription}
                  onChange={(e) => setShortDescription(e.target.value)}
                  placeholder="Brief product description"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Description</label>
                <Textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={5}
                  placeholder="Detailed product description"
                />
              </div>
            </CardContent>
          </Card>
          )}

          {currentStep === 2 && (
          <Card>
            <CardHeader>
              <CardTitle>Pricing</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <label className="text-sm font-medium">
                    Selling price <span className="text-destructive">*</span>
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                      Rs
                    </span>
                    <Input
                      type="number"
                      value={basePrice}
                      onChange={(e) => setBasePrice(e.target.value)}
                      required
                      min={0}
                      step="0.01"
                      placeholder="0"
                      className="pl-8"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">
                    Compare at price (MRP)
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                      Rs
                    </span>
                    <Input
                      type="number"
                      value={compareAtPrice}
                      onChange={(e) => setCompareAtPrice(e.target.value)}
                      min={0}
                      step="0.01"
                      placeholder="0"
                      className="pl-8"
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Shows customers how much they save.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          )}

          {currentStep === 2 && (
          <FormSection
            title="Variants"
            description="Add size, color, or other options. Each variant can have its own price and stock."
            headerAction={
              <label className="inline-flex items-center gap-2 text-sm">
                <Checkbox
                  checked={hasVariants}
                  onCheckedChange={(checked) => {
                    const value = checked === true;
                    setHasVariants(value);
                    if (value && variants.length === 0) handleAddVariant();
                  }}
                />
                <span>This product has variants</span>
              </label>
            }
          >
            {hasVariants ? (
              <div className="space-y-4">
                {/* Quick matrix generator */}
                <Card className="border-dashed">
                  <CardHeader>
                    <CardTitle className="text-sm font-medium">
                      Quick generate from colors & sizes
                    </CardTitle>
                    <CardDescription>
                      Enter comma separated values (e.g. Red, Blue and S, M, L) and
                      we'll create all combinations as variants.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="grid gap-3 sm:grid-cols-[2fr_2fr_auto] items-end">
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-muted-foreground">
                        Colors
                      </label>
                      <Input
                        placeholder="e.g. Red, Blue, Green"
                        value={variantColorsInput}
                        onChange={(e) => setVariantColorsInput(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-muted-foreground">
                        Sizes
                      </label>
                      <Input
                        placeholder="e.g. S, M, L"
                        value={variantSizesInput}
                        onChange={(e) => setVariantSizesInput(e.target.value)}
                      />
                    </div>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      className="mt-2 sm:mt-0"
                      onClick={generateVariantsFromMatrix}
                    >
                      Generate variants
                    </Button>
                  </CardContent>
                </Card>

                {variants.map((variant, index) => (
                  <Card key={variant.id} className="border-dashed">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0">
                      <CardTitle className="text-sm font-medium">
                        Variant {index + 1}
                        {variant.isNew && (
                          <span className="ml-1 text-xs font-normal text-muted-foreground">
                            (new)
                          </span>
                        )}
                      </CardTitle>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:bg-destructive/10"
                        onClick={() =>
                          handleRemoveVariant(variant.id, variant.isNew)
                        }
                      >
                        Remove
                      </Button>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-4">
                        <Input
                          placeholder="Size"
                          value={variant.size}
                          onChange={(e) =>
                            handleVariantChange(
                              variant.id,
                              "size",
                              e.target.value,
                            )
                          }
                        />
                        <Input
                          placeholder="Color"
                          value={variant.color}
                          onChange={(e) =>
                            handleVariantChange(
                              variant.id,
                              "color",
                              e.target.value,
                            )
                          }
                        />
                        <Input
                          type="number"
                          min={0}
                          step="0.01"
                          placeholder="Price"
                          value={variant.price}
                          onChange={(e) =>
                            handleVariantChange(
                              variant.id,
                              "price",
                              e.target.value,
                            )
                          }
                        />
                        <Input
                          type="number"
                          min={0}
                          step="0.01"
                          placeholder="MRP"
                          value={variant.compare_at_price}
                          onChange={(e) =>
                            handleVariantChange(
                              variant.id,
                              "compare_at_price",
                              e.target.value,
                            )
                          }
                        />
                        <Input
                          type="number"
                          min={0}
                          placeholder="Stock"
                          value={variant.stock_quantity}
                          onChange={(e) =>
                            handleVariantChange(
                              variant.id,
                              "stock_quantity",
                              e.target.value,
                            )
                          }
                        />
                        <Input
                          placeholder="SKU"
                          value={variant.sku}
                          onChange={(e) =>
                            handleVariantChange(
                              variant.id,
                              "sku",
                              e.target.value,
                            )
                          }
                        />
                        <Input
                          placeholder="Material"
                          value={variant.material}
                          onChange={(e) =>
                            handleVariantChange(
                              variant.id,
                              "material",
                              e.target.value,
                            )
                          }
                        />
                        <Input
                          placeholder="Style"
                          value={variant.style}
                          onChange={(e) =>
                            handleVariantChange(
                              variant.id,
                              "style",
                              e.target.value,
                            )
                          }
                        />
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <label className="inline-flex items-center gap-2 text-sm">
                          <Checkbox
                            checked={variant.is_available}
                            onCheckedChange={(checked) =>
                              handleVariantChange(
                                variant.id,
                                "is_available",
                                checked === true,
                              )
                            }
                          />
                          <span>Available for purchase</span>
                        </label>
                        <VariantImageUpload
                          imageUrl={variant.image_url}
                          onChange={(url) =>
                            handleVariantChange(
                              variant.id,
                              "image_url",
                              url,
                            )
                          }
                        />
                      </div>
                    </CardContent>
                  </Card>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleAddVariant}
                  className="mt-1"
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Add variant
                </Button>
              </div>
            ) : (
              <div className="py-8 text-center text-sm text-muted-foreground">
                Enable variants to add size, color, and other options.
              </div>
            )}
          </FormSection>
          )}

          {currentStep === 3 && (
          <Card>
            <CardHeader>
              <CardTitle>Search engine listing</CardTitle>
              <CardDescription>
                Optional. Improves how your product appears in search.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Page title</label>
                <Input
                  value={metaTitle}
                  onChange={(e) => setMetaTitle(e.target.value)}
                  placeholder="Defaults to product name"
                />
                <p className="text-xs text-muted-foreground">
                  {metaTitle.length}/60 characters
                </p>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Meta description</label>
                <Textarea
                  value={metaDescription}
                  onChange={(e) => setMetaDescription(e.target.value)}
                  rows={3}
                  placeholder="Brief description for search"
                />
                <p className="text-xs text-muted-foreground">
                  {metaDescription.length}/160 characters
                </p>
              </div>
            </CardContent>
          </Card>
          )}
        </div>

        {/* Right column */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Status</CardTitle>
            </CardHeader>
            <CardContent>
              <Select
                value={isActive ? "active" : "draft"}
                onValueChange={(value) => setIsActive(value === "active")}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Organization</CardTitle>
              <CardDescription>
                Category and filters for your product.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">
                  Category <span className="text-destructive">*</span>
                </label>
                <SearchableCategorySelect
                  categories={categories}
                  value={categoryId}
                  onChange={setCategoryId}
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Gender</label>
                <div className="flex flex-wrap gap-3">
                  {["male", "female", "unisex"].map((g) => (
                    <label
                      key={g}
                      className="inline-flex items-center gap-2 text-sm capitalize"
                    >
                      <Checkbox
                        checked={gender.includes(g)}
                        onCheckedChange={(checked) =>
                          setGender(
                            toggleMultiValue(
                              gender,
                              g,
                              checked === true,
                            ),
                          )
                        }
                      />
                      <span>{g}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Age group</label>
                <div className="flex flex-wrap gap-3">
                  {["child", "teen", "adult"].map((a) => (
                    <label
                      key={a}
                      className="inline-flex items-center gap-2 text-sm capitalize"
                    >
                      <Checkbox
                        checked={ageGroup.includes(a)}
                        onCheckedChange={(checked) =>
                          setAgeGroup(
                            toggleMultiValue(
                              ageGroup,
                              a,
                              checked === true,
                            ),
                          )
                        }
                      />
                      <span>{a}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Tags</label>
                <Input
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  placeholder="e.g. wedding, traditional, silk"
                />
                <p className="text-xs text-muted-foreground">
                  Separate with commas
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Inventory</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <label className="inline-flex items-center gap-2 text-sm">
                <Checkbox
                  checked={trackInventory}
                  onCheckedChange={(checked) =>
                    setTrackInventory(checked === true)
                  }
                />
                <span>Track quantity</span>
              </label>
              {trackInventory && (
                <div className="space-y-2">
                  <label className="text-sm font-medium">
                    Low stock alert threshold
                  </label>
                  <Input
                    type="number"
                    min={0}
                    value={lowStockThreshold}
                    onChange={(e) => setLowStockThreshold(e.target.value)}
                  />
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

