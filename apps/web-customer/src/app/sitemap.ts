import { MetadataRoute } from 'next';
import { createClient } from "@supabase/supabase-js";

/**
 * Dynamic Sitemap Generation
 * Generates sitemap.xml for SEO crawlability.
 * Includes: static pages, all active products, all active categories.
 */

const DOMAIN = 'https://glanz-costumes.vercel.app';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || DOMAIN;

    if (!supabaseUrl || !anonKey) {
        return [];
    }

    const supabase = createClient(supabaseUrl, anonKey);

    // Fetch all active categories and products in parallel
    const [categoriesResult, productsResult] = await Promise.all([
        supabase
            .from('categories')
            .select('slug, updated_at')
            .eq('is_active', true),
        supabase
            .from('products')
            .select('slug, updated_at')
            .eq('is_active', true)
            .eq('is_deleted', false),
    ]);

    const categories = categoriesResult.data || [];
    const products = productsResult.data || [];

    // Static pages
    const staticRoutes: MetadataRoute.Sitemap = [
        {
            url: siteUrl,
            lastModified: new Date(),
            changeFrequency: 'daily',
            priority: 1,
        },
        {
            url: `${siteUrl}/products`,
            lastModified: new Date(),
            changeFrequency: 'daily',
            priority: 0.9,
        },
        {
            url: `${siteUrl}/categories`,
            lastModified: new Date(),
            changeFrequency: 'weekly',
            priority: 0.8,
        },
        {
            url: `${siteUrl}/search`,
            lastModified: new Date(),
            changeFrequency: 'weekly',
            priority: 0.6,
        },
    ];

    // Category pages
    const categoryEntries: MetadataRoute.Sitemap = categories.map((category) => ({
        url: `${siteUrl}/products?category=${category.slug}`,
        lastModified: category.updated_at || new Date(),
        changeFrequency: 'weekly',
        priority: 0.8,
    }));

    // Product detail pages
    const productEntries: MetadataRoute.Sitemap = products.map((product) => ({
        url: `${siteUrl}/products/${product.slug}`,
        lastModified: product.updated_at || new Date(),
        changeFrequency: 'daily',
        priority: 0.7,
    }));

    return [...staticRoutes, ...categoryEntries, ...productEntries];
}
