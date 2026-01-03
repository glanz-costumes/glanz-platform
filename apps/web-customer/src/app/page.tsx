import { HeroCarousel } from "@/components/hero-carousel";
import { CategoryGrid } from "@/components/category-grid";
import { ProductGrid } from "@/components/product-grid";

export default function Home() {
    return (
        <main className="min-h-screen bg-[var(--background)]">
            {/* Hero Section */}
            <HeroCarousel />

            {/* Categories Section */}
            <CategoryGrid />

            {/* Featured Section */}
            <ProductGrid
                title="New Arrivals"
                subtitle="Check out the fresh additions to our exclusive collection"
                products={[
                    {
                        id: 1,
                        name: "Premium Cotton Oxford Shirt",
                        price: 2499,
                        originalPrice: 3999,
                        image: "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?q=80&w=1888&auto=format&fit=crop",
                        category: "Men",
                        slug: "premium-cotton-oxford-shirt",
                        isNew: true,
                    },
                    {
                        id: 2,
                        name: "Floral Summer Dress",
                        price: 3499,
                        originalPrice: 4299,
                        image: "https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?q=80&w=1946&auto=format&fit=crop",
                        category: "Women",
                        slug: "floral-summer-dress",
                        isNew: true,
                    },
                    {
                        id: 3,
                        name: "Leather Crossbody Bag",
                        price: 5999,
                        image: "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?q=80&w=2069&auto=format&fit=crop",
                        category: "Accessories",
                        slug: "leather-crossbody-bag",
                        isNew: true,
                    },
                    {
                        id: 4,
                        name: "Classic Denim Jacket",
                        price: 4999,
                        originalPrice: 6999,
                        image: "https://images.unsplash.com/photo-1576871337632-b9aef4c17ab5?q=80&w=1887&auto=format&fit=crop",
                        category: "Unisex",
                        slug: "classic-denim-jacket",
                        isNew: true,
                    },
                ]}
            />
        </main>
    );
}
