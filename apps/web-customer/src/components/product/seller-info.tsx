"use client";

import Image from "next/image";

interface SellerInfoProps {
    name: string;
    logo?: string;
    location?: string;
    storeSlug?: string;
}

export function SellerInfo({ name, logo, location = "Kerala, India" }: SellerInfoProps) {
    return (
        <div className="flex items-center gap-3 py-3 border-t border-gray-100">
            {/* Small Avatar */}
            <div className="w-10 h-10 rounded-full bg-gray-50 border border-gray-100 flex items-center justify-center overflow-hidden shrink-0">
                {logo ? (
                    <Image src={logo} alt={name} width={40} height={40} className="object-cover" />
                ) : (
                    <span className="text-sm font-semibold text-primary">{name.charAt(0)}</span>
                )}
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                    <span className="text-xs text-gray-400">Sold by</span>
                    <span className="text-sm font-medium text-gray-900 truncate">{name}</span>
                </div>
                {location && <p className="text-xs text-gray-400">{location}</p>}
            </div>
        </div>
    );
}
