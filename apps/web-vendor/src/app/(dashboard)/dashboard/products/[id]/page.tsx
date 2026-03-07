/**
 * Edit Product Page - shadcn-based form mirroring the Add page
 */

"use client";

import * as React from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Loader2, Plus, Info } from "lucide-react";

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
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  type ProductVariant,
} from "@/stores/use-products-store";
import { useUpdateProductMutation } from "@/lib/hooks/use-products-query";
import { useVendorIdStore } from "@/stores/use-vendor-id-store";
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
}

const toggleMultiValue = (current: string[], value: string, add: boolean): string[] => {
  if (add) {
    return [...current, value];
  }
  return current.filter((v) => v !== value);
};

const steps = [
  { id: "basics", label: "Basics" },
  { id: "media", label: "Media & size" },
  { id: "variants", label: "Pricing & variants" },
  { id: "seo", label: "SEO" },
];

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
  // Refs for scrolling
  const colorsEndRef = React.useRef<HTMLDivElement>(null);
  const variantsEndRef = React.useRef<HTMLDivElement>(null);

  const scrollToBottom = (ref: React.RefObject<HTMLDivElement | null>) => {
    setTimeout(() => {
      ref.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 100);
  };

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
  const [hsnCode, setHsnCode] = React.useState("");
  const [metaTitle, setMetaTitle] = React.useState("");
  const [metaDescription, setMetaDescription] = React.useState("");
  const [listingMode, setListingMode] = React.useState<"single" | "split_by_color">("single");
  const [material, setMaterial] = React.useState("");
  const [style, setStyle] = React.useState("");
  const [colors, setColors] = React.useState<{ name: string; images: string[] }[]>([]);
  const [definedSizes, setDefinedSizes] = React.useState<string[]>([]);
  const [currentStep, setCurrentStep] = React.useState(0);

  const goToStep = (stepIndex: number) => {
    if (stepIndex < 0 || stepIndex >= steps.length) return;
    setCurrentStep(stepIndex);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Variants
  const [variants, setVariants] = React.useState<VariantForm[]>([]);
  const [hasVariants, setHasVariants] = React.useState(false);
  const [variantColorsInput, setVariantColorsInput] = React.useState("");
  const [variantSizesInput, setVariantSizesInput] = React.useState("");
  const [baseStock, setBaseStock] = React.useState("0");
  const dataLoadedRef = React.useRef(false);
  const fetchVendorId = useVendorIdStore((state) => state.fetchVendorId);
  const vendorId = useVendorIdStore((state) => state.vendorId);
  const vendorLoading = useVendorIdStore((state) => state.loading);

  // Initialize Vendor ID on mount (fixes data loss on refresh)
  React.useEffect(() => {
    fetchVendorId();
  }, [fetchVendorId]);

  // Load product data into form when React Query data is available
  React.useEffect(() => {
    if (!product || dataLoadedRef.current) {
      if (productError) {
        toast.error("Product not found or you don't have access");
        router.push("/dashboard/products");
      }
      return;
    }

    setName(product.name || "");
    setDescription(product.description || "");
    setShortDescription(product.short_description || "");
    setCategoryId(product.category_id || "");
    setBasePrice(product.base_price?.toString() || "");
    setCompareAtPrice(product.compare_at_price?.toString() || "");
    setListingMode((product as any).listing_mode || "single");
    setMaterial((product as any).material || "");
    setStyle((product as any).style || "");

    const allImages: string[] = [];
    if (product.primary_image_url) allImages.push(product.primary_image_url);
    if (product.image_urls && product.image_urls.length > 0) {
      allImages.push(...product.image_urls);
    }
    setProductImages(allImages);

    // Color galleries
    if ((product as any).colors && Array.isArray((product as any).colors)) {
      setColors((product as any).colors.map((c: any) => ({
        name: c.color_name,
        // Handle both aliased and non-aliased image property names
        images: (c.images || c.product_color_images)?.map((img: any) => img.image_url) || []
      })));
    }

    // Sizes
    if ((product as any).sizes && Array.isArray((product as any).sizes)) {
      setDefinedSizes((product as any).sizes.map((s: any) => s.size_name));
    }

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
    setBaseStock((product.total_stock ?? 0).toString());
    setHsnCode(product.hsn_code || "");
    setLowStockThreshold(product.low_stock_threshold?.toString() || "5");
    setIsActive(product.is_active ?? true);
    setMetaTitle(product.meta_title || "");
    setMetaDescription(product.meta_description || "");

    const activeVariants = (product.variants || []).filter((v: any) => !v.is_deleted);
    if (activeVariants.length > 0) {
      setHasVariants(true);
      setVariants(
        activeVariants.map((v: any) => ({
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
          isNew: false,
        })),
      );
    }
    
    dataLoadedRef.current = true;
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
    const hasColorImages = colors.some(c => c.images.length > 0);
    if (productImages.length === 0 && !hasColorImages) {
      toast.error("At least 1 product image is required (General or Color-specific)");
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
        stock_quantity: baseStock || "0",
        is_available: true,
        image_url: "",
      },
    ]);
    scrollToBottom(variantsEndRef);
  };

  const handleRemoveVariant = (id: string) => {
    setVariants((prev) => prev.filter((v) => v.id !== id));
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
    const colorList = colors.map(c => c.name).filter(Boolean);
    const sizeList = definedSizes.filter(Boolean);

    if (colorList.length === 0 && sizeList.length === 0) {
      toast.error("Add at least one color or one size to generate variants");
      return;
    }

    setHasVariants(true);

    let createdCount = 0;

    setVariants((prev) => {
      const isPlaceholder = (v: VariantForm) =>
        !v.size && !v.color && !v.material && !v.style && !v.sku;

      const base = prev.filter((v) => !isPlaceholder(v));

      const existingKeys = new Set(
        base.map(
          (v) =>
            `${(v.color || "").toLowerCase()}|${(v.size || "").toLowerCase()}`,
        ),
      );

      const next = [...base];

      const colorNames = colorList.length > 0 ? colorList : [""];
      const sizeNames = sizeList.length > 0 ? sizeList : [""];

      for (const color of colorNames) {
        for (const size of sizeNames) {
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
            stock_quantity: baseStock || "0",
            is_available: true,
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
      scrollToBottom(variantsEndRef);
    }
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;
    if (!validateVariants()) return;

    setIsSubmitting(true);
    try {
      await updateProductMutation.mutateAsync({
        id: productId,
        updates: {
          name: name.trim(),
          description: description.trim() || null,
          short_description: shortDescription.trim() || null,
          category_id: categoryId || null,
          base_price: parseFloat(basePrice),
          compare_at_price: compareAtPrice ? parseFloat(compareAtPrice) : null,
          hsn_code: hsnCode.trim() || null,
          primary_image_url: productImages[0] || null,
          image_urls: productImages.slice(1),
          size_chart_url: sizeChartUrl || null,
          size_chart_table: sizeChartRows.length > 0 ? sizeChartRows : null,
          size_chart_columns: sizeChartColumns.length > 0 ? sizeChartColumns : null,
          size_chart_guidelines: sizeChartGuidelines.trim() || null,
          gender,
          age_group: ageGroup,
          tags: tags
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean),
          track_inventory: trackInventory,
          total_stock: hasVariants && variants.length > 0
            ? variants.reduce((sum, v) => sum + (parseInt(v.stock_quantity) || 0), 0)
            : parseInt(baseStock) || 0,
          low_stock_threshold: parseInt(lowStockThreshold) || 5,
          is_active: isActive,
          listing_mode: listingMode,
          material: material.trim() || null,
          style: style.trim() || null,
          meta_title: metaTitle.trim() || null,
          meta_description: metaDescription.trim() || null,
          colors: colors
            .filter((c) => c.name.trim() !== "")
            .map((c) => ({
              name: c.name.trim(),
              images: c.images,
            })),
          sizes: definedSizes
            .filter((s) => s.trim() !== "")
            .map((s) => ({
              name: s.trim(),
            })),
          variants: hasVariants
            ? variants.map((v) => ({
                id: v.isNew ? undefined : v.id,
                isNew: v.isNew,
                sku: v.sku || null,
                name: v.name || null,
                size: v.size || null,
                color: v.color || null,
                style: v.style || null,
                material: v.material || null,
                price: parseFloat(v.price || basePrice),
                compare_at_price: v.compare_at_price
                  ? parseFloat(v.compare_at_price)
                  : null,
                stock_quantity: parseInt(v.stock_quantity) || 0,
                is_available: v.is_available,
              }))
            : [],
        } as any,
      });

      toast.success("Product updated successfully");
      router.push("/dashboard/products");
    } catch (err) {
      console.error("Update failed:", err);
      // Toast handles error automatically
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = async () => {
    router.push("/dashboard/products");
  };

  React.useEffect(() => {
    if (currentStep === 2 && (colors.length > 0 || definedSizes.length > 0)) {
       if (!hasVariants) {
         setHasVariants(true);
       }
    }
  }, [currentStep, colors.length, definedSizes.length, hasVariants]);

  const isInitialLoading = (vendorLoading || !vendorId || productLoading) && !product && !productError;

  if (isInitialLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center p-8">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-10 w-10 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground animate-pulse">Loading product details...</p>
        </div>
      </div>
    );
  }

  return (
    <TooltipProvider>
      <div className="mx-auto flex max-w-6xl flex-col gap-6 p-4 md:p-6">
      <div className="rounded-xl border bg-[var(--admin-bg-card)] border-[var(--admin-border)] p-4 md:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon-sm"
              className="rounded-full"
              onClick={handleCancel}
              disabled={isSubmitting}
              aria-label="Back to products"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div>
              <h1 className="text-xl font-semibold tracking-tight">
                Edit product: {product?.name}
              </h1>
              <p className="text-sm text-muted-foreground">
                Update product details, manage variants and color galleries.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium bg-[var(--admin-secondary-light)] text-[var(--admin-secondary)]">
              Step {currentStep + 1} of {steps.length}
            </span>
            <Button variant="outline" onClick={handleCancel} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="button" onClick={handleSubmit} disabled={isSubmitting}>
              {isSubmitting && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Save changes
            </Button>
          </div>
        </div>
      </div>

      {/* Horizontal stepper */}
      <div className="mt-2 mb-2 flex flex-col gap-2 sticky top-0 z-10">
        <div className="rounded-xl border bg-background/95 backdrop-blur px-3 py-2 flex items-center justify-between gap-2 shadow-sm" style={{ borderColor: "var(--admin-border)" }}>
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
              <CardTitle>Color-specific Gallery</CardTitle>
              <CardDescription>
                Add colors and upload up to 5 images for each. These images will swap automatically when a customer picks a color.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-medium">Product Colors</h3>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setColors([...colors, { name: "", images: [] }]);
                      scrollToBottom(colorsEndRef);
                    }}
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    Add Color
                  </Button>
                </div>
  
                 {colors.length === 0 && (
                   <div className="py-8 text-center border-2 border-dashed rounded-lg text-sm text-muted-foreground" style={{ borderColor: "var(--admin-border)" }}>
                     Add at least one color to upload specific images.
                   </div>
                 )}

                {colors.map((color, index) => (
                  <Card key={index} className="border-muted overflow-hidden">
                    <CardHeader className="py-3 bg-muted/30 flex flex-row items-center justify-between space-y-0">
                      <div className="flex-1 max-w-[200px]">
                        <Input
                          placeholder="e.g. Royal Blue"
                          value={color.name}
                          onChange={(e) => {
                            const newColors = [...colors];
                            newColors[index].name = e.target.value;
                            setColors(newColors);
                          }}
                          className="h-8 text-sm"
                        />
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => setColors(colors.filter((_, i) => i !== index))}
                        className="text-muted-foreground hover:text-destructive h-8 w-8 rounded-full transition-colors"
                        title="Remove color section"
                      >
                        <Plus className="h-4 w-4 rotate-45" />
                      </Button>
                    </CardHeader>
                    <CardContent className="py-4">
                      <div className="space-y-2">
                        <label className="text-xs font-medium text-muted-foreground">Gallery (Max 5 images)</label>
                        <ProductImageUpload
                          images={color.images}
                          onChange={(imgs) => {
                            const newColors = [...colors];
                            newColors[index].images = imgs;
                            setColors(newColors);
                          }}
                          maxImages={5}
                        />
                      </div>
                    </CardContent>
                  </Card>
                ))}
                <div ref={colorsEndRef} />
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
              <div className="space-y-4 pt-4 border-t" style={{ borderColor: "var(--admin-border)" }}>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Material</label>
                    <Input
                      value={material}
                      onChange={(e) => setMaterial(e.target.value)}
                      placeholder="e.g. Silk, Cotton"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Style</label>
                    <Input
                      value={style}
                      onChange={(e) => setStyle(e.target.value)}
                      placeholder="e.g. Traditional, Slim Fit"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Listing Mode</label>
                  <div className="flex items-center gap-2">
                    <Select
                      value={listingMode}
                      onValueChange={(value: "single" | "split_by_color") => setListingMode(value)}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select listing mode" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="single">Single Listing (Standard)</SelectItem>
                        <SelectItem value="split_by_color">Split by Color</SelectItem>
                      </SelectContent>
                    </Select>
                    
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button variant="ghost" size="icon-sm" className="rounded-full h-8 w-8 text-muted-foreground">
                            <Info className="h-4 w-4" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent className="max-w-[250px] p-3 text-xs">
                          <p className="font-semibold mb-1">Split by Color</p>
                          <p>Every color variant will appear as a unique item in your collection shop. Ideal for showing diverse options directly on the listing page.</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    "Split by Color" shows each color variant as a separate item in the store catalog.
                  </p>
                </div>
              </div>

              {/* Size Chart moved to Basics step per redesign */}
              <div className="space-y-6 pt-6 border-t" style={{ borderColor: "var(--admin-border)" }}>
                <h3 className="text-sm font-medium">Size Chart</h3>
                <SizeChartUpload
                    imageUrl={sizeChartUrl}
                    onChange={setSizeChartUrl}
                />
                <SizeChartBuilder
                    columns={sizeChartColumns}
                    onColumnsChange={setSizeChartColumns}
                    rows={sizeChartRows}
                    onRowsChange={setSizeChartRows}
                    guidelines={sizeChartGuidelines}
                    onGuidelinesChange={setSizeChartGuidelines}
                />
              </div>
            </CardContent>
          </Card>
          )}

          {currentStep === 1 && (
            <Card className="mt-6">
              <CardHeader>
                <CardTitle>Defined Sizes</CardTitle>
                <CardDescription>Enter the available sizes for this product (e.g. S, M, L, XL).</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex gap-2">
                  <Input 
                    placeholder="Enter sizes (e.g. S, M, L)" 
                    value={variantSizesInput} 
                    onChange={(e) => setVariantSizesInput(e.target.value)}
                  />
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => {
                      const newSizes = variantSizesInput.split(',').map(s => s.trim()).filter(Boolean);
                      setDefinedSizes([...new Set([...definedSizes, ...newSizes])]);
                      setVariantSizesInput("");
                    }}
                  >
                    Add
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {definedSizes.map(size => (
                    <span key={size} className="inline-flex items-center gap-1.5 px-3 py-1 bg-secondary text-secondary-foreground rounded-full text-sm">
                      {size}
                      <button type="button" onClick={() => setDefinedSizes(definedSizes.filter(s => s !== size))} className="hover:text-destructive">
                        <Plus className="h-3 w-3 rotate-45" />
                      </button>
                    </span>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {currentStep === 2 && (
            <div className="space-y-6">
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
                          onChange={(e) => {
                            const newPrice = e.target.value;
                            setBasePrice(newPrice);
                            // Automatically sync with variants
                            setVariants((prev) => 
                              prev.map((v) => ({ ...v, price: newPrice }))
                            );
                          }}
                          required
                          min={0}
                          step="0.01"
                          placeholder="0"
                          className="pl-8"
                        />
                      </div>
                      <p className="text-[10px] text-muted-foreground flex items-center gap-1">
                        <Info className="w-3 h-3" />
                        Changing this will automatically update all variant prices below.
                      </p>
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
                          onChange={(e) => {
                            const newMRP = e.target.value;
                            setCompareAtPrice(newMRP);
                            // Automatically sync with variants
                            setVariants((prev) => 
                              prev.map((v) => ({ ...v, compare_at_price: newMRP }))
                            );
                          }}
                          min={0}
                          step="0.01"
                          placeholder="0"
                          className="pl-8"
                        />
                      </div>
                      <p className="text-[10px] text-muted-foreground">
                        Optional: Set the original price to show a discount.
                      </p>
                    </div>
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">
                    Customers will see a {compareAtPrice && basePrice ? Math.round((1 - parseFloat(basePrice)/parseFloat(compareAtPrice)) * 100) : 0}% discount.
                  </p>
                </CardContent>
              </Card>

              <FormSection
                title="Variants"
                description="Manage size, color, and stock for each combination."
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
                    <Card className="border-dashed">
                      <CardContent className="space-y-4 pt-6">
                        <div className="grid gap-4 sm:grid-cols-2">
                          <div className="space-y-2">
                            <label className="text-xs font-medium text-muted-foreground">Colors to combine</label>
                            <div className="flex flex-wrap gap-1.5 p-2 bg-muted/30 rounded-md min-h-[40px] items-center">
                              {colors.length > 0 ? (
                                colors.map(c => <span key={c.name} className="px-2 py-0.5 bg-background border rounded text-xs">{c.name}</span>)
                              ) : (
                                <span className="text-xs text-muted-foreground italic">No colors defined in Step 2</span>
                              )}
                            </div>
                          </div>
                          <div className="space-y-2">
                            <label className="text-xs font-medium text-muted-foreground">Sizes to combine</label>
                            <div className="flex flex-wrap gap-1.5 p-2 bg-muted/30 rounded-md min-h-[40px] items-center">
                              {definedSizes.length > 0 ? (
                                definedSizes.map(s => <span key={s} className="px-2 py-0.5 bg-background border rounded text-xs">{s}</span>)
                              ) : (
                                <span className="text-xs text-muted-foreground italic">No sizes defined in Step 1</span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="grid gap-3 sm:grid-cols-[1fr_auto] items-end pt-2">
                          <div className="space-y-2">
                            <label className="text-xs font-medium">Base stock for all new variants</label>
                            <Input 
                              type="number" 
                              placeholder="Stock (e.g. 2)" 
                              value={baseStock} 
                              onChange={(e) => setBaseStock(e.target.value)} 
                            />
                          </div>
                          <Button 
                            type="button" 
                            variant="secondary" 
                            className="bg-[var(--admin-secondary)] text-white hover:bg-[var(--admin-secondary)]/90 h-10 px-6"
                            onClick={generateVariantsFromMatrix}
                          >
                            Generate Matrix
                          </Button>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Stock Summary Table */}
                    {variants.length > 0 && (
                      <Card className="bg-muted/30 border-dashed">
                        <CardHeader className="py-3 px-4 flex flex-row items-center justify-between border-b bg-muted/20">
                          <div className="space-y-0.5">
                            <CardTitle className="text-sm font-semibold">Inventory Breakdown</CardTitle>
                            <CardDescription className="text-[10px]">Verify your stock distribution across variants</CardDescription>
                          </div>
                          <div className="text-right">
                            <div className="text-xs font-bold text-[var(--admin-secondary)]">Total Stock</div>
                            <div className="text-lg font-black leading-none">
                              {variants.reduce((sum, v) => sum + (parseInt(v.stock_quantity) || 0), 0)}
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent className="p-0">
                          <div className="overflow-x-auto">
                            <table className="w-full text-xs">
                              <thead>
                                <tr className="border-b bg-muted/10">
                                  <th className="text-left py-2 px-4 font-medium text-muted-foreground w-1/2">Variant (Color - Size)</th>
                                  <th className="text-right py-2 px-4 font-medium text-muted-foreground">Price</th>
                                  <th className="text-right py-2 px-4 font-medium text-muted-foreground">Quantity</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-muted/20">
                                {variants.map((variant) => (
                                  <tr key={variant.id} className="hover:bg-muted/10 transition-colors">
                                    <td className="py-2.5 px-4 font-medium">
                                      {variant.color || "No Color"} - {variant.size || "No Size"}
                                    </td>
                                    <td className="py-2.5 px-4 text-right text-muted-foreground">
                                      {variant.price ? `₹${variant.price}` : "--"}
                                    </td>
                                    <td className="py-2.5 px-4 text-right">
                                      <span className={`inline-flex items-center justify-center min-w-[32px] px-1.5 py-0.5 rounded text-[11px] font-bold ${
                                        (parseInt(variant.stock_quantity) || 0) <= parseInt(lowStockThreshold)
                                          ? "bg-destructive/10 text-destructive"
                                          : "bg-emerald-50 text-emerald-700"
                                      }`}>
                                        {variant.stock_quantity || 0}
                                      </span>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </CardContent>
                      </Card>
                    )}

                    {variants.map((variant, index) => (
                      <Card key={variant.id} className="border-dashed overflow-hidden">
                        <CardContent className="pt-6 space-y-4">
                          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            <div className="space-y-1.5">
                              <label className="text-xs font-medium text-muted-foreground">Color</label>
                              <Select
                                value={variant.color || ""}
                                onValueChange={(val) => handleVariantChange(variant.id, "color", val)}
                              >
                                <SelectTrigger className="h-8 text-sm">
                                  <SelectValue placeholder="Select color" />
                                </SelectTrigger>
                                <SelectContent>
                                  {colors.filter(c => c.name.trim() !== "").map((c) => (
                                    <SelectItem key={c.name} value={c.name}>{c.name}</SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="space-y-1.5">
                              <label className="text-xs font-medium text-muted-foreground">Size</label>
                              <Select
                                value={variant.size || ""}
                                onValueChange={(val) => handleVariantChange(variant.id, "size", val)}
                              >
                                <SelectTrigger className="h-8 text-sm">
                                  <SelectValue placeholder="Select size" />
                                </SelectTrigger>
                                <SelectContent>
                                  {definedSizes.filter(s => s.trim() !== "").map((s) => (
                                    <SelectItem key={s} value={s}>{s}</SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="space-y-1.5">
                              <label className="text-xs font-medium text-muted-foreground">Price</label>
                              <Input
                                type="number"
                                min={0}
                                step="0.01"
                                placeholder="Price"
                                value={variant.price}
                                onChange={(e) => handleVariantChange(variant.id, "price", e.target.value)}
                                className="h-8 text-sm"
                              />
                            </div>
                            <div className="space-y-1.5">
                              <label className="text-xs font-medium text-muted-foreground">Stock</label>
                              <Input
                                type="number"
                                min={0}
                                placeholder="Stock"
                                value={variant.stock_quantity}
                                onChange={(e) => handleVariantChange(variant.id, "stock_quantity", e.target.value)}
                                className="h-8 text-sm"
                              />
                            </div>
                            <div className="space-y-1.5">
                              <label className="text-xs font-medium text-muted-foreground">SKU</label>
                              <Input
                                placeholder="SKU"
                                value={variant.sku}
                                onChange={(e) => handleVariantChange(variant.id, "sku", e.target.value)}
                                className="h-8 text-sm"
                              />
                            </div>
                          </div>
                          <div className="flex justify-end pt-2 border-t border-dashed">
                             <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="text-destructive hover:bg-destructive/10 h-7 px-2"
                              onClick={() => handleRemoveVariant(variant.id)}
                            >
                              Remove Variant
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleAddVariant}
                      className="w-full border-dashed h-10"
                    >
                      <Plus className="mr-2 h-4 w-4" />
                      Add custom variant
                    </Button>
                  </div>
                ) : (
                  <div className="py-8 text-center text-sm text-muted-foreground border-2 border-dashed rounded-lg" style={{ borderColor: "var(--admin-border)" }}>
                    Enable variants to manage size and color Specific stock.
                  </div>
                )}
              </FormSection>
              <div ref={variantsEndRef} />
            </div>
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
          <Card className="shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Status</CardTitle>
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

          <Card className="shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Organization</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground">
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
                <label className="text-sm font-medium">
                  HSN Code
                </label>
                <Input
                  value={hsnCode}
                  onChange={(e) => setHsnCode(e.target.value)}
                  placeholder="e.g. 5007"
                />
                <p className="text-[10px] text-muted-foreground">
                  Harmonized System of Nomenclature for tax invoices.
                </p>
              </div>
              <div className="space-y-3 pt-2">
                <label className="text-xs font-medium text-muted-foreground">Gender</label>
                <div className="flex flex-wrap gap-3">
                  {["male", "female", "unisex"].map((g) => (
                    <label
                      key={g}
                      className="inline-flex items-center gap-2 text-sm capitalize"
                    >
                      <Checkbox
                        checked={gender.includes(g)}
                        onCheckedChange={(checked) =>
                          setGender(toggleMultiValue(gender, g, checked === true))
                        }
                      />
                      <span>{g}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <label className="text-xs font-medium text-muted-foreground">Age group</label>
                <div className="flex flex-wrap gap-3">
                  {["child", "teen", "adult"].map((a) => (
                    <label
                      key={a}
                      className="inline-flex items-center gap-2 text-sm capitalize"
                    >
                      <Checkbox
                        checked={ageGroup.includes(a)}
                        onCheckedChange={(checked) =>
                          setAgeGroup(toggleMultiValue(ageGroup, a, checked === true))
                        }
                      />
                      <span>{a}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="space-y-2 pt-2">
                <label className="text-xs font-medium text-muted-foreground">Tags</label>
                <Input
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  placeholder="e.g. traditional, casual"
                  className="text-sm h-9"
                />
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Inventory</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <label className="inline-flex items-center gap-2 text-sm pt-1">
                <Checkbox
                  checked={trackInventory}
                  onCheckedChange={(checked) =>
                    setTrackInventory(checked === true)
                  }
                />
                <span>Track quantity</span>
              </label>
              
              {trackInventory && (
                <div className="space-y-2 pt-1 animate-in fade-in slide-in-from-top-1 duration-200">
                  <label className="text-xs font-medium text-muted-foreground">
                    Low stock threshold
                  </label>
                  <Input
                    type="number"
                    min={0}
                    value={lowStockThreshold}
                    onChange={(e) => setLowStockThreshold(e.target.value)}
                    className="h-9"
                  />
                  <p className="text-[10px] text-muted-foreground">
                    You'll be notified when stock reaches this level.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
    </TooltipProvider>
  );
}
