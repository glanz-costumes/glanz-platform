"use client";

import { useEffect } from "react";

interface ViewTrackerProps {
    productSlug: string;
}

export function ViewTracker({ productSlug }: ViewTrackerProps) {
    useEffect(() => {
        // Use sessionStorage to avoid counting duplicate views in the same session
        const viewedKey = `viewed_product_${productSlug}`;
        const alreadyViewed = sessionStorage.getItem(viewedKey);

        if (alreadyViewed) {
            return; // Already viewed in this session
        }

        // Mark as viewed in this session
        sessionStorage.setItem(viewedKey, "true");

        // Increment view count via API
        fetch(`/api/products/${productSlug}/view`, {
            method: "POST",
        }).catch((error) => {
            console.error("Failed to track view:", error);
        });
    }, [productSlug]);

    return null; // This component doesn't render anything
}
