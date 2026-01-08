"use client";

import dynamic from "next/dynamic";

const CheckoutContent = dynamic(() => import("./CheckoutContent"), {
    ssr: false,
    loading: () => <div className="min-h-screen bg-gray-50" />,
});

export default function CheckoutPage() {
    return <CheckoutContent />;
}
