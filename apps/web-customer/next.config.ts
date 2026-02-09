import type { NextConfig } from "next";

const nextConfig: NextConfig = {
    images: {
        // In development, skip Next.js image optimization to avoid
        // \"resolved to private ip\" errors with Supabase storage.
        unoptimized: process.env.NODE_ENV === "development",
        remotePatterns: [
            {
                protocol: "https",
                hostname: "*.supabase.co",
                pathname: "/storage/v1/object/public/**",
            },
            // Local Supabase storage (when using `supabase start` in development)
            {
                protocol: "http",
                hostname: "127.0.0.1",
                pathname: "/storage/v1/object/public/**",
            },
            {
                protocol: "http",
                hostname: "localhost",
                pathname: "/storage/v1/object/public/**",
            },
            {
                protocol: "https",
                hostname: "images.unsplash.com",
            },
            {
                protocol: "https",
                hostname: "via.placeholder.com",
            },
        ],
        qualities: [60, 75, 90, 95],
    },
};

export default nextConfig;
