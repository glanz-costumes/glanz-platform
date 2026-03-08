"use server";

import { createServerClient } from "@glanz/supabase-client";
import { cookies } from "next/headers";

export async function uploadReviewImage(formData: FormData) {
    const file = formData.get("file") as File;
    if (!file) {
        return { error: "No file provided" };
    }

    const cookieStore = await cookies();
    const supabase = createServerClient(cookieStore);

    try {
        const { data: authData } = await supabase.auth.getUser();
        const user = authData?.user;

        if (!user) {
            return { error: "Unauthorized" };
        }

        const fileExt = file.name.split(".").pop();
        const fileName = `${user.id}/${crypto.randomUUID()}.${fileExt}`;
        const filePath = `reviews/${fileName}`;

        const { error: uploadError, data } = await supabase.storage
            .from("review-images")
            .upload(filePath, file, {
                cacheControl: "3600",
                upsert: false,
            });

        if (uploadError) {
            console.error("Upload error:", uploadError);
            return { error: "Failed to upload image" };
        }

        const { data: { publicUrl } } = supabase.storage
            .from("review-images")
            .getPublicUrl(filePath);

        return { url: publicUrl };
    } catch (err) {
        console.error("Unexpected upload error:", err);
        return { error: "An unexpected error occurred during upload" };
    }
}
