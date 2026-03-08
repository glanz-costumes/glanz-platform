import Link from "next/link";
import { GoBackButton } from "@/components/go-back-button";
import { Header } from "@/components/header";

export const metadata = {
    title: "404 - Page Not Found",
};

export default function NotFound() {
    return (
        <>
            <Header />
            <div className="min-h-[80vh] flex flex-col items-center justify-center p-4 text-center bg-background">
                {/* 404 Heading */}
                <h1 className="text-[120px] sm:text-[180px] md:text-[220px] font-black text-[#2b348f] leading-none mb-2 select-none">
                    404
                </h1>

                {/* Subheading */}
                <h2 className="text-2xl sm:text-3xl md:text-4xl font-normal text-gray-900 mb-6 font-sans">
                    Page Not Found
                </h2>

                {/* Description */}
                <p className="text-gray-500 max-w-[500px] mx-auto mb-10 text-sm sm:text-base leading-relaxed font-light">
                    The page you are looking for might have been removed, had its name changed, or is temporarily
                    unavailable.
                </p>

                {/* Actions */}
                <div className="flex flex-col sm:flex-row items-center gap-6 sm:gap-8">
                    <Link
                        href="/"
                        className="bg-[#e11d48] text-white px-10 py-3.5 rounded-full font-bold shadow-lg hover:shadow-xl hover:bg-[#be123c] transition-all hover:-translate-y-0.5 text-sm sm:text-base uppercase tracking-wide"
                    >
                        Return to Home
                    </Link>

                    <GoBackButton className="text-gray-500 cursor-pointer underline underline-offset-4 hover:text-gray-800 text-sm font-medium transition-colors" />
                </div>

                {/* Decorative Dots */}
                <div className="mt-20 flex gap-3 h-8 items-end">
                    <div
                        className="w-2.5 h-2.5 rounded-full bg-primary animate-deep-bounce"
                        style={{ animationDelay: "0s" }}
                    ></div>
                    <div
                        className="w-2.5 h-2.5 rounded-full bg-secondary animate-deep-bounce"
                        style={{ animationDelay: "0.10s" }}
                    ></div>
                    <div
                        className="w-2.5 h-2.5 rounded-full bg-primary animate-deep-bounce"
                        style={{ animationDelay: "0.20s" }}
                    ></div>
                </div>
            </div>
        </>
    );
}
