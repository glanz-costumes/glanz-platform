/**
 * Create Order Page
 * Admin can create orders for existing or new customers
 */

"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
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

interface SavedAddress {
  id: string;
  full_name: string;
  phone: string | null;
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
  full_name: string;
  phone: string | null;
}

interface Vendor {
  id: string;
  store_name: string;
  email: string;
  shipping_charge?: number;
  free_shipping_threshold?: number;
}

import { ProductPicker, type Product, type ProductVariant } from "@/components/orders/product-picker";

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
  const [searchingCustomers, setSearchingCustomers] = React.useState(false);
  const [showCustomerDropdown, setShowCustomerDropdown] = React.useState(false);
  const [customerAddresses, setCustomerAddresses] = React.useState<SavedAddress[]>([]);
  const [showAddressDropdown, setShowAddressDropdown] = React.useState(false);

  // Step 2: Vendor
  const [selectedVendorId, setSelectedVendorId] = React.useState("");
  const [vendors, setVendors] = React.useState<Vendor[]>([]);

  // Step 3: Products
  const [products, setProducts] = React.useState<Product[]>([]);
  const [orderItems, setOrderItems] = React.useState<OrderItem[]>([]);
  const [productsLoading, setProductsLoading] = React.useState(false);

  // Step 4: Shipping Address
  const [shippingAddress, setShippingAddress] = React.useState({
    id: "", // Added ID to track saved address selection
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
  const [paymentMethod] = React.useState<PaymentGateway>(PaymentGateway.RAZORPAY);
  const [customerNotes, setCustomerNotes] = React.useState("");

  const getAuthToken = async () => {
    const supabase = createBrowserClient();
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token;
  };

  // Fetch customers (initial or on search)
  const fetchCustomers = React.useCallback(async (searchQuery = "") => {
    try {
      setSearchingCustomers(true);
      const token = await getAuthToken();
      if (!token) return;

      const url = searchQuery 
        ? `/api/customers?search=${encodeURIComponent(searchQuery)}&limit=20` 
        : "/api/customers?limit=100";
        
      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        const data = await response.json();
        setCustomers(data.customers || []);
      }
    } catch (error) {
      console.error("Error fetching customers:", error);
    } finally {
      setSearchingCustomers(false);
    }
  }, []);

  // Initial fetch
  React.useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  // Debounced search
  React.useEffect(() => {
    if (!customerSearch || selectedCustomer) return;
    
    const timer = setTimeout(() => {
      fetchCustomers(customerSearch);
    }, 500);

    return () => clearTimeout(timer);
  }, [customerSearch, fetchCustomers, selectedCustomer]);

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
      setProductsLoading(true);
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
      } finally {
        setProductsLoading(false);
      }
    };

    fetchProducts();
  }, [selectedVendorId]);

  // Derived values for totals
  const currentVendor = vendors.find(v => v.id === selectedVendorId);
  const subtotal = orderItems.reduce((sum, item) => sum + item.total_price, 0);
  const shippingCharge = currentVendor?.shipping_charge ?? 0;
  const freeShippingThreshold = currentVendor?.free_shipping_threshold ?? 0;
  const shipping = subtotal > freeShippingThreshold ? 0 : shippingCharge;
  const total = subtotal + shipping;

  // Update shipping address when customer is selected
  React.useEffect(() => {
    if (selectedCustomer) {
      setShippingAddress(prev => ({
        ...prev,
        full_name: selectedCustomer.full_name || "",
        phone: selectedCustomer.phone || "",
      }));

      // Fetch saved addresses for the customer
      const fetchCustomerAddresses = async () => {
        try {
          const token = await getAuthToken();
          if (!token) return;

          const response = await fetch(`/api/customers/${selectedCustomer.id}/addresses`, {
            headers: { Authorization: `Bearer ${token}` },
          });

          if (response.ok) {
            const data = await response.json();
            setCustomerAddresses(data.addresses || []);
            
            // If there's a default address, autofill it
            const defaultAddress = data.addresses?.find((addr: SavedAddress) => addr.is_default);
            if (defaultAddress) {
              setShippingAddress({
                id: defaultAddress.id,
                full_name: defaultAddress.full_name,
                phone: defaultAddress.phone || "",
                address_line1: defaultAddress.address_line1,
                address_line2: defaultAddress.address_line2 || "",
                landmark: defaultAddress.landmark || "",
                city: defaultAddress.city,
                state: defaultAddress.state,
                pincode: defaultAddress.pincode,
                country: defaultAddress.country,
              });
            }
          }
        } catch (error) {
          console.error("Error fetching customer addresses:", error);
        }
      };

      fetchCustomerAddresses();
    } else {
      setCustomerAddresses([]);
    }
  }, [selectedCustomer]);

  // Pincode lookup
  React.useEffect(() => {
    const fetchPincodeDetails = async (pin: string) => {
      if (pin.length !== 6) return;
      try {
        const response = await fetch(`https://api.postalpincode.in/pincode/${pin}`);
        const data = await response.json();

        if (data?.[0]?.Status === "Success") {
          const details = data[0].PostOffice[0];
          setShippingAddress(prev => ({
            ...prev,
            city: details.District || details.Taluk || "",
            state: details.State || "",
          }));
        }
      } catch (err) {
        console.error("Pincode fetch error:", err);
      }
    };

    if (shippingAddress.pincode.length === 6) {
      fetchPincodeDetails(shippingAddress.pincode);
    }
  }, [shippingAddress.pincode]);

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
      fetchCustomers(); // Reset to initial list
    }
  };



  const handleAddProduct = (product: Product, variant?: ProductVariant) => {
    const unitPrice = variant ? variant.price : product.base_price;
    const variantId = variant?.id || null;
    const variantColor = product.colors?.find(c => 
      (variant?.color_id && c.id === variant.color_id) || 
      (variant?.color && c.color_name.toLowerCase() === variant.color.toLowerCase())
    );
    const colorImage = variantColor?.images?.[0]?.image_url;
    const firstProductColorImage = product.colors?.[0]?.images?.[0]?.image_url;
    
    const variantName = variant 
      ? [variant.size, variant.color].filter(Boolean).join(" / ") || null
      : null;
    
    const imageUrl = variant?.image_url || 
                    colorImage || 
                    product.primary_image_url || 
                    firstProductColorImage ||
                    product.image_urls?.[0] || 
                    null;

    // Check stock availability
    const availableStock = variant ? (variant.stock_quantity ?? 0) : (product.total_stock ?? 0);
    
    // Check if item already exists
    const existingIndex = orderItems.findIndex(
      item => item.product_id === product.id && item.variant_id === variantId
    );

    const currentQtyInOrder = existingIndex >= 0 ? orderItems[existingIndex].quantity : 0;
    
    if (currentQtyInOrder + 1 > availableStock) {
      toast.error(`Out of stock! Only ${availableStock} units available.`);
      return;
    }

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
          variant_id: variantId,
          variant_name: variantName,
          unit_price: unitPrice,
          quantity: 1,
          total_price: unitPrice,
          image_url: imageUrl,
        },
      ]);
    }

    toast.success(`Added ${product.name}${variantName ? ` (${variantName})` : ""} to order`);
  };

  const handleRemoveItem = (index: number) => {
    setOrderItems(orderItems.filter((_, i) => i !== index));
  };

  const handleUpdateQuantity = (index: number, quantity: number) => {
    if (quantity < 1) return;
    
    const item = orderItems[index];
    const product = products.find(p => p.id === item.product_id);
    const variant = product?.variants?.find(v => v.id === item.variant_id);
    
    const availableStock = variant ? (variant.stock_quantity ?? 0) : (product?.total_stock ?? 0);
    
    if (quantity > availableStock) {
      toast.error(`Stock limit reached! Only ${availableStock} units available.`);
      return;
    }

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


  const filteredCustomers = customers;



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
                <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </button>
          </div>
        </div>
      )}

      <form 
        onSubmit={handleSubmit} 
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.target as HTMLElement).tagName !== "TEXTAREA") {
            e.preventDefault();
          }
        }}
        className="space-y-6"
      >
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
                  setTimeout(() => setShowCustomerDropdown(false), 200);
                }}
                className="w-full px-3 py-2 rounded-lg border text-sm"
                style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
                required
              />
              
              {showCustomerDropdown && customerSearch && (searchingCustomers || filteredCustomers.length > 0) && (
                <div
                  className="absolute z-50 w-full mt-1 rounded-lg border shadow-lg max-h-60 overflow-y-auto"
                  style={{
                    borderColor: "var(--admin-border)",
                    background: "var(--admin-bg)",
                  }}
                >
                  {searchingCustomers && (
                    <div className="p-4 text-center text-sm" style={{ color: "var(--admin-text-muted)" }}>
                      Searching...
                    </div>
                  )}
                  {!searchingCustomers && filteredCustomers.map((customer) => (
                    <button
                      key={customer.id}
                      type="button"
                      onClick={() => handleSelectCustomer(customer)}
                      className="w-full text-left px-4 py-3 hover:bg-opacity-50 transition-colors border-b"
                      style={{
                        background: "transparent",
                        borderColor: "var(--admin-border)",
                      }}
                      onMouseDown={(e) => e.preventDefault()}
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

              {showCustomerDropdown && customerSearch && filteredCustomers.length === 0 && !searchingCustomers && (
                <div
                  className="absolute z-50 w-full mt-1 rounded-lg border p-4 shadow-lg text-sm"
                  style={{
                    borderColor: "var(--admin-border)",
                    background: "var(--admin-bg)",
                  }}
                >
                  <p className="text-center" style={{ color: "var(--admin-text-muted)" }}>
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
                setOrderItems([]);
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
            
            <ProductPicker 
                products={products}
                isLoading={productsLoading}
                onSelectProduct={handleAddProduct}
            />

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
                      <div className="w-16 h-16 rounded overflow-hidden flex-shrink-0 border" style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}>
                        {item.image_url ? (
                          <div className="relative w-full h-full">
                            <Image
                              src={item.image_url}
                              alt={item.product_name}
                              fill
                              className="object-cover"
                              unoptimized
                            />
                          </div>
                        ) : (
                          <div className="w-full h-full flex items-center justify-center" style={{ color: "var(--admin-text-muted)" }}>
                            <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                          </div>
                        )}
                      </div>
                      <div className="flex-1">
                        {item.product_id ? (
                          <Link
                            href={`/dashboard/products/${item.product_id}`}
                            className="font-medium text-sm hover:underline block transition-colors"
                            style={{ color: "var(--admin-secondary)" }}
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
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">4. Shipping Address</h2>
              
              {customerAddresses.length > 0 && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowAddressDropdown(!showAddressDropdown)}
                    className="text-xs px-3 py-1.5 rounded border font-medium flex items-center gap-2 hover:bg-opacity-10 transition-colors"
                    style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-secondary)" }}
                  >
                    <span>Use Saved Address</span>
                    <svg className={`w-3 h-3 transition-transform ${showAddressDropdown ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>

                  {showAddressDropdown && (
                    <div 
                      className="absolute right-0 mt-1 z-50 w-72 rounded-lg border shadow-lg max-h-60 overflow-y-auto"
                      style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
                    >
                      {customerAddresses.map((addr) => (
                        <button
                          key={addr.id}
                          type="button"
                          onClick={() => {
                            setShippingAddress({
                              id: addr.id,
                              full_name: addr.full_name,
                              phone: addr.phone || "",
                              address_line1: addr.address_line1,
                              address_line2: addr.address_line2 || "",
                              landmark: addr.landmark || "",
                              city: addr.city,
                              state: addr.state,
                              pincode: addr.pincode,
                              country: addr.country,
                            });
                            setShowAddressDropdown(false);
                            toast.success("Address selected");
                          }}
                          className="w-full text-left p-3 border-b last:border-0 hover:bg-opacity-50 transition-colors"
                          style={{ borderColor: "var(--admin-border)" }}
                        >
                          <div className="font-medium text-xs mb-1">{addr.full_name} {addr.is_default && <span className="text-[10px] px-1 rounded bg-green-100 text-green-700 ml-1">Default</span>}</div>
                          <div className="text-[10px]" style={{ color: "var(--admin-text-muted)" }}>
                            {addr.address_line1}, {addr.city}, {addr.state} - {addr.pincode}
                          </div>
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => {
                          setShippingAddress({
                            id: "",
                            full_name: selectedCustomer?.full_name || "",
                            phone: selectedCustomer?.phone || "",
                            address_line1: "",
                            address_line2: "",
                            landmark: "",
                            city: "",
                            state: "",
                            pincode: "",
                            country: "India",
                          });
                          setShowAddressDropdown(false);
                        }}
                        className="w-full text-left p-3 text-xs font-medium bg-gray-50 text-blue-600 hover:bg-gray-100"
                      >
                        + Add New Address
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
            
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
                <label className="block text-sm font-medium mb-2">Street Address / Address Line 1 *</label>
                <input
                  type="text"
                  value={shippingAddress.address_line1}
                  onChange={(e) => setShippingAddress({ ...shippingAddress, address_line1: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border text-sm"
                  style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
                  required
                />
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
                  maxLength={6}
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
              <div className="md:col-span-2">
                <label className="block text-sm font-medium mb-2">Apartment, suite, etc. (Address Line 2)</label>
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
                  value={PaymentGateway.RAZORPAY}
                  disabled
                  className="w-full px-3 py-2 rounded-lg border text-sm"
                  style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
                >
                  <option value={PaymentGateway.RAZORPAY}>Razorpay (Online)</option>
                </select>
                <p className="text-xs mt-1" style={{ color: "var(--admin-text-muted)" }}>
                  Admin orders use Razorpay only. COD is not supported.
                </p>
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
                  <div className="flex justify-between text-sm">
                    <span style={{ color: "var(--admin-text-muted)" }}>Subtotal:</span>
                    <span className="font-semibold">₹{subtotal.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span style={{ color: "var(--admin-text-muted)" }}>Shipping:</span>
                    <div className="text-right">
                      <span className="font-semibold">
                        {shipping === 0 ? "FREE" : `₹${shipping.toLocaleString("en-IN")}`}
                      </span>
                      {shipping > 0 && currentVendor?.free_shipping_threshold && (
                        <p className="text-[10px]" style={{ color: "var(--admin-text-muted)" }}>
                          Free shipping on orders above ₹{currentVendor.free_shipping_threshold.toLocaleString("en-IN")}
                        </p>
                      )}
                    </div>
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
