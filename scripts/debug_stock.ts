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

async function checkStock() {
    const { data: products, error } = await supabase
        .from("products")
        .select("id, name, total_stock, track_inventory, is_active, created_at")
        .ilike("name", "%fdgdf%");

    if (error) {
        console.error("Error fetching products:", error);
        return;
    }

    console.log("Found products matching 'fdgdf':", products.length);
    for (const p of products) {
        console.log(`Product: ${p.name} (${p.id})`);
        console.log(`  Total Stock: ${p.total_stock}`);
        console.log(`  Track Inventory: ${p.track_inventory}`);

        const { data: variants, error: vError } = await supabase
            .from("product_variants")
            .select("id, name, stock_quantity")
            .eq("product_id", p.id);

        if (vError) {
            console.error("  Error fetching variants:", vError);
        } else {
            console.log(`  Variants: ${variants.length}`);
            let sumVariants = 0;
            variants.forEach((v) => {
                console.log(`    Variant: ${v.name || "unnamed"} (${v.id}) - Stock: ${v.stock_quantity}`);
                sumVariants += v.stock_quantity || 0;
            });
            console.log(`  Sum of Variant Stocks: ${sumVariants}`);
        }
    }
}

checkStock();
