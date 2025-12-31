/**
 * Products Page - Coming Soon
 */

import { ComingSoonPage } from "@/components/coming-soon-page";

export default function ProductsPage() {
    return (
        <ComingSoonPage
            title="Products"
            description="Add, edit, and manage your product listings, variants, and inventory."
            icon={
                <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
                    />
                </svg>
            }
        />
    );
}
