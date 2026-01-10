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
    return (
        <div className="bg-gray-50 rounded-2xl p-6 border border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
                {/* Logo / Avatar */}
                <div className="w-16 h-16 bg-white rounded-full border border-gray-200 flex items-center justify-center overflow-hidden shrink-0">
                    {logo ? (
                        <Image src={logo} alt={name} width={64} height={64} className="object-cover" />
                    ) : (
                        <div className="text-xl font-bold text-primary">{name.charAt(0)}</div>
                    )}
                </div>

                {/* Info */}
                <div>
                    <h3 className="font-bold text-gray-900 text-lg">{name}</h3>
                    {location && <p className="text-xs text-gray-400 mt-1">{location}</p>}
                </div>
            </div>

            {/* Action */}
            {storeSlug && (
                <Link
                    href={`/vendors/${storeSlug}`}
                    className="w-full sm:w-auto text-center px-4 py-2 border border-gray-200 rounded-lg text-sm font-semibold text-gray-700 hover:bg-white hover:border-primary hover:text-primary transition-all bg-white sm:bg-transparent"
                >
                    Visit Store
                </Link>
            )}
        </div>
    );
}
