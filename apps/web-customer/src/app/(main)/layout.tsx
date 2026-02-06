/**
 * Main Layout - With header and footer for regular pages
 */

import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { BottomNavbar } from "@/components/bottom-navbar";

export default function MainLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <div className="flex flex-col min-h-screen bg-background">
            <Header />
            {/* Mobile-first: ensure content is not hidden behind fixed bottom nav */}
            <main className="flex-1 pb-20 lg:pb-0">{children}</main>
            <Footer />
            <BottomNavbar />
        </div>
    );
}
