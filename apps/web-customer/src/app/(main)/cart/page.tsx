"use client";

import dynamic from "next/dynamic";

const CartContent = dynamic(() => import("./cart-content"), {
    ssr: false,
    loading: () => <div className="min-h-screen bg-gray-50" />,
});

export default function CartPage() {
    return <CartContent />;
}
