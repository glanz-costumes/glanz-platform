import Image from "next/image";
import { useState, useEffect, useRef, useCallback } from "react";
import {
    Dialog,
    DialogContent,
    DialogTrigger,
    DialogClose,
    DialogTitle,
} from "@glanz/ui";
import { X, ChevronLeft, ChevronRight, Maximize2 } from "lucide-react";

interface ProductGalleryProps {
    images: string[];
}

export function ProductGallery({ images }: ProductGalleryProps) {
    const [activeIndex, setActiveIndex] = useState(0);
    const [isMobileFullscreen, setIsMobileFullscreen] = useState(false);
    const scrollContainerRef = useRef<HTMLDivElement>(null);

    // Reset index when image set changes significantly (e.g. variant change)
    useEffect(() => {
        setActiveIndex(0);
        if (scrollContainerRef.current) {
            scrollContainerRef.current.scrollLeft = 0;
        }
    }, [images.join(",")]);

    // Handle mobile scroll to update activeIndex
    const handleScroll = useCallback(() => {
        const container = scrollContainerRef.current;
        if (!container) return;

        const width = container.offsetWidth;
        const index = Math.round(container.scrollLeft / width);
        if (index !== activeIndex && index >= 0 && index < images.length) {
            setActiveIndex(index);
        }
    }, [activeIndex, images.length]);

    const scrollToImage = (index: number) => {
        const container = scrollContainerRef.current;
        if (!container) return;

        const width = container.offsetWidth;
        container.scrollTo({
            left: index * width,
            behavior: "smooth"
        });
        setActiveIndex(index);
    };

    const displayImages = images.slice(0, 5);
    const hasMore = images.length > 5;
    const moreCount = images.length - 5;

    return (
        <div className="flex flex-col md:flex-row gap-6 md:h-[600px]">
            {/* Thumbnails (Desktop - Left Side) */}
            {images.length > 1 && (
                <div className="hidden md:flex flex-col gap-4 w-24">
                    {displayImages.map((img, idx) => (
                        <div key={idx} className="relative group shrink-0 h-[107.2px]">
                            <button
                                onClick={() => setActiveIndex(idx)}
                                className={`relative w-full h-full rounded-xl overflow-hidden border-2 transition-all bg-neutral-50 ${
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
                                            className="absolute inset-0 z-10 bg-black/40 backdrop-blur-[2px] rounded-xl flex items-center justify-center cursor-pointer transition-all hover:bg-black/50"
                                        >
                                            <span className="text-white font-black text-xl">+{moreCount}</span>
                                        </button>
                                    </DialogTrigger>
                                    <GalleryDialogContent 
                                        images={images} 
                                        activeIndex={activeIndex} 
                                        setActiveIndex={setActiveIndex} 
                                    />
                                </Dialog>
                            )}
                        </div>
                    ))}
                </div>
            )}

            {/* Main Display Area */}
            <div className="flex-1 flex flex-col gap-4 md:gap-6 relative group">
                {/* Desktop View with Standard Gallery Dialog */}
                <div className="hidden md:block h-full">
                    <Dialog>
                        <DialogTrigger asChild>
                            <div className="relative h-full rounded-3xl overflow-hidden group bg-neutral-50 shadow-sm border border-neutral-100 cursor-zoom-in">
                                <Image
                                    src={images[activeIndex]}
                                    alt="Product Main View"
                                    fill
                                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                                    priority
                                    sizes="50vw"
                                />
                            </div>
                        </DialogTrigger>
                        <GalleryDialogContent 
                            images={images} 
                            activeIndex={activeIndex} 
                            setActiveIndex={setActiveIndex} 
                        />
                    </Dialog>
                </div>

                {/* Mobile View with Swipe and Specialized Fullscreen */}
                <div className="md:hidden relative">
                    <div 
                        ref={scrollContainerRef}
                        onScroll={handleScroll}
                        className="flex overflow-x-auto snap-x snap-mandatory scrollbar-hide h-full rounded-2xl bg-neutral-50 border border-neutral-100 shadow-sm"
                        style={{ scrollSnapType: "x mandatory" }}
                    >
                        {images.map((img, idx) => (
                            <div 
                                key={idx} 
                                className="min-w-full aspect-[4/5] relative snap-center cursor-pointer"
                                onClick={() => setIsMobileFullscreen(true)}
                            >
                                <Image
                                    src={img}
                                    alt={`Product View ${idx + 1}`}
                                    fill
                                    className="object-cover"
                                    priority={idx === 0}
                                    sizes="100vw"
                                />
                            </div>
                        ))}
                    </div>

                    {/* Mobile Index Indicator */}
                    <div className="absolute bottom-4 right-4 bg-black/60 backdrop-blur-md px-3 py-1 rounded-full text-white text-[10px] font-bold tracking-wider z-10">
                        {activeIndex + 1} / {images.length}
                    </div>

                    {/* Expand icon for visual hint */}
                    <button 
                        onClick={() => setIsMobileFullscreen(true)}
                        className="absolute top-4 right-4 h-9 w-9 bg-white/80 backdrop-blur-md text-gray-900 rounded-full flex items-center justify-center shadow-lg active:scale-90 transition-transform z-10"
                    >
                        <Maximize2 size={18} />
                    </button>
                </div>

                {/* Thumbnails (Mobile - Horizontal Scroll Below Main Image) */}
                <div className="flex md:hidden gap-2.5 overflow-x-auto pb-1 scrollbar-hide px-1">
                    {images.map((img, idx) => (
                        <div key={idx} className="relative group shrink-0">
                            <button
                                onClick={() => scrollToImage(idx)}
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
                        </div>
                    ))}
                </div>
            </div>

            {/* Mobile Fullscreen Gallery Portal */}
            {isMobileFullscreen && (
                <MobileFullscreenGallery 
                    images={images}
                    initialIndex={activeIndex}
                    onClose={(index) => {
                        setIsMobileFullscreen(false);
                        scrollToImage(index);
                    }}
                />
            )}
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
        <DialogContent 
            hideCloseButton
            className="max-w-[1000px] w-[95vw] h-[85vh] p-0 overflow-hidden rounded-[40px] border-none shadow-2xl"
        >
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

                    <div className="mb-10 pt-2">
                        <DialogTitle className="text-2xl font-black text-gray-900 tracking-tight">Gallery Assets</DialogTitle>
                        <p className="text-[10px] font-black text-primary/50 mt-2 uppercase tracking-[0.1em]">
                            Catalog Slot Used: {images.length} / 5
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

// Specialized Mobile Fullscreen Gallery
function MobileFullscreenGallery({ 
    images, 
    initialIndex, 
    onClose 
}: { 
    images: string[], 
    initialIndex: number, 
    onClose: (index: number) => void 
}) {
    const [currentIndex, setCurrentIndex] = useState(initialIndex);
    const scrollRef = useRef<HTMLDivElement>(null);

    // Lock body scroll 
    useEffect(() => {
        document.body.style.overflow = "hidden";
        return () => {
            document.body.style.overflow = "auto";
        };
    }, []);

    // Initial scroll position
    useEffect(() => {
        const timer = setTimeout(() => {
            if (scrollRef.current) {
                const width = scrollRef.current.offsetWidth;
                scrollRef.current.scrollTo({ left: initialIndex * width });
            }
        }, 50);
        return () => clearTimeout(timer);
    }, [initialIndex]);

    const handleScroll = () => {
        if (!scrollRef.current) return;
        const width = scrollRef.current.offsetWidth;
        const index = Math.round(scrollRef.current.scrollLeft / width);
        if (index !== currentIndex && index >= 0 && index < images.length) {
            setCurrentIndex(index);
        }
    };

    const scrollToImage = (index: number) => {
        if (!scrollRef.current) return;
        const width = scrollRef.current.offsetWidth;
        scrollRef.current.scrollTo({
            left: index * width,
            behavior: "smooth"
        });
        setCurrentIndex(index);
    };

    return (
        <div className="fixed inset-0 z-[100] bg-black flex flex-col animate-in fade-in duration-300">
            {/* Header */}
            <div className="flex items-center justify-between p-4 bg-gradient-to-b from-black/80 to-transparent">
                <button 
                    onClick={() => onClose(currentIndex)}
                    className="h-10 w-10 flex items-center justify-center text-white bg-white/20 rounded-full active:scale-90 transition-transform"
                >
                    <X size={24} />
                </button>
                <div className="text-white font-bold text-sm tracking-widest">
                    {currentIndex + 1} / {images.length}
                </div>
                <div className="w-10" /> {/* Spacer */}
            </div>

            {/* Main Content (Swipeable Main Image) */}
            <div className="flex-1 relative flex items-center justify-center">
                <div 
                    ref={scrollRef}
                    onScroll={handleScroll}
                    className="flex overflow-x-auto snap-x snap-mandatory scrollbar-hide w-full h-full items-center"
                    style={{ scrollSnapType: "x mandatory" }}
                >
                    {images.map((img, idx) => (
                        <div key={idx} className="min-w-full h-full relative snap-center flex items-center justify-center">
                            <Image
                                src={img}
                                alt={`Fullscreen View ${idx + 1}`}
                                fill
                                className="object-contain"
                                priority
                                sizes="100vw"
                            />
                        </div>
                    ))}
                </div>

                {/* Left/Right Hints (Soft) */}
                {currentIndex > 0 && (
                    <button 
                        onClick={() => scrollToImage(currentIndex - 1)}
                        className="absolute left-4 top-1/2 -translate-y-1/2 h-10 w-10 bg-black/40 text-white/60 rounded-full flex items-center justify-center backdrop-blur-sm"
                    >
                        <ChevronLeft size={24} />
                    </button>
                )}
                {currentIndex < images.length - 1 && (
                    <button 
                        onClick={() => scrollToImage(currentIndex + 1)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 h-10 w-10 bg-black/40 text-white/60 rounded-full flex items-center justify-center backdrop-blur-sm"
                    >
                        <ChevronRight size={24} />
                    </button>
                )}
            </div>

            {/* Footer with Thumbnails */}
            <div className="p-6 bg-gradient-to-t from-black/80 to-transparent">
                <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide justify-center">
                    {images.map((img, idx) => (
                        <button
                            key={idx}
                            onClick={() => scrollToImage(idx)}
                            className={`relative basis-16 shrink-0 aspect-[3/4] rounded-lg overflow-hidden border-2 transition-all ${
                                currentIndex === idx
                                    ? "border-primary opacity-100 scale-105"
                                    : "border-transparent opacity-40 hover:opacity-60"
                            }`}
                        >
                            <Image
                                src={img}
                                alt={`Fullscreen thumbnail ${idx + 1}`}
                                fill
                                className="object-cover"
                                sizes="64px"
                            />
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
}
