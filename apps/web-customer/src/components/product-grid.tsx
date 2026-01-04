"use client";

import { Product, ProductCard } from "./product-card";

interface ProductGridProps {
    title: string;
    subtitle?: string;
    products: Product[];
}

export function ProductGrid({ title, subtitle, products }: ProductGridProps) {
    return (
        <section className={title ? "py-6 md:py-24 bg-white" : ""}>
            <div className={title ? "container mx-auto px-6" : ""}>
                {title && (
                    <div className="text-left mb-10 md:mb-16">
                        <h2 className="text-2xl md:text-4xl font-bold mb-2 md:mb-4 tracking-tight text-gray-900">{title}</h2>
                        {subtitle && <p className="text-gray-500 text-sm md:text-lg">{subtitle}</p>}
                    </div>
                )}

                <div className={title ? "grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-8" : "grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 gap-4 md:gap-6"}>
                    {products.map((product) => (
                        <ProductCard key={product.id} product={product} />
                    ))}
                </div>
            </div>
        </section>
    );
}
