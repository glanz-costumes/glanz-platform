/**
 * Main Layout - With header and footer for regular pages
 */

import { Header } from "@/components/header";
import { Footer } from "@/components/footer";

export default function MainLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <div className="flex flex-col min-h-screen">
            <Header />
            <main className="flex-1">{children}</main>
            <Footer />
        </div>
    );
}
