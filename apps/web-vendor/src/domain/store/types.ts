/**
 * Store (My Store) Domain - Type Definitions
 */

export interface VendorProfile {
    id: string;
    store_name: string;
    store_slug: string;
    owner_name: string | null;
    description: string | null;
    logo_url: string | null;
    banner_url: string | null;
    banner_video_url?: string | null;
    business_name: string | null;
    gst_number: string | null;
    pan_number: string | null;
    email: string | null;
    phone: string | null;
    alternate_phone: string | null;
    address_line1: string | null;
    address_line2: string | null;
    city: string | null;
    state: string | null;
    pincode: string | null;
    country: string | null;
    bank_account_number: string | null;
    bank_ifsc_code: string | null;
    bank_account_holder_name: string | null;
    bank_name: string | null;
    bank_upi: string | null;
    status?: string;
}

export type VendorUpdateInput = Partial<VendorProfile>;
