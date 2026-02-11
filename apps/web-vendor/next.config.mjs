/** @type {import('next').NextConfig} */
const nextConfig = {
  env: {
    GMAIL_USER: process.env.GMAIL_USER,
    GMAIL_APP_PASSWORD: process.env.GMAIL_APP_PASSWORD,
    GMAIL_FROM_EMAIL: process.env.GMAIL_FROM_EMAIL,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "dekelkpmdmskcewkwmqb.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],
    // Enable image optimization
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 60,
  },
  // Performance optimizations
  compress: true,
  poweredByHeader: false,
  // Optimize production builds
  productionBrowserSourceMaps: false,
  // Experimental features for better performance
  experimental: {
    optimizePackageImports: ["lucide-react", "@tanstack/react-query"],
  },
  // Turbopack configuration (Next.js 16 uses Turbopack by default)
  turbopack: {},
  // Webpack configuration for pdfkit font files (only used when --webpack flag is used)
  webpack: (config, { isServer }) => {
    if (isServer) {
      // Fix for pdfkit font files - ensure fs is available
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        path: false,
      };
      // Add externals to prevent bundling issues
      config.externals = config.externals || [];
      config.externals.push({
        canvas: "commonjs canvas",
      });
    }
    return config;
  },
};

export default nextConfig;
