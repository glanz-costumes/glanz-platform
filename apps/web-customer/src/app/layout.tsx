import type { Metadata, Viewport } from "next";
import { Poppins, Playfair_Display } from "next/font/google";
import "./globals.css";
import { Toaster } from "sonner";
import { QueryClientProvider } from "@/providers/query-provider";
import { AuthSync } from "@/components/auth-sync";
import { ErrorBoundary } from "@/components/error-boundary";
import { WebVitals } from "@/components/web-vitals";
import { AppProviders } from "@/providers/app-providers";

const poppins = Poppins({
    variable: "--font-poppins",
    subsets: ["latin"],
    weight: ["300", "400", "500", "600", "700"],
});

const playfairDisplay = Playfair_Display({
    variable: "--font-playfair-display",
    subsets: ["latin"],
    weight: ["400", "500", "600", "700", "800", "900"],
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://glanz-costumes.vercel.app";

export const metadata: Metadata = {
    metadataBase: new URL(siteUrl),
    title: "Glanz Costumes | Premium Costume Collections | Fashion E-commerce",
    description: "Premium Costume Collections - Discover exclusive costumes for every occasion",
    manifest: "/manifest.json",
    alternates: {
        canonical: "/",
    },
    icons: {
        icon: [
            { url: "/favicon.ico", type: "image/svg+xml" },
            { url: "/favicon.ico", sizes: "any" },
        ],
        apple: "/favicon.ico",
        shortcut: "/favicon.ico",
    },
};

export const viewport: Viewport = {
    width: "device-width",
    initialScale: 1,
    maximumScale: 1,
    viewportFit: "cover",
    themeColor: "#FFFFFF",
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en">
            <body
                className={`${poppins.variable} ${playfairDisplay.variable} font-sans cursor-default antialiased bg-background`}
            >
                <ErrorBoundary>
                    <QueryClientProvider>
                        <AuthSync>
                            <a 
                                href="#main-content" 
                                className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:leading-none focus:left-4 focus:z-[100] focus:bg-primary focus:text-white focus:px-4 focus:py-2 focus:rounded-lg focus:shadow-xl focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
                            >
                                Skip to main content
                            </a>
                            <main id="main-content" className="min-h-screen">
                                <AppProviders>
                                    {children}
                                </AppProviders>
                            </main>
                            <Toaster
                                position="top-right"
                                richColors
                                duration={1000}
                                toastOptions={{
                                    style: {
                                        background: "var(--background)",
                                        color: "var(--foreground)",
                                        border: "1px solid #e5e7eb",
                                    },
                                    classNames: {
                                        toast: "group toast group-[.toaster]:bg-[var(--background)] group-[.toaster]:text-[var(--foreground)] group-[.toaster]:border-gray-200 group-[.toaster]:shadow-lg",
                                        description: "group-[.toast]:text-gray-500",
                                        actionButton: "group-[.toast]:bg-[var(--primary)] group-[.toast]:text-white",
                                        cancelButton: "group-[.toast]:bg-gray-100 group-[.toast]:text-gray-500",
                                    },
                                }}
                            />
                        </AuthSync>
                    </QueryClientProvider>
                    <WebVitals />
                </ErrorBoundary>
            </body>
        </html>
    );
}
