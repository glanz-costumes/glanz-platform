"use client";

import { AppProgressBar as ProgressBar } from 'next-nprogress-bar';
import { motion, AnimatePresence } from 'framer-motion';
import { usePathname } from 'next/navigation';
import { Suspense } from 'react';

export function AppProviders({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();

    return (
        <>
            <Suspense fallback={null}>
                <ProgressBar
                    height="4px"
                    color="#000000"
                    options={{ showSpinner: false }}
                />
            </Suspense>
            {/* Simple page transition wrapper */}
            <AnimatePresence mode="wait" initial={false}>
                <motion.div
                    key={pathname}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.3, ease: 'easeInOut' }}
                >
                    {children}
                </motion.div>
            </AnimatePresence>
        </>
    );
}
