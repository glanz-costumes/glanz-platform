"use client";

import Link from "next/link";
import { Baby, Icon, Loader2 } from "lucide-react";
import { tuxedo, dress } from "@lucide/lab";
import { useState } from "react";

interface GenderHighlightCardProps {
    title: string;
    href: string;
    subtitle?: string;
    type: 'male' | 'female' | 'child';
    label?: string;
}

const gradients = {
    male: "from-blue-50/50 via-indigo-50/30 to-blue-50/50",
    female: "from-purple-50/50 via-fuchsia-50/30 to-purple-50/50",
    child: "from-amber-50/50 via-orange-50/30 to-amber-50/50",
};

const Icons = {
    male: ({ className }: { className?: string }) => <Icon iconNode={tuxedo} className={className} strokeWidth={1.5} />,
    female: ({ className }: { className?: string }) => <Icon iconNode={dress} className={className} strokeWidth={1.5} />,
    child: ({ className }: { className?: string }) => <Baby className={className} strokeWidth={1.5} />,
};

export function GenderHighlightCard({ title, href, subtitle, type, label }: GenderHighlightCardProps) {
    const [isLoading, setIsLoading] = useState(false);
    const GradientClass = gradients[type];
    const Icon = Icons[type];

    return (
        <Link 
            href={href}
            onClick={() => setIsLoading(true)}
            className="group relative block aspect-[4/5] sm:aspect-square rounded-[1rem] sm:rounded-[2rem] overflow-hidden transition-all duration-500 hover:scale-[1.02] active:scale-[0.98]"
        >
            {/* Background Gradient */}
            <div className={`absolute inset-0 bg-gradient-to-br ${GradientClass} transition-transform duration-700 group-hover:scale-110`} />
            
            {/* Decorative Elements */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/40 rounded-full -mr-16 -mt-16 blur-2xl group-hover:bg-white/60 transition-colors" />
            <div className="absolute bottom-0 left-0 w-24 h-24 bg-gray-200/20 rounded-full -ml-12 -mb-12 blur-xl" />

            {/* Content Container */}
            <div className="absolute inset-0 p-2 sm:p-8 flex flex-col items-center justify-center text-center">
                {/* Icon Circle */}
                <div className="mb-2 sm:mb-6 relative">
                    <div className="absolute inset-0 bg-white/40 rounded-full blur-md group-hover:blur-lg transition-all" />
                    <div className="relative w-10 h-10 sm:w-20 sm:h-20 bg-white/60 backdrop-blur-md rounded-full flex items-center justify-center border border-white shadow-xl transition-all duration-500 group-hover:bg-white/80 group-hover:rotate-6">
                        {isLoading ? (
                            <Loader2 className="w-5 h-5 sm:w-10 sm:h-10 text-primary animate-spin" />
                        ) : (
                            <Icon className="w-5 h-5 sm:w-10 sm:h-10 text-gray-900" />
                        )}
                    </div>
                </div>

                {/* Typography */}
                <div className="space-y-0.5 sm:space-y-1">
                    <span className="text-[7px] sm:text-xs font-black text-gray-500 tracking-[0.2em] sm:tracking-[0.3em] uppercase block">
                        EXPLORE
                    </span>
                    <h3 className="text-sm sm:text-4xl font-black text-gray-900 italic tracking-tighter uppercase leading-none">
                        {title}
                    </h3>
                    {label && (
                        <div className="mt-2 sm:mt-4 inline-block px-2 py-0.5 sm:px-4 sm:py-1.5 bg-gray-900 text-white rounded-full text-[7px] sm:text-[10px] font-black tracking-widest uppercase shadow-lg transform -rotate-1 group-hover:rotate-0 transition-transform">
                            {label}
                        </div>
                    )}
                </div>
            </div>

            {/* Subtle Inner Border */}
            <div className="absolute inset-4 rounded-[1.5rem] border border-white/5 pointer-events-none" />
        </Link>
    );
}
