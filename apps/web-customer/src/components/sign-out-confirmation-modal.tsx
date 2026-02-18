"use client";

import { LogOut, X, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";

interface SignOutConfirmationModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    isLoading?: boolean;
}

export function SignOutConfirmationModal({ isOpen, onClose, onConfirm, isLoading }: SignOutConfirmationModalProps) {
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape" && isOpen) {
                onClose();
            }
        };

        if (isOpen) {
            window.addEventListener("keydown", handleKeyDown);
            // Small delay to allow mounting before transition
            const timer = setTimeout(() => setIsVisible(true), 10);
            document.body.style.overflow = "hidden";
            return () => {
                window.removeEventListener("keydown", handleKeyDown);
                clearTimeout(timer);
            };
        } else {
            const timer = setTimeout(() => setIsVisible(false), 200);
            document.body.style.overflow = "";
            return () => {
                window.removeEventListener("keydown", handleKeyDown);
                clearTimeout(timer);
            };
        }
    }, [isOpen, onClose]);

    if (!isVisible && !isOpen) return null;

    return (
        <div
            className={`fixed inset-0 z-100 flex items-center justify-center p-3 sm:p-4 transition-all duration-300 ${
                isOpen ? "bg-black/40 backdrop-blur-sm opacity-100" : "bg-black/0 backdrop-blur-none opacity-0"
            }`}
            onClick={onClose}
            role="presentation"
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="sign-out-title"
                aria-describedby="sign-out-description"
                className={`bg-background rounded-xl sm:rounded-2xl w-full max-w-[90%] sm:max-w-sm shadow-2xl overflow-hidden transition-all duration-300 transform border border-gray-100 ${
                    isOpen ? "scale-100 translate-y-0 opacity-100" : "scale-95 translate-y-4 opacity-0"
                }`}
                onClick={(e) => e.stopPropagation()}
            >
                <div className="absolute top-3 right-3 sm:top-4 sm:right-4">
                    <button
                        onClick={onClose}
                        className="p-1.5 sm:p-2 text-gray-400 hover:text-gray-600 hover:bg-background/70 rounded-full transition-all cursor-pointer"
                    >
                        <X className="w-4 h-4 sm:w-5 sm:h-5" />
                    </button>
                </div>

                <div className="p-6 sm:p-8 flex flex-col items-center text-center">
                    {/* Minimal Icon with Secondary Color */}
                    <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-secondary/10 flex items-center justify-center mb-4 sm:mb-6 ring-4 ring-secondary/5">
                        <LogOut className="w-5 h-5 sm:w-7 sm:h-7 text-secondary ml-0.5 sm:ml-1" />
                    </div>

                    <h3 id="sign-out-title" className="text-lg sm:text-xl font-bold text-gray-900 mb-1.5 sm:mb-2">Sign Out</h3>
                    <p id="sign-out-description" className="text-gray-500 text-xs sm:text-sm leading-relaxed mb-6 sm:mb-8">
                        Are you sure you want to leave? <br />
                        You&apos;ll need to sign back in to shop.
                    </p>

                    <div className="flex flex-col gap-2 sm:gap-3 w-full">
                        <button
                            onClick={onConfirm}
                            disabled={isLoading}
                            className="w-full py-3 sm:py-3.5 bg-primary hover:bg-primary/90 active:scale-[0.98] text-white text-sm sm:text-base font-semibold rounded-lg sm:rounded-xl transition-all shadow-lg shadow-primary/20 flex items-center justify-center gap-2 disabled:opacity-70 cursor-pointer"
                        >
                            {isLoading ? (
                                <div className="flex gap-2">
                                    <div className="w-2.5 h-2.5 bg-white/40 rounded-full animate-pulse"></div>
                                    <div className="w-2.5 h-2.5 bg-white/60 rounded-full animate-pulse [animation-delay:0.2s]"></div>
                                    <div className="w-2.5 h-2.5 bg-white/40 rounded-full animate-pulse [animation-delay:0.4s]"></div>
                                </div>
                            ) : (
                                <span>Yes, Sign Out</span>
                            )}
                        </button>

                        <button
                            onClick={onClose}
                            disabled={isLoading}
                            className="w-full py-3 sm:py-3.5 text-gray-500 text-sm sm:text-base hover:text-gray-800 font-medium rounded-lg sm:rounded-xl transition-colors cursor-pointer"
                        >
                            Cancel
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
