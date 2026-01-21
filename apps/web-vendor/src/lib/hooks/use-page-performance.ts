/**
 * Hook to track page performance
 * Call this at the start of page component to track route change to data render
 */

import * as React from "react";
import { usePathname } from "next/navigation";
import { startPagePerformance } from "@/lib/performance-logger";

export function usePagePerformance() {
    const pathname = usePathname();

    React.useEffect(() => {
        const stop = startPagePerformance(pathname);

        // Stop tracking when component unmounts or pathname changes
        return () => {
            stop();
        };
    }, [pathname]);
}
