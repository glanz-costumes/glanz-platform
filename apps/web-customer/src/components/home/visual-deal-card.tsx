import Link from "next/link";
import Image from "next/image";

interface VisualDealCardProps {
    title: string;
    image: string;
    href: string;
    discount?: string;
    brand?: string;
    brandLogo?: string;
}

export function VisualDealCard({ title, image, href, discount, brand, brandLogo }: VisualDealCardProps) {
    return (
        <Link 
            href={href}
            className="relative block aspect-[3/4] rounded-lg overflow-hidden group shadow-md"
        >
            {/* Film Strip Frame Effect */}
            <div className="absolute inset-0 border-[6px] border-white/90 z-10 pointer-events-none" />
            <div className="absolute top-0 inset-x-0 h-4 flex justify-around items-center z-20 opacity-40">
                {[...Array(5)].map((_, i) => (
                    <div key={i} className="w-2 h-1 bg-black/40 rounded-sm" />
                ))}
            </div>
            <div className="absolute bottom-0 inset-x-0 h-4 flex justify-around items-center z-20 opacity-40">
                {[...Array(5)].map((_, i) => (
                    <div key={i} className="w-2 h-1 bg-black/40 rounded-sm" />
                ))}
            </div>

            {/* REC Indicator */}
            <div className="absolute top-3 left-3 z-30 flex items-center gap-1">
                <div className="w-1.5 h-1.5 rounded-full bg-red-600 animate-pulse" />
                <span className="text-[7px] font-bold text-white uppercase tracking-tighter">REC</span>
            </div>

            {/* Image */}
            <Image
                src={image}
                alt={title}
                fill
                className="object-cover transition-transform duration-700 group-hover:scale-110"
                sizes="(max-width: 768px) 50vw, 33vw"
            />
            
            {/* Overlay Gradient */}
            <div className="absolute inset-0 bg-linear-to-t from-black/80 via-transparent to-black/20" />

            {/* Content */}
            <div className="absolute inset-0 p-4 flex flex-col justify-end items-center text-center">
                <div className="mb-2">
                    <h3 className="text-white text-lg sm:text-2xl font-black italic tracking-tighter leading-none flex flex-col">
                        <span className="text-[10px] sm:text-xs not-italic font-medium text-white/80 mb-0.5">EXPLORE</span>
                        &lt; {title} &gt;
                    </h3>
                </div>

                {discount && (
                    <div className="bg-white/95 backdrop-blur-sm px-3 py-1 rounded shadow-lg transform -rotate-1 group-hover:rotate-0 transition-transform">
                        <p className="text-[8px] sm:text-[10px] font-black text-gray-900 uppercase leading-none mb-1">MIN. {discount}</p>
                        {brand ? (
                            <p className="text-[9px] sm:text-[11px] font-black text-primary uppercase tracking-wider">{brand}</p>
                        ) : brandLogo && (
                            <div className="relative h-3 w-12 mx-auto">
                                <Image src={brandLogo} alt="brand" fill className="object-contain" />
                            </div>
                        )}
                    </div>
                )}
            </div>
        </Link>
    );
}
