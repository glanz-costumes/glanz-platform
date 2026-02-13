/**
 * Supabase Storage Utilities
 */

import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Delete a file from a Supabase bucket using its public URL
 * 
 * @param supabase - Supabase client instance
 * @param url - Public URL of the file
 * @param bucket - Storage bucket name (defaults to 'products')
 */
export async function deleteFileFromUrl(
    supabase: SupabaseClient,
    url: string,
    bucket: string = "products"
): Promise<{ success: boolean; error: any }> {
    try {
        if (!url) return { success: true, error: null };

        // Extract path from URL
        // Supabase public URL format: https://[project].supabase.co/storage/v1/object/public/[bucket]/[path]
        const searchString = `/storage/v1/object/public/${bucket}/`;
        const index = url.indexOf(searchString);
        
        if (index === -1) {
            console.warn("Could not find bucket path in URL:", url);
            return { success: false, error: "Invalid storage URL" };
        }

        const path = url.substring(index + searchString.length);
        
        const { error } = await supabase.storage.from(bucket).remove([path]);
        
        if (error) {
            console.error("Error deleting file from storage:", error);
            return { success: false, error };
        }

        return { success: true, error: null };
    } catch (error) {
        console.error("Cleanup error:", error);
        return { success: false, error };
    }
}

/**
 * Batch delete files from Supabase bucket using their public URLs
 */
export async function deleteFilesFromUrls(
    supabase: SupabaseClient,
    urls: string[],
    bucket: string = "products"
): Promise<{ success: boolean; errors: any[] }> {
    const results = await Promise.all(urls.map(url => deleteFileFromUrl(supabase, url, bucket)));
    const errors = results.filter(r => !r.success).map(r => r.error);
    
    return {
        success: errors.length === 0,
        errors
    };
}
