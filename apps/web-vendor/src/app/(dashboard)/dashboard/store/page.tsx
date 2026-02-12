"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useForm, FieldErrors, FieldError } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { toast } from "sonner";
import { Loader2, Save, Upload, User, Building, CreditCard, ImageIcon } from "lucide-react";
import { useVendorStore } from "@/stores/use-vendor-store";

// Helper components for UI consistency
const Section = ({
    title,
    description,
    children,
    className = "",
}: {
    title: string;
    description: string;
    children: React.ReactNode;
    className?: string;
}) => (
    <div className={`p-6 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-bg-card)] ${className}`}>
        <div className="mb-6">
            <h3 className="text-lg font-semibold text-[var(--admin-text)]">{title}</h3>
            <p className="text-sm text-[var(--admin-text-muted)]">{description}</p>
        </div>
        {children}
    </div>
);

const InputGroup = ({
    label,
    error,
    children,
    required = false,
}: {
    label: string;
    error?: string;
    children: React.ReactNode;
    required?: boolean;
}) => (
    <div className="space-y-2">
        <label className="text-sm font-medium text-[var(--admin-text)] flex gap-1">
            {label}
            {required && <span className="text-red-500">*</span>}
        </label>
        {children}
        {error && <p className="text-xs text-[var(--admin-error)]">{error}</p>}
    </div>
);

// Schema Definition - Slug removed from validation as it's not editable
// Regex Patterns
const PHONE_REGEX = /^(\+91[\-\s]?)?0?[6-9]\d{9}$/;
const PINCODE_REGEX = /^[1-9][0-9]{5}$/;
const GST_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const BANK_ACCOUNT_REGEX = /^\d{9,18}$/;
const UPI_REGEX = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/;

// Schema Definition - Slug removed from validation as it's not editable
const storeSchema = z.object({
    store_name: z.string().min(3, "Store name must be at least 3 characters"),
    owner_name: z.string().optional(),
    description: z.string().optional(),
    business_name: z.string().optional(),
    gst_number: z
        .string()
        .refine((val) => !val || GST_REGEX.test(val), "Invalid GST Number format")
        .optional(),
    pan_number: z
        .string()
        .refine((val) => !val || PAN_REGEX.test(val), "Invalid PAN Number format")
        .optional(),
    email: z.string().email("Invalid email address").optional().or(z.literal("")),
    phone: z
        .string()
        .refine((val) => !val || PHONE_REGEX.test(val), "Invalid phone number")
        .optional(),
    address_line1: z.string().optional(),
    city: z.string().optional(),
    state: z.string().optional(),
    pincode: z
        .string()
        .refine((val) => !val || PINCODE_REGEX.test(val), "Invalid Pincode")
        .optional(),
    country: z.string().optional(),
    bank_account_number: z
        .string()
        .refine((val) => !val || BANK_ACCOUNT_REGEX.test(val), "Invalid Bank Account Number")
        .optional(),
    bank_ifsc_code: z
        .string()
        .refine((val) => !val || IFSC_REGEX.test(val), "Invalid IFSC Code format")
        .optional(),
    bank_account_holder_name: z.string().optional(),
    bank_name: z.string().optional(),
    bank_upi: z
        .string()
        .refine((val) => !val || UPI_REGEX.test(val), "Invalid UPI ID format (e.g., merchant@paytm)")
        .optional(),
});

type StoreFormValues = z.infer<typeof storeSchema>;

export default function MyStorePage() {
    const router = useRouter();
    const { vendor, isLoading, isSaving, fetchVendorProfile, updateVendorProfile, uploadLogo, uploadBanner } =
        useVendorStore();
    const [activeTab, setActiveTab] = useState("profile"); // profile, branding, business, bank
    const [uploadingLogo, setUploadingLogo] = useState(false);
    const [uploadingBanner, setUploadingBanner] = useState(false);

    const form = useForm<StoreFormValues>({
        resolver: zodResolver(storeSchema as any),
        defaultValues: {
            store_name: "",
            owner_name: "",
            description: "",
            business_name: "",
            gst_number: "",
            pan_number: "",
            email: "",
            phone: "",
            address_line1: "",
            city: "",
            state: "",
            pincode: "",
            country: "India",
            bank_account_number: "",
            bank_ifsc_code: "",
            bank_account_holder_name: "",
            bank_name: "",
            bank_upi: "",
        },
        values: vendor
            ? {
                  store_name: vendor.store_name || "",
                  owner_name: vendor.owner_name || "",
                  description: vendor.description || "",
                  business_name: vendor.business_name || "",
                  gst_number: vendor.gst_number || "",
                  pan_number: vendor.pan_number || "",
                  email: vendor.email || "",
                  phone: vendor.phone || "",
                  address_line1: vendor.address_line1 || "",
                  city: vendor.city || "",
                  state: vendor.state || "",
                  pincode: vendor.pincode || "",
                  country: vendor.country || "India",
                  bank_account_number: vendor.bank_account_number || "",
                  bank_ifsc_code: vendor.bank_ifsc_code || "",
                  bank_account_holder_name: vendor.bank_account_holder_name || "",
                  bank_name: vendor.bank_name || "",
                  bank_upi: vendor.bank_upi || "",
              }
            : undefined,
    });

    useEffect(() => {
        fetchVendorProfile();
    }, [fetchVendorProfile]);

    // Sync form with vendor when vendor first loads (ensures owner_name and all fields are populated and editable)
    useEffect(() => {
        if (!vendor) return;
        form.reset({
            store_name: vendor.store_name || "",
            owner_name: vendor.owner_name ?? "",
            description: vendor.description || "",
            business_name: vendor.business_name || "",
            gst_number: vendor.gst_number || "",
            pan_number: vendor.pan_number || "",
            email: vendor.email || "",
            phone: vendor.phone || "",
            address_line1: vendor.address_line1 || "",
            city: vendor.city || "",
            state: vendor.state || "",
            pincode: vendor.pincode || "",
            country: vendor.country || "India",
            bank_account_number: vendor.bank_account_number || "",
            bank_ifsc_code: vendor.bank_ifsc_code || "",
            bank_account_holder_name: vendor.bank_account_holder_name || "",
            bank_name: vendor.bank_name || "",
            bank_upi: vendor.bank_upi || "",
        });
    }, [vendor?.id]); // eslint-disable-line react-hooks/exhaustive-deps

    // Pincode Lookup Logic
    const pincode = form.watch("pincode");

    useEffect(() => {
        const lookupPincode = async () => {
            // Only lookup if the user has modified the field
            if (!form.getFieldState("pincode").isDirty) return;

            if (pincode && pincode.length === 6 && /^[1-9][0-9]{5}$/.test(pincode)) {
                try {
                    const response = await fetch(`https://api.postalpincode.in/pincode/${pincode}`);
                    const data = await response.json();

                    if (data && data[0].Status === "Success") {
                        const postOffice = data[0].PostOffice[0];
                        form.setValue("city", postOffice.District, { shouldValidate: true, shouldDirty: true });
                        form.setValue("state", postOffice.State, { shouldValidate: true, shouldDirty: true });
                        form.setValue("country", "India", { shouldValidate: true, shouldDirty: true });
                        toast.success(`Found: ${postOffice.District}, ${postOffice.State}`);
                    } else {
                        toast.error("Invalid Pincode or data not found");
                    }
                } catch (error) {
                    console.error("Pincode lookup error:", error);
                    // Silent fail or toast error
                }
            }
        };

        const timeoutId = setTimeout(() => {
            if (pincode) lookupPincode();
        }, 500); // 500ms debounce

        return () => clearTimeout(timeoutId);
    }, [pincode, form]);

    const onSubmit = async (data: StoreFormValues) => {
        const success = await updateVendorProfile(data);
        if (success) {
            toast.success("Store profile updated successfully");
            router.push("/dashboard");
        } else {
            const errorMsg = useVendorStore.getState().error || "Failed to update store profile";
            toast.error(errorMsg);
        }
    };

    const onInvalid = (errors: FieldErrors<StoreFormValues>) => {
        console.log("Validation errors:", errors);
        const errorList = Object.values(errors) as FieldError[];

        if (errorList.length === 0) {
            toast.error("Form validation failed");
            return;
        }

        // Show toast for each error
        errorList.forEach((error) => {
            if (error?.message) {
                toast.error(error.message);
            }
        });
    };

    const handleSave = async (e: React.MouseEvent) => {
        e.preventDefault();
        try {
            await form.handleSubmit(onSubmit, onInvalid)(e);
        } catch (error) {
            console.error("Form submission error:", error);
            if (error instanceof z.ZodError) {
                error.issues.forEach((issue) => toast.error(issue.message));
            } else {
                toast.error("An unexpected error occurred");
            }
        }
    };

    const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setUploadingLogo(true);
        const url = await uploadLogo(file);
        setUploadingLogo(false);

        if (url) {
            toast.success("Logo uploaded successfully");
        } else {
            toast.error("Failed to upload logo");
        }
    };

    const handleBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setUploadingBanner(true);
        const url = await uploadBanner(file);
        setUploadingBanner(false);

        if (url) {
            toast.success("Banner uploaded successfully");
        } else {
            toast.error("Failed to upload banner");
        }
    };

    if (isLoading) {
        return (
            <div className="flex h-screen items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-[var(--admin-secondary)]" />
            </div>
        );
    }

    const tabs = [
        { id: "profile", label: "Profile", icon: User },
        { id: "branding", label: "Branding", icon: ImageIcon },
        { id: "business", label: "Business Info", icon: Building },
        { id: "bank", label: "Bank Details", icon: CreditCard },
    ];

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-[var(--admin-text)]">Store Management</h1>
                    <p className="text-[var(--admin-text-muted)]">Manage your store details and branding</p>
                </div>
                <button
                    onClick={handleSave}
                    disabled={isSaving}
                    className="flex items-center gap-2 px-4 py-2 bg-[var(--admin-secondary)] text-white rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50"
                >
                    {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    Save Changes
                </button>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-[var(--admin-border)] overflow-x-auto">
                {tabs.map((tab) => {
                    const Icon = tab.icon;
                    return (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`flex items-center gap-2 px-6 py-3 border-b-2 transition-colors whitespace-nowrap ${
                                activeTab === tab.id
                                    ? "border-[var(--admin-secondary)] text-[var(--admin-secondary)]"
                                    : "border-transparent text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]"
                            }`}
                        >
                            <Icon className="w-4 h-4" />
                            {tab.label}
                        </button>
                    );
                })}
            </div>

            <div className="grid gap-6">
                {/* Profile Tab */}
                {activeTab === "profile" && (
                    <Section title="Basic Information" description="Set your store name, owner name and basics">
                        <div className="grid gap-4 md:grid-cols-2">
                            <div className="md:col-span-2">
                                <InputGroup label="Store Name" required error={form.formState.errors.store_name?.message}>
                                    <input
                                        {...form.register("store_name")}
                                        className="w-full px-3 py-2 rounded-lg bg-[var(--admin-bg)] border border-[var(--admin-border)] text-[var(--admin-text)] focus:outline-none focus:ring-2 focus:ring-[var(--admin-secondary)]"
                                        placeholder="e.g. Glanz Costumes"
                                    />
                                </InputGroup>
                            </div>
                            <div className="md:col-span-2">
                                <InputGroup label="Owner Name" error={form.formState.errors.owner_name?.message}>
                                    <input
                                        type="text"
                                        {...form.register("owner_name")}
                                        className="w-full px-3 py-2 rounded-lg border bg-[var(--admin-bg)] border-[var(--admin-border)] text-[var(--admin-text)] placeholder-[var(--admin-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--admin-secondary)]"
                                        placeholder="e.g. Your full name"
                                        autoComplete="name"
                                    />
                                    <p className="text-xs text-[var(--admin-text-muted)] mt-1">Name of the store owner or proprietor. This appears in the sidebar.</p>
                                </InputGroup>
                            </div>
                            <div className="md:col-span-2">
                                <InputGroup label="Description" error={form.formState.errors.description?.message}>
                                    <textarea
                                        {...form.register("description")}
                                        rows={4}
                                        className="w-full px-3 py-2 rounded-lg bg-[var(--admin-bg)] border border-[var(--admin-border)] text-[var(--admin-text)] focus:outline-none focus:ring-2 focus:ring-[var(--admin-secondary)]"
                                        placeholder="Tell customers about your store..."
                                    />
                                </InputGroup>
                            </div>
                            <h4 className="md:col-span-2 font-medium text-[var(--admin-text)] mt-4">Contact Information</h4>
                            <InputGroup label="Email" error={form.formState.errors.email?.message}>
                                <input
                                    {...form.register("email")}
                                    className="w-full px-3 py-2 rounded-lg bg-[var(--admin-bg)] border border-[var(--admin-border)] text-[var(--admin-text)] focus:outline-none focus:ring-2 focus:ring-[var(--admin-primary)]"
                                    placeholder="store@example.com"
                                />
                            </InputGroup>
                            <InputGroup label="Phone" error={form.formState.errors.phone?.message}>
                                <input
                                    {...form.register("phone")}
                                    className="w-full px-3 py-2 rounded-lg bg-[var(--admin-bg)] border border-[var(--admin-border)] text-[var(--admin-text)] focus:outline-none focus:ring-2 focus:ring-[var(--admin-primary)]"
                                    placeholder="+91 98765 43210"
                                />
                            </InputGroup>
                            <InputGroup label="Address" error={form.formState.errors.address_line1?.message}>
                                <input
                                    {...form.register("address_line1")}
                                    className="w-full px-3 py-2 rounded-lg bg-[var(--admin-bg)] border border-[var(--admin-border)] text-[var(--admin-text)] focus:outline-none focus:ring-2 focus:ring-[var(--admin-primary)]"
                                />
                            </InputGroup>
                            <div className="grid grid-cols-2 gap-4">
                                <InputGroup label="City" error={form.formState.errors.city?.message}>
                                    <input
                                        {...form.register("city")}
                                        className="w-full px-3 py-2 rounded-lg bg-[var(--admin-bg)] border border-[var(--admin-border)] text-[var(--admin-text)] focus:outline-none focus:ring-2 focus:ring-[var(--admin-secondary)]"
                                    />
                                </InputGroup>
                                <InputGroup label="State" error={form.formState.errors.state?.message}>
                                    <input
                                        {...form.register("state")}
                                        className="w-full px-3 py-2 rounded-lg bg-[var(--admin-bg)] border border-[var(--admin-border)] text-[var(--admin-text)] focus:outline-none focus:ring-2 focus:ring-[var(--admin-secondary)]"
                                    />
                                </InputGroup>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <InputGroup label="Pincode" error={form.formState.errors.pincode?.message}>
                                    <input
                                        {...form.register("pincode")}
                                        className="w-full px-3 py-2 rounded-lg bg-[var(--admin-bg)] border border-[var(--admin-border)] text-[var(--admin-text)] focus:outline-none focus:ring-2 focus:ring-[var(--admin-secondary)]"
                                    />
                                </InputGroup>
                                <InputGroup label="Country" error={form.formState.errors.country?.message}>
                                    <input
                                        {...form.register("country")}
                                        className="w-full px-3 py-2 rounded-lg bg-[var(--admin-bg)] border border-[var(--admin-border)] text-[var(--admin-text)] focus:outline-none focus:ring-2 focus:ring-[var(--admin-secondary)]"
                                    />
                                </InputGroup>
                            </div>
                        </div>
                    </Section>
                )}

                {/* Branding Tab */}
                {activeTab === "branding" && (
                    <Section title="Store Branding" description="Upload your store logo and banner">
                        <div className="grid gap-8 md:grid-cols-2">
                            {/* Logo Upload */}
                            <div>
                                <h4 className="text-sm font-medium text-[var(--admin-text)] mb-2">Store Logo</h4>
                                <div className="border border-dashed border-[var(--admin-border)] rounded-xl p-6 text-center">
                                    {vendor?.logo_url ? (
                                        <div className="relative w-32 h-32 mx-auto mb-4">
                                            <Image
                                                src={vendor.logo_url}
                                                alt="Store Logo"
                                                fill
                                                className="object-cover rounded-full"
                                            />
                                            <button
                                                onClick={() => document.getElementById("logo-upload")?.click()}
                                                className="absolute bottom-0 right-0 p-2 bg-[var(--admin-secondary)] rounded-full text-white hover:opacity-90"
                                            >
                                                <Upload className="w-4 h-4" />
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="w-32 h-32 mx-auto mb-4 bg-[var(--admin-bg-secondary)] rounded-full flex items-center justify-center">
                                            <ImageIcon className="w-12 h-12 text-[var(--admin-text-muted)]" />
                                        </div>
                                    )}
                                    <input
                                        type="file"
                                        id="logo-upload"
                                        className="hidden"
                                        accept="image/*"
                                        onChange={handleLogoUpload}
                                        disabled={uploadingLogo}
                                    />
                                    <label
                                        htmlFor="logo-upload"
                                        className={`cursor-pointer inline-flex items-center gap-2 px-4 py-2 bg-[var(--admin-bg)] border border-[var(--admin-border)] rounded-lg text-sm font-medium hover:bg-[var(--admin-bg-secondary)] ${uploadingLogo ? "opacity-50 cursor-not-allowed" : ""}`}
                                    >
                                        {uploadingLogo ? (
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                        ) : (
                                            <Upload className="w-4 h-4" />
                                        )}
                                        {vendor?.logo_url ? "Change Logo" : "Upload Logo"}
                                    </label>
                                    <p className="text-xs text-[var(--admin-text-muted)] mt-2">Recommended: 400x400px</p>
                                </div>
                            </div>

                            {/* Banner Upload */}
                            <div>
                                <h4 className="text-sm font-medium text-[var(--admin-text)] mb-2">Store Banner</h4>
                                <div className="border border-dashed border-[var(--admin-border)] rounded-xl p-6 text-center">
                                    {vendor?.banner_url ? (
                                        <div className="relative w-full h-32 mb-4">
                                            <Image
                                                src={vendor.banner_url}
                                                alt="Store Banner"
                                                fill
                                                className="object-cover rounded-lg"
                                            />
                                            <button
                                                onClick={() => document.getElementById("banner-upload")?.click()}
                                                className="absolute bottom-2 right-2 p-2 bg-[var(--admin-secondary)] rounded-lg text-white hover:opacity-90"
                                            >
                                                <Upload className="w-4 h-4" />
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="w-full h-32 mb-4 bg-[var(--admin-bg-secondary)] rounded-lg flex items-center justify-center">
                                            <ImageIcon className="w-12 h-12 text-[var(--admin-text-muted)]" />
                                        </div>
                                    )}
                                    <input
                                        type="file"
                                        id="banner-upload"
                                        className="hidden"
                                        accept="image/*"
                                        onChange={handleBannerUpload}
                                        disabled={uploadingBanner}
                                    />
                                    <label
                                        htmlFor="banner-upload"
                                        className={`cursor-pointer inline-flex items-center gap-2 px-4 py-2 bg-[var(--admin-bg)] border border-[var(--admin-border)] rounded-lg text-sm font-medium hover:bg-[var(--admin-bg-secondary)] ${uploadingBanner ? "opacity-50 cursor-not-allowed" : ""}`}
                                    >
                                        {uploadingBanner ? (
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                        ) : (
                                            <Upload className="w-4 h-4" />
                                        )}
                                        {vendor?.banner_url ? "Change Banner" : "Upload Banner"}
                                    </label>
                                    <p className="text-xs text-[var(--admin-text-muted)] mt-2">Recommended: 1200x400px</p>
                                </div>
                            </div>
                        </div>
                    </Section>
                )}

                {/* Business Info Tab */}
                {activeTab === "business" && (
                    <Section title="Business Details" description="Legal information about your business">
                        <div className="grid gap-4 md:grid-cols-2">
                            <InputGroup label="Legal Business Name" error={form.formState.errors.business_name?.message}>
                                <input
                                    {...form.register("business_name")}
                                    className="w-full px-3 py-2 rounded-lg bg-[var(--admin-bg)] border border-[var(--admin-border)] text-[var(--admin-text)] focus:outline-none focus:ring-2 focus:ring-[var(--admin-primary)]"
                                />
                            </InputGroup>
                            <div className="hidden md:block"></div>
                            <InputGroup label="GST Number" error={form.formState.errors.gst_number?.message}>
                                <input
                                    {...form.register("gst_number")}
                                    className="w-full px-3 py-2 rounded-lg bg-[var(--admin-bg)] border border-[var(--admin-border)] text-[var(--admin-text)] focus:outline-none focus:ring-2 focus:ring-[var(--admin-primary)]"
                                />
                            </InputGroup>
                            <InputGroup label="PAN Number" error={form.formState.errors.pan_number?.message}>
                                <input
                                    {...form.register("pan_number")}
                                    className="w-full px-3 py-2 rounded-lg bg-[var(--admin-bg)] border border-[var(--admin-border)] text-[var(--admin-text)] focus:outline-none focus:ring-2 focus:ring-[var(--admin-primary)]"
                                />
                            </InputGroup>
                        </div>
                    </Section>
                )}

                {/* Bank Details Tab */}
                {activeTab === "bank" && (
                    <Section title="Bank Account" description="Details for receiving payouts">
                        <div className="grid gap-4 md:grid-cols-2">
                            <InputGroup
                                label="Account Holder Name"
                                error={form.formState.errors.bank_account_holder_name?.message}
                            >
                                <input
                                    {...form.register("bank_account_holder_name")}
                                    className="w-full px-3 py-2 rounded-lg bg-[var(--admin-bg)] border border-[var(--admin-border)] text-[var(--admin-text)] focus:outline-none focus:ring-2 focus:ring-[var(--admin-secondary)]"
                                />
                            </InputGroup>
                            <InputGroup label="Bank Name" error={form.formState.errors.bank_name?.message}>
                                <input
                                    {...form.register("bank_name")}
                                    className="w-full px-3 py-2 rounded-lg bg-[var(--admin-bg)] border border-[var(--admin-border)] text-[var(--admin-text)] focus:outline-none focus:ring-2 focus:ring-[var(--admin-secondary)]"
                                />
                            </InputGroup>
                            <InputGroup label="Account Number" error={form.formState.errors.bank_account_number?.message}>
                                <input
                                    {...form.register("bank_account_number")}
                                    className="w-full px-3 py-2 rounded-lg bg-[var(--admin-bg)] border border-[var(--admin-border)] text-[var(--admin-text)] focus:outline-none focus:ring-2 focus:ring-[var(--admin-secondary)]"
                                />
                            </InputGroup>
                            <InputGroup label="IFSC Code" error={form.formState.errors.bank_ifsc_code?.message}>
                                <input
                                    {...form.register("bank_ifsc_code")}
                                    className="w-full px-3 py-2 rounded-lg bg-[var(--admin-bg)] border border-[var(--admin-border)] text-[var(--admin-text)] focus:outline-none focus:ring-2 focus:ring-[var(--admin-secondary)]"
                                />
                            </InputGroup>
                            <InputGroup label="UPI ID" error={form.formState.errors.bank_upi?.message}>
                                <input
                                    {...form.register("bank_upi")}
                                    className="w-full px-3 py-2 rounded-lg bg-[var(--admin-bg)] border border-[var(--admin-border)] text-[var(--admin-text)] focus:outline-none focus:ring-2 focus:ring-[var(--admin-secondary)]"
                                    placeholder="merchant@paytm or merchant@upi"
                                />
                                <p className="text-xs text-[var(--admin-text-muted)] mt-1">
                                    Enter your UPI ID for receiving payments (e.g., merchant@paytm, merchant@upi)
                                </p>
                            </InputGroup>
                        </div>
                    </Section>
                )}
            </div>
        </div>
    );
}
