"use server";

import { createServerClient } from "@glanz/supabase-client";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";

export async function toggleReviewApproval(reviewId: string, currentStatus: boolean) {
    const cookieStore = await cookies();
    const supabase = createServerClient(cookieStore);

    try {
        const { error } = await supabase.from("reviews").update({ is_approved: !currentStatus }).eq("id", reviewId);

        if (error) {
            console.error("Error updating review:", error);
            return { error: "Failed to update review status" };
        }

        revalidatePath("/dashboard/reviews");
        return { success: true };
    } catch (err) {
        console.error("Unexpected error:", err);
        return { error: "An unexpected error occurred" };
    }
}
