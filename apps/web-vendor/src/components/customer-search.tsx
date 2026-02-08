"use client";

import * as React from "react";
import { createBrowserClient } from "@glanz/supabase-client";
import { apiRequest } from "@/lib/api/client";
import { toast } from "@/stores/use-toast-store";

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

interface CustomerSearchProps {
    onSelectCustomer: (customer: Customer | null) => void;
    selectedCustomer: Customer | null;
    required?: boolean;
}

export function CustomerSearch({ onSelectCustomer, selectedCustomer, required = false }: CustomerSearchProps) {
    const [customers, setCustomers] = React.useState<Customer[]>([]);
    const [searchQuery, setSearchQuery] = React.useState("");
    const [filteredCustomers, setFilteredCustomers] = React.useState<Customer[]>([]);
    const [isLoading, setIsLoading] = React.useState(false);
    const [showDropdown, setShowDropdown] = React.useState(false);
    const [showAddForm, setShowAddForm] = React.useState(false);
    const [emailExists, setEmailExists] = React.useState(false);
    const [checkingEmail, setCheckingEmail] = React.useState(false);
    const [newCustomer, setNewCustomer] = React.useState({
        email: "",
        phone: "",
        name: "",
    });

    // Load customers function - uses API endpoint to bypass RLS
    const loadCustomers = React.useCallback(async () => {
        try {
            setIsLoading(true);
            
            // Use API endpoint with authentication (bypasses RLS)
            const result = await apiRequest<{ customers: Customer[] }>("/api/customers", {
                method: "GET",
            });

            const customersWithAddresses = (result.customers || []).map((customer: Customer) => ({
                ...customer,
                addresses: Array.isArray(customer.addresses) ? customer.addresses : [],
            }));
            
            setCustomers(customersWithAddresses);
            console.log(`✅ Loaded ${customersWithAddresses.length} customers`);
            console.log("Sample customers:", customersWithAddresses.slice(0, 3).map(c => ({ email: c.email, phone: c.phone, name: c.full_name })));
        } catch (error) {
            console.error("Customer load error:", error);
            const errorMessage = error instanceof Error ? error.message : "Failed to load customers";
            console.error("Error details:", errorMessage);
            setCustomers([]);
            toast.error(`Failed to load customers: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    }, []);

    // Load customers on mount
    React.useEffect(() => {
        loadCustomers();
    }, [loadCustomers]);

    // Helper function to normalize phone numbers for comparison
    const normalizePhone = (phone: string | null | undefined): string => {
        if (!phone) return "";
        // Remove all non-digit characters
        return phone.replace(/\D/g, "");
    };

    // Filter customers based on search query
    React.useEffect(() => {
        if (!searchQuery.trim()) {
            setFilteredCustomers([]);
            setShowDropdown(false);
            return;
        }

        const query = searchQuery.trim().toLowerCase();
        const queryNormalized = normalizePhone(query); // Normalize search query for phone matching
        
        const filtered = customers.filter((customer) => {
            // Email match
            if (customer.email.toLowerCase().includes(query)) {
                return true;
            }
            
            // Name match
            if (customer.full_name?.toLowerCase().includes(query)) {
                return true;
            }
            
            // Phone match - normalize both for comparison
            if (customer.phone) {
                const customerPhoneNormalized = normalizePhone(customer.phone);
                // Check if normalized phone includes the normalized query
                if (queryNormalized.length > 0 && (customerPhoneNormalized.includes(queryNormalized) || queryNormalized.includes(customerPhoneNormalized))) {
                    return true;
                }
                // Also check original phone string for partial matches
                if (customer.phone.toLowerCase().includes(query)) {
                    return true;
                }
            }
            
            return false;
        });
        
        setFilteredCustomers(filtered);
        console.log(`🔍 Filtered ${filtered.length} customers for query: "${searchQuery}"`);
        if (filtered.length > 0) {
            console.log("Matching customers:", filtered.slice(0, 3).map(c => ({ email: c.email, phone: c.phone, name: c.full_name })));
        }
    }, [searchQuery, customers]);

    // Check if email exists in real-time
    const checkEmailExists = React.useCallback(async (email: string) => {
        if (!email.trim() || !email.includes("@")) {
            setEmailExists(false);
            return;
        }

        setCheckingEmail(true);
        try {
            const supabase = createBrowserClient();
            const { data, error } = await supabase
                .from("users")
                .select("id, email")
                .eq("email", email.trim().toLowerCase())
                .eq("role", "customer")
                .maybeSingle();

            if (error && error.code !== "PGRST116") {
                // PGRST116 is "not found" which is fine
                console.error("Email check error:", error);
            }

            setEmailExists(!!data);
        } catch (error) {
            console.error("Email check error:", error);
            setEmailExists(false);
        } finally {
            setCheckingEmail(false);
        }
    }, []);

    // Debounced email check
    React.useEffect(() => {
        if (!showAddForm || !newCustomer.email) {
            setEmailExists(false);
            return;
        }

        const timer = setTimeout(() => {
            checkEmailExists(newCustomer.email);
        }, 500);

        return () => clearTimeout(timer);
    }, [newCustomer.email, showAddForm, checkEmailExists]);

    // Handle customer selection from dropdown
    const handleSelectCustomer = (customer: Customer) => {
        onSelectCustomer(customer);
        setSearchQuery(customer.email);
        setShowDropdown(false);
        setShowAddForm(false);
        setNewCustomer({ email: "", phone: "", name: "" });
        setEmailExists(false);
    };

    // Handle add new customer
    const handleAddNewCustomer = async () => {
        if (!newCustomer.email.trim() || !newCustomer.phone.trim()) {
            toast.error("Email and phone number are required");
            return;
        }

        if (emailExists) {
            toast.error("This email already exists. Please select the existing customer from the dropdown.");
            return;
        }

        try {
            setIsLoading(true);

            const result = await apiRequest<{ customer: Customer; existing: boolean }>("/api/customers", {
                method: "POST",
                body: JSON.stringify({
                    email: newCustomer.email.trim(),
                    phone: newCustomer.phone.trim(),
                    name: newCustomer.name.trim() || null,
                }),
            });

            if (result.customer) {
                await loadCustomers();
                handleSelectCustomer(result.customer);
                toast.success(result.existing ? "Customer already exists. Selected existing customer." : "Customer added successfully!");
            }
        } catch (error) {
            console.error("Error adding customer:", error);
            const errorMessage = error instanceof Error ? error.message : "Failed to add customer";
            toast.error(errorMessage);
        } finally {
            setIsLoading(false);
        }
    };

    // Clear selection
    const handleClear = () => {
        onSelectCustomer(null);
        setSearchQuery("");
        setShowDropdown(false);
        setShowAddForm(false);
        setNewCustomer({ email: "", phone: "", name: "" });
        setEmailExists(false);
    };

    return (
        <div className="space-y-4">
            {/* Search Bar */}
            <div className="relative">
                <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
                    Customer {required && <span style={{ color: "var(--admin-error)" }}>*</span>}
                </label>
                <div className="relative">
                    <div className="absolute left-3 top-1/2 -translate-y-1/2 z-10">
                        <svg className="w-5 h-5" style={{ color: "var(--admin-text-muted)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                    </div>
                    <input
                        type="text"
                        required={required && !selectedCustomer}
                        value={searchQuery}
                        onChange={(e) => {
                            const value = e.target.value;
                            setSearchQuery(value);
                            // Show dropdown immediately when typing
                            if (value.trim()) {
                                setShowDropdown(true);
                            } else {
                                setShowDropdown(false);
                            }
                            setShowAddForm(false);
                            setEmailExists(false);
                        }}
                        onFocus={() => {
                            // Always show dropdown when focused if there's a search query
                            if (searchQuery.trim()) {
                                setShowDropdown(true);
                            }
                        }}
                        onBlur={() => {
                            // Delay to allow dropdown click
                            setTimeout(() => {
                                setShowDropdown(false);
                            }, 300);
                        }}
                        placeholder="Search by email, phone, or name..."
                        className="w-full pl-10 pr-10 py-2.5 rounded-lg border"
                        style={{
                            background: "var(--admin-bg-card)",
                            borderColor: selectedCustomer ? "var(--admin-secondary)" : "var(--admin-border)",
                            color: "var(--admin-text)",
                        }}
                    />
                    {selectedCustomer && (
                        <button
                            type="button"
                            onClick={handleClear}
                            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded hover:bg-gray-100"
                            style={{ color: "var(--admin-text-muted)" }}
                            title="Clear selection"
                        >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    )}

                    {/* Dropdown with matched customers */}
                    {(showDropdown || searchQuery.trim()) && searchQuery.trim() && filteredCustomers.length > 0 && !selectedCustomer && (
                        <div
                            className="absolute z-50 w-full mt-1 rounded-lg border shadow-lg"
                            style={{
                                background: "var(--admin-bg-card)",
                                borderColor: "var(--admin-border)",
                                boxShadow: "var(--admin-shadow-lg)",
                                maxHeight: "300px",
                                overflowY: "auto",
                            }}
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="divide-y" style={{ borderColor: "var(--admin-border)" }}>
                                {filteredCustomers.slice(0, 10).map((customer) => (
                                    <button
                                        key={customer.id}
                                        type="button"
                                        onClick={(e) => {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            handleSelectCustomer(customer);
                                        }}
                                        onMouseDown={(e) => {
                                            e.preventDefault();
                                            e.stopPropagation();
                                        }}
                                        className="w-full px-4 py-3 text-left transition-colors hover:bg-gray-50"
                                        style={{
                                            background: "transparent",
                                            color: "var(--admin-text)",
                                        }}
                                        onMouseEnter={(e) => {
                                            e.currentTarget.style.background = "var(--admin-bg-hover)";
                                        }}
                                        onMouseLeave={(e) => {
                                            e.currentTarget.style.background = "transparent";
                                        }}
                                    >
                                        <div className="flex items-center justify-between">
                                            <div className="flex-1 min-w-0">
                                                <div className="font-medium truncate" style={{ color: "var(--admin-text)" }}>
                                                    {customer.email}
                                                </div>
                                                <div className="text-sm mt-1 truncate" style={{ color: "var(--admin-text-muted)" }}>
                                                    {customer.full_name && <span>{customer.full_name} • </span>}
                                                    {customer.phone || "No phone"}
                                                </div>
                                                {customer.addresses && customer.addresses.length > 0 && (
                                                    <div className="text-xs mt-1" style={{ color: "var(--admin-text-muted)" }}>
                                                        📍 {customer.addresses.length} saved address{customer.addresses.length > 1 ? "es" : ""}
                                                    </div>
                                                )}
                                            </div>
                                            <svg
                                                className="w-5 h-5 ml-2 flex-shrink-0"
                                                style={{ color: "var(--admin-text-muted)" }}
                                                fill="none"
                                                viewBox="0 0 24 24"
                                                stroke="currentColor"
                                            >
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                            </svg>
                                        </div>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* No results - show add new option */}
                    {(showDropdown || searchQuery.trim()) && searchQuery.trim() && filteredCustomers.length === 0 && !isLoading && !selectedCustomer && (
                        <div
                            className="absolute z-50 w-full mt-1 rounded-lg border p-4"
                            style={{
                                background: "var(--admin-bg-card)",
                                borderColor: "var(--admin-border)",
                                boxShadow: "var(--admin-shadow-lg)",
                            }}
                            onMouseDown={(e) => e.preventDefault()}
                        >
                            <p className="text-sm text-center mb-3" style={{ color: "var(--admin-text-muted)" }}>
                                No customers found
                            </p>
                            <button
                                type="button"
                                onClick={() => {
                                    setShowAddForm(true);
                                    setShowDropdown(false);
                                    // Pre-fill based on search
                                    if (searchQuery.includes("@")) {
                                        setNewCustomer((prev) => ({ ...prev, email: searchQuery }));
                                    } else if (/^\d+$/.test(searchQuery)) {
                                        setNewCustomer((prev) => ({ ...prev, phone: searchQuery }));
                                    } else {
                                        setNewCustomer((prev) => ({ ...prev, name: searchQuery }));
                                    }
                                }}
                                className="w-full px-4 py-2 rounded-lg text-sm font-medium text-white transition-colors"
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
                                Add New Customer
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* Selected Customer Display */}
            {selectedCustomer && (
                <div
                    className="rounded-lg border p-4"
                    style={{
                        background: "var(--admin-bg-card)",
                        borderColor: "var(--admin-secondary)",
                    }}
                >
                    <div className="flex items-start justify-between">
                        <div className="flex-1">
                            <div className="font-medium mb-1" style={{ color: "var(--admin-text)" }}>
                                {selectedCustomer.email}
                            </div>
                            <div className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
                                {selectedCustomer.full_name && <span>{selectedCustomer.full_name} • </span>}
                                {selectedCustomer.phone || "No phone"}
                            </div>
                            {selectedCustomer.addresses && selectedCustomer.addresses.length > 0 && (
                                <div className="text-xs mt-2" style={{ color: "var(--admin-text-muted)" }}>
                                    📍 {selectedCustomer.addresses.length} saved address{selectedCustomer.addresses.length > 1 ? "es" : ""}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Add New Customer Form */}
            {showAddForm && !selectedCustomer && (
                <div
                    className="rounded-lg border p-4"
                    style={{
                        background: "var(--admin-bg-card)",
                        borderColor: "var(--admin-border)",
                    }}
                >
                    <h3 className="text-sm font-medium mb-4" style={{ color: "var(--admin-text)" }}>
                        Add New Customer
                    </h3>
                    <div className="space-y-3">
                        <div>
                            <label className="block text-sm font-medium mb-1" style={{ color: "var(--admin-text)" }}>
                                Email <span style={{ color: "var(--admin-error)" }}>*</span>
                            </label>
                            <div className="relative">
                                <input
                                    type="email"
                                    required
                                    value={newCustomer.email}
                                    onChange={(e) => {
                                        setNewCustomer((prev) => ({ ...prev, email: e.target.value }));
                                    }}
                                    placeholder="customer@example.com"
                                    className="w-full px-3 py-2 rounded-lg border"
                                    style={{
                                        background: "var(--admin-bg-card)",
                                        borderColor: emailExists ? "var(--admin-error)" : "var(--admin-border)",
                                        color: "var(--admin-text)",
                                    }}
                                />
                                {checkingEmail && (
                                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                                        <div className="w-4 h-4 border-2 rounded-full animate-spin" style={{ borderTopColor: "var(--admin-secondary)", borderRightColor: "transparent", borderBottomColor: "transparent", borderLeftColor: "transparent" }} />
                                    </div>
                                )}
                                {emailExists && !checkingEmail && (
                                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                                        <svg className="w-5 h-5" style={{ color: "var(--admin-error)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                    </div>
                                )}
                            </div>
                            {emailExists && !checkingEmail && (
                                <p className="text-xs mt-1" style={{ color: "var(--admin-error)" }}>
                                    This email already exists. Please select the customer from the dropdown above.
                                </p>
                            )}
                        </div>
                        <div>
                            <label className="block text-sm font-medium mb-1" style={{ color: "var(--admin-text)" }}>
                                Phone Number <span style={{ color: "var(--admin-error)" }}>*</span>
                            </label>
                            <input
                                type="tel"
                                required
                                value={newCustomer.phone}
                                onChange={(e) => {
                                    setNewCustomer((prev) => ({ ...prev, phone: e.target.value }));
                                }}
                                placeholder="+91 1234567890"
                                className="w-full px-3 py-2 rounded-lg border"
                                style={{
                                    background: "var(--admin-bg-card)",
                                    borderColor: "var(--admin-border)",
                                    color: "var(--admin-text)",
                                }}
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium mb-1" style={{ color: "var(--admin-text)" }}>
                                Name
                            </label>
                            <input
                                type="text"
                                value={newCustomer.name}
                                onChange={(e) => {
                                    setNewCustomer((prev) => ({ ...prev, name: e.target.value }));
                                }}
                                placeholder="Customer full name"
                                className="w-full px-3 py-2 rounded-lg border"
                                style={{
                                    background: "var(--admin-bg-card)",
                                    borderColor: "var(--admin-border)",
                                    color: "var(--admin-text)",
                                }}
                            />
                        </div>
                        <div className="flex gap-2 pt-2">
                            <button
                                type="button"
                                onClick={handleAddNewCustomer}
                                disabled={isLoading || emailExists || !newCustomer.email.trim() || !newCustomer.phone.trim()}
                                className="px-4 py-2 rounded-lg text-sm font-medium text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                style={{
                                    background: emailExists || !newCustomer.email.trim() || !newCustomer.phone.trim() ? "var(--admin-border)" : "var(--admin-secondary)",
                                }}
                                onMouseEnter={(e) => {
                                    if (!emailExists && newCustomer.email.trim() && newCustomer.phone.trim()) {
                                        e.currentTarget.style.background = "var(--admin-secondary-hover)";
                                    }
                                }}
                                onMouseLeave={(e) => {
                                    if (!emailExists && newCustomer.email.trim() && newCustomer.phone.trim()) {
                                        e.currentTarget.style.background = "var(--admin-secondary)";
                                    }
                                }}
                            >
                                {isLoading ? "Adding..." : "Add Customer"}
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setShowAddForm(false);
                                    setNewCustomer({ email: "", phone: "", name: "" });
                                    setEmailExists(false);
                                }}
                                className="px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                                style={{
                                    background: "var(--admin-bg-card)",
                                    border: "1px solid var(--admin-border)",
                                    color: "var(--admin-text)",
                                }}
                                onMouseEnter={(e) => {
                                    e.currentTarget.style.background = "var(--admin-bg-hover)";
                                }}
                                onMouseLeave={(e) => {
                                    e.currentTarget.style.background = "var(--admin-bg-card)";
                                }}
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
