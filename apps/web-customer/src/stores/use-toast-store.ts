/**
 * Toast Store - Global toast notification state management
 */

import { create } from "zustand";

export type ToastType = "error" | "success" | "warning" | "info";

interface ToastMessage {
    id: string;
    message: string;
    type: ToastType;
}

interface ToastState {
    toasts: ToastMessage[];
    showToast: (message: string, type?: ToastType) => void;
    hideToast: (id: string) => void;
    clearToasts: () => void;
}

export const useToastStore = create<ToastState>((set) => ({
    toasts: [],

    showToast: (message: string, type: ToastType = "error") => {
        const id = Date.now().toString();
        set((state) => ({
            toasts: [...state.toasts, { id, message, type }],
        }));

        // Auto-dismiss after 4 seconds
        setTimeout(() => {
            set((state) => ({
                toasts: state.toasts.filter((t) => t.id !== id),
            }));
        }, 4000);
    },

    hideToast: (id: string) => {
        set((state) => ({
            toasts: state.toasts.filter((t) => t.id !== id),
        }));
    },

    clearToasts: () => {
        set({ toasts: [] });
    },
}));

// Convenience functions for direct usage
export const toast = {
    error: (message: string) => useToastStore.getState().showToast(message, "error"),
    success: (message: string) => useToastStore.getState().showToast(message, "success"),
    warning: (message: string) => useToastStore.getState().showToast(message, "warning"),
    info: (message: string) => useToastStore.getState().showToast(message, "info"),
};
