"use client";

import { useEffect } from "react";

/**
 * Web Vitals Reporter
 * 
 * Monitors Core Web Vitals (CLS, FCP, FID, INP, LCP, TTFB) and reports them.
 * In development: logs to console.
 * In production: can be extended to send to analytics endpoint.
 */

type WebVitalMetric = {
    name: string;
    value: number;
    rating: "good" | "needs-improvement" | "poor";
    id: string;
};

function getRating(name: string, value: number): "good" | "needs-improvement" | "poor" {
    const thresholds: Record<string, [number, number]> = {
        CLS: [0.1, 0.25],
        FCP: [1800, 3000],
        FID: [100, 300],
        INP: [200, 500],
        LCP: [2500, 4000],
        TTFB: [800, 1800],
    };

    const [good, poor] = thresholds[name] || [Infinity, Infinity];
    if (value <= good) return "good";
    if (value <= poor) return "needs-improvement";
    return "poor";
}

function reportMetric(metric: WebVitalMetric) {
    // Development: log to console with color coding
    if (process.env.NODE_ENV === "development") {
        const colors = {
            good: "color: #0cce6b",
            "needs-improvement": "color: #ffa400",
            poor: "color: #ff4e42",
        };

        const formattedValue = metric.name === "CLS" 
            ? metric.value.toFixed(3) 
            : `${Math.round(metric.value)}ms`;

            /*
            console.log(
                `%c[Web Vitals] ${metric.name}: ${formattedValue} (${metric.rating})`,
                `color: ${metric.rating === "good" ? "#10b981" : metric.rating === "needs-improvement" ? "#f59e0b" : "#ef4444"}; font-weight: bold;`,
            );
            */
    }

    // Production: send to analytics (optional beacon endpoint)
    // Uncomment to enable:
    // if (process.env.NODE_ENV === "production") {
    //     navigator.sendBeacon?.("/api/analytics/vitals", JSON.stringify(metric));
    // }
}

export function WebVitals() {
    useEffect(() => {
        // Dynamically import web-vitals to avoid bundling when not needed
        import("web-vitals").then(({ onCLS, onFCP, onINP, onLCP, onTTFB }) => {
            const handle = (metric: { name: string; value: number; id: string }) => {
                reportMetric({
                    name: metric.name,
                    value: metric.value,
                    rating: getRating(metric.name, metric.value),
                    id: metric.id,
                });
            };

            onCLS(handle);
            onFCP(handle);
            onINP(handle);
            onLCP(handle);
            onTTFB(handle);
        }).catch(() => {
            // web-vitals not available — silently ignore
        });
    }, []);

    return null; // This component renders nothing
}
