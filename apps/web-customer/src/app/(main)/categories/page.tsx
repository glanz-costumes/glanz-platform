import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getCategories } from "@glanz/supabase-client";
import { CategoryInfiniteList } from "./category-infinite-list";
import type { Metadata } from "next";

const PAGE_SIZE = 24;
const PUBLIC_SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://glanzcostumes.com";

// ISR: Revalidate every 10 minutes — categories rarely change
export const revalidate = 600;

export const metadata: Metadata = {
    title: "All Categories | Glanz Costumes",
    description: "Browse all costume categories at Glanz Costumes. Find traditional wear, accessories, men's and women's collections, and more.",
    alternates: {
        canonical: "/categories",
    },
    openGraph: {
        type: "website",
        title: "All Categories | Glanz Costumes",
        description: "Browse all costume categories at Glanz Costumes.",
        url: `${PUBLIC_SITE_URL}/categories`,
    },
};

export default async function CategoriesPage() {
    const cookieStore = await cookies();

    const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
        cookies: {
            getAll() {
                return cookieStore.getAll();
            },
            setAll(cookiesToSet) {
                try {
                    cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
                } catch {
                    // The `setAll` method was called from a Server Component.
                    // This can be ignored if you have middleware refreshing
                    // user sessions.
                }
            },
        },
    });

    const { data: initialCategories } = await getCategories(supabase, null, undefined, PAGE_SIZE, 0, "product_count");

    // Schema.org structured data for category listing
    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        "name": "All Categories | Glanz Costumes",
        "description": "Browse all costume categories at Glanz Costumes.",
        "url": `${PUBLIC_SITE_URL}/categories`,
        "mainEntity": {
            "@type": "ItemList",
            "itemListElement": (initialCategories || []).map((cat: any, index: number) => ({
                "@type": "ListItem",
                "position": index + 1,
                "name": cat.name,
                "url": `${PUBLIC_SITE_URL}/products?category=${cat.slug}`,
            })),
        },
    };

    return (
        <main className="min-h-screen bg-background">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />
            <CategoryInfiniteList initialCategories={initialCategories || []} />
        </main>
    );
}
