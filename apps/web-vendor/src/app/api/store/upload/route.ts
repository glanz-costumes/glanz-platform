/**
 * Store Upload API - Vendor Logo and Banner Uploads
 * POST /api/store/upload - Upload logo or banner image
 */

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

// Allowed image types
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

// Create admin client for server-side operations
function createAdminClient() {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
    return createClient(supabaseUrl, serviceRoleKey, {
        auth: { autoRefreshToken: false, persistSession: false },
    });
}

/**
 * Get vendor ID from authenticated user
 */
async function getVendorId(supabase: ReturnType<typeof createAdminClient>, userId: string) {
    // First check if user is vendor owner
    const { data: vendor } = await supabase.from("vendors").select("id").eq("user_id", userId).single();
    if (vendor) return vendor.id;

    // Check vendor_members (for team members)
    const { data: membership } = await supabase.from("vendor_members").select("vendor_id").eq("user_id", userId).single();
    return membership?.vendor_id || null;
}

/**
 * POST /api/store/upload - Upload logo or banner
 * Body: multipart/form-data with 'file' and 'type' (logo | banner)
 */
export async function POST(request: NextRequest) {
    try {
        const supabase = createAdminClient();

        // Auth check
        const authHeader = request.headers.get("authorization");
        if (!authHeader?.startsWith("Bearer ")) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const token = authHeader.substring(7);
        const {
            data: { user },
            error: authError,
        } = await supabase.auth.getUser(token);

        if (authError || !user) {
            return NextResponse.json({ error: "Invalid token" }, { status: 401 });
        }

        // Get vendor ID
        const vendorId = await getVendorId(supabase, user.id);
        if (!vendorId) {
            return NextResponse.json({ error: "Vendor not found" }, { status: 404 });
        }

        // Parse multipart form data
        const formData = await request.formData();
        const file = formData.get("file") as File | null;
        const uploadType = formData.get("type") as string | null;

        // Validate upload type
        if (!uploadType || !["logo", "banner"].includes(uploadType)) {
            return NextResponse.json({ error: "Invalid upload type. Must be 'logo' or 'banner'" }, { status: 400 });
        }

        // Validate file exists
        if (!file) {
            return NextResponse.json({ error: "No file provided" }, { status: 400 });
        }

        // Validate file type
        if (!ALLOWED_TYPES.includes(file.type)) {
            return NextResponse.json({ error: "Invalid file type. Allowed: JPEG, PNG, WebP" }, { status: 400 });
        }

        // Validate file size
        if (file.size > MAX_FILE_SIZE) {
            return NextResponse.json({ error: "File too large. Maximum size is 5MB" }, { status: 400 });
        }

        // Get file extension
        const fileExt = file.name.split(".").pop()?.toLowerCase() || "jpg";
        const fileName = `${vendorId}/${uploadType}.${fileExt}`;

        // Convert File to ArrayBuffer then to Buffer for upload
        const arrayBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        // Upload to Supabase Storage
        const { error: uploadError } = await supabase.storage.from("vendors").upload(fileName, buffer, {
            contentType: file.type,
            upsert: true, // Overwrite existing file
        });

        if (uploadError) {
            console.error("Upload error:", uploadError);
            return NextResponse.json({ error: "Failed to upload file" }, { status: 500 });
        }

        // Get public URL
        const {
            data: { publicUrl },
        } = supabase.storage.from("vendors").getPublicUrl(fileName);

        // Update vendor record with new URL
        const updateField = uploadType === "logo" ? "logo_url" : "banner_url";
        const { error: updateError } = await supabase
            .from("vendors")
            .update({ [updateField]: publicUrl })
            .eq("id", vendorId);

        if (updateError) {
            console.error("Database update error:", updateError);
            return NextResponse.json({ error: "File uploaded but failed to update profile" }, { status: 500 });
        }

        return NextResponse.json({
            success: true,
            url: publicUrl,
            type: uploadType,
        });
    } catch (error) {
        console.error("Store upload API error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}
