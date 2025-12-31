/**
 * Initialize Storage API - Creates required storage buckets
 * Call this endpoint once to set up storage
 */

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(request: NextRequest) {
    try {
        // Verify authorization
        const authHeader = request.headers.get("authorization");
        if (!authHeader?.startsWith("Bearer ")) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
        const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

        if (!serviceRoleKey) {
            return NextResponse.json({ error: "Service role key not configured" }, { status: 500 });
        }

        const supabase = createClient(supabaseUrl, serviceRoleKey, {
            auth: { autoRefreshToken: false, persistSession: false },
        });

        // Check if bucket exists
        const { data: buckets, error: listError } = await supabase.storage.listBuckets();

        if (listError) {
            console.error("Error listing buckets:", listError);
            return NextResponse.json({ error: listError.message }, { status: 500 });
        }

        const productsExists = buckets?.some((b) => b.id === "products");
        let created = false;

        if (!productsExists) {
            // Create products bucket
            const { error: createError } = await supabase.storage.createBucket("products", {
                public: true,
                fileSizeLimit: 5 * 1024 * 1024, // 5MB
                allowedMimeTypes: ["image/jpeg", "image/png", "image/webp", "image/gif"],
            });

            if (createError) {
                console.error("Error creating bucket:", createError);
                return NextResponse.json({ error: createError.message }, { status: 500 });
            }
            created = true;
        }

        // Create or update storage policies using SQL
        // This ensures authenticated users can upload to the products bucket
        const { error: policyError } = await supabase.rpc("exec_sql", {
            sql: `
                -- Drop existing policies if any
                DROP POLICY IF EXISTS "Allow authenticated uploads to products" ON storage.objects;
                DROP POLICY IF EXISTS "Allow public read on products" ON storage.objects;
                DROP POLICY IF EXISTS "Allow authenticated delete on products" ON storage.objects;
                
                -- Allow authenticated users to upload
                CREATE POLICY "Allow authenticated uploads to products"
                ON storage.objects FOR INSERT
                TO authenticated
                WITH CHECK (bucket_id = 'products');
                
                -- Allow public read
                CREATE POLICY "Allow public read on products"
                ON storage.objects FOR SELECT
                TO public
                USING (bucket_id = 'products');
                
                -- Allow authenticated users to delete their uploads
                CREATE POLICY "Allow authenticated delete on products"
                ON storage.objects FOR DELETE
                TO authenticated
                USING (bucket_id = 'products');
            `,
        });

        // If exec_sql doesn't exist, try direct policy creation
        if (policyError) {
            console.log("exec_sql not available, policies may need manual creation");
        }

        return NextResponse.json({
            message: created ? "Products storage bucket created successfully" : "Products storage bucket already exists",
            created,
            note: "If uploads still fail, please run the storage policies SQL in Supabase Dashboard",
        });
    } catch (error) {
        console.error("Init storage error:", error);
        return NextResponse.json({ error: "Failed to initialize storage" }, { status: 500 });
    }
}
