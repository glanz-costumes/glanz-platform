"use client";

import Link from "next/link";
import { LucideIcon, ShoppingBag } from "lucide-react";

interface EmptyStateProps {
    title: string;
    description: string;
    icon?: LucideIcon;
    actionLabel?: string;
    actionHref?: string;
}

export function EmptyState({
    title,
    description,
    icon: Icon = ShoppingBag,
    actionLabel = "Continue Shopping",
    actionHref = "/products",
}: EmptyStateProps) {
    return (
        <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
            <div className="w-20 h-20 bg-neutral-50 rounded-full flex items-center justify-center mb-6">
                <Icon className="w-10 h-10 text-neutral-300" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">{title}</h2>
            <p className="text-gray-500 max-w-sm mb-8 leading-relaxed">
                {description}
            </p>
            {actionLabel && actionHref && (
                <Link
                    href={actionHref}
                    className="inline-flex items-center justify-center px-8 py-3 bg-gray-900 text-white font-bold rounded-full hover:bg-black transition-all transform hover:scale-105 active:scale-95 shadow-lg shadow-gray-200"
                >
                    {actionLabel}
                </Link>
            )}
        </div>
    );
}
