"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useAuth, useSignOut } from "@/hooks/use-auth";
import { toast } from "sonner";

export function MobileMenu() {
    const [isOpen, setIsOpen] = useState(false);
    const router = useRouter();
    const { user } = useAuth();
    const signOutMutation = useSignOut();
    const menuRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);

    // Escape and Focus Trap logic
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape" && isOpen) {
                setIsOpen(false);
                triggerRef.current?.focus();
            }

            if (e.key === "Tab" && isOpen && menuRef.current) {
                const focusableElements = menuRef.current.querySelectorAll(
                    'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
                );
                const firstElement = focusableElements[0] as HTMLElement;
                const lastElement = focusableElements[focusableElements.length - 1] as HTMLElement;

                if (e.shiftKey) {
                    if (document.activeElement === firstElement) {
                        lastElement.focus();
                        e.preventDefault();
                    }
                } else {
                    if (document.activeElement === lastElement) {
                        firstElement.focus();
                        e.preventDefault();
                    }
                }
            }
        };

        if (isOpen) {
            window.addEventListener("keydown", handleKeyDown);
            document.body.style.overflow = "hidden";
            // Small delay to ensure menu is rendered before focusing
            setTimeout(() => {
                const focusableElements = menuRef.current?.querySelectorAll(
                    'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
                );
                if (focusableElements && focusableElements.length > 0) {
                    (focusableElements[0] as HTMLElement).focus();
                }
            }, 50);
        } else {
            document.body.style.overflow = "";
        }

        return () => {
            window.removeEventListener("keydown", handleKeyDown);
            document.body.style.overflow = "";
        };
    }, [isOpen]);

    const handleSignOut = () => {
        signOutMutation.mutate(undefined, {
            onSuccess: () => {
                toast.success("Signed out successfully");
                setIsOpen(false);
                router.push("/");
            },
            onError: (error: unknown) => {
                const errorMessage = error instanceof Error ? error.message : "Failed to sign out";
                toast.error(errorMessage);
            },
        });
    };

    const menuItems = [
        { href: "/", label: "Home" },
        { href: "/products", label: "Products" },
        { href: "/categories", label: "Categories" },
        { href: "/cart", label: "Cart" },
        { href: "/wishlist", label: "Wishlist" },
    ];

    return (
        <>
            {/* Hamburger Button */}
            <button
                ref={triggerRef}
                onClick={() => setIsOpen(true)}
                className="p-2 text-gray-700 hover:text-(--primary) transition-colors"
                aria-label="Open menu"
                aria-expanded={isOpen}
            >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
            </button>

            {/* Overlay */}
            {isOpen && (
                <div
                    className="fixed inset-0 bg-black/50 z-50 lg:hidden"
                    onClick={() => setIsOpen(false)}
                    aria-hidden="true"
                />
            )}

            {/* Menu Panel */}
            <div
                ref={menuRef}
                role="dialog"
                aria-modal="true"
                aria-label="Navigation menu"
                className={`fixed top-0 left-0 h-full w-72 max-w-[80vw] bg-background shadow-2xl z-50 transform transition-transform duration-300 ease-in-out lg:hidden ${
                    isOpen ? "translate-x-0" : "-translate-x-full"
                }`}
            >
                <div className="flex flex-col h-full">
                    {/* Header */}
                    <div className="flex items-center justify-between p-3 sm:p-4 border-b border-gray-200">
                        <Link href="/" onClick={() => setIsOpen(false)} className="flex items-center gap-2">
                            <div className="relative w-7 h-7 sm:w-8 sm:h-8 shrink-0">
                                <Image src="/logo.svg" alt="Glanz" fill className="object-contain" sizes="32px" />
                            </div>
                            <span className="font-extrabold font-playfair-custom text-base sm:text-lg tracking-tight text-secondary uppercase">Glanz</span>
                        </Link>
                        <button
                            onClick={() => setIsOpen(false)}
                            className="p-1.5 sm:p-2 text-gray-600 hover:text-gray-900"
                            aria-label="Close menu"
                        >
                            <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M6 18L18 6M6 6l12 12"
                                />
                            </svg>
                        </button>
                    </div>

                    {/* Menu Items */}
                    <nav className="flex-1 overflow-y-auto py-3 sm:py-4">
                        <ul className="space-y-0.5 sm:space-y-1">
                            {menuItems.map((item) => (
                                <li key={item.href}>
                                    <Link
                                        href={item.href}
                                        onClick={() => setIsOpen(false)}
                                        className="block px-4 sm:px-6 py-2.5 sm:py-3 text-sm sm:text-base text-gray-700 hover:text-(--primary) transition-colors"
                                    >
                                        {item.label}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </nav>

                    {/* Footer - Account Actions */}
                    <div className="border-t border-gray-200 p-3 sm:p-4 space-y-1.5 sm:space-y-2">
                        {user ? (
                            <>
                                <Link
                                    href="/account"
                                    onClick={() => setIsOpen(false)}
                                    className="block px-3 sm:px-4 py-2 sm:py-2.5 text-sm sm:text-base text-gray-700 rounded-lg transition-colors"
                                >
                                    My Account
                                </Link>
                                <Link
                                    href="/account/spin"
                                    onClick={() => setIsOpen(false)}
                                    className="block px-3 sm:px-4 py-2 sm:py-2.5 text-sm sm:text-base text-gray-700 rounded-lg transition-colors"
                                >
                                    Lucky Spin
                                </Link>
                                <Link
                                    href="/account/rewards"
                                    onClick={() => setIsOpen(false)}
                                    className="block px-3 sm:px-4 py-2 sm:py-2.5 text-sm sm:text-base text-gray-700 rounded-lg transition-colors"
                                >
                                    My Rewards
                                </Link>
                                <Link
                                    href="/orders"
                                    onClick={() => setIsOpen(false)}
                                    className="block px-3 sm:px-4 py-2 sm:py-2.5 text-sm sm:text-base text-gray-700 rounded-lg transition-colors"
                                >
                                    My Orders
                                </Link>
                                <button
                                    onClick={handleSignOut}
                                    className="w-full px-3 sm:px-4 py-2 sm:py-2.5 text-left text-sm sm:text-base text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                >
                                    Sign Out
                                </button>
                            </>
                        ) : (
                            <Link
                                href="/login"
                                onClick={() => setIsOpen(false)}
                                className="block px-3 sm:px-4 py-2 sm:py-2.5 bg-(--primary) text-white text-sm sm:text-base text-center rounded-lg hover:bg-(--primary)/90 transition-colors"
                            >
                                Sign In
                            </Link>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}
