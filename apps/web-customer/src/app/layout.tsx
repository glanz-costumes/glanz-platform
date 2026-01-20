import type { Metadata } from "next";
import { Poppins, Playfair_Display } from "next/font/google";
import "./globals.css";
import { Toaster } from "sonner";
import { QueryClientProvider } from "@/providers/query-provider";
import { AuthSync } from "@/components/auth-sync";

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

export const metadata: Metadata = {
    title: "Glanz Costumes | Premium Costume Collections | Fashion E-commerce",
    description: "Premium Costume Collections - Discover exclusive costumes for every occasion",
    icons: {
        icon: [
            { url: "/favicon.ico", type: "image/svg+xml" },
            { url: "/favicon.ico", sizes: "any" },
        ],
        apple: "/favicon.ico",
        shortcut: "/favicon.ico",
    },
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
                <QueryClientProvider>
                    <AuthSync>
                        {children}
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
            </body>
        </html>
    );
}
