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
        <section className="py-12 md:py-20 bg-gradient-to-br from-[var(--primary)] to-[var(--primary)]/80">
            <div className="container mx-auto px-6">
                <div className="max-w-3xl mx-auto text-center">
                    <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-4">
                        Stay in Style
                    </h2>
                    <p className="text-lg md:text-xl text-white/90 mb-8">
                        Subscribe to our newsletter and get exclusive offers, new arrivals, and style tips delivered to your inbox.
                    </p>
                    <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-4 max-w-md mx-auto">
                        <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="Enter your email address"
                            className="flex-1 px-6 py-4 rounded-full text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-white/50"
                            disabled={isSubmitting}
                        />
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="px-8 py-4 bg-white text-[var(--primary)] font-semibold rounded-full hover:bg-gray-100 transition-colors disabled:opacity-70 disabled:cursor-not-allowed whitespace-nowrap"
                        >
                            {isSubmitting ? "Subscribing..." : "Subscribe"}
                        </button>
                    </form>
                </div>
            </div>
        </section>
    );
}
