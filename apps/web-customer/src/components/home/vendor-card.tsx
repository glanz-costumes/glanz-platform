import Image from "next/image";
import Link from "next/link";
import { Star, MapPin } from "lucide-react";

interface VendorCardProps {
    vendor: {
        id: string;
        store_name: string;
        slug: string;
        logo_url?: string;
        rating_average?: number;
        rating_count?: number;
        description?: string;
    };
}

export function VendorCard({ vendor }: VendorCardProps) {
    return (
        <Link href={`/vendors/${vendor.slug}`} className="group bg-white p-5 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all flex flex-col items-center text-center">
            <div className="w-20 h-20 rounded-full bg-gray-50 border border-gray-100 overflow-hidden mb-4 relative flex items-center justify-center p-2">
                {vendor.logo_url ? (
                    <Image
                        src={vendor.logo_url}
                        alt={vendor.store_name}
                        fill
                        className="object-contain p-2 group-hover:scale-110 transition-transform duration-300"
                    />
                ) : (
                    <span className="text-2xl font-bold text-primary">
                        {vendor.store_name.charAt(0)}
                    </span>
                )}
            </div>
            
            <h3 className="text-base font-bold text-gray-900 group-hover:text-primary transition-colors mb-1">
                {vendor.store_name}
            </h3>
            
            {(vendor.rating_average ?? 0) > 0 && (
                <div className="flex items-center gap-1 mb-2">
                    <div className="flex bg-green-50 px-1.5 py-0.5 rounded text-[10px] font-bold text-green-700 items-center gap-0.5">
                        {vendor.rating_average!.toFixed(1)} <Star size={10} fill="currentColor" />
                    </div>
                    {(vendor.rating_count ?? 0) > 0 && (
                        <span className="text-[9px] text-gray-500">({vendor.rating_count})</span>
                    )}
                </div>
            )}
            
            {vendor.description && (
                <p className="text-gray-500 text-xs line-clamp-2 mb-4 h-8">
                    {vendor.description}
                </p>
            )}
            
            <div className="mt-auto pt-3 border-t border-gray-50 w-full">
                <span className="text-primary text-[10px] font-bold uppercase tracking-wider group-hover:underline">
                    VIEW STORE
                </span>
            </div>
        </Link>
    );
}
