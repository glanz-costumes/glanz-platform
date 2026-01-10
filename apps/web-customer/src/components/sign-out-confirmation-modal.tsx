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
        if (isOpen) {
            // Small delay to allow mounting before transition
            const timer = setTimeout(() => setIsVisible(true), 10);
            document.body.style.overflow = "hidden";
            return () => clearTimeout(timer);
        } else {
            const timer = setTimeout(() => setIsVisible(false), 200);
            document.body.style.overflow = "";
            return () => clearTimeout(timer);
        }
    }, [isOpen]);

    if (!isVisible && !isOpen) return null;

    return (
        <div
            className={`fixed inset-0 z-100 flex items-center justify-center p-4 transition-all duration-300 ${
                isOpen ? "bg-black/40 backdrop-blur-sm opacity-100" : "bg-black/0 backdrop-blur-none opacity-0"
            }`}
            onClick={onClose}
        >
            <div
                className={`bg-white rounded-2xl w-full max-w-sm shadow-2xl overflow-hidden transition-all duration-300 transform border border-gray-100 ${
                    isOpen ? "scale-100 translate-y-0 opacity-100" : "scale-95 translate-y-4 opacity-0"
                }`}
                onClick={(e) => e.stopPropagation()}
            >
                <div className="absolute top-4 right-4">
                    <button
                        onClick={onClose}
                        className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-50 rounded-full transition-all cursor-pointer"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="p-8 flex flex-col items-center text-center">
                    {/* Minimal Icon with Secondary Color */}
                    <div className="w-16 h-16 rounded-full bg-secondary/10 flex items-center justify-center mb-6 ring-4 ring-secondary/5">
                        <LogOut className="w-7 h-7 text-secondary ml-1" />
                    </div>

                    <h3 className="text-xl font-bold text-gray-900 mb-2">Sign Out</h3>
                    <p className="text-gray-500 text-sm leading-relaxed mb-8">
                        Are you sure you want to leave? <br />
                        You&apos;ll need to sign back in to shop.
                    </p>

                    <div className="flex flex-col gap-3 w-full">
                        <button
                            onClick={onConfirm}
                            disabled={isLoading}
                            className="w-full py-3.5 bg-primary hover:bg-primary/90 active:scale-[0.98] text-white font-semibold rounded-xl transition-all shadow-lg shadow-primary/20 flex items-center justify-center gap-2 disabled:opacity-70 cursor-pointer"
                        >
                            {isLoading ? (
                                <>
                                    <Loader2 className="w-5 h-5 animate-spin" />
                                    <span>Signing out...</span>
                                </>
                            ) : (
                                <span>Yes, Sign Out</span>
                            )}
                        </button>

                        <button
                            onClick={onClose}
                            disabled={isLoading}
                            className="w-full py-3.5 text-gray-500 hover:text-gray-800 font-medium rounded-xl transition-colors cursor-pointer"
                        >
                            Cancel
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
