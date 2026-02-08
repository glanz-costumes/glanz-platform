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
            className="group relative block overflow-hidden rounded-2xl aspect-[4/5] sm:aspect-square md:aspect-[4/5] shadow-sm hover:shadow-xl transition-all duration-500 bg-gray-100"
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

            {/* Content */}
            <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-8 z-10">
                <div className="overflow-hidden mb-3">
                    {subtitle && (
                        <p className="text-white/70 text-[10px] sm:text-xs font-semibold uppercase tracking-[0.3em] transform translate-y-full opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-500 ease-out">
                            {subtitle}
                        </p>
                    )}
                </div>
                
                <div className="flex items-end justify-between gap-4">
                    <div className="overflow-hidden">
                        <h3 className="text-white text-3xl sm:text-4xl font-extrabold font-playfair-custom tracking-tight transform translate-y-full opacity-0 scale-95 group-hover:translate-y-0 group-hover:opacity-100 group-hover:scale-100 transition-all duration-500 ease-out delay-75">
                            {title}
                        </h3>
                    </div>
                    
                    <div className="bg-primary text-white rounded-full p-2.5 shadow-lg transform translate-y-8 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-500 cubic-bezier(0.34, 1.56, 0.64, 1) delay-150">
                        <ArrowRight size={20} className="stroke-[2.5px]" />
                    </div>
                </div>
                
                <div className="mt-6 flex items-center gap-2 transform translate-y-8 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-500 delay-200">
                    <span className="text-white text-xs font-bold tracking-widest uppercase border-b-2 border-primary pb-1">
                        Explore Now
                    </span>
                </div>
            </div>

            {/* Subtle Inner Border on Hover */}
            <div className="absolute inset-0 border-[0px] group-hover:border-[1px] border-white/20 rounded-2xl transition-all duration-500" />
        </Link>
    );
}
