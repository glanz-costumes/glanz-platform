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
  const [customerType, setCustomerType] = React.useState<"existing" | "new">("existing");
  const [selectedCustomerId, setSelectedCustomerId] = React.useState("");
  const [customers, setCustomers] = React.useState<Customer[]>([]);
  const [newCustomerData, setNewCustomerData] = React.useState({
    email: "",
    password: "",
    full_name: "",
    phone: "",
  });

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
    if (customerType === "existing" && selectedCustomerId) {
      const customer = customers.find(c => c.id === selectedCustomerId);
      if (customer) {
        setShippingAddress(prev => ({
          ...prev,
          full_name: customer.full_name || "",
          phone: customer.phone || "",
        }));
      }
    }
  }, [selectedCustomerId, customers, customerType]);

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

  const handleCreateCustomer = async () => {
    if (!newCustomerData.email || !newCustomerData.password || !newCustomerData.full_name) {
      toast.error("Please fill in all required fields for new customer");
      return;
    }

    try {
      const token = await getAuthToken();
      if (!token) {
        toast.error("Session expired. Please login again.");
        return;
      }

      const response = await fetch("/api/customers", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(newCustomerData),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to create customer");
      }

      toast.success("Customer created successfully");
      setCustomers([...customers, result.customer]);
      setSelectedCustomerId(result.customer.id);
      setCustomerType("existing");
      setNewCustomerData({ email: "", password: "", full_name: "", phone: "" });
    } catch (err: any) {
      toast.error(err.message || "Failed to create customer");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      // Validate
      if (customerType === "existing" && !selectedCustomerId) {
        throw new Error("Please select a customer");
      }
      if (customerType === "new") {
        throw new Error("Please create the customer first");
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
        throw new Error(result.error || "Failed to create order");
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
        <div className="mb-6 p-4 rounded-lg" style={{ background: "var(--admin-error-light)", color: "var(--admin-error-dark)" }}>
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Step 1: Customer Selection */}
        <div className="p-6 rounded-lg border" style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}>
          <h2 className="text-lg font-semibold mb-4">1. Customer</h2>
          
          <div className="mb-4">
            <div className="flex gap-4 mb-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  checked={customerType === "existing"}
                  onChange={() => setCustomerType("existing")}
                  className="w-4 h-4"
                />
                <span>Existing Customer</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  checked={customerType === "new"}
                  onChange={() => setCustomerType("new")}
                  className="w-4 h-4"
                />
                <span>New Customer</span>
              </label>
            </div>

            {customerType === "existing" ? (
              <div>
                <label className="block text-sm font-medium mb-2">Select Customer</label>
                <select
                  value={selectedCustomerId}
                  onChange={(e) => setSelectedCustomerId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border text-sm"
                  style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
                  required
                >
                  <option value="">-- Select Customer --</option>
                  {customers.map((customer) => (
                    <option key={customer.id} value={customer.id}>
                      {customer.full_name} ({customer.email})
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Full Name *</label>
                  <input
                    type="text"
                    value={newCustomerData.full_name}
                    onChange={(e) => setNewCustomerData({ ...newCustomerData, full_name: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border text-sm"
                    style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Email *</label>
                  <input
                    type="email"
                    value={newCustomerData.email}
                    onChange={(e) => setNewCustomerData({ ...newCustomerData, email: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border text-sm"
                    style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Phone</label>
                  <input
                    type="tel"
                    value={newCustomerData.phone}
                    onChange={(e) => setNewCustomerData({ ...newCustomerData, phone: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border text-sm"
                    style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Password *</label>
                  <input
                    type="password"
                    value={newCustomerData.password}
                    onChange={(e) => setNewCustomerData({ ...newCustomerData, password: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border text-sm"
                    style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
                    required
                    minLength={6}
                  />
                </div>
              </div>
            )}
          </div>

          {customerType === "new" && (
            <button
              type="button"
              onClick={handleCreateCustomer}
              className="px-4 py-2 rounded-lg text-sm font-medium text-white"
              style={{ background: "var(--admin-secondary)" }}
            >
              Create Customer
            </button>
          )}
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
                        <p className="font-medium text-sm">{item.product_name}</p>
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
