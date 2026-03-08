import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronRight } from "lucide-react";

interface VisualCategoryCardProps {
    title: string;
    subtitle?: string;
    image: string;
    href: string;
    badge?: string;
    isLarge?: boolean;
}

export function VisualCategoryCard({ title, subtitle, image, href, badge, isLarge }: VisualCategoryCardProps) {
    return (
        <Link 
            href={href} 
            className={`group relative block overflow-hidden rounded-xl shadow-sm hover:shadow-xl transition-all duration-700 bg-gray-50 border border-gray-100 ${
                isLarge ? "aspect-[16/10] md:aspect-auto md:h-full" : "aspect-[4/5] sm:aspect-square lg:aspect-[4/5]"
            }`}
        >
            <Image
                src={image}
                alt={title}
                fill
                className="object-cover transition-transform duration-1000 group-hover:scale-110"
                sizes={isLarge ? "100vw" : "(max-width: 640px) 150px, (max-width: 1024px) 300px, 400px"}
            />
            {/* Dark Gradient Overlay */}
            <div className={`absolute inset-0 bg-linear-to-t from-black/80 via-black/20 to-transparent transition-opacity duration-700 ${
                isLarge ? "opacity-60 group-hover:opacity-70" : "opacity-70 group-hover:opacity-80"
            }`} />
            
            {/* Badge */}
            {badge && (
                <div className="absolute top-3 left-3 z-10">
                    <span className="bg-black/50 backdrop-blur-md border border-white/10 text-white text-[7px] sm:text-[9px] font-black px-2 py-1 rounded-sm uppercase tracking-[0.15em] shadow-lg">
                        {badge}
                    </span>
                </div>
            )}
 
            {/* Content Area */}
            <div className={`absolute inset-x-0 bottom-0 z-10 flex flex-col items-center text-center ${
                isLarge ? "p-6 sm:p-12" : "p-3 sm:p-6"
            }`}>
                <div className="overflow-hidden">
                    {subtitle && (
                        <p className={`text-white/70 font-black uppercase tracking-[0.3em] mb-1 transform translate-y-4 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-500 ${
                            isLarge ? "text-[9px] sm:text-xs" : "text-[7px] sm:text-[9px]"
                        }`}>
                            {subtitle}
                        </p>
                    )}
                </div>
                
                <h3 className={`text-white font-black font-playfair-custom tracking-tight mb-2 sm:mb-4 transform group-hover:scale-105 transition-transform duration-500 ${
                    isLarge ? "text-2xl sm:text-5xl lg:text-6xl" : "text-lg sm:text-2xl lg:text-3xl"
                }`}>
                    {title}
                </h3>
                
                <div className="mt-auto transform translate-y-8 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-500 delay-100">
                    <div className={`flex items-center gap-2 bg-white text-gray-900 font-black uppercase tracking-widest rounded-md shadow-2xl hover:bg-gray-100 active:scale-95 transition-all ${
                        isLarge ? "px-6 py-2.5 text-[10px]" : "px-3 py-1.5 text-[8px]"
                    }`}>
                        {isLarge ? "Explore Collection" : "Discover"}
                        <ArrowRight size={isLarge ? 14 : 10} className="stroke-[3px]" />
                    </div>
                </div>
            </div>
 
            {/* Mobile-only Arrow Indicator */}
            {!isLarge && (
                <div className="sm:hidden absolute top-3 right-3 z-10">
                    <div className="w-7 h-7 rounded-md bg-black/20 backdrop-blur-md border border-white/10 flex items-center justify-center">
                        <ArrowRight size={12} className="text-white stroke-[3px]" />
                    </div>
                </div>
            )}
        </Link>
    );
}
