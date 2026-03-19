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
            {
                protocol: "https",
                hostname: "api.glanzcostumes.com",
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
        deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
        imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
        qualities: [75, 80, 85, 90, 95],
        minimumCacheTTL: 60,
        formats: ['image/webp', 'image/avif'],
    },
    async headers() {
        return [
            {
                source: "/(.*)",
                headers: [
                    {
                        key: "Strict-Transport-Security",
                        value: "max-age=31536000; includeSubDomains; preload",
                    },
                    {
                        key: "Content-Security-Policy",
                         value:"default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' *.supabase.co https://api.glanzcostumes.com https://va.vercel-scripts.com https://checkout.razorpay.com https://cdn.razorpay.com https://vercel.live https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; img-src 'self' data: https:; font-src 'self' https://fonts.gstatic.com; connect-src 'self' *.supabase.co https://api.glanzcostumes.com wss://api.glanzcostumes.com wss://*.supabase.co https://api.razorpay.com https://lumberjack.razorpay.com https://tds.razorpay.com https://vercel.live https://vercel.com https://api.postalpincode.in; frame-src https://api.razorpay.com https://tds.razorpay.com https://vercel.live https://cdn.razorpay.com; media-src 'self' data: https:; frame-ancestors 'none';",
                    },
                    {
                        key: "X-Frame-Options",
                        value: "DENY",
                    },
                    {
                        key: "X-Content-Type-Options",
                        value: "nosniff",
                    },
                    {
                        key: "Referrer-Policy",
                        value: "strict-origin-when-cross-origin",
                    },
                    {
                        key: "Permissions-Policy",
                        value: "camera=(), microphone=(), geolocation=()",
                    },
                ],
            },
        ];
    },
};

export default nextConfig;
