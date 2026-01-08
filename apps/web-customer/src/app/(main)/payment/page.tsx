"use client";

import dynamic from "next/dynamic";

const PaymentContent = dynamic(() => import("./PaymentContent"), {
    ssr: false,
    loading: () => <div className="min-h-screen bg-gray-50" />,
});

export default function PaymentPage() {
    return <PaymentContent />;
}
