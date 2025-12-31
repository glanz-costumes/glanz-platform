/**
 * Coming Soon Page Component
 * Reusable placeholder for modules under development
 */

"use client";

import Link from "next/link";

interface ComingSoonPageProps {
    title: string;
    description: string;
    icon: React.ReactNode;
}

export function ComingSoonPage({ title, description, icon }: ComingSoonPageProps) {
    return (
        <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
            <div
                className="w-20 h-20 rounded-2xl flex items-center justify-center mb-6"
                style={{ background: "var(--admin-primary-light)" }}
            >
                <div style={{ color: "var(--admin-primary)" }}>{icon}</div>
            </div>
            <h1 className="text-2xl font-bold mb-2" style={{ color: "var(--admin-text)" }}>
                {title}
            </h1>
            <p className="text-lg mb-6 max-w-md" style={{ color: "var(--admin-text-muted)" }}>
                {description}
            </p>
            <div
                className="px-4 py-2 rounded-full text-sm font-medium"
                style={{ background: "var(--admin-warning-light)", color: "var(--admin-warning-dark)" }}
            >
                🚧 Coming Soon
            </div>
            <Link
                href="/dashboard"
                className="mt-8 text-sm font-medium flex items-center gap-2 hover:opacity-80 transition-opacity"
                style={{ color: "var(--admin-primary)" }}
            >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
                Back to Dashboard
            </Link>
        </div>
    );
}
