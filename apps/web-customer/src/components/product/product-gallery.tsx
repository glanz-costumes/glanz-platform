import Image from "next/image";
import { useState, useEffect } from "react";
import {
    Dialog,
    DialogContent,
    DialogTrigger,
    DialogClose,
    DialogTitle,
} from "@glanz/ui";
import { X } from "lucide-react";

interface ProductGalleryProps {
    images: string[];
}

export function ProductGallery({ images }: ProductGalleryProps) {
    const [activeIndex, setActiveIndex] = useState(0);
    const [dialogActiveIndex, setDialogActiveIndex] = useState(0);

    // Reset index when image set changes significantly (e.g. variant change)
    useEffect(() => {
        setActiveIndex(0);
        setDialogActiveIndex(0);
    }, [images.join(",")]); // Reset if the URLs change

    const displayImages = images.slice(0, 5);
    const hasMore = images.length > 5;
    const moreCount = images.length - 5;

    return (
        <div className="flex flex-col md:flex-row gap-6">
            {/* Thumbnails (Desktop - Left Side) */}
            <div className="hidden md:flex flex-col gap-3 w-24">
                {displayImages.map((img, idx) => (
                    <div key={idx} className="relative group">
                        <button
                            onClick={() => setActiveIndex(idx)}
                            className={`relative w-24 aspect-[3/4] shrink-0 rounded-xl overflow-hidden border-2 transition-all bg-neutral-50 ${
                                activeIndex === idx
                                    ? "border-primary ring-4 ring-primary/10"
                                    : "border-neutral-100 hover:border-neutral-300"
                            }`}
                        >
                            <Image
                                src={img}
                                alt={`Product thumbnail ${idx + 1}`}
                                fill
                                className="object-cover"
                                sizes="96px"
                            />
                        </button>

                        {/* More images overlay on the last thumbnail */}
                        {idx === 4 && hasMore && (
                            <Dialog>
                                <DialogTrigger asChild>
                                    <button 
                                        onClick={() => setDialogActiveIndex(4)}
                                        className="absolute inset-0 z-10 bg-black/40 backdrop-blur-[2px] rounded-xl flex items-center justify-center cursor-pointer transition-all hover:bg-black/50"
                                    >
                                        <span className="text-white font-black text-xl">+{moreCount}</span>
                                    </button>
                                </DialogTrigger>
                                <GalleryDialogContent 
                                    images={images} 
                                    activeIndex={dialogActiveIndex} 
                                    setActiveIndex={setDialogActiveIndex} 
                                />
                            </Dialog>
                        )}
                    </div>
                ))}
            </div>

            {/* Main Display Area */}
            <div className="flex-1 flex flex-col gap-4 md:gap-6">
                <Dialog>
                    <DialogTrigger asChild>
                        <div className="relative flex-1 aspect-[4/5] md:aspect-[3/4] rounded-2xl md:rounded-3xl overflow-hidden group bg-neutral-50 shadow-sm border border-neutral-100 cursor-zoom-in">
                            <Image
                                src={images[activeIndex]}
                                alt="Product Main View"
                                fill
                                className="object-cover transition-transform duration-700 group-hover:scale-105"
                                priority
                                sizes="(max-width: 768px) 100vw, 50vw"
                            />
                        </div>
                    </DialogTrigger>
                    <GalleryDialogContent 
                        images={images} 
                        activeIndex={activeIndex} 
                        setActiveIndex={(i) => {
                            setDialogActiveIndex(i);
                            setActiveIndex(i);
                        }} 
                    />
                </Dialog>

                {/* Thumbnails (Mobile - Horizontal Scroll Below Main Image) */}
                <div className="flex md:hidden gap-2.5 overflow-x-auto pb-1 scrollbar-hide px-1">
                    {displayImages.map((img, idx) => (
                        <div key={idx} className="relative group shrink-0">
                            <button
                                onClick={() => setActiveIndex(idx)}
                                className={`relative w-16 aspect-[3/4] rounded-lg overflow-hidden border-2 transition-all bg-neutral-50 ${
                                    activeIndex === idx
                                        ? "border-primary ring-2 ring-primary/20"
                                        : "border-neutral-100 hover:border-neutral-300"
                                }`}
                            >
                                <Image
                                    src={img}
                                    alt={`Product thumbnail ${idx + 1}`}
                                    fill
                                    className="object-cover"
                                    sizes="64px"
                                />
                            </button>

                            {/* More images overlay on the last thumbnail */}
                            {idx === 4 && hasMore && (
                                <Dialog>
                                    <DialogTrigger asChild>
                                        <button 
                                            onClick={() => setDialogActiveIndex(4)}
                                            className="absolute inset-0 z-10 bg-black/40 backdrop-blur-[2px] rounded-lg flex items-center justify-center cursor-pointer transition-all hover:bg-black/50"
                                        >
                                            <span className="text-white font-black text-sm">+{moreCount}</span>
                                        </button>
                                    </DialogTrigger>
                                    <GalleryDialogContent 
                                        images={images} 
                                        activeIndex={dialogActiveIndex} 
                                        setActiveIndex={setDialogActiveIndex} 
                                    />
                                </Dialog>
                            )}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

function GalleryDialogContent({ 
    images, 
    activeIndex, 
    setActiveIndex 
}: { 
    images: string[], 
    activeIndex: number, 
    setActiveIndex: (i: number) => void 
}) {
    return (
        <DialogContent className="max-w-[1000px] w-[95vw] h-[85vh] p-0 overflow-hidden rounded-[40px] border-none shadow-2xl">
            <div className="flex h-full flex-col md:flex-row">
                {/* Left: Master Preview */}
                <div className="flex-1 bg-neutral-50 relative flex flex-col items-center justify-center p-8 sm:p-12 overflow-hidden">
                    <div className="relative w-full h-full">
                        <Image
                            src={images[activeIndex]}
                            alt="Master Preview"
                            fill
                            className="object-contain"
                            priority
                        />
                    </div>
                    <div className="absolute bottom-8 left-1/2 -translate-x-1/2">
                        <div className="bg-white/90 backdrop-blur-md px-6 py-2.5 rounded-2xl shadow-sm border border-neutral-100 text-[10px] font-black tracking-[0.2em] uppercase text-gray-900">
                            Master Preview
                        </div>
                    </div>
                </div>

                {/* Right Area: Sidebar Content */}
                <div className="w-full md:w-[380px] border-l border-neutral-100 bg-white p-8 sm:p-10 flex flex-col relative">
                    <DialogClose className="absolute right-8 top-8 rounded-full p-2 hover:bg-neutral-50 transition-colors">
                        <X className="h-6 w-6 text-gray-400" />
                    </DialogClose>

                    <div className="mb-10 pt-2">
                        <DialogTitle className="text-2xl font-black text-gray-900 tracking-tight">Gallery Assets</DialogTitle>
                        <p className="text-[10px] font-black text-primary/50 mt-2 uppercase tracking-[0.1em]">
                            Catalog Slot Used: {images.length} / 15
                        </p>
                    </div>

                    <div className="flex-1 overflow-y-auto pr-2 scrollbar-hide">
                        <h3 className="text-[10px] font-black text-gray-400 mb-6 uppercase tracking-[0.2em]">Composition Grid</h3>
                        <div className="grid grid-cols-3 gap-4 pb-12">
                            {images.map((img, idx) => (
                                <button
                                    key={idx}
                                    onClick={() => setActiveIndex(idx)}
                                    className={`relative aspect-[3/4] rounded-xl overflow-hidden border-2 transition-all bg-neutral-50 group ${
                                        activeIndex === idx
                                            ? "border-primary ring-4 ring-primary/10"
                                            : "border-neutral-100 hover:border-primary/50"
                                    }`}
                                >
                                    <Image
                                        src={img}
                                        alt={`Gallery item ${idx + 1}`}
                                        fill
                                        className="object-contain p-1 transition-transform group-hover:scale-110"
                                        sizes="120px"
                                    />
                                    {activeIndex === idx && (
                                        <div className="absolute top-1.5 left-1.5 w-2 h-2 bg-primary rounded-full" />
                                    )}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="pt-8">
                        <DialogClose asChild>
                            <button className="w-full bg-[#1e293b] text-white py-5 rounded-2xl font-black text-sm uppercase tracking-[0.15em] hover:bg-gray-800 transition-all active:scale-[0.98] shadow-lg shadow-gray-200">
                                Close Gallery
                            </button>
                        </DialogClose>
                    </div>
                </div>
            </div>
        </DialogContent>
    );
}
