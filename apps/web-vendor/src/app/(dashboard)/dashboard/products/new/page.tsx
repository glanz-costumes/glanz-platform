/**
 * Add New Product Page - modern shadcn-based form
 */

"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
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
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { createBrowserClient, deleteFilesFromUrls } from "@glanz/supabase-client";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useProductsStore } from "@/stores/use-products-store";
import {
  ProductImageUpload,
  VariantImageUpload,
  SizeChartUpload,
  SizeChartBuilder,
  FormSection,
  SearchableCategorySelect,
} from "@/components/products";
import { toast } from "@/stores/use-toast-store";
import { productKeys, useCreateProductMutation } from "@/lib/hooks/use-products-query";
import type { SizeChartRow, SizeChartColumn } from "@/domain/products";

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
}

export default function NewProductPage() {
  const router = useRouter();
  const { categories, fetchCategories } = useProductsStore();
  const queryClient = useQueryClient();
  const createProductMutation = useCreateProductMutation();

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
  const [trackInventory, setTrackInventory] = React.useState(false);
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

  // Variants
  const [variants, setVariants] = React.useState<VariantForm[]>([]);
  const [hasVariants, setHasVariants] = React.useState(true);
  const [variantColorsInput, setVariantColorsInput] = React.useState("");
  const [variantSizesInput, setVariantSizesInput] = React.useState("");
  const [baseStock, setBaseStock] = React.useState("0");

  React.useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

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

    const validColors = colors
      .map((c) => c.name.trim())
      .filter(Boolean);
    const validSizes = definedSizes
      .map((s) => s.trim())
      .filter(Boolean);

    if (validColors.length === 0 && validSizes.length === 0) {
      toast.error("Please define at least one product color or one product size");
      return false;
    }

    if (!hasVariants || variants.length === 0) {
      toast.error("At least one product variant is mandatory");
      return false;
    }

    const normalizedVariants = variants.filter(
      (v) =>
        (v.color || "").trim() !== "" ||
        (v.size || "").trim() !== "" ||
        (v.material || "").trim() !== "" ||
        (v.style || "").trim() !== "",
    );

    if (normalizedVariants.length === 0) {
      toast.error("At least one non-empty variant is required");
      return false;
    }

    const matrixColors = validColors.length > 0 ? validColors : [""];
    const matrixSizes = validSizes.length > 0 ? validSizes : [""];
    const requiredMatrixCount = matrixColors.length * matrixSizes.length;

    if (requiredMatrixCount >= 2) {
      const variantKeys = new Set(
        normalizedVariants.map(
          (v) =>
            `${(v.color || "").trim().toLowerCase()}|${(v.size || "")
              .trim()
              .toLowerCase()}`,
        ),
      );

      for (const color of matrixColors) {
        for (const size of matrixSizes) {
          const key = `${color.trim().toLowerCase()}|${size.trim().toLowerCase()}`;
          if (!variantKeys.has(key)) {
            toast.error(
              "Variant matrix is required for multiple combinations. Please use Generate Matrix.",
            );
            return false;
          }
        }
      }
    }

    return true;
  };

  const validateVariants = (): boolean => {
    if (!hasVariants || variants.length === 0) {
      toast.error("At least one product variant is mandatory");
      return false;
    }

    for (let i = 0; i < variants.length; i++) {
      const v = variants[i];
      const variantNum = i + 1;

      if (!v.size && !v.color) {
        toast.error(
          `Variant ${variantNum}: At least one of Size or Color is required`,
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

  const addVariant = () => {
    setVariants((prev) => [
      ...prev,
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
        stock_quantity: baseStock || "0",
        is_available: true,
        image_url: "",
      },
    ]);
    scrollToBottom(variantsEndRef);
  };

  const removeVariant = (id: string) => {
    setVariants((prev) => prev.filter((v) => v.id !== id));
  };

  const updateVariant = (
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
      const productData = {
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
        size_chart_table:
          sizeChartRows.length > 0 ? sizeChartRows : null,
        size_chart_columns:
          sizeChartColumns.length > 0 ? sizeChartColumns : null,
        size_chart_guidelines:
          sizeChartGuidelines.trim() || null,
        gender,
        age_group: ageGroup,
        theme: [] as string[],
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
      };

      await createProductMutation.mutateAsync(productData);
      router.refresh();
      router.push("/dashboard/products");
      toast.success("Product created successfully");
    } catch {
      // error handled in store / toast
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

  const validColorNames = React.useMemo(
    () => colors.map((c) => c.name.trim()).filter(Boolean),
    [colors],
  );

  const validDefinedSizes = React.useMemo(
    () => definedSizes.map((s) => s.trim()).filter(Boolean),
    [definedSizes],
  );

  const hasColorOrSizeDefinition =
    validColorNames.length > 0 || validDefinedSizes.length > 0;

  const hasRequiredBasicsForNext = React.useMemo(() => {
    return (
      name.trim().length > 0 &&
      shortDescription.trim().length > 0 &&
      categoryId.trim().length > 0 &&
      gender.length > 0 &&
      ageGroup.length > 0
    );
  }, [name, shortDescription, categoryId, gender, ageGroup]);

  const requiresMatrixForSeo =
    validColorNames.length > 1 || validDefinedSizes.length > 1;

  const hasCompleteMatrix = React.useMemo(() => {
    const normalizedVariants = variants.filter(
      (v) =>
        (v.color || "").trim() !== "" ||
        (v.size || "").trim() !== "" ||
        (v.material || "").trim() !== "" ||
        (v.style || "").trim() !== "",
    );

    if (normalizedVariants.length === 0) return false;

    const matrixColors = validColorNames.length > 0 ? validColorNames : [""];
    const matrixSizes = validDefinedSizes.length > 0 ? validDefinedSizes : [""];

    const variantKeys = new Set(
      normalizedVariants.map(
        (v) =>
          `${(v.color || "").trim().toLowerCase()}|${(v.size || "")
            .trim()
            .toLowerCase()}`,
      ),
    );

    for (const color of matrixColors) {
      for (const size of matrixSizes) {
        const key = `${color.trim().toLowerCase()}|${size.trim().toLowerCase()}`;
        if (!variantKeys.has(key)) {
          return false;
        }
      }
    }

    return true;
  }, [variants, validColorNames, validDefinedSizes]);

  // Auto-enable variants if colors or sizes are selected in Step 1
  React.useEffect(() => {
    if (currentStep === 2 && (colors.length > 0 || definedSizes.length > 0)) {
       if (!hasVariants) {
         setHasVariants(true);
       }
    }
  }, [currentStep, colors.length, definedSizes.length, hasVariants]);

  const goToStep = (index: number) => {
    const target = Math.min(Math.max(index, 0), steps.length - 1);

    if (target > 0 && !hasRequiredBasicsForNext) {
      if (!name.trim()) {
        toast.error("Product name is mandatory before continuing");
      } else if (!shortDescription.trim()) {
        toast.error("Short description is mandatory before continuing");
      } else if (!categoryId.trim()) {
        toast.error("Category selection is mandatory before continuing");
      } else if (gender.length === 0) {
        toast.error("Select at least one gender before continuing");
      } else if (ageGroup.length === 0) {
        toast.error("Select at least one age group before continuing");
      }

      setCurrentStep(0);
      return;
    }

    if (target > 1 && !hasColorOrSizeDefinition) {
      toast.error("Add at least one Product Color or one Defined Size before Pricing & Variants");
      setCurrentStep(1);
      return;
    }

    if (target > 2 && requiresMatrixForSeo && !hasCompleteMatrix) {
      toast.error("Generate complete variant matrix before moving to SEO");
      setCurrentStep(2);
      return;
    }

    setCurrentStep(target);
  };

  const handleCancel = async () => {
    const urlsToCleanup: string[] = [
      ...productImages,
      ...colors.flatMap((c) => c.images),
      sizeChartUrl,
    ].filter((url) => typeof url === "string" && url.startsWith("http"));

    if (urlsToCleanup.length > 0) {
      setIsSubmitting(true);
      try {
        const supabase = createBrowserClient();
        await deleteFilesFromUrls(supabase, urlsToCleanup);
      } catch (err) {
        console.error("Cleanup failed:", err);
      } finally {
        setIsSubmitting(false);
      }
    }
    router.push("/dashboard/products");
  };

  return (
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
                Add product
              </h1>
              <p className="text-sm text-muted-foreground">
                Create a new product and manage variants, pricing, and inventory.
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
              Save product
            </Button>
          </div>
        </div>
      </div>

      {/* Horizontal stepper */}
      <div className="mt-2 mb-2 flex flex-col gap-2 sticky top-0 z-10">
        <div className="rounded-xl border bg-background/95 backdrop-blur px-3 py-2 flex items-center justify-between gap-2" style={{ borderColor: "var(--admin-border)" }}>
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
              disabled={
                currentStep === steps.length - 1 ||
                (currentStep === 0 && !hasRequiredBasicsForNext) ||
                (currentStep === 1 && !hasColorOrSizeDefinition) ||
                (currentStep === 2 && requiresMatrixForSeo && !hasCompleteMatrix)
              }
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
              <CardTitle>
                Color-specific Gallery <span className="text-destructive">*</span>
              </CardTitle>
              <CardDescription>
                Add colors and upload up to 5 images for each. These images will swap automatically when a customer picks a color.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-medium">
                    Product Colors <span className="text-destructive">*</span>
                  </h3>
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
                        size="sm"
                        onClick={() => setColors(colors.filter((_, i) => i !== index))}
                        className="text-destructive h-8"
                      >
                        Remove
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
                <label className="text-sm font-medium">
                  Short description <span className="text-destructive">*</span>
                </label>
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
                <CardTitle>
                  Defined Sizes <span className="text-destructive">*</span>
                </CardTitle>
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

              <FormSection
                title="Variants"
                description="Add size, color, or other options. Each variant can have its own price and stock."
                headerAction={
                  <label className="inline-flex items-center gap-2 text-sm">
                    <Checkbox
                      checked={hasVariants}
                      disabled
                      onCheckedChange={() => {
                        setHasVariants(true);
                      }}
                    />
                    <span>Variants are mandatory <span className="text-destructive">*</span></span>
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
                                <span className="text-xs text-muted-foreground italic">No sizes defined in Step 2</span>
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
                                {variants.map((v) => (
                                  <tr key={v.id} className="hover:bg-muted/10 transition-colors">
                                    <td className="py-2.5 px-4 font-medium">
                                      {v.color || "No Color"} - {v.size || "No Size"}
                                    </td>
                                    <td className="py-2.5 px-4 text-right text-muted-foreground">
                                      {v.price ? `₹${v.price}` : "--"}
                                    </td>
                                    <td className="py-2.5 px-4 text-right">
                                      <span className={`inline-flex items-center justify-center min-w-[32px] px-1.5 py-0.5 rounded text-[11px] font-bold ${
                                        (parseInt(v.stock_quantity) || 0) <= parseInt(lowStockThreshold)
                                          ? "bg-destructive/10 text-destructive"
                                          : "bg-emerald-50 text-emerald-700"
                                      }`}>
                                        {v.stock_quantity || 0}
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

                    {variants.map((v, idx) => (
                      <Card key={v.id} className="border-dashed">
                        <CardContent className="pt-6 space-y-4">
                          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            <div className="space-y-1.5">
                              <label className="text-xs font-medium">Color</label>
                              <Select
                                value={v.color || ""}
                                onValueChange={(val) => updateVariant(v.id, "color", val)}
                              >
                                <SelectTrigger className="h-9">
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
                              <label className="text-xs font-medium">Size</label>
                              <Select
                                value={v.size || ""}
                                onValueChange={(val) => updateVariant(v.id, "size", val)}
                              >
                                <SelectTrigger className="h-9">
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
                              <label className="text-xs font-medium">Stock</label>
                              <Input type="number" value={v.stock_quantity} onChange={(e) => updateVariant(v.id, "stock_quantity", e.target.value)} />
                            </div>
                            <div className="space-y-1.5">
                              <label className="text-xs font-medium">Price Override</label>
                              <Input type="number" value={v.price} onChange={(e) => updateVariant(v.id, "price", e.target.value)} />
                            </div>
                          </div>
                          <div className="flex justify-end">
                            <Button type="button" variant="ghost" size="sm" onClick={() => removeVariant(v.id)} className="text-destructive h-8">Remove</Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                    <div ref={variantsEndRef} />
                    <Button type="button" variant="outline" size="sm" onClick={addVariant} className="w-full border-dashed"><Plus className="mr-2 h-4 w-4" /> Add custom variant</Button>
                  </div>
                ) : (
                  <div className="space-y-4 rounded-md border border-dashed p-4">
                    <p className="text-sm text-muted-foreground">
                      Single mode selected. Set base stock for this product.
                    </p>
                    <div className="max-w-xs space-y-1.5">
                      <label className="text-xs font-medium">Base stock quantity</label>
                      <Input
                        type="number"
                        min={0}
                        value={baseStock}
                        onChange={(e) => setBaseStock(e.target.value)}
                        placeholder="0"
                      />
                    </div>
                  </div>
                )}
              </FormSection>
            </div>
          )}

          {currentStep === 3 && (
          <Card>
            <CardHeader>
              <CardTitle>Search engine listing</CardTitle>
              <CardDescription>
                Optional. Improves how your product appears in search results.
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
              <div className="space-y-2">
                <label className="text-sm font-medium">
                  Gender <span className="text-destructive">*</span>
                </label>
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
                <label className="text-sm font-medium">
                  Age group <span className="text-destructive">*</span>
                </label>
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

