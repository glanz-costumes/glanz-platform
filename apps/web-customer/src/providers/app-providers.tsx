"use client";

import { AppProgressBar as ProgressBar } from 'next-nprogress-bar';
import { Suspense } from 'react';
import SpinWheelManager from '@/components/gamification/SpinWheelManager';

export function AppProviders({ children }: { children: React.ReactNode }) {
    return (
        <>
            <Suspense fallback={null}>
                <ProgressBar
                    height="4px"
                    color="#000000"
                    options={{ showSpinner: false }}
                />
            </Suspense>
            <SpinWheelManager />
            {children}
        </>
    );
}
