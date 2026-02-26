import Image from "next/image";
import Link from "next/link";
import { VisualCategoryCard } from "@/components/home/visual-category-card";

export function CuratedCollections() {
    // These could be fetched from a 'collections' or 'promotions' table in the future
    const collections = [
        {
            title: "Wedding Season",
            subtitle: "ETHNIC & ELEGANT",
            image: "https://images.unsplash.com/photo-1583939003579-730e3918a45a?q=80&w=1974&auto=format&fit=crop",
            href: "/products?category=ethnic-wear",
            badge: "TRENDING"
        },
        {
            title: "Festival Specials",
            subtitle: "VIBRANT COLORS",
            image: "https://images.unsplash.com/photo-1543007630-9710e4a00a20?q=80&w=2070&auto=format&fit=crop",
            href: "/products?deals=true",
            badge: "UP TO 40% OFF"
        },
        {
            title: "Classic Essentials",
            subtitle: "TIMELESS STYLE",
            image: "https://images.unsplash.com/photo-1552374196-1ab2a1c593e8?q=80&w=1974&auto=format&fit=crop",
            href: "/products?sort=popularity",
            badge: "MUST HAVE"
        }
    ];

    return (
        <section className="py-8 sm:py-12 bg-gray-50/30 overflow-hidden">
            <div className="container mx-auto px-4">
                <div className="flex flex-col items-center text-center gap-2 mb-6 sm:mb-10">
                    <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-gray-900 tracking-tight font-playfair-custom">
                        Curated Collections
                    </h2>
                    <p className="text-gray-500 text-[10px] sm:text-xs font-black uppercase tracking-[0.2em] mt-2">
                        Handpicked styles for every special moment
                    </p>
                </div>

                <div className="flex gap-4 sm:gap-6 overflow-x-auto pb-8 snap-x no-scrollbar">
                    {/* Collection Cards - Pilled appearance */}
                    {[1, 2, 3, 4, 5].map((i) => (
                        <div key={i} className="min-w-[200px] w-[200px] sm:min-w-[240px] sm:w-[240px] lg:min-w-[20%] lg:w-[20%] snap-start">
                             <div className="relative aspect-[3/4] rounded-[2rem] overflow-hidden group shadow-lg">
                                <Image
                                    src={`https://images.unsplash.com/photo-${1500000000000 + i * 10000}?q=80&w=2000&auto=format&fit=crop`}
                                    alt="Summer Fest Collection"
                                    fill
                                    className="object-cover transition-transform duration-700 group-hover:scale-110"
                                />
                                <div className="absolute inset-0 bg-linear-to-t from-black/80 via-transparent to-transparent" />
                                <div className="absolute inset-x-0 bottom-0 p-6 text-center">
                                    <h3 className="text-white font-bold text-lg mb-4">Summer Fest</h3>
                                    <Link 
                                        href="/products"
                                        className="inline-block px-6 py-2 bg-white text-gray-900 text-xs font-black uppercase tracking-widest rounded-full shadow-xl hover:bg-gray-100 transition-colors"
                                    >
                                        Explore
                                    </Link>
                                </div>
                             </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
