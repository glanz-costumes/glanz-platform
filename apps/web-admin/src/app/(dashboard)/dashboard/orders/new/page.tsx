/**
 * Create Order Page
 * Admin can create orders for existing or new customers
 */

"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createBrowserClient } from "@glanz/supabase-client";
import { PaymentGateway } from "@glanz/contracts";

const INDIAN_STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh",
  "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka",
  "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram",
  "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu",
  "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal",
  "Delhi", "Jammu and Kashmir", "Ladakh"
];

interface Customer {
  id: string;
  email: string;
  full_name: string;
  phone: string | null;
}

interface Vendor {
  id: string;
  store_name: string;
  email: string;
}

interface Product {
  id: string;
  name: string;
  base_price: number;
  compare_at_price: number | null;
  primary_image_url: string | null;
  vendor: {
    id: string;
    store_name: string;
  };
  variants: Array<{
    id: string;
    name: string;
    size: string | null;
    color: string | null;
    price: number;
    compare_at_price: number | null;
    image_url: string | null;
  }>;
}

interface OrderItem {
  product_id: string;
  product_name: string;
  variant_id: string | null;
  variant_name: string | null;
  unit_price: number;
  quantity: number;
  total_price: number;
  image_url: string | null;
}

export default function CreateOrderPage() {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  // Step 1: Customer
  const [selectedCustomerId, setSelectedCustomerId] = React.useState("");
  const [selectedCustomer, setSelectedCustomer] = React.useState<Customer | null>(null);
  const [customers, setCustomers] = React.useState<Customer[]>([]);
  const [customerSearch, setCustomerSearch] = React.useState("");
  const [showCustomerDropdown, setShowCustomerDropdown] = React.useState(false);

  // Step 2: Vendor
  const [selectedVendorId, setSelectedVendorId] = React.useState("");
  const [vendors, setVendors] = React.useState<Vendor[]>([]);

  // Step 3: Products
  const [products, setProducts] = React.useState<Product[]>([]);
  const [productSearch, setProductSearch] = React.useState("");
  const [orderItems, setOrderItems] = React.useState<OrderItem[]>([]);

  // Step 4: Shipping Address
  const [shippingAddress, setShippingAddress] = React.useState({
    full_name: "",
    phone: "",
    address_line1: "",
    address_line2: "",
    landmark: "",
    city: "",
    state: "",
    pincode: "",
    country: "India",
  });

  // Step 5: Payment & Notes
  const [paymentMethod, setPaymentMethod] = React.useState<PaymentGateway>(PaymentGateway.CASH_ON_DELIVERY);
  const [customerNotes, setCustomerNotes] = React.useState("");

  const getAuthToken = async () => {
    const supabase = createBrowserClient();
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token;
  };

  // Fetch customers
  React.useEffect(() => {
    const fetchCustomers = async () => {
      try {
        const token = await getAuthToken();
        if (!token) return;

        const response = await fetch("/api/customers?limit=1000", {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (response.ok) {
          const data = await response.json();
          setCustomers(data.customers || []);
        }
      } catch (error) {
        console.error("Error fetching customers:", error);
      }
    };

    fetchCustomers();
  }, []);

  // Fetch vendors
  React.useEffect(() => {
    const fetchVendors = async () => {
      try {
        const token = await getAuthToken();
        if (!token) return;

        const response = await fetch("/api/vendors?limit=1000&status=active", {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (response.ok) {
          const data = await response.json();
          setVendors(data.vendors || []);
        }
      } catch (error) {
        console.error("Error fetching vendors:", error);
      }
    };

    fetchVendors();
  }, []);

  // Fetch products when vendor is selected
  React.useEffect(() => {
    if (!selectedVendorId) {
      setProducts([]);
      return;
    }

    const fetchProducts = async () => {
      try {
        const token = await getAuthToken();
        if (!token) return;

        const response = await fetch(`/api/products?vendorId=${selectedVendorId}&limit=200`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (response.ok) {
          const data = await response.json();
          setProducts(data.products || []);
        }
      } catch (error) {
        console.error("Error fetching products:", error);
      }
    };

    fetchProducts();
  }, [selectedVendorId]);

  // Update shipping address when customer is selected
  React.useEffect(() => {
    if (selectedCustomer) {
      setShippingAddress(prev => ({
        ...prev,
        full_name: selectedCustomer.full_name || "",
        phone: selectedCustomer.phone || "",
      }));
    }
  }, [selectedCustomer]);

  const handleSelectCustomer = (customer: Customer) => {
    setSelectedCustomer(customer);
    setSelectedCustomerId(customer.id);
    setCustomerSearch(customer.full_name || customer.email);
    setShowCustomerDropdown(false);
  };

  const handleCustomerSearchChange = (value: string) => {
    setCustomerSearch(value);
    setShowCustomerDropdown(true);
    if (!value) {
      setSelectedCustomer(null);
      setSelectedCustomerId("");
    }
  };

  const handleAddProduct = (product: Product, variantId?: string) => {
    const variant = variantId ? product.variants.find(v => v.id === variantId) : null;
    const unitPrice = variant ? variant.price : product.base_price;
    const variantName = variant 
      ? [variant.size, variant.color].filter(Boolean).join(" / ") || null
      : null;
    const imageUrl = variant?.image_url || product.primary_image_url;

    // Check if item already exists
    const existingIndex = orderItems.findIndex(
      item => item.product_id === product.id && item.variant_id === (variantId || null)
    );

    if (existingIndex >= 0) {
      // Update quantity
      const updatedItems = [...orderItems];
      updatedItems[existingIndex].quantity += 1;
      updatedItems[existingIndex].total_price = updatedItems[existingIndex].unit_price * updatedItems[existingIndex].quantity;
      setOrderItems(updatedItems);
    } else {
      // Add new item
      setOrderItems([
        ...orderItems,
        {
          product_id: product.id,
          product_name: product.name,
          variant_id: variantId || null,
          variant_name: variantName,
          unit_price: unitPrice,
          quantity: 1,
          total_price: unitPrice,
          image_url: imageUrl,
        },
      ]);
    }
  };

  const handleRemoveItem = (index: number) => {
    setOrderItems(orderItems.filter((_, i) => i !== index));
  };

  const handleUpdateQuantity = (index: number, quantity: number) => {
    if (quantity < 1) return;
    const updatedItems = [...orderItems];
    updatedItems[index].quantity = quantity;
    updatedItems[index].total_price = updatedItems[index].unit_price * quantity;
    setOrderItems(updatedItems);
  };


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      // Validate
      if (!selectedCustomerId) {
        throw new Error("Please select a customer");
      }
      if (!selectedVendorId) {
        throw new Error("Please select a vendor");
      }
      if (orderItems.length === 0) {
        throw new Error("Please add at least one product to the order");
      }
      if (!shippingAddress.full_name || !shippingAddress.address_line1 || !shippingAddress.city || !shippingAddress.state || !shippingAddress.pincode) {
        throw new Error("Please fill in complete shipping address");
      }

      const token = await getAuthToken();
      if (!token) {
        throw new Error("Session expired. Please login again.");
      }

      // Prepare order items
      const items = orderItems.map(item => ({
        product_id: item.product_id,
        variant_id: item.variant_id,
        quantity: item.quantity,
      }));

      const response = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          customer_id: selectedCustomerId,
          vendor_id: selectedVendorId,
          items,
          shipping_address: shippingAddress,
          payment_method: paymentMethod,
          customer_notes: customerNotes || null,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        // Display detailed error message
        const errorMessage = result.error || result.message || "Failed to create order";
        setError(errorMessage);
        throw new Error(errorMessage);
      }

      toast.success("Order created successfully!");
      router.push(`/dashboard/orders/${result.order.orderId || result.order.id}`);
    } catch (err: any) {
      setError(err.message);
      toast.error(err.message || "Failed to create order");
    } finally {
      setLoading(false);
    }
  };

  const filteredProducts = products.filter(p =>
    p.name.toLowerCase().includes(productSearch.toLowerCase())
  );

  const filteredCustomers = customerSearch
    ? customers.filter(c =>
        c.full_name?.toLowerCase().includes(customerSearch.toLowerCase()) ||
        c.email?.toLowerCase().includes(customerSearch.toLowerCase()) ||
        c.phone?.includes(customerSearch)
      )
    : [];

  const subtotal = orderItems.reduce((sum, item) => sum + item.total_price, 0);
  const shipping = subtotal > 1999 ? 0 : 99;
  const total = subtotal + shipping;

  return (
    <div className="p-6 max-w-6xl mx-auto" style={{ color: "var(--admin-text)" }}>
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-4 mb-2">
          <Link
            href="/dashboard/orders"
            className="text-sm font-medium"
            style={{ color: "var(--admin-text-muted)" }}
          >
            ← Back to Orders
          </Link>
        </div>
        <h1 className="text-2xl font-bold mb-2">Create New Order</h1>
        <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
          Create a new order for a customer
        </p>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-lg border-2" style={{ 
          background: "var(--admin-error-light)", 
          color: "var(--admin-error-dark)",
          borderColor: "var(--admin-error)"
        }}>
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <svg className="w-5 h-5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
                <h3 className="font-semibold text-base">Error Creating Order</h3>
              </div>
              <div className="mt-2 p-3 rounded bg-white bg-opacity-50">
                <p className="text-sm font-mono break-words select-all">{error}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(error);
                toast.success("Error message copied to clipboard!");
              }}
              className="px-3 py-2 rounded text-xs font-medium border flex-shrink-0"
              style={{ 
                borderColor: "var(--admin-error)",
                color: "var(--admin-error-dark)",
                background: "white"
              }}
            >
              Copy
            </button>
            <button
              type="button"
              onClick={() => setError(null)}
              className="px-2 py-2 rounded text-xs flex-shrink-0"
              style={{ color: "var(--admin-error-dark)" }}
              aria-label="Close"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </button>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Step 1: Customer Selection */}
        <div className="p-6 rounded-lg border" style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}>
          <h2 className="text-lg font-semibold mb-4">1. Customer</h2>
          
          <div className="mb-4 relative">
            <label className="block text-sm font-medium mb-2">Search and Select Customer *</label>
            <div className="relative">
              <input
                type="text"
                placeholder="Type customer name, email, or phone to search..."
                value={customerSearch}
                onChange={(e) => handleCustomerSearchChange(e.target.value)}
                onFocus={() => {
                  if (customerSearch) setShowCustomerDropdown(true);
                }}
                onBlur={() => {
                  // Delay to allow click on dropdown item
                  setTimeout(() => setShowCustomerDropdown(false), 200);
                }}
                className="w-full px-3 py-2 rounded-lg border text-sm"
                style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
                required
              />
              
              {/* Dropdown */}
              {showCustomerDropdown && customerSearch && filteredCustomers.length > 0 && (
                <div
                  className="absolute z-50 w-full mt-1 rounded-lg border shadow-lg max-h-60 overflow-y-auto"
                  style={{
                    borderColor: "var(--admin-border)",
                    background: "var(--admin-bg)",
                  }}
                >
                  {filteredCustomers.map((customer) => (
                    <button
                      key={customer.id}
                      type="button"
                      onClick={() => handleSelectCustomer(customer)}
                      className="w-full text-left px-4 py-3 hover:bg-opacity-50 transition-colors border-b"
                      style={{
                        background: "transparent",
                        borderColor: "var(--admin-border)",
                      }}
                      onMouseDown={(e) => e.preventDefault()} // Prevent blur before click
                    >
                      <div className="font-medium">{customer.full_name}</div>
                      <div className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
                        {customer.email}
                        {customer.phone && ` • ${customer.phone}`}
                      </div>
                    </button>
                  ))}
                </div>
              )}
              
              {showCustomerDropdown && customerSearch && filteredCustomers.length === 0 && (
                <div
                  className="absolute z-50 w-full mt-1 rounded-lg border p-4"
                  style={{
                    borderColor: "var(--admin-border)",
                    background: "var(--admin-bg)",
                  }}
                >
                  <p className="text-sm text-center" style={{ color: "var(--admin-text-muted)" }}>
                    No customers found matching "{customerSearch}"
                  </p>
                </div>
              )}
            </div>
            
            {selectedCustomer && (
              <div className="mt-3 p-3 rounded-lg" style={{ background: "var(--admin-bg-secondary)" }}>
                <p className="text-sm font-medium">Selected Customer:</p>
                <p className="text-sm">{selectedCustomer.full_name} ({selectedCustomer.email})</p>
              </div>
            )}
          </div>
        </div>

        {/* Step 2: Vendor Selection */}
        <div className="p-6 rounded-lg border" style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}>
          <h2 className="text-lg font-semibold mb-4">2. Vendor</h2>
          <div>
            <label className="block text-sm font-medium mb-2">Select Vendor *</label>
            <select
              value={selectedVendorId}
              onChange={(e) => {
                setSelectedVendorId(e.target.value);
                setOrderItems([]); // Clear order items when vendor changes
              }}
              className="w-full px-3 py-2 rounded-lg border text-sm"
              style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
              required
            >
              <option value="">-- Select Vendor --</option>
              {vendors.map((vendor) => (
                <option key={vendor.id} value={vendor.id}>
                  {vendor.store_name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Step 3: Products */}
        {selectedVendorId && (
          <div className="p-6 rounded-lg border" style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}>
            <h2 className="text-lg font-semibold mb-4">3. Products</h2>
            
            {/* Product Search */}
            <div className="mb-4">
              <input
                type="text"
                placeholder="Search products..."
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border text-sm"
                style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
              />
            </div>

            {/* Products List */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6 max-h-96 overflow-y-auto">
              {filteredProducts.map((product) => (
                <div
                  key={product.id}
                  className="p-4 rounded-lg border"
                  style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-secondary)" }}
                >
                  {product.primary_image_url && (
                    <img
                      src={product.primary_image_url}
                      alt={product.name}
                      className="w-full h-32 object-cover rounded mb-2"
                    />
                  )}
                  <h3 className="font-medium text-sm mb-1">{product.name}</h3>
                  <p className="text-sm font-semibold mb-2">₹{product.base_price.toLocaleString("en-IN")}</p>
                  
                  {product.variants.length > 0 ? (
                    <div className="space-y-2">
                      {product.variants.map((variant) => (
                        <button
                          key={variant.id}
                          type="button"
                          onClick={() => handleAddProduct(product, variant.id)}
                          className="w-full px-3 py-1.5 text-xs rounded border"
                          style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
                        >
                          {variant.name || [variant.size, variant.color].filter(Boolean).join(" / ")} - ₹{variant.price.toLocaleString("en-IN")}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleAddProduct(product)}
                      className="w-full px-3 py-1.5 text-xs rounded text-white"
                      style={{ background: "var(--admin-secondary)" }}
                    >
                      Add to Order
                    </button>
                  )}
                </div>
              ))}
            </div>

            {/* Order Items */}
            {orderItems.length > 0 && (
              <div className="border-t pt-4" style={{ borderColor: "var(--admin-border)" }}>
                <h3 className="font-semibold mb-3">Order Items</h3>
                <div className="space-y-2">
                  {orderItems.map((item, index) => (
                    <div
                      key={index}
                      className="flex items-center gap-4 p-3 rounded border"
                      style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-secondary)" }}
                    >
                      {item.image_url && (
                        <img
                          src={item.image_url}
                          alt={item.product_name}
                          className="w-16 h-16 object-cover rounded"
                        />
                      )}
                      <div className="flex-1">
                        {item.product_id ? (
                          <Link
                            href={`/dashboard/products/${item.product_id}`}
                            className="font-medium text-sm hover:underline block transition-colors"
                            style={{ color: "var(--admin-secondary)" }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.opacity = "0.8";
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.opacity = "1";
                            }}
                          >
                            {item.product_name}
                          </Link>
                        ) : (
                          <p className="font-medium text-sm">{item.product_name}</p>
                        )}
                        {item.variant_name && (
                          <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                            {item.variant_name}
                          </p>
                        )}
                        <p className="text-sm font-semibold">₹{item.unit_price.toLocaleString("en-IN")} each</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleUpdateQuantity(index, item.quantity - 1)}
                          className="w-8 h-8 rounded border flex items-center justify-center"
                          style={{ borderColor: "var(--admin-border)" }}
                        >
                          -
                        </button>
                        <span className="w-12 text-center">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => handleUpdateQuantity(index, item.quantity + 1)}
                          className="w-8 h-8 rounded border flex items-center justify-center"
                          style={{ borderColor: "var(--admin-border)" }}
                        >
                          +
                        </button>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold">₹{item.total_price.toLocaleString("en-IN")}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(index)}
                        className="px-3 py-1 text-xs rounded"
                        style={{ background: "var(--admin-error-light)", color: "var(--admin-error-dark)" }}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Step 4: Shipping Address */}
        {selectedCustomerId && (
          <div className="p-6 rounded-lg border" style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}>
            <h2 className="text-lg font-semibold mb-4">4. Shipping Address</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">Full Name *</label>
                <input
                  type="text"
                  value={shippingAddress.full_name}
                  onChange={(e) => setShippingAddress({ ...shippingAddress, full_name: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border text-sm"
                  style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Phone</label>
                <input
                  type="tel"
                  value={shippingAddress.phone}
                  onChange={(e) => setShippingAddress({ ...shippingAddress, phone: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border text-sm"
                  style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium mb-2">Address Line 1 *</label>
                <input
                  type="text"
                  value={shippingAddress.address_line1}
                  onChange={(e) => setShippingAddress({ ...shippingAddress, address_line1: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border text-sm"
                  style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
                  required
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium mb-2">Address Line 2</label>
                <input
                  type="text"
                  value={shippingAddress.address_line2}
                  onChange={(e) => setShippingAddress({ ...shippingAddress, address_line2: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border text-sm"
                  style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Landmark</label>
                <input
                  type="text"
                  value={shippingAddress.landmark}
                  onChange={(e) => setShippingAddress({ ...shippingAddress, landmark: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border text-sm"
                  style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">City *</label>
                <input
                  type="text"
                  value={shippingAddress.city}
                  onChange={(e) => setShippingAddress({ ...shippingAddress, city: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border text-sm"
                  style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">State *</label>
                <select
                  value={shippingAddress.state}
                  onChange={(e) => setShippingAddress({ ...shippingAddress, state: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border text-sm"
                  style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
                  required
                >
                  <option value="">-- Select State --</option>
                  {INDIAN_STATES.map((state) => (
                    <option key={state} value={state}>
                      {state}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Pincode *</label>
                <input
                  type="text"
                  value={shippingAddress.pincode}
                  onChange={(e) => setShippingAddress({ ...shippingAddress, pincode: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border text-sm"
                  style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
                  required
                  pattern="[0-9]{6}"
                />
              </div>
            </div>
          </div>
        )}

        {/* Step 5: Payment & Notes */}
        {orderItems.length > 0 && (
          <div className="p-6 rounded-lg border" style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}>
            <h2 className="text-lg font-semibold mb-4">5. Payment & Notes</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Payment Method *</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as PaymentGateway)}
                  className="w-full px-3 py-2 rounded-lg border text-sm"
                  style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
                  required
                >
                  <option value={PaymentGateway.CASH_ON_DELIVERY}>Cash on Delivery (COD)</option>
                  <option value={PaymentGateway.RAZORPAY}>Razorpay (Online)</option>
                  <option value={PaymentGateway.STRIPE}>Stripe (Online)</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Customer Notes</label>
                <textarea
                  value={customerNotes}
                  onChange={(e) => setCustomerNotes(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 rounded-lg border text-sm"
                  style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
                />
              </div>
              
              {/* Order Summary */}
              <div className="border-t pt-4" style={{ borderColor: "var(--admin-border)" }}>
                <h3 className="font-semibold mb-3">Order Summary</h3>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span style={{ color: "var(--admin-text-muted)" }}>Subtotal:</span>
                    <span className="font-semibold">₹{subtotal.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex justify-between">
                    <span style={{ color: "var(--admin-text-muted)" }}>Shipping:</span>
                    <span className="font-semibold">₹{shipping.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex justify-between text-lg font-bold border-t pt-2" style={{ borderColor: "var(--admin-border)" }}>
                    <span>Total:</span>
                    <span>₹{total.toLocaleString("en-IN")}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Submit Button */}
        {orderItems.length > 0 && selectedCustomerId && selectedVendorId && (
          <div className="flex gap-4">
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-3 rounded-lg font-medium text-white disabled:opacity-50"
              style={{ background: "var(--admin-secondary)" }}
            >
              {loading ? "Creating Order..." : "Create Order"}
            </button>
            <Link
              href="/dashboard/orders"
              className="px-6 py-3 rounded-lg font-medium border"
              style={{ borderColor: "var(--admin-border)", color: "var(--admin-text)" }}
            >
              Cancel
            </Link>
          </div>
        )}
      </form>
    </div>
  );
}
