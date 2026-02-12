"use client";

import { useEffect } from "react";
import { Product } from "./product-card";

interface ViewTrackerProps {
    product: Product;
}

const MAX_RECENTLY_VIEWED = 10;
const STORAGE_KEY = "recently_viewed_products";

export function ViewTracker({ product }: ViewTrackerProps) {
    const productSlug = product.slug;

    useEffect(() => {
        // 1. Increment view count via API
        const viewedSessionKey = `viewed_product_session_${productSlug}`;
        const alreadyViewedInSession = sessionStorage.getItem(viewedSessionKey);

        if (!alreadyViewedInSession) {
            sessionStorage.setItem(viewedSessionKey, "true");
            fetch(`/api/products/${productSlug}/view`, {
                method: "POST",
            }).catch((error) => {
                console.error("Failed to track view API:", error);
            });
        }

        // 2. Save to localStorage for "Recently Viewed" section
        try {
            const stored = localStorage.getItem(STORAGE_KEY);
            let recentlyViewed: Product[] = stored ? JSON.parse(stored) : [];

            // Remove if already exists to move it to the front
            recentlyViewed = recentlyViewed.filter((p) => p.slug !== productSlug);

            // Add to the front
            recentlyViewed.unshift(product);

            // Limit the list
            if (recentlyViewed.length > MAX_RECENTLY_VIEWED) {
                recentlyViewed = recentlyViewed.slice(0, MAX_RECENTLY_VIEWED);
            }

            localStorage.setItem(STORAGE_KEY, JSON.stringify(recentlyViewed));
        } catch (error) {
            console.error("Failed to save to recently viewed:", error);
        }
    }, [product, productSlug]);

    return null;
}
