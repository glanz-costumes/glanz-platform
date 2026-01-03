"use client";

import Link from "next/link";

export function Footer() {
    return (
        <footer className="bg-white border-t border-gray-100 pt-20 pb-10 text-gray-500">
            <div className="container mx-auto px-6">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-12 lg:gap-16 mb-16">
                    {/* Brand */}
                    <div className="space-y-6">
                        <Link href="/" className="flex items-center gap-2 group">
                            <div className="w-10 h-10 rounded-lg bg-[var(--primary)] flex items-center justify-center text-white font-bold text-xl shadow-lg group-hover:shadow-[var(--primary)]/30 transition-shadow">
                                G
                            </div>
                            <span className="font-bold text-2xl tracking-tighter text-gray-900">Glanz</span>
                        </Link>
                        <p className="text-sm leading-relaxed text-gray-600">
                            Redefining style with a commitment to quality and elegance. Your premium destination for
                            fashion.
                        </p>
                        <div className="flex gap-4">
                            {/* Social Placeholders */}
                            {[1, 2, 3].map((i) => (
                                <a
                                    key={i}
                                    href="#"
                                    className="w-8 h-8 rounded-full bg-gray-50 flex items-center justify-center hover:bg-[var(--primary)] hover:text-white transition-all duration-300"
                                >
                                    <span className="text-xs">IG</span>
                                </a>
                            ))}
                        </div>
                    </div>

                    {/* Quick Links */}
                    <div>
                        <h3 className="font-bold text-gray-900 mb-6 tracking-wide uppercase text-sm">Shop</h3>
                        <ul className="space-y-4 text-sm">
                            {["New Arrivals", "Men", "Women", "Accessories", "Sale"].map((item) => (
                                <li key={item}>
                                    <Link
                                        href={`/${item.toLowerCase().replace(" ", "-")}`}
                                        className="hover:text-[var(--primary)] transition-colors block transform hover:translate-x-1 duration-200"
                                    >
                                        {item}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Customer Service */}
                    <div>
                        <h3 className="font-bold text-gray-900 mb-6 tracking-wide uppercase text-sm">Support</h3>
                        <ul className="space-y-4 text-sm">
                            {["Track Order", "Returns & Exchanges", "Shipping Policy", "Contact Us", "FAQ"].map((item) => (
                                <li key={item}>
                                    <Link
                                        href={`/${item.toLowerCase().replace(/ & /g, "-").replace(/ /g, "-")}`}
                                        className="hover:text-[var(--primary)] transition-colors block transform hover:translate-x-1 duration-200"
                                    >
                                        {item}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Newsletter */}
                    <div>
                        <h3 className="font-bold text-gray-900 mb-6 tracking-wide uppercase text-sm">Stay Updated</h3>
                        <p className="text-sm mb-6 text-gray-600">Subscribe for exclusive offers and style updates.</p>
                        <form className="space-y-3">
                            <input
                                type="email"
                                placeholder="Enter your email"
                                className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20 focus:border-[var(--primary)] transition-all text-sm placeholder:text-gray-400"
                            />
                            <button
                                type="submit"
                                className="w-full px-6 py-3 bg-[var(--primary)] text-white text-sm font-bold rounded-xl hover:shadow-lg hover:shadow-[var(--primary)]/30 hover:-translate-y-0.5 transition-all duration-300"
                            >
                                Subscribe
                            </button>
                        </form>
                    </div>
                </div>

                <div className="border-t border-gray-100 pt-8 flex flex-col md:flex-row justify-between items-center text-xs text-gray-400">
                    <p>&copy; {new Date().getFullYear()} Glanz Platform. All rights reserved.</p>
                    <div className="flex gap-8 mt-4 md:mt-0">
                        <Link href="/privacy" className="hover:text-[var(--primary)] transition-colors">
                            Privacy Policy
                        </Link>
                        <Link href="/terms" className="hover:text-[var(--primary)] transition-colors">
                            Terms of Service
                        </Link>
                        <Link href="/accessibility" className="hover:text-[var(--primary)] transition-colors">
                            Accessibility
                        </Link>
                    </div>
                </div>
            </div>
        </footer>
    );
}
