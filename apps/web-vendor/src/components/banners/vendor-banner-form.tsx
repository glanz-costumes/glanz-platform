"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@glanz/supabase-client";

interface VendorBannerFormProps {
  bannerId?: string;
  isEdit?: boolean;
}

interface Category {
  id: string;
  name: string;
}

interface Product {
  id: string;
  name: string;
}

export function VendorBannerForm({ bannerId, isEdit = false }: VendorBannerFormProps) {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);
  const [fetchingData, setFetchingData] = React.useState(isEdit);
  const [uploading, setUploading] = React.useState(false);
  const [categories, setCategories] = React.useState<Category[]>([]);
  const [products, setProducts] = React.useState<Product[]>([]);
  const [filteredProducts, setFilteredProducts] = React.useState<Product[]>([]);
  const [productSearch, setProductSearch] = React.useState("");
  const [showProductDropdown, setShowProductDropdown] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  
  const [formData, setFormData] = React.useState({
    title: "",
    subtitle: "",
    image_url: "",
    link_type: "none" as "category" | "product" | "none",
    category_id: "",
    product_ids: [] as string[],
    button_text: "Shop Now",
    position: 0,
    is_active: true,
    starts_at: "",
    ends_at: "",
  });

  const fileInputRef = React.useRef<HTMLInputElement>(null);

  // Fetch categories and vendor's products
  React.useEffect(() => {
    const fetchData = async () => {
      const supabase = createBrowserClient();
      
      // Fetch categories
      const { data: catData } = await supabase
        .from("categories")
        .select("id, name")
        .eq("is_active", true);
      setCategories(catData || []);

      // Fetch vendor's products using API to ensure proper vendor filtering
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.access_token) {
        const response = await fetch("/api/products?limit=1000", {
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
        });
        if (response.ok) {
          const result = await response.json();
          const vendorProducts = (result.products || []).map((p: { id: string; name: string }) => ({
            id: p.id,
            name: p.name,
          }));
          setProducts(vendorProducts);
          setFilteredProducts(vendorProducts);
        }
      }
    };
    fetchData();
  }, []);

  // Fetch existing banner data for edit mode
  React.useEffect(() => {
    if (!isEdit || !bannerId) return;

    const fetchBanner = async () => {
      try {
        const supabase = createBrowserClient();
        const { data, error } = await supabase
          .from("vendor_banners")
          .select("*")
          .eq("id", bannerId)
          .single();

        if (error) throw error;
        if (data) {
          // Handle both old product_id and new product_ids array
          const productIds = data.product_ids && Array.isArray(data.product_ids) && data.product_ids.length > 0
            ? data.product_ids
            : data.product_id
            ? [data.product_id]
            : [];
          
          setFormData({
            title: data.title || "",
            subtitle: data.subtitle || "",
            image_url: data.image_url || "",
            link_type: data.link_type || "none",
            category_id: data.category_id || "",
            product_ids: productIds,
            button_text: data.button_text || "Shop Now",
            position: data.position || 0,
            is_active: data.is_active ?? true,
            starts_at: data.starts_at ? new Date(data.starts_at).toISOString().split("T")[0] : "",
            ends_at: data.ends_at ? new Date(data.ends_at).toISOString().split("T")[0] : "",
          });
        }
      } catch (err) {
        console.error("Failed to fetch banner:", err);
        setError("Failed to load banner data");
      } finally {
        setFetchingData(false);
      }
    };
    fetchBanner();
  }, [isEdit, bannerId]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please upload an image file");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image must be less than 5MB");
      return;
    }

    try {
      setUploading(true);
      setError(null);
      const supabase = createBrowserClient();
      
      const fileExt = file.name.split(".").pop();
      const fileName = `vendor_banner_${Math.random().toString(36).substring(2)}_${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage.from("banners").upload(fileName, file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage.from("banners").getPublicUrl(fileName);
      setFormData((prev) => ({ ...prev, image_url: publicUrl }));
    } catch (err) {
      console.error("Upload failed:", err);
      setError("Failed to upload image. Make sure the 'banners' storage bucket exists.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.title.trim()) {
      setError("Title is required");
      return;
    }
    
    if (!formData.image_url) {
      setError("Please upload a banner image");
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const supabase = createBrowserClient();

      // Get vendor_id from user session
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        throw new Error("User not authenticated");
      }

      // Get vendor_id from vendor_members or vendors table
      const { data: membership } = await supabase
        .from("vendor_members")
        .select("vendor_id")
        .eq("user_id", user.id)
        .maybeSingle();

      let vendorId = membership?.vendor_id;

      if (!vendorId) {
        // Fallback: check if user is vendor owner
        const { data: vendor } = await supabase
          .from("vendors")
          .select("id")
          .eq("user_id", user.id)
          .maybeSingle();
        vendorId = vendor?.id;
      }

      if (!vendorId) {
        throw new Error("Vendor account not found. Please ensure you are associated with a vendor account.");
      }

      const bannerData: Record<string, any> = {
        vendor_id: vendorId,
        title: formData.title.trim(),
        subtitle: formData.subtitle.trim() || null,
        image_url: formData.image_url,
        link_type: formData.link_type,
        category_id: formData.link_type === "category" && formData.category_id ? formData.category_id : null,
        button_text: formData.button_text.trim() || "Shop Now",
        position: formData.position,
        is_active: formData.is_active,
        starts_at: formData.starts_at || null,
        ends_at: formData.ends_at || null,
      };

      // Set product_ids array if products are selected
      if (formData.link_type === "product" && formData.product_ids.length > 0) {
        bannerData.product_ids = formData.product_ids;
        // Keep product_id for backward compatibility (use first product)
        bannerData.product_id = formData.product_ids[0];
      } else {
        bannerData.product_ids = null;
        bannerData.product_id = null;
      }

      if (isEdit && bannerId) {
        const { error } = await supabase.from("vendor_banners").update(bannerData).eq("id", bannerId);
        if (error) {
          console.error("Banner update error:", error);
          throw new Error(error.message || "Failed to update banner");
        }
      } else {
        const { error } = await supabase.from("vendor_banners").insert(bannerData);
        if (error) {
          console.error("Banner insert error:", error);
          throw new Error(error.message || "Failed to create banner");
        }
      }

      router.push("/dashboard/banners");
    } catch (err) {
      console.error("Failed to save banner:", err);
      const errorMessage = err instanceof Error ? err.message : "Failed to save banner. Please try again.";
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  if (fetchingData) {
    return (
      <div className="flex items-center justify-center h-64">
        <div
          className="animate-spin rounded-full h-8 w-8 border-4"
          style={{
            borderTopColor: "var(--admin-primary)",
            borderRightColor: "transparent",
            borderBottomColor: "transparent",
            borderLeftColor: "transparent",
          }}
        ></div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div
          className="p-4 rounded-lg"
          style={{ background: "var(--admin-error-light)", color: "var(--admin-error-dark)" }}
        >
          {error}
        </div>
      )}

      {/* Image Upload */}
      <div>
        <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
          Banner Image <span className="text-red-500">*</span>
        </label>
        <div className="flex items-start gap-4">
          {formData.image_url ? (
            <div
              className="relative w-64 h-24 rounded-lg overflow-hidden border"
              style={{ borderColor: "var(--admin-border)" }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={formData.image_url} alt="Banner" className="w-full h-full object-cover" />
              <button
                type="button"
                onClick={() => setFormData((prev) => ({ ...prev, image_url: "" }))}
                className="absolute top-1 right-1 p-1 rounded-full bg-red-500 text-white hover:bg-red-600"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          ) : (
            <div
              onClick={() => !uploading && fileInputRef.current?.click()}
              className={`w-64 h-24 border-2 border-dashed rounded-lg flex flex-col items-center justify-center cursor-pointer ${
                uploading ? "opacity-50 cursor-not-allowed" : "hover:bg-gray-50"
              }`}
              style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}
            >
              {uploading ? (
                <div
                  className="animate-spin rounded-full h-6 w-6 border-4"
                  style={{
                    borderTopColor: "var(--admin-primary)",
                    borderRightColor: "transparent",
                    borderBottomColor: "transparent",
                    borderLeftColor: "transparent",
                  }}
                ></div>
              ) : (
                <>
                  <svg
                    className="w-6 h-6 mb-1"
                    style={{ color: "var(--admin-text-muted)" }}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                    />
                  </svg>
                  <span className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                    Upload Image
                  </span>
                </>
              )}
            </div>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            className="hidden"
          />
        </div>
        <p className="text-xs mt-2" style={{ color: "var(--admin-text-muted)" }}>
          Recommended: 1920x600px, JPG or PNG, max 5MB
        </p>
      </div>

      {/* Title */}
      <div>
        <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
          Title <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          value={formData.title}
          onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))}
          placeholder="e.g., New Arrivals"
          className="w-full px-4 py-2 rounded-lg border focus:outline-none focus:ring-2"
          style={{
            borderColor: "var(--admin-border)",
            background: "var(--admin-bg-card)",
            color: "var(--admin-text)",
          }}
        />
      </div>

      {/* Subtitle */}
      <div>
        <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
          Subtitle
        </label>
        <input
          type="text"
          value={formData.subtitle}
          onChange={(e) => setFormData((prev) => ({ ...prev, subtitle: e.target.value }))}
          placeholder="e.g., Check out our latest collection"
          className="w-full px-4 py-2 rounded-lg border focus:outline-none focus:ring-2"
          style={{
            borderColor: "var(--admin-border)",
            background: "var(--admin-bg-card)",
            color: "var(--admin-text)",
          }}
        />
      </div>

      {/* Link Type */}
      <div>
        <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
          Link Type
        </label>
        <select
          value={formData.link_type}
          onChange={(e) =>
            setFormData((prev) => ({ ...prev, link_type: e.target.value as typeof formData.link_type }))
          }
          className="w-full px-4 py-2 rounded-lg border focus:outline-none focus:ring-2"
          style={{
            borderColor: "var(--admin-border)",
            background: "var(--admin-bg-card)",
            color: "var(--admin-text)",
          }}
        >
          <option value="none">No Link</option>
          <option value="product">Product</option>
          <option value="category">Category</option>
        </select>
      </div>

      {/* Product Selector (conditional) */}
      {formData.link_type === "product" && (
        <div className="relative">
          <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
            Select Products
          </label>
          
          {/* Selected Products Chips */}
          {formData.product_ids.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-2">
              {formData.product_ids.map((productId) => {
                const product = products.find((p) => p.id === productId);
                if (!product) return null;
                return (
                  <span
                    key={productId}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm"
                    style={{
                      background: "var(--admin-secondary-light)",
                      color: "var(--admin-secondary)",
                    }}
                  >
                    {product.name}
                    <button
                      type="button"
                      onClick={() => {
                        setFormData((prev) => ({
                          ...prev,
                          product_ids: prev.product_ids.filter((id) => id !== productId),
                        }));
                      }}
                      className="hover:opacity-70 transition-opacity"
                      style={{ color: "var(--admin-secondary)" }}
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </span>
                );
              })}
            </div>
          )}
          
          <div className="relative">
            <input
              type="text"
              value={productSearch}
              onChange={(e) => {
                const searchValue = e.target.value;
                setProductSearch(searchValue);
                setShowProductDropdown(true);
                
                if (searchValue.trim() === "") {
                  setFilteredProducts(products.filter((p) => !formData.product_ids.includes(p.id)));
                } else {
                  const filtered = products.filter(
                    (prod) =>
                      !formData.product_ids.includes(prod.id) &&
                      prod.name.toLowerCase().includes(searchValue.toLowerCase())
                  );
                  setFilteredProducts(filtered);
                }
              }}
              onFocus={() => {
                setShowProductDropdown(true);
                setFilteredProducts(products.filter((p) => !formData.product_ids.includes(p.id)));
              }}
              onBlur={() => {
                // Delay to allow click on dropdown item
                setTimeout(() => setShowProductDropdown(false), 200);
              }}
              placeholder="Type to search and add products..."
              className="w-full px-4 py-2 rounded-lg border focus:outline-none focus:ring-2"
              style={{
                borderColor: "var(--admin-border)",
                background: "var(--admin-bg-card)",
                color: "var(--admin-text)",
              }}
            />
            {showProductDropdown && filteredProducts.length > 0 && (
              <div
                className="absolute z-10 w-full mt-1 max-h-60 overflow-auto rounded-lg border shadow-lg"
                style={{
                  background: "var(--admin-bg-card)",
                  borderColor: "var(--admin-border)",
                  boxShadow: "var(--admin-shadow-lg)",
                }}
                onMouseDown={(e) => e.preventDefault()}
              >
                {filteredProducts.map((prod) => (
                  <button
                    key={prod.id}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      if (!formData.product_ids.includes(prod.id)) {
                        setFormData((prev) => ({
                          ...prev,
                          product_ids: [...prev.product_ids, prod.id],
                        }));
                        setProductSearch("");
                        setShowProductDropdown(false);
                      }
                    }}
                    className="w-full text-left px-4 py-2 text-sm transition-colors"
                    style={{
                      color: "var(--admin-text)",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = "var(--admin-bg-hover)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = "transparent";
                    }}
                  >
                    {prod.name}
                  </button>
                ))}
              </div>
            )}
            {showProductDropdown && filteredProducts.length === 0 && productSearch && (
              <div
                className="absolute z-10 w-full mt-1 rounded-lg border p-4 text-center text-sm"
                style={{
                  background: "var(--admin-bg-card)",
                  borderColor: "var(--admin-border)",
                  color: "var(--admin-text-muted)",
                }}
              >
                No products found matching "{productSearch}"
              </div>
            )}
          </div>
          <p className="text-xs mt-1" style={{ color: "var(--admin-text-muted)" }}>
            {formData.product_ids.length} product{formData.product_ids.length !== 1 ? "s" : ""} selected
          </p>
        </div>
      )}

      {/* Category Selector (conditional) */}
      {formData.link_type === "category" && (
        <div>
          <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
            Select Category
          </label>
          <select
            value={formData.category_id}
            onChange={(e) => setFormData((prev) => ({ ...prev, category_id: e.target.value }))}
            className="w-full px-4 py-2 rounded-lg border focus:outline-none focus:ring-2"
            style={{
              borderColor: "var(--admin-border)",
              background: "var(--admin-bg-card)",
              color: "var(--admin-text)",
            }}
          >
            <option value="">Select a category</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
          <p className="text-xs mt-1" style={{ color: "var(--admin-text-muted)" }}>
            Clicking this banner will show your products in this category
          </p>
        </div>
      )}

      {/* Button Text */}
      <div>
        <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
          Button Text
        </label>
        <input
          type="text"
          value={formData.button_text}
          onChange={(e) => setFormData((prev) => ({ ...prev, button_text: e.target.value }))}
          placeholder="Shop Now"
          className="w-full px-4 py-2 rounded-lg border focus:outline-none focus:ring-2"
          style={{
            borderColor: "var(--admin-border)",
            background: "var(--admin-bg-card)",
            color: "var(--admin-text)",
          }}
        />
      </div>

      {/* Position */}
      <div>
        <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
          Display Order
        </label>
        <input
          type="number"
          value={formData.position}
          onChange={(e) => setFormData((prev) => ({ ...prev, position: parseInt(e.target.value) || 0 }))}
          min="0"
          className="w-32 px-4 py-2 rounded-lg border focus:outline-none focus:ring-2"
          style={{
            borderColor: "var(--admin-border)",
            background: "var(--admin-bg-card)",
            color: "var(--admin-text)",
          }}
        />
        <p className="text-xs mt-1" style={{ color: "var(--admin-text-muted)" }}>
          Lower numbers appear first
        </p>
      </div>

      {/* Date Range */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
            Start Date (optional)
          </label>
          <input
            type="date"
            value={formData.starts_at}
            onChange={(e) => setFormData((prev) => ({ ...prev, starts_at: e.target.value }))}
            className="w-full px-4 py-2 rounded-lg border focus:outline-none focus:ring-2"
            style={{
              borderColor: "var(--admin-border)",
              background: "var(--admin-bg-card)",
              color: "var(--admin-text)",
            }}
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
            End Date (optional)
          </label>
          <input
            type="date"
            value={formData.ends_at}
            onChange={(e) => setFormData((prev) => ({ ...prev, ends_at: e.target.value }))}
            className="w-full px-4 py-2 rounded-lg border focus:outline-none focus:ring-2"
            style={{
              borderColor: "var(--admin-border)",
              background: "var(--admin-bg-card)",
              color: "var(--admin-text)",
            }}
          />
        </div>
      </div>

      {/* Active Toggle */}
      <div className="flex items-center gap-3">
        <label className="relative inline-flex items-center cursor-pointer">
          <input
            type="checkbox"
            checked={formData.is_active}
            onChange={(e) => setFormData((prev) => ({ ...prev, is_active: e.target.checked }))}
            className="sr-only peer"
          />
          <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-500"></div>
        </label>
        <span style={{ color: "var(--admin-text)" }}>Active</span>
      </div>

      {/* Submit Buttons */}
      <div className="flex items-center gap-4 pt-4">
        <button
          type="submit"
          disabled={loading}
          className="px-6 py-2 rounded-lg font-medium text-white transition-all hover:opacity-90 disabled:opacity-50"
          style={{ background: "var(--admin-secondary)" }}
        >
          {loading ? "Saving..." : isEdit ? "Update Banner" : "Create Banner"}
        </button>
        <button
          type="button"
          onClick={() => router.push("/dashboard/banners")}
          className="px-6 py-2 rounded-lg font-medium border transition-all hover:bg-gray-50"
          style={{ borderColor: "var(--admin-border)", color: "var(--admin-text)" }}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
