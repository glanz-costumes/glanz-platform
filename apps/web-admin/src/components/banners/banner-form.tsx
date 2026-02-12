"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@glanz/supabase-client";

interface BannerFormProps {
  bannerId?: string;
  isEdit?: boolean;
}

interface Category {
  id: string;
  name: string;
}

export function BannerForm({ bannerId, isEdit = false }: BannerFormProps) {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);
  const [fetchingData, setFetchingData] = React.useState(isEdit);
  const [uploading, setUploading] = React.useState(false);
  const [categories, setCategories] = React.useState<Category[]>([]);
  const [error, setError] = React.useState<string | null>(null);
  
  const [formData, setFormData] = React.useState({
    title: "",
    subtitle: "",
    image_url: "",
    link_type: "none" as "category" | "product" | "vendor" | "external" | "none",
    link_url: "",
    category_id: "",
    button_text: "Shop Now",
    position: 0,
    is_active: true,
    starts_at: "",
    ends_at: "",
  });

  const fileInputRef = React.useRef<HTMLInputElement>(null);

  // Fetch categories for link type dropdown
  React.useEffect(() => {
    const fetchCategories = async () => {
      const supabase = createBrowserClient();
      const { data } = await supabase.from("categories").select("id, name").eq("is_active", true);
      setCategories(data || []);
    };
    fetchCategories();
  }, []);

  // Fetch existing banner data for edit mode
  React.useEffect(() => {
    if (!isEdit || !bannerId) return;

    const fetchBanner = async () => {
      try {
        const supabase = createBrowserClient();
        const { data, error } = await supabase.from("banners").select("*").eq("id", bannerId).single();

        if (error) throw error;
        if (data) {
          setFormData({
            title: data.title || "",
            subtitle: data.subtitle || "",
            image_url: data.image_url || "",
            link_type: data.link_type || "none",
            link_url: data.link_url || "",
            category_id: data.category_id || "",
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

  const compressImage = async (
    file: File,
    maxWidth = 1920,
    maxHeight = 1080,
    initialQuality = 0.85,
    targetSizeBytes = 4.5 * 1024 * 1024
  ): Promise<File> => {
    return new Promise((resolve, reject) => {
      const img = new window.Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        let { width, height } = img;
        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) { reject(new Error("No canvas context")); return; }
        ctx.drawImage(img, 0, 0, width, height);
        let quality = initialQuality;
        const tryCompress = () => {
          canvas.toBlob((blob) => {
            if (!blob) { reject(new Error("Compression failed")); return; }
            if (blob.size <= targetSizeBytes || quality <= 0.3) {
              resolve(new File([blob], file.name.replace(/\.[^.]+$/, ".jpg"), { type: "image/jpeg", lastModified: Date.now() }));
            } else { quality -= 0.1; tryCompress(); }
          }, "image/jpeg", quality);
        };
        tryCompress();
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Failed to load image")); };
      img.src = url;
    });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please upload an image file");
      return;
    }

    try {
      setUploading(true);
      setError(null);

      // Auto-compress if over 2MB
      let fileToUpload = file;
      if (file.size > 2 * 1024 * 1024) {
        try {
          fileToUpload = await compressImage(file);
        } catch (compressErr) {
          console.error("Compression failed, using original:", compressErr);
          fileToUpload = file;
        }
      }

      if (fileToUpload.size > 5 * 1024 * 1024) {
        setError("Image is still too large after compression. Please use a smaller image.");
        setUploading(false);
        return;
      }

      const supabase = createBrowserClient();
      const fileExt = fileToUpload.name.split(".").pop() || "jpg";
      const fileName = `banner_${Math.random().toString(36).substring(2)}_${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage.from("banners").upload(fileName, fileToUpload);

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

      const bannerData = {
        title: formData.title.trim(),
        subtitle: formData.subtitle.trim() || null,
        image_url: formData.image_url,
        link_type: formData.link_type,
        link_url: formData.link_type === "external" ? formData.link_url : null,
        category_id: formData.link_type === "category" && formData.category_id ? formData.category_id : null,
        button_text: formData.button_text.trim() || "Shop Now",
        position: formData.position,
        is_active: formData.is_active,
        starts_at: formData.starts_at || null,
        ends_at: formData.ends_at || null,
      };

      if (isEdit && bannerId) {
        const { error } = await supabase.from("banners").update(bannerData).eq("id", bannerId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("banners").insert(bannerData);
        if (error) throw error;
      }

      router.push("/dashboard/banners");
    } catch (err) {
      console.error("Failed to save banner:", err);
      setError("Failed to save banner. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (fetchingData) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2" style={{ borderColor: "var(--admin-secondary)" }}></div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="p-4 rounded-lg" style={{ background: "var(--admin-error-light)", color: "var(--admin-error-dark)" }}>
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
            <div className="relative w-64 h-24 rounded-lg overflow-hidden border" style={{ borderColor: "var(--admin-border)" }}>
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
                <div className="animate-spin rounded-full h-6 w-6 border-b-2" style={{ borderColor: "var(--admin-secondary)" }}></div>
              ) : (
                <>
                  <svg className="w-6 h-6 mb-1" style={{ color: "var(--admin-text-muted)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <span className="text-xs" style={{ color: "var(--admin-text-muted)" }}>Upload Image</span>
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
          placeholder="e.g., Diwali Collection"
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
          placeholder="e.g., Explore Festival Costumes"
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
          onChange={(e) => setFormData((prev) => ({ ...prev, link_type: e.target.value as typeof formData.link_type }))}
          className="w-full px-4 py-2 rounded-lg border focus:outline-none focus:ring-2"
          style={{
            borderColor: "var(--admin-border)",
            background: "var(--admin-bg-card)",
            color: "var(--admin-text)",
          }}
        >
          <option value="none">No Link</option>
          <option value="category">Category</option>
          <option value="external">External URL</option>
        </select>
      </div>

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
              <option key={cat.id} value={cat.id}>{cat.name}</option>
            ))}
          </select>
        </div>
      )}

      {/* External URL (conditional) */}
      {formData.link_type === "external" && (
        <div>
          <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
            External URL
          </label>
          <input
            type="url"
            value={formData.link_url}
            onChange={(e) => setFormData((prev) => ({ ...prev, link_url: e.target.value }))}
            placeholder="https://example.com"
            className="w-full px-4 py-2 rounded-lg border focus:outline-none focus:ring-2"
            style={{
              borderColor: "var(--admin-border)",
              background: "var(--admin-bg-card)",
              color: "var(--admin-text)",
            }}
          />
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
