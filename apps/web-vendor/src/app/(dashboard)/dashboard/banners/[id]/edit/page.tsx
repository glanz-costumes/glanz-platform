import { VendorBannerForm } from "@/components/banners/vendor-banner-form";
import Link from "next/link";

interface EditVendorBannerPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditVendorBannerPage({ params }: EditVendorBannerPageProps) {
  const { id } = await params;

  return (
    <div className="p-4 md:p-6">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 mb-6 text-sm" style={{ color: "var(--admin-text-muted)" }}>
        <Link href="/dashboard" className="hover:underline">Dashboard</Link>
        <span>/</span>
        <Link href="/dashboard/banners" className="hover:underline">Banners</Link>
        <span>/</span>
        <span style={{ color: "var(--admin-text)" }}>Edit Banner</span>
      </div>

      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold" style={{ color: "var(--admin-text)" }}>
          Edit Store Banner
        </h1>
        <p className="text-sm mt-1" style={{ color: "var(--admin-text-muted)" }}>
          Update your banner details and settings
        </p>
      </div>

      {/* Form Card */}
      <div 
        className="max-w-2xl rounded-xl p-6 border"
        style={{ 
          background: "var(--admin-bg-card)",
          borderColor: "var(--admin-border)"
        }}
      >
        <VendorBannerForm bannerId={id} isEdit={true} />
      </div>
    </div>
  );
}
