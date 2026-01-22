/**
 * Create Order Page
 * Allows vendors to manually create orders for customers
 */

"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { OrdersService, type CreateOrderInput } from "@/domain/orders/service";
import { useProductsQuery } from "@/lib/hooks/use-products-query";
import { useVendorIdStore } from "@/stores/use-vendor-id-store";
import { toast } from "@/stores/use-toast-store";
import { CustomerSearch } from "@/components/customer-search";
import { ProductPicker } from "@/components/product-picker";
import Image from "next/image";
import type { Product, ProductVariant } from "@/domain/products";

interface CustomerAddress {
    id: string;
    full_name: string;
    phone: string;
    address_line1: string;
    address_line2: string | null;
    landmark: string | null;
    city: string;
    state: string;
    pincode: string;
    country: string;
    is_default: boolean;
}

interface Customer {
    id: string;
    email: string;
    phone: string | null;
    full_name: string | null;
    addresses?: CustomerAddress[];
}

// Format currency
function formatCurrency(amount: number): string {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(amount);
}

interface OrderItem {
    product_id: string;
    variant_id?: string;
    quantity: number;
    unit_price: number;
    product?: Product;
    variant?: ProductVariant;
}

export default function CreateOrderPage() {
    const router = useRouter();
    const fetchVendorId = useVendorIdStore((state) => state.fetchVendorId);
    const vendorId = useVendorIdStore((state) => state.vendorId);

    // Customer Information
    const [selectedCustomer, setSelectedCustomer] = React.useState<Customer | null>(null);

    // Shipping Address
    const [shippingName, setShippingName] = React.useState("");
    const [shippingPhone, setShippingPhone] = React.useState("");
    const [addressLine1, setAddressLine1] = React.useState("");
    const [addressLine2, setAddressLine2] = React.useState("");
    const [landmark, setLandmark] = React.useState("");
    const [city, setCity] = React.useState("");
    const [state, setState] = React.useState("");
    const [pincode, setPincode] = React.useState("");
    const [country, setCountry] = React.useState("India");

    // Order Items
    const [orderItems, setOrderItems] = React.useState<OrderItem[]>([]);
    const [showProductPicker, setShowProductPicker] = React.useState(false);

    // Order Details
    const [shippingAmount, setShippingAmount] = React.useState(0);
    const [taxAmount, setTaxAmount] = React.useState(0);
    const [discountAmount, setDiscountAmount] = React.useState(0);
    const [customerNotes, setCustomerNotes] = React.useState("");
    const [vendorNotes, setVendorNotes] = React.useState("");
    const [paymentGateway, setPaymentGateway] = React.useState<"cash_on_delivery" | "razorpay" | "stripe">("cash_on_delivery");

    // Loading states
    const [loading, setLoading] = React.useState(false);
    const [submitting, setSubmitting] = React.useState(false);

    // Fetch vendor ID and products
    React.useEffect(() => {
        fetchVendorId();
    }, [fetchVendorId]);

    // Only load products when product picker is shown (lazy loading)
    const [productSearchQuery, setProductSearchQuery] = React.useState("");
    const { data: productsData, isLoading: productsLoading } = useProductsQuery({
        isActive: true,
        search: productSearchQuery || undefined,
        limit: showProductPicker ? 50 : 0, // Only fetch when picker is open
    });

    const products = showProductPicker ? (productsData?.products || []) : [];

    // Reset search when picker closes
    React.useEffect(() => {
        if (!showProductPicker) {
            setProductSearchQuery("");
        }
    }, [showProductPicker]);

    // Auto-fill shipping details from customer
    React.useEffect(() => {
        if (selectedCustomer) {
            // Get default address or first address
            const defaultAddress = selectedCustomer.addresses?.find((addr) => addr.is_default) || selectedCustomer.addresses?.[0];

            if (defaultAddress) {
                // Fill all shipping address fields from customer's saved address
                setShippingName(defaultAddress.full_name || selectedCustomer.full_name || "");
                setShippingPhone(defaultAddress.phone || selectedCustomer.phone || "");
                setAddressLine1(defaultAddress.address_line1 || "");
                setAddressLine2(defaultAddress.address_line2 || "");
                setLandmark(defaultAddress.landmark || "");
                setCity(defaultAddress.city || "");
                setState(defaultAddress.state || "");
                setPincode(defaultAddress.pincode || "");
                setCountry(defaultAddress.country || "India");
            } else {
                // No saved address, just fill basic info
                if (selectedCustomer.full_name) {
                    setShippingName(selectedCustomer.full_name);
                }
                if (selectedCustomer.phone) {
                    setShippingPhone(selectedCustomer.phone);
                }
            }
        }
    }, [selectedCustomer]);

    // Handle product selection from picker
    const handleProductSelect = (product: Product, variant?: ProductVariant) => {
        const unitPrice = variant ? variant.price : product.base_price;
        const variantId = variant?.id;

        // Check if item already exists
        const existingIndex = orderItems.findIndex(
            (item) => item.product_id === product.id && item.variant_id === variantId
        );

        if (existingIndex >= 0) {
            // Update existing item quantity
            const updated = [...orderItems];
            updated[existingIndex].quantity += 1;
            setOrderItems(updated);
            toast.success("Item quantity increased");
        } else {
            // Add new item
            setOrderItems([
                ...orderItems,
                {
                    product_id: product.id,
                    variant_id: variantId,
                    quantity: 1,
                    unit_price: unitPrice,
                    product: product,
                    variant: variant,
                },
            ]);
            toast.success("Product added to order");
        }

        setShowProductPicker(false);
    };

    // Remove item from order
    const handleRemoveItem = (index: number) => {
        setOrderItems(orderItems.filter((_, i) => i !== index));
    };

    // Update item quantity
    const handleUpdateQuantity = (index: number, quantity: number) => {
        if (quantity <= 0) return;
        const updated = [...orderItems];
        updated[index].quantity = quantity;
        setOrderItems(updated);
    };

    // Calculate totals
    const subtotal = orderItems.reduce((sum, item) => sum + item.unit_price * item.quantity, 0);
    const total = subtotal + shippingAmount + taxAmount - discountAmount;

    // Handle form submission
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        // Validation
        if (!selectedCustomer) {
            toast.error("Please select or add a customer");
            return;
        }

        if (!selectedCustomer.email.trim()) {
            toast.error("Customer email is required");
            return;
        }

        // Check if customer has phone OR shipping phone is provided
        const customerPhone = selectedCustomer.phone?.trim() || shippingPhone.trim();
        if (!customerPhone) {
            toast.error("Customer phone number is required. Please enter it in the shipping address section.");
            return;
        }

        if (orderItems.length === 0) {
            toast.error("Please add at least one item to the order");
            return;
        }

        if (!addressLine1 || !city || !state || !pincode) {
            toast.error("Please provide a complete shipping address");
            return;
        }

        setSubmitting(true);

        try {
            // Use shipping phone as fallback if customer phone is not available
            const finalCustomerPhone = selectedCustomer.phone?.trim() || shippingPhone.trim();
            
            const orderData: CreateOrderInput = {
                customerEmail: selectedCustomer.email.trim(),
                customerPhone: finalCustomerPhone,
                customerName: selectedCustomer.full_name?.trim() || undefined,
                items: orderItems.map((item) => ({
                    product_id: item.product_id,
                    variant_id: item.variant_id,
                    quantity: item.quantity,
                    unit_price: item.unit_price,
                })),
                shippingAddress: {
                    full_name: shippingName.trim() || selectedCustomer.full_name?.trim() || "Customer",
                    phone: shippingPhone.trim() || selectedCustomer.phone?.trim() || "",
                    address_line1: addressLine1.trim(),
                    address_line2: addressLine2.trim() || undefined,
                    landmark: landmark.trim() || undefined,
                    city: city.trim(),
                    state: state.trim(),
                    pincode: pincode.trim(),
                    country: country.trim() || "India",
                },
                shippingAmount,
                taxAmount,
                discountAmount,
                customerNotes: customerNotes.trim() || undefined,
                vendorNotes: vendorNotes.trim() || undefined,
                paymentGateway,
            };

            const order = await OrdersService.createOrder(orderData);

            toast.success(`Order ${order.order_number} created successfully`);
            router.push(`/dashboard/orders/${order.id}`);
        } catch (error) {
            console.error("Order creation error:", error);
            toast.error(error instanceof Error ? error.message : "Failed to create order");
        } finally {
            setSubmitting(false);
        }
    };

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
                        Create a new order for a customer
                    </p>
                </div>
                <Link
                    href="/dashboard/orders"
                    className="px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                    style={{
                        color: "var(--admin-text)",
                        border: "1px solid var(--admin-border)",
                        background: "var(--admin-bg-card)",
                    }}
                    onMouseEnter={(e) => {
                        e.currentTarget.style.background = "var(--admin-bg-hover)";
                    }}
                    onMouseLeave={(e) => {
                        e.currentTarget.style.background = "var(--admin-bg-card)";
                    }}
                >
                    Cancel
                </Link>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Left Column - Customer & Shipping */}
                    <div className="lg:col-span-2 space-y-6">
                        {/* Customer Information */}
                        <div
                            className="rounded-xl border p-6"
                            style={{
                                background: "var(--admin-bg-card)",
                                borderColor: "var(--admin-border)",
                                boxShadow: "var(--admin-shadow-sm)",
                            }}
                        >
                            <h2
                                className="text-lg font-semibold mb-4"
                                style={{
                                    color: "var(--admin-text)",
                                }}
                            >
                                Customer Information
                            </h2>
                            <div>
                                <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
                                    Search or Add Customer <span style={{ color: "var(--admin-error)" }}>*</span>
                                </label>
                                <CustomerSearch
                                    onSelectCustomer={setSelectedCustomer}
                                    selectedCustomer={selectedCustomer}
                                    required
                                />
                            </div>
                        </div>

                        {/* Shipping Address */}
                        <div
                            className="rounded-xl border p-6"
                            style={{
                                background: "var(--admin-bg-card)",
                                borderColor: "var(--admin-border)",
                                boxShadow: "var(--admin-shadow-sm)",
                            }}
                        >
                            <div className="flex items-center justify-between mb-4">
                                <h2
                                    className="text-lg font-semibold"
                                    style={{
                                        color: "var(--admin-text)",
                                    }}
                                >
                                    Shipping Address
                                </h2>
                                {selectedCustomer && selectedCustomer.addresses && selectedCustomer.addresses.length > 0 && (
                                    <span className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                                        ✓ Auto-filled from customer's saved address (editable)
                                    </span>
                                )}
                            </div>
                            <div className="space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium mb-1" style={{ color: "var(--admin-text)" }}>
                                            Full Name
                                        </label>
                                        <input
                                            type="text"
                                            value={shippingName}
                                            onChange={(e) => setShippingName(e.target.value)}
                                            className="w-full px-3 py-2 rounded-lg"
                                            style={{
                                                background: "var(--admin-bg-card)",
                                                border: "1px solid var(--admin-border)",
                                                color: "var(--admin-text)",
                                            }}
                                            onFocus={(e) => {
                                                e.target.style.borderColor = "var(--admin-secondary)";
                                                e.target.style.outline = "none";
                                            }}
                                            onBlur={(e) => {
                                                e.target.style.borderColor = "var(--admin-border)";
                                            }}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium mb-1" style={{ color: "var(--admin-text)" }}>
                                            Phone
                                        </label>
                                        <input
                                            type="tel"
                                            value={shippingPhone}
                                            onChange={(e) => setShippingPhone(e.target.value)}
                                            className="w-full px-3 py-2 rounded-lg"
                                            style={{
                                                background: "var(--admin-bg-card)",
                                                border: "1px solid var(--admin-border)",
                                                color: "var(--admin-text)",
                                            }}
                                            onFocus={(e) => {
                                                e.target.style.borderColor = "var(--admin-secondary)";
                                                e.target.style.outline = "none";
                                            }}
                                            onBlur={(e) => {
                                                e.target.style.borderColor = "var(--admin-border)";
                                            }}
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium mb-1" style={{ color: "var(--admin-text)" }}>
                                        Address Line 1 <span style={{ color: "var(--admin-error)" }}>*</span>
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={addressLine1}
                                        onChange={(e) => setAddressLine1(e.target.value)}
                                        className="w-full px-3 py-2 rounded-lg"
                                        style={{
                                            background: "var(--admin-bg-card)",
                                            border: "1px solid var(--admin-border)",
                                            color: "var(--admin-text)",
                                        }}
                                        onFocus={(e) => {
                                            e.target.style.borderColor = "var(--admin-secondary)";
                                            e.target.style.outline = "none";
                                        }}
                                        onBlur={(e) => {
                                            e.target.style.borderColor = "var(--admin-border)";
                                        }}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium mb-1" style={{ color: "var(--admin-text)" }}>
                                        Address Line 2
                                    </label>
                                    <input
                                        type="text"
                                        value={addressLine2}
                                        onChange={(e) => setAddressLine2(e.target.value)}
                                        className="w-full px-3 py-2 rounded-lg"
                                        style={{
                                            background: "var(--admin-bg-card)",
                                            border: "1px solid var(--admin-border)",
                                            color: "var(--admin-text)",
                                        }}
                                        onFocus={(e) => {
                                            e.target.style.borderColor = "var(--admin-secondary)";
                                            e.target.style.outline = "none";
                                        }}
                                        onBlur={(e) => {
                                            e.target.style.borderColor = "var(--admin-border)";
                                        }}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium mb-1" style={{ color: "var(--admin-text)" }}>
                                        Landmark
                                    </label>
                                    <input
                                        type="text"
                                        value={landmark}
                                        onChange={(e) => setLandmark(e.target.value)}
                                        className="w-full px-3 py-2 rounded-lg"
                                        style={{
                                            background: "var(--admin-bg-card)",
                                            border: "1px solid var(--admin-border)",
                                            color: "var(--admin-text)",
                                        }}
                                        onFocus={(e) => {
                                            e.target.style.borderColor = "var(--admin-secondary)";
                                            e.target.style.outline = "none";
                                        }}
                                        onBlur={(e) => {
                                            e.target.style.borderColor = "var(--admin-border)";
                                        }}
                                    />
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium mb-1" style={{ color: "var(--admin-text)" }}>
                                            City <span style={{ color: "var(--admin-error)" }}>*</span>
                                        </label>
                                        <input
                                            type="text"
                                            required
                                            value={city}
                                            onChange={(e) => setCity(e.target.value)}
                                            className="w-full px-3 py-2 rounded-lg"
                                            style={{
                                                background: "var(--admin-bg-card)",
                                                border: "1px solid var(--admin-border)",
                                                color: "var(--admin-text)",
                                            }}
                                            onFocus={(e) => {
                                                e.target.style.borderColor = "var(--admin-secondary)";
                                                e.target.style.outline = "none";
                                            }}
                                            onBlur={(e) => {
                                                e.target.style.borderColor = "var(--admin-border)";
                                            }}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium mb-1" style={{ color: "var(--admin-text)" }}>
                                            State <span style={{ color: "var(--admin-error)" }}>*</span>
                                        </label>
                                        <input
                                            type="text"
                                            required
                                            value={state}
                                            onChange={(e) => setState(e.target.value)}
                                            className="w-full px-3 py-2 rounded-lg"
                                            style={{
                                                background: "var(--admin-bg-card)",
                                                border: "1px solid var(--admin-border)",
                                                color: "var(--admin-text)",
                                            }}
                                            onFocus={(e) => {
                                                e.target.style.borderColor = "var(--admin-secondary)";
                                                e.target.style.outline = "none";
                                            }}
                                            onBlur={(e) => {
                                                e.target.style.borderColor = "var(--admin-border)";
                                            }}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium mb-1" style={{ color: "var(--admin-text)" }}>
                                            Pincode <span style={{ color: "var(--admin-error)" }}>*</span>
                                        </label>
                                        <input
                                            type="text"
                                            required
                                            value={pincode}
                                            onChange={(e) => setPincode(e.target.value)}
                                            className="w-full px-3 py-2 rounded-lg"
                                            style={{
                                                background: "var(--admin-bg-card)",
                                                border: "1px solid var(--admin-border)",
                                                color: "var(--admin-text)",
                                            }}
                                            onFocus={(e) => {
                                                e.target.style.borderColor = "var(--admin-secondary)";
                                                e.target.style.outline = "none";
                                            }}
                                            onBlur={(e) => {
                                                e.target.style.borderColor = "var(--admin-border)";
                                            }}
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium mb-1" style={{ color: "var(--admin-text)" }}>
                                        Country
                                    </label>
                                    <input
                                        type="text"
                                        value={country}
                                        onChange={(e) => setCountry(e.target.value)}
                                        className="w-full px-3 py-2 rounded-lg"
                                        style={{
                                            background: "var(--admin-bg-card)",
                                            border: "1px solid var(--admin-border)",
                                            color: "var(--admin-text)",
                                        }}
                                        onFocus={(e) => {
                                            e.target.style.borderColor = "var(--admin-secondary)";
                                            e.target.style.outline = "none";
                                        }}
                                        onBlur={(e) => {
                                            e.target.style.borderColor = "var(--admin-border)";
                                        }}
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Order Items */}
                        <div
                            className="rounded-xl border p-6"
                            style={{
                                background: "var(--admin-bg-card)",
                                borderColor: "var(--admin-border)",
                                boxShadow: "var(--admin-shadow-sm)",
                            }}
                        >
                            <div className="flex items-center justify-between mb-4">
                                <h2
                                    className="text-lg font-semibold"
                                    style={{
                                        color: "var(--admin-text)",
                                    }}
                                >
                                    Order Items
                                </h2>
                                <button
                                    type="button"
                                    onClick={() => setShowProductPicker(!showProductPicker)}
                                    className="px-4 py-2 rounded-lg text-sm font-medium text-white transition-colors"
                                    style={{
                                        background: "var(--admin-secondary)",
                                    }}
                                    onMouseEnter={(e) => {
                                        e.currentTarget.style.background = "var(--admin-secondary-hover)";
                                    }}
                                    onMouseLeave={(e) => {
                                        e.currentTarget.style.background = "var(--admin-secondary)";
                                    }}
                                >
                                    {showProductPicker ? "Hide Products" : "+ Add Products"}
                                </button>
                            </div>

                            {/* Product Picker */}
                            {showProductPicker && (
                                <div className="mb-6">
                                    <ProductPicker
                                        products={products}
                                        isLoading={productsLoading}
                                        onSelectProduct={handleProductSelect}
                                        onSearchChange={setProductSearchQuery}
                                    />
                                </div>
                            )}

                            {/* Items List */}
                            {orderItems.length > 0 ? (
                                <div className="space-y-3">
                                    {orderItems.map((item, index) => {
                                        const itemImage = item.variant?.image_url || item.product?.primary_image_url;
                                        return (
                                            <div
                                                key={index}
                                                className="flex items-center gap-4 p-4 border rounded-lg"
                                                style={{
                                                    borderColor: "var(--admin-border)",
                                                    background: "var(--admin-bg-card)",
                                                }}
                                            >
                                                {/* Item Image */}
                                                <div
                                                    className="w-16 h-16 rounded-lg overflow-hidden flex-shrink-0 border"
                                                    style={{
                                                        background: "var(--admin-bg)",
                                                        borderColor: "var(--admin-border)",
                                                    }}
                                                >
                                                    {itemImage ? (
                                                        <Image
                                                            src={itemImage}
                                                            alt={item.product?.name || "Product"}
                                                            width={64}
                                                            height={64}
                                                            className="w-full h-full object-cover"
                                                        />
                                                    ) : (
                                                        <div
                                                            className="w-full h-full flex items-center justify-center"
                                                            style={{ color: "var(--admin-text-muted)" }}
                                                        >
                                                            <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                <path
                                                                    strokeLinecap="round"
                                                                    strokeLinejoin="round"
                                                                    strokeWidth={2}
                                                                    d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                                                                />
                                                            </svg>
                                                        </div>
                                                    )}
                                                </div>

                                                {/* Item Details */}
                                                <div className="flex-1 min-w-0">
                                                    <p className="font-medium mb-1" style={{ color: "var(--admin-text)" }}>
                                                        {item.product?.name || "Product"}
                                                        {item.variant?.name && (
                                                            <span className="text-sm font-normal ml-2" style={{ color: "var(--admin-text-muted)" }}>
                                                                - {item.variant.name}
                                                            </span>
                                                        )}
                                                    </p>
                                                    <div className="flex items-center gap-4 text-sm">
                                                        <span style={{ color: "var(--admin-text-muted)" }}>
                                                            Price: <span className="font-medium" style={{ color: "var(--admin-text)" }}>{formatCurrency(item.unit_price)}</span>
                                                        </span>
                                                        <span style={{ color: "var(--admin-text-muted)" }}>
                                                            Qty: <span className="font-medium" style={{ color: "var(--admin-text)" }}>{item.quantity}</span>
                                                        </span>
                                                        <span className="font-semibold" style={{ color: "var(--admin-secondary)" }}>
                                                            Total: {formatCurrency(item.unit_price * item.quantity)}
                                                        </span>
                                                    </div>
                                                </div>

                                                {/* Quantity Control & Remove */}
                                                <div className="flex items-center gap-2">
                                                    <input
                                                        type="number"
                                                        min="1"
                                                        value={item.quantity}
                                                        onChange={(e) => handleUpdateQuantity(index, parseInt(e.target.value) || 1)}
                                                        className="w-20 px-2 py-1.5 rounded text-sm text-center"
                                                        style={{
                                                            background: "var(--admin-bg-card)",
                                                            border: "1px solid var(--admin-border)",
                                                            color: "var(--admin-text)",
                                                        }}
                                                        onFocus={(e) => {
                                                            e.target.style.borderColor = "var(--admin-secondary)";
                                                            e.target.style.outline = "none";
                                                        }}
                                                        onBlur={(e) => {
                                                            e.target.style.borderColor = "var(--admin-border)";
                                                        }}
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() => handleRemoveItem(index)}
                                                        className="p-2 rounded transition-colors"
                                                        style={{ color: "var(--admin-error)" }}
                                                        onMouseEnter={(e) => {
                                                            e.currentTarget.style.background = "var(--admin-error-light)";
                                                        }}
                                                        onMouseLeave={(e) => {
                                                            e.currentTarget.style.background = "transparent";
                                                        }}
                                                    >
                                                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                            <path
                                                                strokeLinecap="round"
                                                                strokeLinejoin="round"
                                                                strokeWidth={2}
                                                                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                                                            />
                                                        </svg>
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            ) : (
                                <div
                                    className="text-center py-12 rounded-lg border"
                                    style={{
                                        borderColor: "var(--admin-border)",
                                        background: "var(--admin-bg)",
                                    }}
                                >
                                    <svg
                                        className="w-12 h-12 mx-auto mb-3"
                                        style={{ color: "var(--admin-text-muted)" }}
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        stroke="currentColor"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={1.5}
                                            d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
                                        />
                                    </svg>
                                    <p className="text-sm font-medium mb-1" style={{ color: "var(--admin-text)" }}>
                                        No items added yet
                                    </p>
                                    <p className="text-sm mb-4" style={{ color: "var(--admin-text-muted)" }}>
                                        Click &quot;+ Add Products&quot; to add items to this order
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() => setShowProductPicker(true)}
                                        className="px-4 py-2 rounded-lg text-sm font-medium text-white transition-colors"
                                        style={{
                                            background: "var(--admin-secondary)",
                                        }}
                                        onMouseEnter={(e) => {
                                            e.currentTarget.style.background = "var(--admin-secondary-hover)";
                                        }}
                                        onMouseLeave={(e) => {
                                            e.currentTarget.style.background = "var(--admin-secondary)";
                                        }}
                                    >
                                        Add Products
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* Notes */}
                        <div
                            className="rounded-xl border p-6"
                            style={{
                                background: "var(--admin-bg-card)",
                                borderColor: "var(--admin-border)",
                                boxShadow: "var(--admin-shadow-sm)",
                            }}
                        >
                            <h2
                                className="text-lg font-semibold mb-4"
                                style={{
                                    color: "var(--admin-text)",
                                }}
                            >
                                Notes
                            </h2>
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium mb-1" style={{ color: "var(--admin-text)" }}>
                                        Customer Notes
                                    </label>
                                    <textarea
                                        value={customerNotes}
                                        onChange={(e) => setCustomerNotes(e.target.value)}
                                        rows={3}
                                        className="w-full px-3 py-2 rounded-lg"
                                        style={{
                                            background: "var(--admin-bg-card)",
                                            border: "1px solid var(--admin-border)",
                                            color: "var(--admin-text)",
                                        }}
                                        placeholder="Any special instructions from the customer..."
                                        onFocus={(e) => {
                                            e.target.style.borderColor = "var(--admin-secondary)";
                                            e.target.style.outline = "none";
                                        }}
                                        onBlur={(e) => {
                                            e.target.style.borderColor = "var(--admin-border)";
                                        }}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium mb-1" style={{ color: "var(--admin-text)" }}>
                                        Vendor Notes
                                    </label>
                                    <textarea
                                        value={vendorNotes}
                                        onChange={(e) => setVendorNotes(e.target.value)}
                                        rows={3}
                                        className="w-full px-3 py-2 rounded-lg"
                                        style={{
                                            background: "var(--admin-bg-card)",
                                            border: "1px solid var(--admin-border)",
                                            color: "var(--admin-text)",
                                        }}
                                        placeholder="Internal notes (not visible to customer)..."
                                        onFocus={(e) => {
                                            e.target.style.borderColor = "var(--admin-secondary)";
                                            e.target.style.outline = "none";
                                        }}
                                        onBlur={(e) => {
                                            e.target.style.borderColor = "var(--admin-border)";
                                        }}
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Right Column - Order Summary */}
                    <div className="lg:col-span-1">
                        <div
                            className="rounded-xl border p-6 sticky top-6"
                            style={{
                                background: "var(--admin-bg-card)",
                                borderColor: "var(--admin-border)",
                                boxShadow: "var(--admin-shadow-sm)",
                            }}
                        >
                            <h2
                                className="text-lg font-semibold mb-4"
                                style={{
                                    color: "var(--admin-text)",
                                }}
                            >
                                Order Summary
                            </h2>

                            <div className="space-y-4">
                                <div className="flex justify-between text-sm">
                                    <span style={{ color: "var(--admin-text-muted)" }}>Subtotal</span>
                                    <span className="font-medium" style={{ color: "var(--admin-text)" }}>
                                        {formatCurrency(subtotal)}
                                    </span>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium mb-1" style={{ color: "var(--admin-text)" }}>
                                        Shipping
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        value={shippingAmount}
                                        onChange={(e) => setShippingAmount(parseFloat(e.target.value) || 0)}
                                        className="w-full px-3 py-2 rounded-lg"
                                        style={{
                                            background: "var(--admin-bg-card)",
                                            border: "1px solid var(--admin-border)",
                                            color: "var(--admin-text)",
                                        }}
                                        onFocus={(e) => {
                                            e.target.style.borderColor = "var(--admin-secondary)";
                                            e.target.style.outline = "none";
                                        }}
                                        onBlur={(e) => {
                                            e.target.style.borderColor = "var(--admin-border)";
                                        }}
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium mb-1" style={{ color: "var(--admin-text)" }}>
                                        Tax
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        value={taxAmount}
                                        onChange={(e) => setTaxAmount(parseFloat(e.target.value) || 0)}
                                        className="w-full px-3 py-2 rounded-lg"
                                        style={{
                                            background: "var(--admin-bg-card)",
                                            border: "1px solid var(--admin-border)",
                                            color: "var(--admin-text)",
                                        }}
                                        onFocus={(e) => {
                                            e.target.style.borderColor = "var(--admin-secondary)";
                                            e.target.style.outline = "none";
                                        }}
                                        onBlur={(e) => {
                                            e.target.style.borderColor = "var(--admin-border)";
                                        }}
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium mb-1" style={{ color: "var(--admin-text)" }}>
                                        Discount
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        value={discountAmount}
                                        onChange={(e) => setDiscountAmount(parseFloat(e.target.value) || 0)}
                                        className="w-full px-3 py-2 rounded-lg"
                                        style={{
                                            background: "var(--admin-bg-card)",
                                            border: "1px solid var(--admin-border)",
                                            color: "var(--admin-text)",
                                        }}
                                        onFocus={(e) => {
                                            e.target.style.borderColor = "var(--admin-secondary)";
                                            e.target.style.outline = "none";
                                        }}
                                        onBlur={(e) => {
                                            e.target.style.borderColor = "var(--admin-border)";
                                        }}
                                    />
                                </div>

                                <div className="pt-4 border-t" style={{ borderColor: "var(--admin-border)" }}>
                                    <div className="flex justify-between text-lg font-bold" style={{ color: "var(--admin-text)" }}>
                                        <span>Total</span>
                                        <span>{formatCurrency(total)}</span>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium mb-1" style={{ color: "var(--admin-text)" }}>
                                        Payment Method
                                    </label>
                                    <select
                                        value={paymentGateway}
                                        onChange={(e) => setPaymentGateway(e.target.value as any)}
                                        className="w-full px-3 py-2 rounded-lg"
                                        style={{
                                            background: "var(--admin-bg-card)",
                                            border: "1px solid var(--admin-border)",
                                            color: "var(--admin-text)",
                                        }}
                                        onFocus={(e) => {
                                            e.target.style.borderColor = "var(--admin-secondary)";
                                            e.target.style.outline = "none";
                                        }}
                                        onBlur={(e) => {
                                            e.target.style.borderColor = "var(--admin-border)";
                                        }}
                                    >
                                        <option value="cash_on_delivery">Cash on Delivery</option>
                                        <option value="razorpay">Razorpay</option>
                                        <option value="stripe">Stripe</option>
                                    </select>
                                </div>

                                <button
                                    type="submit"
                                    disabled={submitting || orderItems.length === 0}
                                    className="w-full px-4 py-3 rounded-lg text-sm font-medium text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                    style={{
                                        background: "var(--admin-secondary)",
                                    }}
                                    onMouseEnter={(e) => {
                                        if (!e.currentTarget.disabled) {
                                            e.currentTarget.style.background = "var(--admin-secondary-hover)";
                                        }
                                    }}
                                    onMouseLeave={(e) => {
                                        if (!e.currentTarget.disabled) {
                                            e.currentTarget.style.background = "var(--admin-secondary)";
                                        }
                                    }}
                                >
                                    {submitting ? "Creating..." : "Create Order"}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </form>
        </div>
    );
}
