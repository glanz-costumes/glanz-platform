/**
 * Create Order Page
 * DISABLED: Orders can only be created from the customer side
 * Vendors can only view and manage existing orders
 */

"use client";

import * as React from "react";
import Link from "next/link";
import { ShoppingCart, ArrowLeft } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

// Commented out - order creation disabled
// import { useRouter } from "next/navigation";
// import { OrdersService, type CreateOrderInput } from "@/domain/orders/service";
// import { useProductsQuery } from "@/lib/hooks/use-products-query";
// import { useVendorIdStore } from "@/stores/use-vendor-id-store";
// import { toast } from "@/stores/use-toast-store";
// import { CustomerSearch } from "@/components/customer-search";
// import { ProductPicker } from "@/components/product-picker";
// import Image from "next/image";
// import type { Product, ProductVariant } from "@/domain/products";
// import { Eye } from "lucide-react";
// import {
//     Dialog,
//     DialogContent,
//     DialogHeader,
//     DialogTitle,
//     DialogDescription,
// } from "@/components/ui/dialog";

// Commented out - order creation disabled
// interface CustomerAddress {
//     id: string;
//     full_name: string;
//     phone: string;
//     address_line1: string;
//     address_line2: string | null;
//     landmark: string | null;
//     city: string;
//     state: string;
//     pincode: string;
//     country: string;
//     is_default: boolean;
// }

// interface Customer {
//     id: string;
//     email: string;
//     phone: string | null;
//     full_name: string | null;
//     addresses?: CustomerAddress[];
// }

// // Format currency
// function formatCurrency(amount: number): string {
//     return new Intl.NumberFormat("en-IN", {
//         style: "currency",
//         currency: "INR",
//         minimumFractionDigits: 0,
//         maximumFractionDigits: 0,
//     }).format(amount);
// }

// interface OrderItem {
//     product_id: string;
//     variant_id?: string;
//     quantity: number;
//     unit_price: number;
//     product?: Product;
//     variant?: ProductVariant;
// }

export default function CreateOrderPage() {
    // Commented out - order creation disabled
    // const router = useRouter();
    // const fetchVendorId = useVendorIdStore((state) => state.fetchVendorId);
    // const vendorId = useVendorIdStore((state) => state.vendorId);

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <div className="flex items-center gap-2 text-sm mb-2" style={{ color: "var(--admin-text-muted)" }}>
                        <Link href="/dashboard/orders" className="hover:underline">
                            Orders
                        </Link>
                        <span>/</span>
                        <span style={{ color: "var(--admin-text)" }}>Create Order</span>
                    </div>
                    <h1 className="text-2xl sm:text-3xl font-bold" style={{ color: "var(--admin-text)" }}>
                        Create Order
                    </h1>
                    <p className="mt-1" style={{ color: "var(--admin-text-muted)" }}>
                        Order creation is not available from vendor side
                    </p>
                </div>
                <Button
                    variant="outline"
                    asChild
                >
                    <Link href="/dashboard/orders">
                        <ArrowLeft className="w-4 h-4 mr-2" />
                        Back to Orders
                    </Link>
                </Button>
            </div>

            {/* Disabled Message */}
            <Card>
                <CardContent className="flex flex-col items-center justify-center py-16 text-center">
                    <div
                        className="w-20 h-20 rounded-full flex items-center justify-center mb-6"
                        style={{
                            background: "var(--admin-secondary-light)",
                        }}
                    >
                        <ShoppingCart
                            className="w-10 h-10"
                            style={{ color: "var(--admin-secondary)" }}
                        />
                    </div>
                    <h2 className="text-2xl font-semibold mb-3" style={{ color: "var(--admin-text)" }}>
                        Order Creation Disabled
                    </h2>
                    <p className="text-base mb-2 max-w-md" style={{ color: "var(--admin-text-muted)" }}>
                        Orders can only be created from the customer side. Customers place orders through the web store.
                    </p>
                    <p className="text-sm mb-6 max-w-md" style={{ color: "var(--admin-text-muted)" }}>
                        As a vendor, you can view and manage existing orders from the orders list page.
                    </p>
                    <Button
                        asChild
                        style={{
                            background: "var(--admin-secondary)",
                            color: "#fff",
                        }}
                    >
                        <Link href="/dashboard/orders">
                            View Orders
                        </Link>
                    </Button>
                </CardContent>
            </Card>
        </div>
    );
}
