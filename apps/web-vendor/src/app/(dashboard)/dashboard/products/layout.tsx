/**
 * Products Layout
 * Forces dynamic rendering to prevent static generation errors
 */

import type { ReactNode } from 'react';

export const dynamic = 'force-dynamic';

export default function ProductsLayout({
    children,
}: {
    children: ReactNode;
}) {
    return <>{children}</>;
}
