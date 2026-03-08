import Link from "next/link";
import Image from "next/image";
import type { Category } from "@/types";

interface CategoryRibbonProps {
    categories: Category[];
}

const BG_COLORS = [
    "bg-purple-50",
    "bg-red-50",
    "bg-blue-50",
    "bg-green-50",
    "bg-orange-50",
    "bg-teal-50",
];

export function CategoryRibbon({ categories }: CategoryRibbonProps) {
    // Only show DB categories in the ribbon as requested (Men/Women/Kids are in the grid below)
    const allCategories = categories.map((cat, i) => ({
        name: cat.name,
        image: cat.image_url || "/placeholder-category.png",
        href: `/category/${cat.slug}`,
        bgColor: BG_COLORS[i % BG_COLORS.length],
    }));

    return (
        <div className="w-full bg-white py-4 sm:py-6 overflow-x-hidden">
            <div className="w-full">
                <div className="flex sm:justify-center items-start gap-4 sm:gap-6 overflow-x-auto no-scrollbar pb-4 snap-x pl-4 sm:pl-6 pr-4 sm:pr-6">
                    {allCategories.map((cat, i) => (
                        <Link 
                            key={i} 
                            href={cat.href}
                            className="flex flex-col items-center gap-2 min-w-[75px] sm:min-w-[90px] group snap-start"
                        >
                            <div className={`relative w-14 h-14 sm:w-20 sm:h-20 rounded-2xl ${cat.bgColor} p-1 transition-all duration-300 group-hover:scale-110 group-hover:-translate-y-1 shadow-xs overflow-visible border border-gray-100/50`}>
                                {/* The 'Platform' Look - Subtle shadow base */}
                                <div className="absolute inset-x-2 -bottom-1 h-3 bg-black/5 rounded-full blur-md -z-10 group-hover:bg-black/10 transition-colors" />
                                
                                <div className="relative w-full h-full flex items-center justify-center">
                                    <Image
                                        src={cat.image}
                                        alt={cat.name}
                                        fill
                                        className="object-contain drop-shadow-lg p-1"
                                        sizes="(max-width: 768px) 56px, 80px"
                                    />
                                </div>
                            </div>
                            <span className="text-[9px] sm:text-[11px] font-black text-gray-800 text-center leading-tight uppercase tracking-tighter">
                                {cat.name}
                            </span>
                        </Link>
                    ))}
                </div>
            </div>
        </div>
    );
}
