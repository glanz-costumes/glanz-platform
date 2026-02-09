import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

interface VisualCategoryCardProps {
    title: string;
    subtitle?: string;
    image: string;
    href: string;
    badge?: string;
}

export function VisualCategoryCard({ title, subtitle, image, href, badge }: VisualCategoryCardProps) {
    return (
        <Link 
            href={href} 
            className="group relative block overflow-hidden rounded-xl sm:rounded-2xl aspect-[4/5] sm:aspect-square md:aspect-[4/5] shadow-sm hover:shadow-xl transition-all duration-500 bg-gray-100"
        >
            <Image
                src={image}
                alt={title}
                fill
                className="object-cover transition-transform duration-700 group-hover:scale-110 group-hover:rotate-1"
                sizes="(max-width: 640px) 280px, (max-width: 1024px) 400px, 500px"
            />
            {/* Overlay - Multi-layered for depth */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-90 group-hover:opacity-100 transition-opacity duration-500" />
            <div className="absolute inset-0 bg-black/10 group-hover:bg-transparent transition-colors duration-500" />
            
            {/* Badge - Premium Glassmorphism style */}
            {badge && (
                <div className="absolute top-4 left-4 z-10 transition-transform duration-500 group-hover:scale-110">
                    <span className="backdrop-blur-md bg-white/20 border border-white/30 text-white text-[10px] font-bold px-3 py-1.5 rounded-full uppercase tracking-widest shadow-lg">
                        {badge}
                    </span>
                </div>
            )}

            {/* Desktop Content - Clear & Traditional */}
            <div className="hidden sm:block absolute bottom-8 left-8 right-8 z-10">
                <div className="overflow-hidden mb-2">
                    {subtitle && (
                        <p className="text-white/80 text-[10px] font-bold uppercase tracking-[0.2em] transform translate-y-4 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-500">
                            {subtitle}
                        </p>
                    )}
                </div>
                
                <div className="flex items-end justify-between gap-4">
                    <div className="overflow-hidden">
                        <h3 className="text-white text-4xl font-extrabold font-playfair-custom tracking-tight transform translate-y-8 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-500 delay-75">
                            {title}
                        </h3>
                    </div>
                    
                    <div className="bg-primary text-white rounded-full p-2.5 shadow-lg transform translate-y-8 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-500 delay-150 group-hover:scale-110">
                        <ArrowRight size={20} className="stroke-[2.5px]" />
                    </div>
                </div>
            </div>

            {/* Mobile Content - Badge Style (Bottom Left) */}
            <div className="sm:hidden absolute bottom-4 left-4 z-10 flex">
                <div className="backdrop-blur-md bg-white/20 border border-white/30 rounded-full px-4 py-2 flex items-center gap-3 shadow-lg group-active:scale-95 transition-transform duration-200">
                    <span className="text-white text-[12px] font-bold uppercase tracking-widest leading-none">
                        {title}
                    </span>
                    <ArrowRight size={14} className="text-white stroke-[3px]" />
                </div>
            </div>

            {/* Subtle Inner Border on Hover */}
            <div className="absolute inset-0 border-[0px] group-hover:border-[1px] border-white/20 rounded-2xl transition-all duration-500" />
        </Link>
    );
}
