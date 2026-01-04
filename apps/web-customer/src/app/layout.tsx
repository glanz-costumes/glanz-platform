import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { Toaster } from "sonner";

const geistSans = Geist({
    variable: "--font-geist-sans",
    subsets: ["latin"],
});

const geistMono = Geist_Mono({
    variable: "--font-geist-mono",
    subsets: ["latin"],
});

export const metadata: Metadata = {
    title: "Glanz Platform | Premium Fashion Store | Fashion E-commerce",
    description: "Premium Fashion Store",
    icons: {
        icon: "/logo.svg",
    },
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en">
            <body className={`${geistSans.variable} ${geistMono.variable} antialiased flex flex-col min-h-screen`}>
                <Header />
                <main className="flex-1">{children}</main>
                <Footer />
                <Toaster
                    position="top-right"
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
                            error: "!text-red-600 !border-red-100 !bg-red-50",
                        },
                    }}
                />
            </body>
        </html>
    );
}
