import { createClient } from "@supabase/supabase-js";
import fs from "fs";
import path from "path";

// Manually parse .env.local
try {
    const envPath = path.resolve(process.cwd(), "apps/web-customer/.env.local");
    if (fs.existsSync(envPath)) {
        const envConfig = fs.readFileSync(envPath, "utf-8");
        envConfig.split("\n").forEach((line) => {
            const [key, ...values] = line.split("=");
            if (key && values.length > 0) {
                const val = values
                    .join("=")
                    .trim()
                    .replace(/^["']|["']$/g, "");
                process.env[key.trim()] = val;
            }
        });
    }
} catch (e) {
    console.error("Error loading .env.local", e);
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
    console.error("Missing Supabase credentials");
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function fixStock() {
    // 1. Get all products with variants
    const { data: products, error } = await supabase.from("products").select("id, name, total_stock");

    if (error) {
        console.error("Error fetching products:", error);
        return;
    }

    console.log(`Checking ${products.length} products...`);

    for (const p of products) {
        const { data: variants, error: vError } = await supabase
            .from("product_variants")
            .select("id, stock_quantity")
            .eq("product_id", p.id);

        if (vError) {
            console.error(`  Error fetching variants for ${p.id}:`, vError);
            continue;
        }

        if (variants && variants.length > 0) {
            const sumVariants = variants.reduce((sum, v) => sum + (v.stock_quantity || 0), 0);

            if (p.total_stock !== sumVariants) {
                console.log(
                    `Mismatch found for ${p.name} (${p.id}): Total=${p.total_stock}, Sum=${sumVariants}. Fixing...`
                );

                const { error: updateError } = await supabase
                    .from("products")
                    .update({ total_stock: sumVariants })
                    .eq("id", p.id);

                if (updateError) {
                    console.error(`  Failed to update stock for ${p.id}:`, updateError);
                } else {
                    console.log(`  Fixed.`);
                }
            }
        }
    }
    console.log("Done.");
}

fixStock();
