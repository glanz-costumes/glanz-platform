"use client";

import Image from "next/image";
import { useState } from "react";

interface ProductGalleryProps {
    images: string[];
}

export function ProductGallery({ images }: ProductGalleryProps) {
    const [selectedImage, setSelectedImage] = useState(0);

    return (
        <div className="flex flex-col-reverse md:flex-row gap-4">
            {/* Thumbnails - Horizontal on Mobile, Vertical on Desktop */}
            <div className="flex md:flex-col gap-3 overflow-x-auto md:overflow-y-auto w-full md:w-24 h-24 md:h-[500px] scrollbar-hide shrink-0">
                {images.map((img, idx) => (
                    <button
                        key={idx}
                        onClick={() => setSelectedImage(idx)}
                        className={`relative w-20 h-20 md:w-24 md:h-24 shrink-0 rounded-lg overflow-hidden border-2 transition-all ${
                            selectedImage === idx
                                ? "border-[var(--primary)] ring-2 ring-[var(--primary)]/20"
                                : "border-transparent hover:border-gray-200"
                        }`}
                    >
                        <Image src={img} alt={`Product view ${idx + 1}`} fill className="object-cover" />
                    </button>
                ))}
            </div>

            {/* Main Image */}
            <div className="relative flex-1 aspect-[3/4] md:aspect-square bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100 group">
                <Image
                    src={images[selectedImage]}
                    alt="Product Main View"
                    fill
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                    priority
                />

                {/* Mobile Swipe Indicators (Visual only for now, mapped to state) */}
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex md:hidden gap-2">
                    {images.map((_, idx) => (
                        <div
                            key={idx}
                            className={`w-2 h-2 rounded-full transition-all ${
                                selectedImage === idx ? "bg-[var(--primary)] w-4" : "bg-black/20"
                            }`}
                        />
                    ))}
                </div>
            </div>
        </div>
    );
}
