"use client";

export function TrustBadges() {
    const badges = [
        {
            icon: (
                <svg className="w-5 h-5 sm:w-6 sm:h-6 md:w-8 md:h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.5}
                        d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                    />
                </svg>
            ),
            title: "Secure Payment",
            description: "100% Secure & Safe",
        },
        {
            icon: (
                <svg className="w-5 h-5 sm:w-6 sm:h-6 md:w-8 md:h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.5}
                        d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4"
                    />
                </svg>
            ),
            title: "Easy Returns",
            description: "7 Days Return Policy",
        },
        {
            icon: (
                <svg className="w-5 h-5 sm:w-6 sm:h-6 md:w-8 md:h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.5}
                        d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
                    />
                </svg>
            ),
            title: "Free Shipping",
            description: "On Orders Over ₹1999",
        },
        {
            icon: (
                <svg className="w-5 h-5 sm:w-6 sm:h-6 md:w-8 md:h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.5}
                        d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                </svg>
            ),
            title: "24/7 Support",
            description: "Dedicated Customer Care",
        },
    ];

    return (
        <section className="py-2.5 sm:py-3 md:py-4 lg:py-6 bg-pink-50 border-y border-gray-100">
            <div className="px-3 sm:px-4 md:px-6">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 sm:gap-3 md:gap-4 lg:gap-8">
                    {badges.map((badge, index) => (
                        <div key={index} className="flex items-center gap-1.5 sm:gap-2 md:gap-3 md:justify-center">
                            <div className="text-[var(--primary)] shrink-0">{badge.icon}</div>
                            <div>
                                <h3 className="font-semibold text-[10px] sm:text-xs md:text-sm lg:text-base text-gray-900">
                                    {badge.title}
                                </h3>
                                <p className="text-[10px] sm:text-xs text-gray-600 hidden sm:block">{badge.description}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
