/**
 * Performance Logger
 * Tracks route change to first data render time per page
 */

type PagePerformance = {
    route: string;
    startTime: number;
    endTime?: number;
    duration?: number;
};

const performanceLog: Map<string, PagePerformance> = new Map();

export function startPagePerformance(route: string): () => void {
    const startTime = performance.now();
    performanceLog.set(route, { route, startTime });

    // Return stop function
    return () => {
        const entry = performanceLog.get(route);
        if (entry) {
            const endTime = performance.now();
            const duration = endTime - startTime;
            entry.endTime = endTime;
            entry.duration = duration;

            // Log to console in development
            if (process.env.NODE_ENV === "development") {
                console.log(`[Performance] ${route}: ${duration.toFixed(2)}ms`);
            }

            // Track worst performers
            const allDurations = Array.from(performanceLog.values())
                .filter((e) => e.duration !== undefined)
                .map((e) => ({ route: e.route, duration: e.duration! }))
                .sort((a, b) => b.duration - a.duration);

            if (allDurations.length > 0 && duration > 1000) {
                console.warn(`[Performance] Slow page detected: ${route} took ${duration.toFixed(2)}ms`);
                console.warn(`[Performance] Top 3 slowest pages:`, allDurations.slice(0, 3));
            }
        }
    };
}

export function getPagePerformance(route: string): PagePerformance | undefined {
    return performanceLog.get(route);
}

export function getAllPerformanceData(): PagePerformance[] {
    return Array.from(performanceLog.values());
}

export function getWorstPerformers(limit = 5): PagePerformance[] {
    return Array.from(performanceLog.values())
        .filter((e) => e.duration !== undefined)
        .sort((a, b) => (b.duration || 0) - (a.duration || 0))
        .slice(0, limit);
}
