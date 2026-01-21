"use client";

import { useState } from "react";
import { toast } from "sonner";

export function NewsletterSection() {
    const [email, setEmail] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!email) {
            toast.error("Please enter your email address");
            return;
        }

        setIsSubmitting(true);
        // Simulate API call
        await new Promise((resolve) => setTimeout(resolve, 1000));
        toast.success("Thank you for subscribing!");
        setEmail("");
        setIsSubmitting(false);
    };

    return (
        <section className="pb-4 sm:pb-20">
            <div className="container mx-auto px-4 sm:px-6">
                <div className="relative bg-(--primary) rounded-2xl sm:rounded-3xl overflow-hidden p-6 sm:p-8 md:p-12 lg:p-20">
                    {/* Decorative blur circles */}
                    <div className="absolute top-0 right-0 -mr-16 sm:-mr-20 -mt-16 sm:-mt-20 w-48 sm:w-64 md:w-80 h-48 sm:h-64 md:h-80 bg-white/10 rounded-full blur-3xl" />
                    <div className="absolute bottom-0 left-0 -ml-16 sm:-ml-20 -mb-16 sm:-mb-20 w-48 sm:w-64 md:w-80 h-48 sm:h-64 md:h-80 bg-white/10 rounded-full blur-3xl" />

                    <div className="relative max-w-2xl mx-auto text-center space-y-4 sm:space-y-6 md:space-y-8">
                        <h2 className="text-xl sm:text-2xl md:text-4xl lg:text-5xl xl:text-6xl font-bold text-white">
                            Stay in Style
                        </h2>
                        <p className="text-white/80 text-xs sm:text-sm md:text-base lg:text-lg">
                            Subscribe to our newsletter and get exclusive offers, new arrivals, and style tips delivered to
                            your inbox.
                        </p>
                        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5 sm:gap-3 md:gap-4">
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="Enter your email address"
                                className="flex-1 px-4 sm:px-6 md:px-8 py-3 sm:py-4 md:py-5 rounded-full bg-white/10 border border-white/20 text-white placeholder-white/50 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-white/30 backdrop-blur-md"
                                disabled={isSubmitting}
                            />
                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="bg-white cursor-pointer hover:bg-white/90 text-(--primary) px-6 sm:px-8 md:px-10 py-3 sm:py-4 md:py-5 rounded-full font-bold text-sm sm:text-base transition-all transform shadow-xl shadow-black/10 disabled:opacity-70 disabled:cursor-not-allowed disabled:transform-none whitespace-nowrap sm:hover:text-secondary"
                            >
                                {isSubmitting ? "Subscribing..." : "Subscribe"}
                            </button>
                        </form>
                    </div>
                </div>
            </div>
        </section>
    );
}
