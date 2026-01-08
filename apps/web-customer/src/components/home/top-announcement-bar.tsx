"use client";

/**
 * Top Announcement Bar - Fixed at top of mobile homepage
 * Purpose: Create urgency and increase average order value
 */
export function TopAnnouncementBar() {
    return (
        <div className="fixed top-0 left-0 right-0 z-50 bg-[var(--primary)] text-white text-center py-2 px-4 h-[36px] flex items-center justify-center lg:hidden safe-area-top">
            <p className="text-xs sm:text-[13px] font-medium">
                FREE SHIPPING ON ORDERS OVER ₹1999
            </p>
        </div>
    );
}
