"use client";

import Image from "next/image";
import Link from "next/link";

interface SellerInfoProps {
    name: string;
    logo?: string;
    rating: number;
    totalSales?: string;
    location?: string;
    storeSlug?: string;
}

export function SellerInfo({ name, logo, rating, totalSales = "1k+", location = "Kerala, India", storeSlug }: SellerInfoProps) {
    return (
        <div className="bg-gray-50 rounded-2xl p-6 border border-gray-100 flex items-center justify-between">
            <div className="flex items-center gap-4">
                {/* Logo / Avatar */}
                <div className="w-16 h-16 bg-white rounded-full border border-gray-200 flex items-center justify-center overflow-hidden shrink-0">
                    {logo ? (
                        <Image src={logo} alt={name} width={64} height={64} className="object-cover" />
                    ) : (
                        <div className="text-xl font-bold text-[var(--primary)]">{name.charAt(0)}</div>
                    )}
                </div>

                {/* Info */}
                <div>
                    <h3 className="font-bold text-gray-900 text-lg">{name}</h3>
                    {/* <div className="flex items-center gap-3 text-sm text-gray-500 mt-1">
                        <div className="flex items-center gap-1">
                            <svg className="w-4 h-4 text-yellow-500 fill-current" viewBox="0 0 20 20">
                                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                            </svg>
                            <span className="font-medium text-gray-900">{rating}</span>
                        </div>
                        <span>•</span>
                        <span>{totalSales} Sales</span>
                    </div> */}
                    {location && <p className="text-xs text-gray-400 mt-1">{location}</p>}
                </div>
            </div>

            {/* Action */}
            {storeSlug && (
                <Link
                    href={`/vendors/${storeSlug}`}
                    className="hidden sm:block px-4 py-2 border border-gray-200 rounded-lg text-sm font-semibold text-gray-700 hover:bg-white hover:border-[var(--primary)] hover:text-[var(--primary)] transition-all"
                >
                    Visit Store
                </Link>
            )}
        </div>
    );
}
