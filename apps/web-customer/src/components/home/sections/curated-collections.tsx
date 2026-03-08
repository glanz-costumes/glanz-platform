import Image from "next/image";
import Link from "next/link";
import { VisualCategoryCard } from "@/components/home/visual-category-card";

export function CuratedCollections() {
    // These could be fetched from a 'collections' or 'promotions' table in the future
    const collections = [
        {
            title: "Wedding Season",
            subtitle: "ETHNIC & ELEGANT",
            image: "/images/collections/wedding.jpg", // Suggested local path
            href: "/products?category=ethnic-wear",
            badge: "TRENDING"
        },
        {
            title: "Festival Specials",
            subtitle: "VIBRANT COLORS",
            image: "/images/collections/festival.jpg",
            href: "/products?deals=true",
            badge: "UP TO 40% OFF"
        },
        {
            title: "Classic Essentials",
            subtitle: "TIMELESS STYLE",
            image: "/images/collections/classics.jpg",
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
                    {/* Collection Cards */}
                    {collections.map((collection, i) => (
                        <div key={i} className="min-w-[200px] w-[200px] sm:min-w-[240px] sm:w-[240px] lg:min-w-[20%] lg:w-[20%] snap-start">
                             <div className="relative aspect-[3/4] rounded-[2rem] overflow-hidden group shadow-lg bg-gray-100">
                                {collection.image ? (
                                    <Image
                                        src={collection.image}
                                        alt={collection.title}
                                        fill
                                        className="object-cover transition-transform duration-700 group-hover:scale-110"
                                    />
                                ) : (
                                    <div className="absolute inset-0 flex items-center justify-center">
                                        <span className="text-gray-400 text-xs">No Image</span>
                                    </div>
                                )}
                                <div className="absolute inset-0 bg-linear-to-t from-black/80 via-transparent to-transparent" />
                                <div className="absolute inset-x-0 bottom-0 p-6 text-center">
                                    <h3 className="text-white font-bold text-lg mb-4">{collection.title}</h3>
                                    <Link 
                                        href={collection.href}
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
