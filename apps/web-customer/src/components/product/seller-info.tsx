"use client";

import Image from "next/image";
import Link from "next/link";

interface SellerInfoProps {
    name: string;
    logo?: string;
    location?: string;
    storeSlug?: string;
}

export function SellerInfo({ name, logo, location = "Kerala, India", storeSlug }: SellerInfoProps) {
    const storeLink = storeSlug ? `/vendors/${storeSlug}` : "#";

    return (
        <div className="bg-white rounded-2xl p-4 border border-neutral-100 shadow-sm hover:shadow-md transition-all duration-300">
            <div className="flex items-center gap-4">
                {/* Small Avatar */}
                <Link
                    href={storeLink}
                    className="w-12 h-12 rounded-full bg-neutral-50 border border-neutral-100 flex items-center justify-center overflow-hidden shrink-0 hover:border-primary/30 transition-colors"
                >
                    {logo ? (
                        <Image src={logo} alt={name} width={48} height={48} className="object-cover" />
                    ) : (
                        <span className="text-lg font-bold text-primary">{name.charAt(0)}</span>
                    )}
                </Link>

                {/* Info */}
                <div className="flex-1 min-w-0">
                    <div className="flex flex-col">
                        <span className="text-[10px] uppercase tracking-widest font-bold text-neutral-400 mb-0.5">Sold by</span>
                        <Link href={storeLink} className="text-sm sm:text-base font-bold text-gray-900 truncate hover:text-primary transition-colors inline-block">
                            {name}
                        </Link>
                    </div>
                    {location && (
                        <div className="flex items-center gap-1 mt-0.5">
                            <svg className="w-3 h-3 text-neutral-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                            </svg>
                            <p className="text-xs text-neutral-500 font-medium">{location}</p>
                        </div>
                    )}
                </div>

                <Link 
                    href={storeLink}
                    className="hidden sm:flex items-center justify-center p-2 rounded-full bg-primary/5 text-primary hover:bg-primary hover:text-white transition-all duration-300"
                >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                </Link>
            </div>
        </div>
    );
}
