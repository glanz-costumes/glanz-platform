"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@glanz/supabase-client";
import { toast } from "sonner";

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
  
  const [formData, setFormData] = React.useState({
    title: "",
    subtitle: "",
    image_url: "",
    video_url: "",
    link_type: "none" as "category" | "product" | "vendor" | "external" | "none",
    link_url: "",
    category_id: "",
    button_text: "Shop Now",
    position: 0,
    is_active: true,
    starts_at: "",
    ends_at: "",
  });

  const [mediaType, setMediaType] = React.useState<"image" | "video">("image");

  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const videoInputRef = React.useRef<HTMLInputElement>(null);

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
            video_url: data.video_url || "",
            link_type: data.link_type || "none",
            link_url: data.link_url || "",
            category_id: data.category_id || "",
            button_text: data.button_text || "Shop Now",
            position: data.position || 0,
            is_active: data.is_active ?? true,
            starts_at: data.starts_at ? new Date(data.starts_at).toISOString().split("T")[0] : "",
            ends_at: data.ends_at ? new Date(data.ends_at).toISOString().split("T")[0] : "",
          });
          if (data.video_url) setMediaType("video");
        }
      } catch (err) {
        console.error("Failed to fetch banner:", err);
        toast.error("Failed to load banner data. Please try again.");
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
    targetSizeBytes = 2 * 1024 * 1024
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
      toast.error("Please upload a valid image file");
      return;
    }

    const toastId = toast.loading("Processing image...");
    try {
      setUploading(true);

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
        toast.error("Image is still too large (>5MB) even after compression. Please use a smaller file.", { id: toastId });
        setUploading(false);
        return;
      }

      const supabase = createBrowserClient();
      const fileExt = fileToUpload.name.split(".").pop() || "jpg";
      const fileName = `banner_${Math.random().toString(36).substring(2)}_${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage.from("banners").upload(fileName, fileToUpload, {
        contentType: fileToUpload.type,
      });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage.from("banners").getPublicUrl(fileName);
      setFormData((prev) => ({ ...prev, image_url: publicUrl, video_url: "" }));
      toast.success("Image uploaded successfully", { id: toastId });
    } catch (err) {
      console.error("Upload failed:", err);
      toast.error("Failed to upload image. Please try again.", { id: toastId });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("video/")) {
      toast.error("Please upload a valid video file");
      return;
    }

    if (file.size > 50 * 1024 * 1024) {
      toast.error("Video is too large. Max size allowed is 50MB.");
      return;
    }

    const toastId = toast.loading("Uploading video...");
    try {
      setUploading(true);

      const supabase = createBrowserClient();
      const fileExt = file.name.split(".").pop() || "mp4";
      const fileName = `banner_video_${Math.random().toString(36).substring(2)}_${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage.from("banners").upload(fileName, file, {
        contentType: file.type,
      });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage.from("banners").getPublicUrl(fileName);
      setFormData((prev) => ({ ...prev, video_url: publicUrl, image_url: "" }));
      toast.success("Video uploaded successfully", { id: toastId });
    } catch (err) {
      console.error("Upload failed:", err);
      toast.error("Failed to upload video. Please try again.", { id: toastId });
    } finally {
      setUploading(false);
      if (videoInputRef.current) videoInputRef.current.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.image_url && !formData.video_url) {
      toast.error("Please upload an image or video loop before saving");
      return;
    }

    const toastId = toast.loading(isEdit ? "Updating banner..." : "Creating banner...");
    try {
      setLoading(true);
      const supabase = createBrowserClient();

      const bannerData = {
        title: formData.title.trim() || null,
        subtitle: formData.subtitle.trim() || null,
        image_url: formData.image_url || null,
        video_url: formData.video_url || null,
        link_type: formData.link_type,
        link_url: formData.link_type === "external" ? formData.link_url : null,
        category_id: formData.link_type === "category" && formData.category_id ? formData.category_id : null,
        button_text: (formData.title.trim() || formData.subtitle.trim()) ? (formData.button_text.trim() || "Shop Now") : null,
        position: formData.position || 0,
        is_active: formData.is_active,
        starts_at: formData.starts_at || null,
        ends_at: formData.ends_at || null,
      };

      const { error: dbError } = isEdit && bannerId
        ? await supabase.from("banners").update(bannerData).eq("id", bannerId)
        : await supabase.from("banners").insert(bannerData);

      if (dbError) throw dbError;

      toast.success(isEdit ? "Banner updated successfully" : "Banner created successfully", { id: toastId });
      router.push("/dashboard/banners");
    } catch (err: any) {
      console.error("Failed to save banner:", err);
      const errorMessage = err.message || "Something went wrong while saving. Please check your connection.";
      toast.error(`Error: ${errorMessage}`, { id: toastId });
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

      {/* Media Selection UX */}
      <div className="space-y-4">
        <label className="block text-sm font-medium" style={{ color: "var(--admin-text)" }}>
          Banner Media <span className="text-red-500">*</span>
        </label>
        
        {/* Toggle Tabs */}
        <div className="flex p-1 bg-gray-100 rounded-lg w-fit mb-4">
          <button
            type="button"
            onClick={() => setMediaType("image")}
            className={`px-6 py-1.5 rounded-md text-sm font-medium transition-all ${
              mediaType === "image" ? "bg-white shadow-sm text-black" : "text-gray-500 hover:text-gray-700"
            }`}
          >
            Image
          </button>
          <button
            type="button"
            onClick={() => setMediaType("video")}
            className={`px-6 py-1.5 rounded-md text-sm font-medium transition-all ${
              mediaType === "video" ? "bg-white shadow-sm text-black" : "text-gray-500 hover:text-gray-700"
            }`}
          >
            Video
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
          {/* Active Upload Area */}
          <div>
            {mediaType === "image" ? (
              <div className="space-y-2">
                <div className="flex items-start gap-4">
                  {formData.image_url ? (
                    <div className="relative w-full aspect-[16/6] rounded-lg overflow-hidden border border-[var(--admin-border)]">
                      <img src={formData.image_url} alt="Banner" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setFormData((prev) => ({ ...prev, image_url: "" }))}
                        className="absolute top-2 right-2 p-1.5 rounded-full bg-red-500 text-white hover:bg-red-600 shadow-lg"
                      >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  ) : (
                    <div
                      onClick={() => !uploading && fileInputRef.current?.click()}
                      className={`w-full aspect-[16/6] border-2 border-dashed rounded-lg flex flex-col items-center justify-center cursor-pointer transition-colors ${
                        uploading ? "opacity-50 cursor-not-allowed" : "hover:bg-gray-50 bg-[var(--admin-bg-card)]"
                      }`}
                      style={{ borderColor: "var(--admin-border)" }}
                    >
                      {uploading ? (
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2" style={{ borderColor: "var(--admin-secondary)" }}></div>
                      ) : (
                        <>
                          <svg className="w-10 h-10 mb-2 text-[var(--admin-text-muted)] opacity-20" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                          <span className="text-sm font-medium text-[var(--admin-text-muted)]">Upload Image</span>
                          <span className="text-[10px] text-[var(--admin-text-muted)]">JPG/PNG, Max 5MB</span>
                        </>
                      )}
                    </div>
                  )}
                  <input ref={fileInputRef} type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-start gap-4">
                  {formData.video_url ? (
                    <div className="relative w-full aspect-[16/6] rounded-lg overflow-hidden border border-[var(--admin-border)] bg-black">
                      <video src={formData.video_url} className="w-full h-full object-cover" muted loop autoPlay playsInline />
                      <button
                        type="button"
                        onClick={() => setFormData((prev) => ({ ...prev, video_url: "" }))}
                        className="absolute top-2 right-2 p-1.5 rounded-full bg-red-500 text-white hover:bg-red-600 shadow-lg"
                      >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  ) : (
                    <div
                      onClick={() => !uploading && videoInputRef.current?.click()}
                      className={`w-full aspect-[16/6] border-2 border-dashed rounded-lg flex flex-col items-center justify-center cursor-pointer transition-colors ${
                        uploading ? "opacity-50 cursor-not-allowed" : "hover:bg-gray-50 bg-[var(--admin-bg-card)]"
                      }`}
                      style={{ borderColor: "var(--admin-border)" }}
                    >
                      {uploading ? (
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2" style={{ borderColor: "var(--admin-secondary)" }}></div>
                      ) : (
                        <>
                          <svg className="w-10 h-10 mb-2 text-[var(--admin-text-muted)] opacity-20" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                          </svg>
                          <span className="text-sm font-medium text-[var(--admin-text-muted)]">Upload Video</span>
                          <span className="text-[10px] text-[var(--admin-text-muted)]">MP4/WebM, Max 20MB</span>
                        </>
                      )}
                    </div>
                  )}
                  <input ref={videoInputRef} type="file" accept="video/*" onChange={handleVideoUpload} className="hidden" />
                </div>
              </div>
            )}
          </div>

          <div className="space-y-4">
          </div>
        </div>
      </div>

      <hr className="border-[var(--admin-border)]" />

      {/* Content Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Title */}
        <div>
          <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
            Title <span className="text-[var(--admin-text-muted)] text-[10px] font-normal">(Optional)</span>
          </label>
          <input
            type="text"
            value={formData.title}
            onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))}
            placeholder="e.g., Diwali Collection"
            className="w-full px-4 py-2 rounded-lg border focus:outline-none focus:ring-2 bg-[var(--admin-bg-card)]"
            style={{ borderColor: "var(--admin-border)", color: "var(--admin-text)" }}
          />
        </div>

        {/* Subtitle */}
        <div>
          <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
            Subtitle <span className="text-[var(--admin-text-muted)] text-[10px] font-normal">(Optional)</span>
          </label>
          <input
            type="text"
            value={formData.subtitle}
            onChange={(e) => setFormData((prev) => ({ ...prev, subtitle: e.target.value }))}
            placeholder="e.g., Explore Festival Costumes"
            className="w-full px-4 py-2 rounded-lg border focus:outline-none focus:ring-2 bg-[var(--admin-bg-card)]"
            style={{ borderColor: "var(--admin-border)", color: "var(--admin-text)" }}
          />
        </div>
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
            onClick={(e) => e.currentTarget.showPicker()}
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
            onClick={(e) => e.currentTarget.showPicker()}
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
