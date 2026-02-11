"use client";

import Link from "next/link";
import { useState, useEffect } from "react";

interface PublicSettings {
    announcement: {
        enabled: boolean;
        text: string;
        link: string;
    };
    free_shipping: {
        enabled: boolean;
        min_amount: number;
        text: string;
    };
}

export function UtilityBar() {
    const [showClickCollect, setShowClickCollect] = useState(false);
    const [settings, setSettings] = useState<PublicSettings | null>(null);

    useEffect(() => {
        fetch("/api/settings/public")
            .then((res) => res.json())
            .then((data) => setSettings(data))
            .catch(() => {});
    }, []);

    // Compute free shipping display text
    const freeShippingText = settings?.free_shipping?.enabled
        ? (settings.free_shipping.text || "Free Shipping on orders above ₹{amount}").replace(
              "{amount}",
              String(settings.free_shipping.min_amount || 999)
          )
        : "Free Shipping";

    const showFreeShipping = settings?.free_shipping?.enabled ?? true;

    return (
        <>
            {/* Announcement Bar */}
            {settings?.announcement?.enabled && settings.announcement.text && (
                <div className="bg-primary text-white text-center text-xs sm:text-sm py-2 px-4">
                    {settings.announcement.link ? (
                        <Link
                            href={settings.announcement.link}
                            className="hover:underline transition-colors"
                        >
                            {settings.announcement.text}
                        </Link>
                    ) : (
                        <span>{settings.announcement.text}</span>
                    )}
                </div>
            )}

            {/* Utility Bar */}
            <div className="hidden lg:block bg-black text-white text-xs">
                <div className="container mx-auto px-4 lg:px-6">
                    <div className="flex items-center justify-between py-2.5">
                        {/* Left Side */}
                        <div className="flex items-center gap-6">
                            {showFreeShipping && (
                                <Link href="/shipping" className="flex items-center gap-1.5 hover:text-gray-300 transition-colors">
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2}
                                            d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4"
                                        />
                                    </svg>
                                    <span>{freeShippingText}</span>
                                </Link>
                            )}
                            <div className="relative">
                                <button
                                    onClick={() => setShowClickCollect(!showClickCollect)}
                                    className="flex items-center gap-1.5 hover:text-gray-300 transition-colors"
                                >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2}
                                            d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
                                        />
                                    </svg>
                                    <span>Click & Collect</span>
                                </button>
                                {showClickCollect && (
                                    <div className="absolute top-full left-0 mt-2 w-80 bg-white text-gray-900 p-4 rounded-lg shadow-xl z-50 border border-gray-200">
                                        <p className="text-sm mb-2">Order Online And Collect at a Store Of Your Choice For Free.</p>
                                        <Link href="/click-collect" className="text-sm text-(--primary) hover:underline font-medium">
                                            Learn more
                                        </Link>
                                    </div>
                                )}
                            </div>
                            <Link href="/return" className="flex items-center gap-1.5 hover:text-gray-300 transition-colors">
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
                                    />
                                </svg>
                                <span>Return To Store</span>
                            </Link>
                        </div>

                        {/* Right Side */}
                        <div className="flex items-center gap-6">
                            <Link href="/delivery" className="flex items-center gap-1.5 hover:text-gray-300 transition-colors">
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                                    />
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                </svg>
                                <span>Delivering To</span>
                            </Link>
                            <Link href="/apps" className="hover:text-gray-300 transition-colors">
                                Download Our Apps
                            </Link>
                            <Link href="/store-locator" className="hover:text-gray-300 transition-colors">
                                Store Locator
                            </Link>
                            <div className="h-4 w-px bg-white/30"></div>
                            <Link href="/help" className="hover:text-gray-300 transition-colors">
                                Help
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
