/**
 * Vendor Detail Page
 * Shows vendor information, financial summary, and pending orders
 * Allows creating settlements with order selection
 */

"use client";

import * as React from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import Link from "next/link";
import { createBrowserClient } from "@glanz/supabase-client";
import { toast } from "sonner";

interface Vendor {
  id: string;
  store_name: string;
  business_name: string;
  email: string;
  phone: string;
  status: string;
  city: string;
  state: string;
  subscription_plan?: string;
  subscription_end_date?: string | null;
}

interface PendingOrder {
  id: string;
  order_number: string;
  total_amount: number;
  commission_amount: number;
  vendor_payable: number;
  payment_method_at_order_time: string;
  status: string;
  created_at: string;
  delivered_at?: string | null;
  shipped_at?: string | null;
  is_cod: boolean;
  settlement_amount: number;
  display_amount: number;
}

interface VendorOrder {
  id: string;
  order_number: string;
  status: string;
  total_amount: number;
  subtotal: number;
  tax_amount: number;
  shipping_amount: number;
  discount_amount: number;
  commission_amount: number;
  vendor_payable: number;
  commission_rate: number | null;
  settlement_id: string | null;
  settlement_status: string | null;
  payment_method_at_order_time: string | null;
  plan_at_order_time: string | null;
  created_at: string;
  updated_at: string;
  delivered_at?: string | null;
  shipped_at?: string | null;
  cancelled_at?: string | null;
  is_cod: boolean;
  items_count: number;
  payment_status: string;
  is_paid: boolean;
  is_due: boolean;
  customer: {
    id: string;
    full_name: string | null;
    email: string;
    phone: string | null;
  } | null;
  payments: Array<{
    id: string;
    status: string;
    gateway: string;
    amount: number;
    transaction_id: string | null;
    paid_at: string | null;
  }>;
}

interface FinancialSummary {
  pending: {
    vendor_owes: number;
    admin_owes: number;
    orders_count: number;
    net_amount: number;
  };
  collections: {
    total_collected: number;
    current_due: number;
    transactions_count: number;
  };
  settlements: {
    total_paid_to_vendor: number;
    total_collected_from_vendor: number;
    completed_count: number;
  };
  totals: {
    vendor_owes_total: number;
    admin_owes_total: number;
    net_amount: number;
    total_given_by_vendor: number;
    total_given_by_admin: number;
  };
  summary: {
    vendor_has_paid_total: number;
    admin_has_paid_total: number;
    vendor_pending_amount: number;
    admin_pending_amount: number;
    net_balance: number;
  };
}

type TabType = "overview" | "financial" | "orders";

export default function VendorDetailPage() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const vendorId = params.id as string;
  
  // Check URL for tab parameter
  const tabParam = searchParams.get("tab") as TabType | null;
  const initialTab: TabType = (tabParam && ["overview", "financial", "orders"].includes(tabParam)) ? tabParam : "overview";
  
  const [activeTab, setActiveTab] = React.useState<TabType>(initialTab);
  const [vendor, setVendor] = React.useState<Vendor | null>(null);
  const [pendingOrders, setPendingOrders] = React.useState<PendingOrder[]>([]);
  const [allOrders, setAllOrders] = React.useState<VendorOrder[]>([]);
  const [ordersStatistics, setOrdersStatistics] = React.useState<any>(null);
  const [financialSummary, setFinancialSummary] = React.useState<FinancialSummary | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [ordersLoading, setOrdersLoading] = React.useState(false);
  const [allOrdersLoading, setAllOrdersLoading] = React.useState(false);
  
  // Filters for all orders
  const [orderStatusFilter, setOrderStatusFilter] = React.useState<string>("all");
  const [paymentStatusFilter, setPaymentStatusFilter] = React.useState<string>("all");
  const [settlementStatusFilter, setSettlementStatusFilter] = React.useState<string>("all");
  const [orderSearch, setOrderSearch] = React.useState<string>("");
  const [orderPage, setOrderPage] = React.useState<number>(1);
  
  // Selection state for all orders (separate from pending orders)
  const [selectedAllOrders, setSelectedAllOrders] = React.useState<Set<string>>(new Set());
  const [showAllOrdersSettlementModal, setShowAllOrdersSettlementModal] = React.useState(false);
  const [allOrdersSettlementAmount, setAllOrdersSettlementAmount] = React.useState("");
  const [allOrdersSettlementPaymentMethod, setAllOrdersSettlementPaymentMethod] = React.useState<"upi" | "cash" | "bank_transfer" | "neft" | "rtgs" | "imps" | "cheque" | "other">("upi");
  const [allOrdersSettlementReferenceId, setAllOrdersSettlementReferenceId] = React.useState("");
  const [allOrdersSettlementNotes, setAllOrdersSettlementNotes] = React.useState("");
  const [creatingAllOrdersSettlement, setCreatingAllOrdersSettlement] = React.useState(false);
  
  // Settlement creation state
  const [showSettlementModal, setShowSettlementModal] = React.useState(false);
  const [selectedOrders, setSelectedOrders] = React.useState<Set<string>>(new Set());
  const [settlementAmount, setSettlementAmount] = React.useState("");
  const [settlementPaymentMethod, setSettlementPaymentMethod] = React.useState<"upi" | "cash" | "bank_transfer" | "neft" | "rtgs" | "imps" | "cheque" | "other">("upi");
  const [settlementReferenceId, setSettlementReferenceId] = React.useState("");
  const [settlementNotes, setSettlementNotes] = React.useState("");
  const [creatingSettlement, setCreatingSettlement] = React.useState(false);

  // Collection state
  const [showCollectionModal, setShowCollectionModal] = React.useState(false);
  const [collectionTotal, setCollectionTotal] = React.useState("");
  const [collectionAmount, setCollectionAmount] = React.useState("");
  const [collectionDue, setCollectionDue] = React.useState("");
  const [paymentMethod, setPaymentMethod] = React.useState<"upi" | "cash" | "bank_transfer" | "neft" | "rtgs" | "imps" | "cheque" | "other">("upi");
  const [referenceId, setReferenceId] = React.useState("");
  const [collectionNotes, setCollectionNotes] = React.useState("");
  const [collecting, setCollecting] = React.useState(false);
  const [collectionHistory, setCollectionHistory] = React.useState<any[]>([]);
  const [collectionSummary, setCollectionSummary] = React.useState<any>(null);
  const [loadingCollectionHistory, setLoadingCollectionHistory] = React.useState(false);
  
  // Date filter state for financial tab
  const [dateFilterFrom, setDateFilterFrom] = React.useState<string>("");
  const [dateFilterTo, setDateFilterTo] = React.useState<string>("");
  const [dateFilterPreset, setDateFilterPreset] = React.useState<string>("all");

  // Set default settlement amount when modal opens or selected orders change
  React.useEffect(() => {
    if (showSettlementModal && selectedOrders.size > 0 && pendingOrders.length > 0) {
      // Calculate amount from selected orders
      let vendorOwes = 0;
      let adminOwes = 0;

      pendingOrders.forEach(order => {
        if (selectedOrders.has(order.id)) {
          if (order.is_cod) {
            vendorOwes += order.display_amount;
          } else {
            adminOwes += order.display_amount;
          }
        }
      });

      const calculatedAmount = Math.abs(vendorOwes - adminOwes);
      if (!settlementAmount || parseFloat(settlementAmount || "0") === 0) {
        setSettlementAmount(calculatedAmount.toFixed(2));
      }
    } else if (!showSettlementModal) {
      // Reset form when modal closes
      setSettlementAmount("");
      setSettlementReferenceId("");
      setSettlementNotes("");
      setSettlementPaymentMethod("upi");
    }
  }, [showSettlementModal, selectedOrders, pendingOrders]);

  // OPTIMIZED: Parallel loading - vendor info loads first, then financial data
  React.useEffect(() => {
    // Load vendor info immediately (critical path)
    fetchVendor().then(() => {
      // After vendor loads, load financial summary and pending orders in parallel
      Promise.all([
        fetchFinancialSummary(),
        fetchPendingOrders()
      ]).catch(err => {
        console.error("Error loading vendor data:", err);
      });
    });
  }, [vendorId]);

  // Fetch all orders when orders tab is active or filters change
  React.useEffect(() => {
    if (activeTab === "orders") {
      fetchAllOrders();
    }
  }, [activeTab, orderStatusFilter, paymentStatusFilter, settlementStatusFilter, orderSearch, orderPage]);

  // Calculate due amount when total or collected changes
  React.useEffect(() => {
    if (collectionTotal && collectionAmount) {
      const total = parseFloat(collectionTotal) || 0;
      const collected = parseFloat(collectionAmount) || 0;
      const due = Math.max(0, total - collected);
      setCollectionDue(due.toFixed(2));
    } else {
      setCollectionDue("0.00");
    }
  }, [collectionTotal, collectionAmount]);

  const getAuthToken = async () => {
    const supabase = createBrowserClient();
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token;
  };

  const fetchVendor = async () => {
    try {
      setLoading(true);
      const supabase = createBrowserClient();
      const { data, error } = await supabase
        .from("vendors")
        .select("id, store_name, business_name, email, phone, status, city, state, subscription_plan, subscription_end_date")
        .eq("id", vendorId)
        .single();

      if (error) throw error;
      setVendor(data);
      setLoading(false); // Set loading false immediately after vendor loads
    } catch (err: any) {
      toast.error("Failed to load vendor", { description: err.message });
      setLoading(false);
    }
  };

  const fetchFinancialSummary = async () => {
    try {
      const token = await getAuthToken();
      if (!token) return;

      // Build query string with date filters
      const params = new URLSearchParams();
      if (dateFilterFrom) params.append("from", dateFilterFrom);
      if (dateFilterTo) params.append("to", dateFilterTo);
      
      const queryString = params.toString();
      const url = `/api/vendors/${vendorId}/financial${queryString ? `?${queryString}` : ""}`;

      const response = await fetch(url, {
        headers: { "Authorization": `Bearer ${token}` },
      });

      if (!response.ok) throw new Error("Failed to fetch financial summary");

      const data = await response.json();
      setFinancialSummary(data);
    } catch (err: any) {
      console.error("Failed to load financial summary:", err);
      // Don't show toast on initial load - only on user action
      if (activeTab === "financial") {
        toast.error("Failed to load financial summary", { description: err.message });
      }
    }
  };
  
  // Handle date preset selection
  const handleDatePreset = (preset: string) => {
    setDateFilterPreset(preset);
    const today = new Date();
    today.setHours(23, 59, 59, 999);
    
    switch (preset) {
      case "today": {
        const startOfToday = new Date();
        startOfToday.setHours(0, 0, 0, 0);
        setDateFilterFrom(startOfToday.toISOString().split("T")[0]);
        setDateFilterTo(today.toISOString().split("T")[0]);
        break;
      }
      case "week": {
        const startOfWeek = new Date(today);
        startOfWeek.setDate(today.getDate() - 7);
        startOfWeek.setHours(0, 0, 0, 0);
        setDateFilterFrom(startOfWeek.toISOString().split("T")[0]);
        setDateFilterTo(today.toISOString().split("T")[0]);
        break;
      }
      case "month": {
        const startOfMonth = new Date(today);
        startOfMonth.setDate(1);
        startOfMonth.setHours(0, 0, 0, 0);
        setDateFilterFrom(startOfMonth.toISOString().split("T")[0]);
        setDateFilterTo(today.toISOString().split("T")[0]);
        break;
      }
      case "all":
      default: {
        setDateFilterFrom("");
        setDateFilterTo("");
        break;
      }
    }
  };
  
  // OPTIMIZED: Only load financial summary when financial tab is active
  React.useEffect(() => {
    if (activeTab === "financial") {
      fetchFinancialSummary();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateFilterFrom, dateFilterTo, activeTab]);

  const fetchPendingOrders = async () => {
    try {
      setOrdersLoading(true);
      const token = await getAuthToken();
      if (!token) return;

      const response = await fetch(`/api/vendors/${vendorId}/pending-orders`, {
        headers: { "Authorization": `Bearer ${token}` },
      });

      if (!response.ok) throw new Error("Failed to fetch pending orders");

      const data = await response.json();
      setPendingOrders(data.orders || []);
    } catch (err: any) {
      toast.error("Failed to load pending orders", { description: err.message });
    } finally {
      setOrdersLoading(false);
    }
  };

  const fetchAllOrders = async () => {
    try {
      setAllOrdersLoading(true);
      const token = await getAuthToken();
      if (!token) return;

      const params = new URLSearchParams();
      params.set("page", orderPage.toString());
      params.set("limit", "20");
      if (orderStatusFilter !== "all") {
        params.set("status", orderStatusFilter);
      }
      if (paymentStatusFilter !== "all") {
        params.set("payment_status", paymentStatusFilter);
      }
      if (settlementStatusFilter !== "all") {
        params.set("settlement_status", settlementStatusFilter);
      }
      if (orderSearch) {
        params.set("search", orderSearch);
      }

      const response = await fetch(`/api/vendors/${vendorId}/orders?${params.toString()}`, {
        headers: { "Authorization": `Bearer ${token}` },
      });

      if (!response.ok) throw new Error("Failed to fetch orders");

      const data = await response.json();
      setAllOrders(data.orders || []);
      setOrdersStatistics(data.statistics || null);
    } catch (err: any) {
      toast.error("Failed to load orders", { description: err.message });
    } finally {
      setAllOrdersLoading(false);
    }
  };

  const handleCreateSettlement = async () => {
    if (selectedOrders.size === 0) {
      toast.error("Please select at least one order");
      return;
    }

    // Validate settlement amount
    const finalAmount = settlementAmount ? parseFloat(settlementAmount) : Math.abs(selectedOrdersSummary.net_amount);
    if (isNaN(finalAmount) || finalAmount <= 0) {
      toast.error("Please enter a valid settlement amount");
      return;
    }

    // Validate payment method
    if (!settlementPaymentMethod || settlementPaymentMethod.trim() === "") {
      toast.error("Please select a payment method");
      return;
    }

    // Validate payment method reference if needed
    if (settlementPaymentMethod === "upi" && (!settlementReferenceId || settlementReferenceId.trim() === "")) {
      toast.error("Reference ID is required for UPI payments");
      return;
    }

    try {
      setCreatingSettlement(true);
      const token = await getAuthToken();
      if (!token) {
        toast.error("Session expired");
        return;
      }
      
      // Ensure payment_method is always a valid value
      const validPaymentMethods = ['bank_transfer', 'upi', 'neft', 'rtgs', 'imps', 'cash', 'cheque', 'other'];
      let finalPaymentMethod = 'upi'; // Default fallback
      
      if (settlementPaymentMethod && typeof settlementPaymentMethod === 'string') {
        const trimmed = settlementPaymentMethod.trim();
        if (trimmed && validPaymentMethods.includes(trimmed)) {
          finalPaymentMethod = trimmed;
        }
      }

      console.log("Creating settlement with payment method:", {
        settlementPaymentMethod,
        finalPaymentMethod,
        isValid: validPaymentMethods.includes(finalPaymentMethod),
      });

      const response = await fetch("/api/settlements", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify({
          vendor_id: vendorId,
          order_ids: Array.from(selectedOrders), // Send selected order IDs
          settlement_amount: finalAmount,
          payment_method: finalPaymentMethod, // Always a valid value
          reference_id: settlementReferenceId?.trim() || null,
          notes: settlementNotes?.trim() || null,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        console.error("Settlement creation error response:", error);
        // Show detailed error if available
        const errorMessage = error.error || error.details?.error || error.details?.[0] || "Failed to create settlement";
        const errorDetails = error.details ? `\n\nDetails: ${JSON.stringify(error.details, null, 2)}` : '';
        throw new Error(errorMessage + errorDetails);
      }

      const data = await response.json();
      toast.success("Settlement created successfully", { description: data.message });
      setShowSettlementModal(false);
      setSelectedOrders(new Set());
      setSettlementAmount("");
      setSettlementReferenceId("");
      setSettlementNotes("");
      setSettlementPaymentMethod("upi");
      fetchPendingOrders(); // Refresh orders
      router.push(`/dashboard/settlements/${data.settlement.id}`);
    } catch (err: any) {
      toast.error("Failed to create settlement", { description: err.message });
    } finally {
      setCreatingSettlement(false);
    }
  };

  const toggleOrderSelection = (orderId: string) => {
    const newSelected = new Set(selectedOrders);
    if (newSelected.has(orderId)) {
      newSelected.delete(orderId);
    } else {
      newSelected.add(orderId);
    }
    setSelectedOrders(newSelected);
  };

  const selectAllOrders = () => {
    if (selectedOrders.size === pendingOrders.length) {
      setSelectedOrders(new Set());
    } else {
      setSelectedOrders(new Set(pendingOrders.map(o => o.id)));
    }
  };

  // Fetch collection history
  const fetchCollectionHistory = async () => {
    try {
      setLoadingCollectionHistory(true);
      const token = await getAuthToken();
      if (!token) return;

      const response = await fetch(`/api/vendors/${vendorId}/collection-history`, {
        headers: { "Authorization": `Bearer ${token}` },
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to fetch collection history");
      }

      const data = await response.json();
      setCollectionHistory(data.collections || []);
      setCollectionSummary(data.summary || null);
    } catch (err: any) {
      console.error("Failed to fetch collection history:", err);
      toast.error("Failed to load collection history", { description: err.message });
    } finally {
      setLoadingCollectionHistory(false);
    }
  };

  // Handle collect settlement button click
  const handleCollectSettlementClick = () => {
    // Set default total to vendor owes amount (pending + current due)
    const totalVendorOwes = financialSummary?.totals?.vendor_owes_total || 0;
    const currentDue = financialSummary?.collections?.current_due || totalVendorOwes;
    if (totalVendorOwes > 0) {
      setCollectionTotal(totalVendorOwes.toFixed(2));
      setCollectionAmount("");
      setCollectionDue(currentDue.toFixed(2));
    } else {
      setCollectionTotal("");
      setCollectionAmount("");
      setCollectionDue("0.00");
    }
    setReferenceId("");
    setCollectionNotes("");
    setPaymentMethod("upi");
    setShowCollectionModal(true);
    fetchCollectionHistory();
  };

  // Handle collection submit
  const handleCollectSettlement = async () => {
    // Validation
    if (!collectionTotal || !collectionAmount || !paymentMethod) {
      toast.error("Validation Error", { description: "Please fill all required fields" });
      return;
    }

    const total = parseFloat(collectionTotal);
    const collected = parseFloat(collectionAmount);

    if (isNaN(total) || total < 0) {
      toast.error("Validation Error", { description: "Total amount must be a valid non-negative number" });
      return;
    }

    if (isNaN(collected) || collected <= 0) {
      toast.error("Validation Error", { description: "Collected amount must be greater than 0" });
      return;
    }

    if (collected > total) {
      toast.error("Validation Error", { description: "Collected amount cannot exceed total amount" });
      return;
    }

    // Validate reference_id for UPI
    if (paymentMethod === "upi" && (!referenceId || referenceId.trim() === "")) {
      toast.error("Validation Error", { description: "Reference ID is required for UPI payments" });
      return;
    }

    try {
      setCollecting(true);
      const token = await getAuthToken();
      if (!token) {
        toast.error("Session expired", { description: "Please refresh the page" });
        return;
      }

      const response = await fetch(`/api/vendors/${vendorId}/collect-settlement`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify({
          total_amount: total,
          collected_amount: collected,
          payment_method: paymentMethod,
          reference_id: referenceId.trim() || null,
          collection_date: new Date().toISOString().split('T')[0],
          notes: collectionNotes.trim() || null,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || error.details?.[0] || "Failed to record collection");
      }

      const data = await response.json();
      
      // Show warnings if any
      if (data.warnings && data.warnings.length > 0) {
        toast.warning("Collection recorded", { 
          description: data.message,
          duration: 5000,
        });
        console.warn("Collection warnings:", data.warnings);
      } else {
        toast.success("Collection recorded successfully", { 
          description: data.message,
        });
      }
      
      // Reset form
      setShowCollectionModal(false);
      setCollectionTotal("");
      setCollectionAmount("");
      setCollectionDue("");
      setReferenceId("");
      setCollectionNotes("");
      setPaymentMethod("upi");
      // Refresh all data
      fetchCollectionHistory(); // Refresh collection history
      fetchPendingOrders(); // Refresh pending orders
      fetchFinancialSummary(); // Refresh comprehensive financial summary
    } catch (err: any) {
      console.error("Collection error:", err);
      toast.error("Failed to record collection", { 
        description: err.message || "An unexpected error occurred",
      });
    } finally {
      setCollecting(false);
    }
  };

  // Calculate selected orders summary
  const selectedOrdersSummary = React.useMemo(() => {
    let vendorOwes = 0;
    let adminOwes = 0;
    let count = 0;

    pendingOrders.forEach(order => {
      if (selectedOrders.has(order.id)) {
        count++;
        if (order.is_cod) {
          vendorOwes += order.display_amount;
        } else {
          adminOwes += order.display_amount;
        }
      }
    });

    return {
      count,
      vendor_owes: vendorOwes,
      admin_owes: adminOwes,
      net_amount: vendorOwes - adminOwes,
    };
  }, [selectedOrders, pendingOrders]);

  // Calculate settlement summary for selected all orders
  const selectedAllOrdersSummary = React.useMemo(() => {
    let vendorOwes = 0;
    let adminOwes = 0;
    let count = 0;

    allOrders.forEach((order) => {
      if (selectedAllOrders.has(order.id) && order.settlement_id === null && order.status === "delivered") {
        count++;
        if (order.is_cod) {
          // COD: Vendor owes commission
          vendorOwes += parseFloat(order.commission_amount?.toString() || "0");
        } else {
          // Online: Admin owes vendor_payable
          adminOwes += parseFloat(order.vendor_payable?.toString() || "0");
        }
      }
    });

    return {
      vendor_owes: vendorOwes,
      admin_owes: adminOwes,
      net_amount: vendorOwes - adminOwes, // Positive = vendor owes, Negative = admin owes
      count,
    };
  }, [selectedAllOrders, allOrders]);

  // Set default settlement amount when modal opens or selected orders change
  React.useEffect(() => {
    if (showAllOrdersSettlementModal && selectedAllOrders.size > 0 && allOrders.length > 0) {
      const calculatedAmount = Math.abs(selectedAllOrdersSummary.net_amount);
      if (!allOrdersSettlementAmount || parseFloat(allOrdersSettlementAmount || "0") === 0) {
        setAllOrdersSettlementAmount(calculatedAmount.toFixed(2));
      }
    } else if (!showAllOrdersSettlementModal) {
      setAllOrdersSettlementAmount("");
      setAllOrdersSettlementReferenceId("");
      setAllOrdersSettlementNotes("");
      setAllOrdersSettlementPaymentMethod("upi");
    }
  }, [showAllOrdersSettlementModal, selectedAllOrders, allOrders, selectedAllOrdersSummary]);

  const toggleAllOrderSelection = (orderId: string) => {
    const order = allOrders.find(o => o.id === orderId);
    // Only allow selection of orders that are not settled and are delivered
    if (order && order.settlement_id === null && order.status === "delivered") {
      const newSelected = new Set(selectedAllOrders);
      if (newSelected.has(orderId)) {
        newSelected.delete(orderId);
      } else {
        newSelected.add(orderId);
      }
      setSelectedAllOrders(newSelected);
    }
  };

  const selectAllSettlableOrders = () => {
    const settlableOrders = allOrders.filter(o => 
      o.settlement_id === null && o.status === "delivered"
    );
    if (selectedAllOrders.size === settlableOrders.length) {
      setSelectedAllOrders(new Set());
    } else {
      setSelectedAllOrders(new Set(settlableOrders.map(o => o.id)));
    }
  };

  const handleCreateAllOrdersSettlement = async () => {
    if (selectedAllOrders.size === 0) {
      toast.error("Please select at least one order to settle");
      return;
    }

    // Validate settlement amount
    const finalAmount = allOrdersSettlementAmount ? parseFloat(allOrdersSettlementAmount) : Math.abs(selectedAllOrdersSummary.net_amount);
    if (isNaN(finalAmount) || finalAmount <= 0) {
      toast.error("Please enter a valid settlement amount");
      return;
    }

    // Validate payment method
    if (!allOrdersSettlementPaymentMethod || allOrdersSettlementPaymentMethod.trim() === "") {
      toast.error("Please select a payment method");
      return;
    }

    // Validate payment method reference if needed
    if (allOrdersSettlementPaymentMethod === "upi" && (!allOrdersSettlementReferenceId || allOrdersSettlementReferenceId.trim() === "")) {
      toast.error("Reference ID is required for UPI payments");
      return;
    }

    try {
      setCreatingAllOrdersSettlement(true);
      const token = await getAuthToken();
      if (!token) {
        toast.error("Session expired");
        return;
      }
      
      // Ensure payment_method is always a valid value
      const validPaymentMethods = ['bank_transfer', 'upi', 'neft', 'rtgs', 'imps', 'cash', 'cheque', 'other'];
      let finalPaymentMethod = 'upi'; // Default fallback
      
      if (allOrdersSettlementPaymentMethod && typeof allOrdersSettlementPaymentMethod === 'string') {
        const trimmed = allOrdersSettlementPaymentMethod.trim();
        if (trimmed && validPaymentMethods.includes(trimmed)) {
          finalPaymentMethod = trimmed;
        }
      }

      const response = await fetch("/api/settlements", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify({
          vendor_id: vendorId,
          order_ids: Array.from(selectedAllOrders),
          settlement_amount: finalAmount,
          payment_method: finalPaymentMethod,
          reference_id: allOrdersSettlementReferenceId?.trim() || null,
          notes: allOrdersSettlementNotes?.trim() || null,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to create settlement");
      }

      const result = await response.json();
      
      toast.success(`Settlement created successfully for ${selectedAllOrders.size} order(s)`);
      
      // Reset form and refresh data
      setSelectedAllOrders(new Set());
      setShowAllOrdersSettlementModal(false);
      setAllOrdersSettlementAmount("");
      setAllOrdersSettlementReferenceId("");
      setAllOrdersSettlementNotes("");
      setAllOrdersSettlementPaymentMethod("upi");
      
      // Refresh orders and financial summary
      fetchAllOrders();
      fetchPendingOrders();
      fetchFinancialSummary();
    } catch (err: any) {
      toast.error("Failed to create settlement", { description: err.message });
    } finally {
      setCreatingAllOrdersSettlement(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 rounded-full animate-spin" style={{ borderColor: "var(--admin-border)", borderTopColor: "var(--admin-secondary)" }} />
      </div>
    );
  }

  if (!vendor) {
    return (
      <div className="text-center py-12">
        <p style={{ color: "var(--admin-error)" }}>Vendor not found</p>
        <Link href="/dashboard/vendors" className="text-sm mt-2 inline-block" style={{ color: "var(--admin-secondary)" }}>
          Back to Vendors
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <div>
        <Link
          href="/dashboard/vendors"
          className="inline-flex items-center gap-2 text-sm font-medium transition-colors hover:opacity-80"
          style={{ color: "var(--admin-secondary)" }}
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
          Back to Vendors
        </Link>
      </div>

      {/* Header Card */}
      <div className="p-6 rounded-xl" style={{ background: "var(--admin-bg-card)", boxShadow: "var(--admin-shadow)" }}>
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
        <h1 className="text-2xl font-bold" style={{ color: "var(--admin-text)" }}>
                {vendor.store_name}
        </h1>
              <span 
                className="px-2.5 py-1 rounded-full text-xs font-medium"
                style={{
                  background: vendor.status === "active" ? "var(--admin-success-light)" : "var(--admin-error-light)",
                  color: vendor.status === "active" ? "var(--admin-success-dark)" : "var(--admin-error-dark)",
                }}
              >
                {vendor.status === "active" ? "Active" : "Suspended"}
              </span>
              </div>
            <div className="space-y-1 text-sm" style={{ color: "var(--admin-text-muted)" }}>
              {vendor.business_name && <p className="font-medium">{vendor.business_name}</p>}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <span className="flex items-center gap-1.5">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                  {vendor.email}
                </span>
                <span className="flex items-center gap-1.5">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                  </svg>
                  {vendor.phone}
                </span>
                {vendor.city && vendor.state && (
                  <span className="flex items-center gap-1.5">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    {vendor.city}, {vendor.state}
                  </span>
                )}
              </div>
            </div>
          </div>
          <Link
            href={`/dashboard/vendors/${vendorId}/edit`}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all hover:opacity-90"
            style={{ 
              background: "var(--admin-secondary)", 
              color: "white",
              boxShadow: "var(--admin-shadow-sm)"
            }}
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
            Edit Vendor
          </Link>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 p-1.5 rounded-xl border" style={{ 
        borderColor: "var(--admin-border)", 
        background: "var(--admin-bg-card)", 
        boxShadow: "var(--admin-shadow-sm)" 
      }}>
        {(["overview", "financial", "orders"] as TabType[]).map((tab) => (
          <button
            key={tab}
            onClick={() => {
              setActiveTab(tab);
              // Update URL without navigation
              const url = new URL(window.location.href);
              url.searchParams.set("tab", tab);
              window.history.replaceState({}, "", url.toString());
            }}
            className="flex-1 px-5 py-3 text-sm font-semibold rounded-lg transition-all relative flex items-center justify-center gap-2 hover:opacity-80"
            style={{
              background: activeTab === tab ? "var(--admin-secondary)" : "transparent",
              color: activeTab === tab ? "white" : "var(--admin-text-muted)",
              boxShadow: activeTab === tab ? "var(--admin-shadow-sm)" : "none",
            }}
          >
            <span>{tab.charAt(0).toUpperCase() + tab.slice(1)}</span>
            {tab === "orders" && financialSummary && (financialSummary.pending?.orders_count || 0) > 0 && (
              <span className="px-2 py-0.5 rounded-full text-xs font-bold min-w-[24px] text-center" style={{ 
                background: activeTab === tab ? "rgba(255,255,255,0.25)" : "var(--admin-secondary-light)",
                color: activeTab === tab ? "white" : "var(--admin-secondary)"
              }}>
                {financialSummary.pending?.orders_count || 0}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div>
        {/* Overview Tab */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            {/* Financial Summary - Highlighted */}
            {financialSummary && (financialSummary.pending?.orders_count || 0) > 0 ? (
              <div className="p-6 rounded-xl border-2" style={{ 
                background: "var(--admin-bg-card)", 
                boxShadow: "var(--admin-shadow-md)",
                borderColor: (financialSummary.totals?.net_amount || 0) > 0 ? "var(--admin-warning)" : "var(--admin-info)"
              }}>
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h2 className="text-xl font-bold mb-1" style={{ color: "var(--admin-text)" }}>Pending Financial Summary</h2>
                    <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
                      {financialSummary.pending?.orders_count || 0} pending order{(financialSummary.pending?.orders_count || 0) !== 1 ? "s" : ""}
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setSelectedOrders(new Set(pendingOrders.map(o => o.id)));
                      setShowSettlementModal(true);
                    }}
                    className="px-4 py-2 rounded-lg text-sm font-medium text-white transition-all hover:opacity-90"
                    style={{ background: "var(--admin-secondary)", boxShadow: "var(--admin-shadow-sm)" }}
                  >
                    Create Settlement
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-5 rounded-lg border" style={{ 
                    background: "var(--admin-warning-light)", 
                    borderColor: "var(--admin-warning)",
                    boxShadow: "var(--admin-shadow-sm)"
                  }}>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <div className="p-2 rounded-lg" style={{ background: "rgba(245, 158, 11, 0.2)" }}>
                          <svg className="w-5 h-5" style={{ color: "var(--admin-warning-dark)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                        </div>
                        <p className="text-sm font-semibold" style={{ color: "var(--admin-warning-dark)" }}>Vendor Owes</p>
                      </div>
                      {(financialSummary.pending?.vendor_owes || 0) > 0 && (
                        <button
                          onClick={handleCollectSettlementClick}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white transition-all hover:opacity-90 shadow-sm"
                          style={{ background: "var(--admin-warning-dark)", boxShadow: "var(--admin-shadow-sm)" }}
                        >
                          Collect
                        </button>
                      )}
                    </div>
                    <p className="text-3xl font-bold mb-1" style={{ color: "var(--admin-warning-dark)" }}>
                      ₹{(financialSummary.pending?.vendor_owes || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                    <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                      From {pendingOrders.filter(o => o.is_cod).length} COD order{pendingOrders.filter(o => o.is_cod).length !== 1 ? "s" : ""}
                    </p>
                  </div>
                  <div className="p-5 rounded-lg border" style={{ 
                    background: "var(--admin-info-light)", 
                    borderColor: "var(--admin-info)",
                    boxShadow: "var(--admin-shadow-sm)"
                  }}>
                    <div className="flex items-center gap-2 mb-2">
                      <div className="p-2 rounded-lg" style={{ background: "rgba(59, 130, 246, 0.2)" }}>
                        <svg className="w-5 h-5" style={{ color: "var(--admin-info-dark)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                        </svg>
                      </div>
                      <p className="text-sm font-semibold" style={{ color: "var(--admin-info-dark)" }}>Admin Owes</p>
                    </div>
                    <p className="text-3xl font-bold mb-1" style={{ color: "var(--admin-info-dark)" }}>
                      ₹{(financialSummary.pending?.admin_owes || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                    <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                      From {pendingOrders.filter(o => !o.is_cod).length} online order{pendingOrders.filter(o => !o.is_cod).length !== 1 ? "s" : ""}
                    </p>
                  </div>
                  <div className="p-5 rounded-lg border-2" style={{ 
                    background: (financialSummary.pending?.net_amount || 0) > 0 ? "var(--admin-warning-light)" : "var(--admin-info-light)",
                    borderColor: (financialSummary.pending?.net_amount || 0) > 0 ? "var(--admin-warning)" : "var(--admin-info)",
                    boxShadow: "var(--admin-shadow-md)"
                  }}>
                    <div className="flex items-center gap-2 mb-2">
                      <div className="p-2 rounded-lg" style={{ 
                        background: (financialSummary.pending?.net_amount || 0) > 0 ? "rgba(245, 158, 11, 0.3)" : "rgba(59, 130, 246, 0.3)" 
                      }}>
                        <svg className="w-5 h-5" style={{ 
                          color: (financialSummary.pending?.net_amount || 0) > 0 ? "var(--admin-warning-dark)" : "var(--admin-info-dark)" 
                        }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                        </svg>
                      </div>
                      <p className="text-sm font-semibold" style={{ 
                        color: (financialSummary.pending?.net_amount || 0) > 0 ? "var(--admin-warning-dark)" : "var(--admin-info-dark)" 
                      }}>
                        Net Amount
                      </p>
                    </div>
                    <p className="text-3xl font-bold mb-1" style={{ 
                      color: (financialSummary.pending?.net_amount || 0) > 0 ? "var(--admin-warning-dark)" : "var(--admin-info-dark)" 
                    }}>
                      {(financialSummary.pending?.net_amount || 0) > 0 ? "+" : ""}₹{Math.abs(financialSummary.pending?.net_amount || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                    <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                      {(financialSummary.pending?.net_amount || 0) > 0 ? "Vendor owes admin" : "Admin owes vendor"}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-8 rounded-xl text-center border-2 border-dashed" style={{ 
                background: "var(--admin-bg-card)", 
                borderColor: "var(--admin-border)",
                boxShadow: "var(--admin-shadow-sm)"
              }}>
                <svg className="w-12 h-12 mx-auto mb-3" style={{ color: "var(--admin-text-muted)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                </svg>
                <p className="text-sm font-medium mb-1" style={{ color: "var(--admin-text)" }}>No Pending Orders</p>
                <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>All orders have been settled</p>
              </div>
            )}

            {/* Quick Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-5 rounded-xl border" style={{ 
                background: "var(--admin-bg-card)", 
                borderColor: "var(--admin-border)",
                boxShadow: "var(--admin-shadow-sm)"
              }}>
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 rounded-lg" style={{ background: "var(--admin-secondary-light)" }}>
                    <svg className="w-5 h-5" style={{ color: "var(--admin-secondary)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                    </svg>
                  </div>
                  <h3 className="text-sm font-semibold" style={{ color: "var(--admin-text-muted)" }}>Pending Orders</h3>
                </div>
                <p className="text-3xl font-bold" style={{ color: "var(--admin-text)" }}>
                  {financialSummary?.pending?.orders_count || 0}
                </p>
              </div>
              <div className="p-5 rounded-xl border" style={{ 
                background: "var(--admin-bg-card)", 
                borderColor: "var(--admin-border)",
                boxShadow: "var(--admin-shadow-sm)"
              }}>
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 rounded-lg" style={{ 
                    background: vendor.status === "active" ? "var(--admin-success-light)" : "var(--admin-error-light)" 
                  }}>
                    <svg className="w-5 h-5" style={{ 
                      color: vendor.status === "active" ? "var(--admin-success)" : "var(--admin-error)" 
                    }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <h3 className="text-sm font-semibold" style={{ color: "var(--admin-text-muted)" }}>Status</h3>
                </div>
                <span 
                  className="px-3 py-1.5 rounded-full text-sm font-medium inline-block"
                  style={{
                    background: vendor.status === "active" ? "var(--admin-success-light)" : "var(--admin-error-light)",
                    color: vendor.status === "active" ? "var(--admin-success-dark)" : "var(--admin-error-dark)",
                  }}
                >
                  {vendor.status === "active" ? "Active" : "Suspended"}
                </span>
              </div>
              <div className="p-5 rounded-xl border" style={{ 
                background: "var(--admin-bg-card)", 
                borderColor: "var(--admin-border)",
                boxShadow: "var(--admin-shadow-sm)"
              }}>
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 rounded-lg" style={{ background: "var(--admin-info-light)" }}>
                    <svg className="w-5 h-5" style={{ color: "var(--admin-info)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
                    </svg>
                  </div>
                  <h3 className="text-sm font-semibold" style={{ color: "var(--admin-text-muted)" }}>Subscription</h3>
                </div>
                <p className="text-lg font-bold" style={{ color: "var(--admin-text)" }}>
                  {vendor.subscription_plan ? vendor.subscription_plan.charAt(0).toUpperCase() + vendor.subscription_plan.slice(1) : "Free"}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Financial Tab */}
        {activeTab === "financial" && (
          <div className="space-y-6">
            {/* Date Filter Section */}
            <div className="p-4 rounded-xl border" style={{ 
              background: "var(--admin-bg-card)", 
              borderColor: "var(--admin-border)",
              boxShadow: "var(--admin-shadow-sm)"
            }}>
              <div className="flex flex-col md:flex-row gap-4 items-start md:items-end">
                {/* Quick Date Presets */}
                <div className="flex flex-wrap gap-2">
                  <label className="text-xs font-medium" style={{ color: "var(--admin-text-muted)", alignSelf: "center" }}>
                    Quick Filters:
                  </label>
                  {[
                    { value: "all", label: "All Time" },
                    { value: "today", label: "Today" },
                    { value: "week", label: "Last 7 Days" },
                    { value: "month", label: "This Month" },
                  ].map((preset) => (
                    <button
                      key={preset.value}
                      onClick={() => handleDatePreset(preset.value)}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
                      style={{
                        background: dateFilterPreset === preset.value ? "var(--admin-secondary)" : "var(--admin-bg)",
                        color: dateFilterPreset === preset.value ? "#fff" : "var(--admin-text)",
                        border: `1px solid ${dateFilterPreset === preset.value ? "var(--admin-secondary)" : "var(--admin-border)"}`,
                      }}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
                
                {/* Custom Date Range */}
                <div className="flex flex-wrap gap-3 flex-1">
                  <div className="flex-1 min-w-[150px]">
                    <label className="block text-xs font-medium mb-1" style={{ color: "var(--admin-text-muted)" }}>
                      From Date
                    </label>
                    <input
                      type="date"
                      value={dateFilterFrom}
                      onChange={(e) => {
                        setDateFilterFrom(e.target.value);
                        setDateFilterPreset("custom");
                      }}
                      className="w-full px-3 py-2 rounded-lg border text-sm"
                      style={{ 
                        borderColor: "var(--admin-border)",
                        background: "var(--admin-bg)",
                        color: "var(--admin-text)"
                      }}
                    />
                  </div>
                  <div className="flex-1 min-w-[150px]">
                    <label className="block text-xs font-medium mb-1" style={{ color: "var(--admin-text-muted)" }}>
                      To Date
                    </label>
                    <input
                      type="date"
                      value={dateFilterTo}
                      onChange={(e) => {
                        setDateFilterTo(e.target.value);
                        setDateFilterPreset("custom");
                      }}
                      className="w-full px-3 py-2 rounded-lg border text-sm"
                      style={{ 
                        borderColor: "var(--admin-border)",
                        background: "var(--admin-bg)",
                        color: "var(--admin-text)"
                      }}
                    />
                  </div>
                  {(dateFilterFrom || dateFilterTo) && (
                    <div className="flex items-end">
                      <button
                        onClick={() => {
                          setDateFilterFrom("");
                          setDateFilterTo("");
                          setDateFilterPreset("all");
                        }}
                        className="px-4 py-2 rounded-lg text-xs font-medium transition-all hover:opacity-80"
                        style={{ 
                          background: "var(--admin-error-light)",
                          color: "var(--admin-error-dark)"
                        }}
                      >
                        Clear
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
            
            {financialSummary ? (
              <>
                {/* Comprehensive Financial Overview */}
                <div className="p-6 rounded-xl border-2" style={{ 
                  background: "var(--admin-bg-card)", 
                  borderColor: "var(--admin-secondary)",
                  boxShadow: "var(--admin-shadow-md)"
                }}>
                  <h2 className="text-2xl font-bold mb-6" style={{ color: "var(--admin-text)" }}>
                    Complete Financial Summary
                    {(dateFilterFrom || dateFilterTo) && (
                      <span className="text-sm font-normal ml-2" style={{ color: "var(--admin-text-muted)" }}>
                        ({dateFilterFrom || "Start"} to {dateFilterTo || "End"})
                      </span>
                    )}
                  </h2>

                  {/* Four Key Financial Metrics */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                    {/* 1. Settlement paid (Vendor payable - paid) */}
                    <div className="p-6 rounded-xl border-2" style={{ 
                      borderColor: "var(--admin-info)",
                      background: "linear-gradient(135deg, var(--admin-info-light) 0%, rgba(59, 130, 246, 0.05) 100%)",
                      boxShadow: "var(--admin-shadow-md)"
                    }}>
                      <div className="flex items-center gap-3 mb-4">
                        <div className="p-3 rounded-lg" style={{ background: "rgba(59, 130, 246, 0.3)" }}>
                          <svg className="w-6 h-6" style={{ color: "var(--admin-info-dark)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                        </div>
                        <div>
                          <p className="text-sm font-semibold mb-1" style={{ color: "var(--admin-info-dark)" }}>
                            Settlement paid
                          </p>
                          <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                            Total vendor payable (paid to vendor)
                          </p>
                        </div>
                      </div>
                      <p className="text-4xl font-bold mb-2" style={{ color: "var(--admin-info-dark)" }}>
                        ₹{financialSummary.totals?.total_given_by_admin?.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || "0.00"}
                      </p>
                      <div className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                        Completed settlements: {financialSummary.settlements?.completed_count || 0}
                      </div>
                    </div>

                    {/* 2. Commission collected */}
                    <div className="p-6 rounded-xl border-2" style={{ 
                      borderColor: "var(--admin-success)",
                      background: "linear-gradient(135deg, var(--admin-success-light) 0%, rgba(34, 197, 94, 0.05) 100%)",
                      boxShadow: "var(--admin-shadow-md)"
                    }}>
                      <div className="flex items-center gap-3 mb-4">
                        <div className="p-3 rounded-lg" style={{ background: "rgba(34, 197, 94, 0.3)" }}>
                          <svg className="w-6 h-6" style={{ color: "var(--admin-success-dark)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                          </svg>
                        </div>
                        <div>
                          <p className="text-sm font-semibold mb-1" style={{ color: "var(--admin-success-dark)" }}>
                            Commission collected
                          </p>
                          <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                            Commission collected from vendor
                          </p>
                        </div>
                      </div>
                      <p className="text-4xl font-bold mb-2" style={{ color: "var(--admin-success-dark)" }}>
                        ₹{((financialSummary.settlements?.total_collected_from_vendor || 0) + (financialSummary.collections?.total_collected || 0)).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </p>
                      <div className="text-xs space-y-1" style={{ color: "var(--admin-text-muted)" }}>
                        <div className="flex justify-between">
                          <span>From Settlements:</span>
                          <span className="font-medium">₹{financialSummary.settlements?.total_collected_from_vendor?.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || "0.00"}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>From Collections:</span>
                          <span className="font-medium">₹{financialSummary.collections?.total_collected?.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || "0.00"}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Settlement pending / Commission pending */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                    {/* Commission pending (vendor owes admin) */}
                    <div className="p-6 rounded-xl border-2" style={{ 
                      borderColor: "var(--admin-warning)",
                      background: "var(--admin-warning-light)",
                      boxShadow: "var(--admin-shadow-md)"
                    }}>
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <div className="p-3 rounded-lg" style={{ background: "rgba(245, 158, 11, 0.3)" }}>
                            <svg className="w-6 h-6" style={{ color: "var(--admin-warning-dark)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                          </div>
                          <div>
                            <p className="text-sm font-semibold mb-1" style={{ color: "var(--admin-warning-dark)" }}>
                              Commission pending
                            </p>
                            <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                              Commission to be collected from vendor
                            </p>
                          </div>
                        </div>
                        {(financialSummary.totals?.vendor_owes_total || 0) > 0 && (
                          <button
                            onClick={handleCollectSettlementClick}
                            className="px-4 py-2 rounded-lg text-xs font-semibold text-white transition-all hover:opacity-90 shadow-sm"
                            style={{ background: "var(--admin-warning-dark)", boxShadow: "var(--admin-shadow-sm)" }}
                          >
                            Collect Payment
                          </button>
                        )}
                      </div>
                      <p className="text-4xl font-bold mb-3" style={{ color: "var(--admin-warning-dark)" }}>
                        ₹{financialSummary.totals?.vendor_owes_total?.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || "0.00"}
                      </p>
                      <div className="space-y-2 text-xs" style={{ color: "var(--admin-text-muted)" }}>
                        <div className="flex justify-between">
                          <span>Commission pending:</span>
                          <span className="font-medium">₹{financialSummary.pending?.vendor_owes?.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || "0.00"}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Current Due:</span>
                          <span className="font-medium">₹{financialSummary.collections?.current_due?.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || "0.00"}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Pending Orders:</span>
                          <span className="font-medium">{financialSummary.pending?.orders_count || 0}</span>
                        </div>
                      </div>
                    </div>

                    {/* Vendor payable (pending) */}
                    <div className="p-6 rounded-xl border-2" style={{ 
                      borderColor: "var(--admin-info)",
                      background: "var(--admin-info-light)",
                      boxShadow: "var(--admin-shadow-md)"
                    }}>
                      <div className="flex items-center gap-3 mb-4">
                        <div className="p-3 rounded-lg" style={{ background: "rgba(59, 130, 246, 0.3)" }}>
                          <svg className="w-6 h-6" style={{ color: "var(--admin-info-dark)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                          </svg>
                        </div>
                        <div>
                          <p className="text-sm font-semibold mb-1" style={{ color: "var(--admin-info-dark)" }}>
                            Vendor payable (pending)
                          </p>
                          <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                            Settlement pending: admin to pay vendor
                          </p>
                        </div>
                      </div>
                      <p className="text-4xl font-bold mb-3" style={{ color: "var(--admin-info-dark)" }}>
                        ₹{financialSummary.totals?.admin_owes_total?.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || "0.00"}
                      </p>
                      <div className="space-y-2 text-xs" style={{ color: "var(--admin-text-muted)" }}>
                        <div className="flex justify-between">
                          <span>Vendor payable (pending):</span>
                          <span className="font-medium">₹{financialSummary.pending?.admin_owes?.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || "0.00"}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Pending Orders:</span>
                          <span className="font-medium">{pendingOrders.filter(o => !o.is_cod).length}</span>
                        </div>
                        {(financialSummary.totals?.admin_owes_total || 0) > 0 && (
                          <button
                            onClick={() => {
                              setSelectedOrders(new Set(pendingOrders.filter(o => !o.is_cod).map(o => o.id)));
                              setShowSettlementModal(true);
                            }}
                            className="w-full mt-3 px-4 py-2 rounded-lg text-xs font-semibold text-white transition-all hover:opacity-90 shadow-sm"
                            style={{ background: "var(--admin-info-dark)", boxShadow: "var(--admin-shadow-sm)" }}
                          >
                            Create Settlement
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Net Balance */}
                  <div className="p-6 rounded-xl border-2" style={{ 
                    borderColor: (financialSummary.totals?.net_amount || 0) > 0 ? "var(--admin-warning)" : "var(--admin-info)",
                    background: (financialSummary.totals?.net_amount || 0) > 0 ? "var(--admin-warning-light)" : "var(--admin-info-light)",
                    boxShadow: "var(--admin-shadow-md)"
                  }}>
                    <div className="flex items-center gap-4 mb-4">
                      <div className="p-3 rounded-lg" style={{ 
                        background: (financialSummary.totals?.net_amount || 0) > 0 ? "rgba(245, 158, 11, 0.3)" : "rgba(59, 130, 246, 0.3)" 
                      }}>
                        <svg className="w-7 h-7" style={{ 
                          color: (financialSummary.totals?.net_amount || 0) > 0 ? "var(--admin-warning-dark)" : "var(--admin-info-dark)" 
                        }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                        </svg>
                      </div>
                      <div className="flex-1">
                        <p className="text-lg font-bold mb-1" style={{ 
                          color: (financialSummary.totals?.net_amount || 0) > 0 ? "var(--admin-warning-dark)" : "var(--admin-info-dark)" 
                        }}>
                          Net Balance
                        </p>
                        <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
                          {(financialSummary.totals?.net_amount || 0) > 0 
                            ? "Commission to be collected from vendor" 
                            : (financialSummary.totals?.net_amount || 0) < 0
                            ? "Vendor payable (admin to pay vendor)"
                            : "Settlement balanced"}
                        </p>
                      </div>
                      <p className="text-5xl font-bold" style={{ 
                        color: (financialSummary.totals?.net_amount || 0) > 0 ? "var(--admin-warning-dark)" : "var(--admin-info-dark)" 
                      }}>
                        {(financialSummary.totals?.net_amount || 0) > 0 ? "+" : ""}
                        ₹{Math.abs(financialSummary.totals?.net_amount || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </p>
                    </div>
                  </div>

                  {/* Detailed Breakdown */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Collections Summary */}
                    <div className="p-5 rounded-xl border" style={{ 
                      background: "var(--admin-bg-card)", 
                      borderColor: "var(--admin-border)",
                      boxShadow: "var(--admin-shadow-sm)"
                    }}>
                      <p className="text-sm font-semibold mb-3" style={{ color: "var(--admin-text-muted)" }}>
                        Collections
                      </p>
                      <p className="text-2xl font-bold mb-1" style={{ color: "var(--admin-text)" }}>
                        ₹{financialSummary.collections?.total_collected?.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || "0.00"}
                      </p>
                      <p className="text-xs mb-2" style={{ color: "var(--admin-text-muted)" }}>
                        Total collected from vendor
                      </p>
                      <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                        Transactions: {financialSummary.collections?.transactions_count || 0}
                      </p>
                      {financialSummary.collections?.current_due > 0 && (
                        <p className="text-xs mt-2 font-medium" style={{ color: "var(--admin-warning-dark)" }}>
                          Due: ₹{financialSummary.collections.current_due.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </p>
                      )}
                    </div>

                    {/* Settlements Summary */}
                    <div className="p-5 rounded-xl border" style={{ 
                      background: "var(--admin-bg-card)", 
                      borderColor: "var(--admin-border)",
                      boxShadow: "var(--admin-shadow-sm)"
                    }}>
                      <p className="text-sm font-semibold mb-3" style={{ color: "var(--admin-text-muted)" }}>
                        Settlements
                      </p>
                      <p className="text-2xl font-bold mb-1" style={{ color: "var(--admin-text)" }}>
                        {financialSummary.settlements?.completed_count || 0}
                      </p>
                      <p className="text-xs mb-2" style={{ color: "var(--admin-text-muted)" }}>
                        Completed settlements
                      </p>
                      <div className="space-y-1 text-xs" style={{ color: "var(--admin-text-muted)" }}>
                        <div className="flex justify-between">
                          <span>Paid to vendor:</span>
                          <span className="font-medium">₹{financialSummary.settlements?.total_paid_to_vendor?.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || "0.00"}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Collected from vendor:</span>
                          <span className="font-medium">₹{financialSummary.settlements?.total_collected_from_vendor?.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || "0.00"}</span>
                        </div>
                      </div>
                    </div>

                    {/* Pending Summary */}
                    <div className="p-5 rounded-xl border" style={{ 
                      background: "var(--admin-bg-card)", 
                      borderColor: "var(--admin-border)",
                      boxShadow: "var(--admin-shadow-sm)"
                    }}>
                      <p className="text-sm font-semibold mb-3" style={{ color: "var(--admin-text-muted)" }}>
                        Pending
                      </p>
                      <p className="text-2xl font-bold mb-1" style={{ color: "var(--admin-text)" }}>
                        {financialSummary.pending?.orders_count || 0}
                      </p>
                      <p className="text-xs mb-2" style={{ color: "var(--admin-text-muted)" }}>
                        Orders awaiting settlement
                      </p>
                      <div className="space-y-1 text-xs" style={{ color: "var(--admin-text-muted)" }}>
                        <div className="flex justify-between">
                          <span>Vendor owes:</span>
                          <span className="font-medium">₹{financialSummary.pending?.vendor_owes?.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || "0.00"}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Admin owes:</span>
                          <span className="font-medium">₹{financialSummary.pending?.admin_owes?.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || "0.00"}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="p-12 rounded-xl text-center border-2 border-dashed" style={{ 
                background: "var(--admin-bg-card)", 
                borderColor: "var(--admin-border)",
                boxShadow: "var(--admin-shadow-sm)"
              }}>
                <svg className="w-16 h-16 mx-auto mb-4" style={{ color: "var(--admin-text-muted)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <p className="text-base font-medium mb-1" style={{ color: "var(--admin-text)" }}>Loading Financial Data...</p>
                <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>Please wait while we fetch the financial information</p>
              </div>
            )}
          </div>
        )}

        {/* Orders Tab - All Orders */}
        {activeTab === "orders" && (
          <div className="space-y-4">
            {/* Statistics Cards */}
            {ordersStatistics && (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-4 rounded-xl border" style={{ 
                  background: "var(--admin-bg-card)", 
                  borderColor: "var(--admin-border)",
                  boxShadow: "var(--admin-shadow-sm)"
                }}>
                  <p className="text-xs font-medium mb-1" style={{ color: "var(--admin-text-muted)" }}>Total Orders</p>
                  <p className="text-2xl font-bold" style={{ color: "var(--admin-text)" }}>
                    {ordersStatistics.total_orders?.toLocaleString("en-IN") || "0"}
                  </p>
                </div>
                <div className="p-4 rounded-xl border" style={{ 
                  background: "var(--admin-bg-card)", 
                  borderColor: "var(--admin-border)",
                  boxShadow: "var(--admin-shadow-sm)"
                }}>
                  <p className="text-xs font-medium mb-1" style={{ color: "var(--admin-text-muted)" }}>Total Revenue</p>
                  <p className="text-2xl font-bold" style={{ color: "var(--admin-text)" }}>
                    ₹{ordersStatistics.total_revenue?.toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 0 }) || "0"}
                  </p>
                </div>
                <div className="p-4 rounded-xl border" style={{ 
                  background: "var(--admin-bg-card)", 
                  borderColor: "var(--admin-border)",
                  boxShadow: "var(--admin-shadow-sm)"
                }}>
                  <p className="text-xs font-medium mb-1" style={{ color: "var(--admin-text-muted)" }}>Total Commission</p>
                  <p className="text-2xl font-bold" style={{ color: "var(--admin-error-dark)" }}>
                    ₹{ordersStatistics.total_commission?.toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 0 }) || "0"}
                  </p>
                </div>
                <div className="p-4 rounded-xl border" style={{ 
                  background: "var(--admin-bg-card)", 
                  borderColor: "var(--admin-border)",
                  boxShadow: "var(--admin-shadow-sm)"
                }}>
                  <p className="text-xs font-medium mb-1" style={{ color: "var(--admin-text-muted)" }}>Vendor Payable</p>
                  <p className="text-2xl font-bold" style={{ color: "var(--admin-success-dark)" }}>
                    ₹{ordersStatistics.total_vendor_payable?.toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 0 }) || "0"}
                  </p>
                </div>
              </div>
            )}

            {/* Filters */}
            <div className="p-4 rounded-xl border" style={{ 
              background: "var(--admin-bg-card)", 
              borderColor: "var(--admin-border)",
              boxShadow: "var(--admin-shadow-sm)"
            }}>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: "var(--admin-text-muted)" }}>Search Order</label>
                  <input
                    type="text"
                    placeholder="Order number..."
                    value={orderSearch}
                    onChange={(e) => {
                      setOrderSearch(e.target.value);
                      setOrderPage(1);
                    }}
                    className="w-full px-3 py-2 rounded-lg border text-sm"
                    style={{ 
                      borderColor: "var(--admin-border)",
                      background: "var(--admin-bg)",
                      color: "var(--admin-text)"
                    }}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: "var(--admin-text-muted)" }}>Order Status</label>
                  <select
                    value={orderStatusFilter}
                    onChange={(e) => {
                      setOrderStatusFilter(e.target.value);
                      setOrderPage(1);
                    }}
                    className="w-full px-3 py-2 rounded-lg border text-sm"
                    style={{ 
                      borderColor: "var(--admin-border)",
                      background: "var(--admin-bg)",
                      color: "var(--admin-text)"
                    }}
                  >
                    <option value="all">All Statuses</option>
                    <option value="pending">Pending</option>
                    <option value="confirmed">Confirmed</option>
                    <option value="processing">Processing</option>
                    <option value="shipped">Shipped</option>
                    <option value="delivered">Delivered</option>
                    <option value="cancelled">Cancelled</option>
                    <option value="returned">Returned</option>
                    <option value="refunded">Refunded</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: "var(--admin-text-muted)" }}>Payment Status</label>
                  <select
                    value={paymentStatusFilter}
                    onChange={(e) => {
                      setPaymentStatusFilter(e.target.value);
                      setOrderPage(1);
                    }}
                    className="w-full px-3 py-2 rounded-lg border text-sm"
                    style={{ 
                      borderColor: "var(--admin-border)",
                      background: "var(--admin-bg)",
                      color: "var(--admin-text)"
                    }}
                  >
                    <option value="all">All Payments</option>
                    <option value="completed">Paid</option>
                    <option value="pending">Pending</option>
                    <option value="failed">Failed</option>
                    <option value="no_payment">No Payment</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: "var(--admin-text-muted)" }}>Settlement</label>
                  <select
                    value={settlementStatusFilter}
                    onChange={(e) => {
                      setSettlementStatusFilter(e.target.value);
                      setOrderPage(1);
                    }}
                    className="w-full px-3 py-2 rounded-lg border text-sm"
                    style={{ 
                      borderColor: "var(--admin-border)",
                      background: "var(--admin-bg)",
                      color: "var(--admin-text)"
                    }}
                  >
                    <option value="all">All</option>
                    <option value="not_settled">Not Settled</option>
                    <option value="settled">Settled</option>
                  </select>
                </div>
                {(orderStatusFilter !== "all" || paymentStatusFilter !== "all" || settlementStatusFilter !== "all" || orderSearch) && (
                  <div className="flex items-end">
                    <button
                      onClick={() => {
                        setOrderStatusFilter("all");
                        setPaymentStatusFilter("all");
                        setSettlementStatusFilter("all");
                        setOrderSearch("");
                        setOrderPage(1);
                      }}
                      className="w-full px-4 py-2 rounded-lg text-sm font-medium"
                      style={{ 
                        background: "var(--admin-error-light)",
                        color: "var(--admin-error-dark)"
                      }}
                    >
                      Clear Filters
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Selection Bar */}
            {allOrders.filter(o => o.settlement_id === null && o.status === "delivered").length > 0 && (
              <div className="p-4 rounded-xl border" style={{ 
                background: "var(--admin-bg-card)", 
                borderColor: "var(--admin-border)",
                boxShadow: "var(--admin-shadow-sm)"
              }}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedAllOrders.size > 0 && selectedAllOrders.size === allOrders.filter(o => o.settlement_id === null && o.status === "delivered").length}
                        onChange={selectAllSettlableOrders}
                        className="w-5 h-5 rounded border-2"
                        style={{ 
                          borderColor: "var(--admin-border)",
                          accentColor: "var(--admin-secondary)"
                        }}
                      />
                      <span className="text-sm font-semibold" style={{ color: "var(--admin-text)" }}>
                        Select All Settlable ({allOrders.filter(o => o.settlement_id === null && o.status === "delivered").length} orders)
                      </span>
                    </label>
                    {selectedAllOrders.size > 0 && (
                      <span className="px-3 py-1 rounded-full text-xs font-medium" style={{ 
                        background: "var(--admin-secondary-light)",
                        color: "var(--admin-secondary)"
                      }}>
                        {selectedAllOrders.size} selected
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => {
                      if (selectedAllOrders.size === 0) {
                        selectAllSettlableOrders();
                      }
                      setShowAllOrdersSettlementModal(true);
                    }}
                    disabled={selectedAllOrders.size === 0}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium text-white transition-all hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{ background: "var(--admin-secondary)", boxShadow: "var(--admin-shadow-sm)" }}
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                    </svg>
                    Settle Orders {selectedAllOrders.size > 0 && `(${selectedAllOrders.size})`}
                  </button>
                </div>
                {selectedAllOrders.size > 0 && (
                  <div className="mt-4 pt-4 border-t" style={{ borderColor: "var(--admin-border)" }}>
                    <div className="grid grid-cols-3 gap-4 text-sm">
                      <div>
                        <span style={{ color: "var(--admin-text-muted)" }}>Vendor Owes (COD):</span>
                        <p className="font-bold text-lg" style={{ color: "var(--admin-warning-dark)" }}>
                          ₹{selectedAllOrdersSummary.vendor_owes.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </p>
                      </div>
                      <div>
                        <span style={{ color: "var(--admin-text-muted)" }}>Admin Owes (Online):</span>
                        <p className="font-bold text-lg" style={{ color: "var(--admin-info-dark)" }}>
                          ₹{selectedAllOrdersSummary.admin_owes.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </p>
                      </div>
                      <div>
                        <span style={{ color: "var(--admin-text-muted)" }}>Net Amount:</span>
                        <p className="font-bold text-lg" style={{ 
                          color: selectedAllOrdersSummary.net_amount > 0 ? "var(--admin-warning-dark)" : "var(--admin-info-dark)" 
                        }}>
                          {selectedAllOrdersSummary.net_amount > 0 ? "+" : ""}₹{Math.abs(selectedAllOrdersSummary.net_amount).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </p>
                        <p className="text-xs mt-1" style={{ color: "var(--admin-text-muted)" }}>
                          {selectedAllOrdersSummary.net_amount > 0 ? "Vendor pays to admin" : "Admin pays to vendor"}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Orders List */}
            {allOrdersLoading ? (
              <div className="flex items-center justify-center py-16 rounded-xl border" style={{ 
                background: "var(--admin-bg-card)",
                borderColor: "var(--admin-border)"
              }}>
                <div className="text-center">
                  <div className="w-10 h-10 border-4 rounded-full animate-spin mx-auto mb-3" style={{ 
                    borderColor: "var(--admin-border)", 
                    borderTopColor: "var(--admin-secondary)" 
                  }} />
                  <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>Loading orders...</p>
                </div>
              </div>
            ) : allOrders.length > 0 ? (
              <>
                <div className="space-y-3">
                  {allOrders.map((order) => {
                    const statusColors: Record<string, { bg: string; color: string }> = {
                      pending: { bg: "var(--admin-warning-light)", color: "var(--admin-warning-dark)" },
                      confirmed: { bg: "var(--admin-info-light)", color: "var(--admin-info-dark)" },
                      processing: { bg: "var(--admin-info-light)", color: "var(--admin-info-dark)" },
                      shipped: { bg: "var(--admin-success-light)", color: "var(--admin-success-dark)" },
                      delivered: { bg: "var(--admin-success-light)", color: "var(--admin-success-dark)" },
                      cancelled: { bg: "var(--admin-error-light)", color: "var(--admin-error-dark)" },
                      returned: { bg: "var(--admin-error-light)", color: "var(--admin-error-dark)" },
                      refunded: { bg: "var(--admin-error-light)", color: "var(--admin-error-dark)" },
                    };
                    const orderStatusColor = statusColors[order.status] || { bg: "var(--admin-bg)", color: "var(--admin-text)" };

                    const canSettle = order.settlement_id === null && order.status === "delivered";
                    const isSelected = selectedAllOrders.has(order.id);

                    return (
                      <div
                        key={order.id}
                        className={`p-5 rounded-xl border-2 transition-all ${canSettle ? "cursor-pointer" : ""} ${isSelected ? "ring-2 ring-offset-2" : ""}`}
                        style={{
                        borderColor: isSelected ? "var(--admin-secondary)" : "var(--admin-border)",
                        background: isSelected ? "var(--admin-secondary-light)" : "var(--admin-bg-card)",
                        boxShadow: isSelected ? "var(--admin-shadow-md)" : "var(--admin-shadow-sm)",
                      }}
                        onClick={canSettle ? () => toggleAllOrderSelection(order.id) : undefined}
                      >
                        <div className="flex items-start gap-4 mb-3">
                          {canSettle && (
                            <div className="pt-1" onClick={(e) => e.stopPropagation()}>
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => toggleAllOrderSelection(order.id)}
                                className="w-5 h-5 rounded border-2 cursor-pointer"
                                style={{ 
                                  borderColor: isSelected ? "var(--admin-secondary)" : "var(--admin-border)",
                                  accentColor: "var(--admin-secondary)"
                                }}
                              />
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-2 flex-wrap">
                              <p className="font-bold text-lg" style={{ color: "var(--admin-secondary)" }}>
                                Order #{order.order_number}
                              </p>
                              <span
                                className="px-2.5 py-1 rounded-full text-xs font-semibold"
                                style={{
                                  background: orderStatusColor.bg,
                                  color: orderStatusColor.color,
                                }}
                              >
                                {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                              </span>
                              <span
                                className="px-2.5 py-1 rounded-full text-xs font-semibold"
                                style={{
                                  background: order.is_cod ? "var(--admin-warning-light)" : "var(--admin-info-light)",
                                  color: order.is_cod ? "var(--admin-warning-dark)" : "var(--admin-info-dark)",
                                }}
                              >
                                {order.is_cod ? "COD" : "Online"}
                              </span>
                              {order.is_paid && (
                                <span className="px-2.5 py-1 rounded-full text-xs font-semibold" style={{ 
                                  background: "var(--admin-success-light)",
                                  color: "var(--admin-success-dark)"
                                }}>
                                  Paid
                                </span>
                              )}
                              {order.is_due && (
                                <span className="px-2.5 py-1 rounded-full text-xs font-semibold" style={{ 
                                  background: "var(--admin-warning-light)",
                                  color: "var(--admin-warning-dark)"
                                }}>
                                  Due
                                </span>
                              )}
                              {order.settlement_id && (
                                <span className="px-2.5 py-1 rounded-full text-xs font-semibold" style={{ 
                                  background: "var(--admin-success-light)",
                                  color: "var(--admin-success-dark)"
                                }}>
                                  Settled
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-4 text-sm mb-2" style={{ color: "var(--admin-text-muted)" }}>
                              <span className="flex items-center gap-1">
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                </svg>
                                {new Date(order.created_at).toLocaleDateString("en-IN", {
                                  day: "numeric",
                                  month: "short",
                                  year: "numeric",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </span>
                              {order.customer && (
                                <span className="flex items-center gap-1">
                                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                  </svg>
                                  {order.customer.full_name || order.customer.email}
                                </span>
                              )}
                              <span>{order.items_count} item{order.items_count !== 1 ? "s" : ""}</span>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-xl font-bold mb-1" style={{ color: "var(--admin-text)" }}>
                              ₹{order.total_amount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </p>
                            <p className="text-xs mb-1" style={{ color: "var(--admin-text-muted)" }}>Order Total</p>
                            {order.commission_amount > 0 && (
                              <>
                                <p className="text-sm font-semibold mb-1" style={{ color: "var(--admin-error-dark)" }}>
                                  -₹{order.commission_amount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Commission
                                </p>
                                <p className="text-sm font-bold" style={{ color: "var(--admin-success-dark)" }}>
                                  =₹{order.vendor_payable.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Payable
                                </p>
                              </>
                            )}
                          </div>
                        </div>
                        <div className="pt-3 border-t flex items-center justify-between" style={{ borderColor: "var(--admin-border)" }}>
                          <div className="flex items-center gap-4 text-xs" style={{ color: "var(--admin-text-muted)" }}>
                            <span>Subtotal: ₹{order.subtotal.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                            {order.tax_amount > 0 && <span>Tax: ₹{order.tax_amount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>}
                            {order.shipping_amount > 0 && <span>Shipping: ₹{order.shipping_amount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>}
                            {order.discount_amount > 0 && <span>Discount: -₹{order.discount_amount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>}
                          </div>
                          <Link
                            href={`/dashboard/orders/${order.id}`}
                            className="text-xs font-medium flex items-center gap-1"
                            style={{ color: "var(--admin-secondary)" }}
                            onClick={(e) => e.stopPropagation()}
                          >
                            View Details
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                            </svg>
                          </Link>
                        </div>
                        </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
                
                {/* Pagination - Placeholder, can be enhanced */}
                <div className="flex items-center justify-center py-4">
                  <button
                    onClick={() => setOrderPage(Math.max(1, orderPage - 1))}
                    disabled={orderPage === 1}
                    className="px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{ 
                      background: "var(--admin-bg-card)",
                      borderColor: "var(--admin-border)",
                      borderWidth: "1px",
                      color: "var(--admin-text)"
                    }}
                  >
                    Previous
                  </button>
                  <span className="px-4 py-2 text-sm font-medium" style={{ color: "var(--admin-text)" }}>
                    Page {orderPage}
                  </span>
                  <button
                    onClick={() => setOrderPage(orderPage + 1)}
                    disabled={allOrders.length < 20}
                    className="px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{ 
                      background: "var(--admin-bg-card)",
                      borderColor: "var(--admin-border)",
                      borderWidth: "1px",
                      color: "var(--admin-text)"
                    }}
                  >
                    Next
                  </button>
                </div>
              </>
            ) : (
              <div className="p-12 rounded-xl text-center border-2 border-dashed" style={{ 
                background: "var(--admin-bg-card)", 
                borderColor: "var(--admin-border)",
                boxShadow: "var(--admin-shadow-sm)"
              }}>
                <svg className="w-16 h-16 mx-auto mb-4" style={{ color: "var(--admin-text-muted)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
                <p className="text-base font-medium mb-1" style={{ color: "var(--admin-text)" }}>No Orders Found</p>
                <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
                  {orderStatusFilter !== "all" || paymentStatusFilter !== "all" || settlementStatusFilter !== "all" || orderSearch
                    ? "Try adjusting your filters"
                    : "This vendor has no orders yet"}
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Settlement Creation Modal for All Orders */}
      {showAllOrdersSettlementModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <div 
            className="rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200"
            style={{ background: "var(--admin-bg-card)", boxShadow: "var(--admin-shadow-xl)" }}
          >
            {/* Modal Header */}
            <div className="p-6 border-b" style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}>
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold mb-1" style={{ color: "var(--admin-text)" }}>Settle Orders</h2>
                  <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
                    Settle {selectedAllOrdersSummary.count} selected order{selectedAllOrdersSummary.count !== 1 ? "s" : ""}
                  </p>
                </div>
                <button
                  onClick={() => setShowAllOrdersSettlementModal(false)}
                  className="p-2 rounded-lg transition-all hover:bg-opacity-10 hover:bg-gray-500"
                  style={{ color: "var(--admin-text-muted)" }}
                >
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Modal Content */}
            <div className="p-6 space-y-6 overflow-y-auto max-h-[calc(90vh-200px)]">
              {/* Financial Summary Card */}
              <div className="p-5 rounded-xl border-2" style={{ 
                borderColor: selectedAllOrdersSummary.net_amount > 0 ? "var(--admin-warning)" : "var(--admin-info)",
                background: selectedAllOrdersSummary.net_amount > 0 ? "var(--admin-warning-light)" : "var(--admin-info-light)",
                boxShadow: "var(--admin-shadow-md)"
              }}>
                <div className="flex items-center gap-3 mb-4">
                  <div className="p-3 rounded-lg" style={{ 
                    background: selectedAllOrdersSummary.net_amount > 0 ? "rgba(245, 158, 11, 0.3)" : "rgba(59, 130, 246, 0.3)" 
                  }}>
                    <svg className="w-6 h-6" style={{ 
                      color: selectedAllOrdersSummary.net_amount > 0 ? "var(--admin-warning-dark)" : "var(--admin-info-dark)" 
                    }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-semibold mb-1" style={{ 
                      color: selectedAllOrdersSummary.net_amount > 0 ? "var(--admin-warning-dark)" : "var(--admin-info-dark)" 
                    }}>
                      Net Settlement Amount
                    </p>
                    <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                      {selectedAllOrdersSummary.net_amount > 0 
                        ? "Vendor needs to pay this amount to admin" 
                        : "Admin needs to pay this amount to vendor"}
                    </p>
                  </div>
                </div>
                <p className="text-4xl font-bold mb-4" style={{ 
                  color: selectedAllOrdersSummary.net_amount > 0 ? "var(--admin-warning-dark)" : "var(--admin-info-dark)" 
                }}>
                  {selectedAllOrdersSummary.net_amount > 0 ? "+" : ""}₹{Math.abs(selectedAllOrdersSummary.net_amount).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
                <div className="grid grid-cols-2 gap-4 pt-4 border-t" style={{ borderColor: "var(--admin-border)" }}>
                  <div>
                    <p className="text-xs mb-1" style={{ color: "var(--admin-text-muted)" }}>Vendor Owes (COD)</p>
                    <p className="text-lg font-bold" style={{ color: "var(--admin-warning-dark)" }}>
                      ₹{selectedAllOrdersSummary.vendor_owes.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs mb-1" style={{ color: "var(--admin-text-muted)" }}>Admin Owes (Online)</p>
                    <p className="text-lg font-bold" style={{ color: "var(--admin-info-dark)" }}>
                      ₹{selectedAllOrdersSummary.admin_owes.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                  </div>
                </div>
              </div>

              {/* Settlement Amount */}
              <div>
                <label className="block text-sm font-semibold mb-2" style={{ color: "var(--admin-text)" }}>
                  Settlement Amount <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xl font-bold" style={{ color: "var(--admin-text-muted)" }}>
                    ₹
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={allOrdersSettlementAmount || Math.abs(selectedAllOrdersSummary.net_amount).toFixed(2)}
                    onChange={(e) => setAllOrdersSettlementAmount(e.target.value)}
                    placeholder={`₹${Math.abs(selectedAllOrdersSummary.net_amount).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                    className="w-full pl-8 pr-4 py-3 rounded-lg border-2 text-xl font-bold transition-all focus:outline-none focus:ring-2"
                    style={{ 
                      borderColor: "var(--admin-secondary)",
                      background: "var(--admin-bg)",
                      color: "var(--admin-text)",
                      boxShadow: "var(--admin-shadow-sm)"
                    }}
                  />
                  <p className="text-xs mt-2" style={{ color: "var(--admin-text-muted)" }}>
                    Based on {selectedAllOrdersSummary.count} selected order{selectedAllOrdersSummary.count !== 1 ? "s" : ""}
                  </p>
                </div>
              </div>

              {/* Payment Method */}
              <div>
                <label className="block text-sm font-semibold mb-2" style={{ color: "var(--admin-text)" }}>
                  Payment Method <span className="text-red-500">*</span>
                </label>
                <select
                  value={allOrdersSettlementPaymentMethod}
                  onChange={(e) => setAllOrdersSettlementPaymentMethod(e.target.value as any)}
                  className="w-full px-4 py-3 rounded-lg border text-sm transition-all focus:outline-none focus:ring-2"
                  style={{ 
                    borderColor: "var(--admin-border)",
                    background: "var(--admin-bg)",
                    color: "var(--admin-text)",
                    boxShadow: "var(--admin-shadow-sm)"
                  }}
                >
                  <option value="upi">UPI</option>
                  <option value="cash">Cash</option>
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="neft">NEFT</option>
                  <option value="rtgs">RTGS</option>
                  <option value="imps">IMPS</option>
                  <option value="cheque">Cheque</option>
                  <option value="other">Other</option>
                </select>
              </div>

              {/* Reference ID (Conditional) */}
              {(allOrdersSettlementPaymentMethod === "upi" || allOrdersSettlementPaymentMethod === "bank_transfer" || allOrdersSettlementPaymentMethod === "neft" || allOrdersSettlementPaymentMethod === "rtgs" || allOrdersSettlementPaymentMethod === "imps" || allOrdersSettlementPaymentMethod === "cheque") && (
                <div>
                  <label className="block text-sm font-semibold mb-2" style={{ color: "var(--admin-text)" }}>
                    Reference Number 
                    {allOrdersSettlementPaymentMethod === "upi" && <span className="text-red-500">*</span>}
                    {allOrdersSettlementPaymentMethod !== "upi" && <span className="text-xs font-normal" style={{ color: "var(--admin-text-muted)" }}>(Optional)</span>}
                  </label>
                  <input
                    type="text"
                    value={allOrdersSettlementReferenceId}
                    onChange={(e) => setAllOrdersSettlementReferenceId(e.target.value)}
                    placeholder={
                      allOrdersSettlementPaymentMethod === "upi" ? "UPI Transaction ID (Required)" :
                      allOrdersSettlementPaymentMethod === "cheque" ? "Cheque Number" :
                      "Transaction/Reference Number"
                    }
                    required={allOrdersSettlementPaymentMethod === "upi"}
                    maxLength={100}
                    className="w-full px-4 py-3 rounded-lg border text-sm transition-all focus:outline-none focus:ring-2"
                    style={{ 
                      borderColor: "var(--admin-border)",
                      background: "var(--admin-bg)",
                      color: "var(--admin-text)",
                      boxShadow: "var(--admin-shadow-sm)"
                    }}
                  />
                  {allOrdersSettlementPaymentMethod === "upi" && !allOrdersSettlementReferenceId && (
                    <p className="text-xs mt-1" style={{ color: "var(--admin-error)" }}>
                      Reference ID is required for UPI payments
                    </p>
                  )}
                </div>
              )}

              {/* Notes */}
              <div>
                <label className="block text-sm font-semibold mb-2" style={{ color: "var(--admin-text)" }}>
                  Notes (Optional)
                </label>
                <textarea
                  value={allOrdersSettlementNotes}
                  onChange={(e) => {
                    if (e.target.value.length <= 1000) {
                      setAllOrdersSettlementNotes(e.target.value);
                    }
                  }}
                  rows={3}
                  maxLength={1000}
                  placeholder="Add any additional notes about this settlement..."
                  className="w-full px-4 py-3 rounded-lg border text-sm transition-all focus:outline-none focus:ring-2 resize-none"
                  style={{ 
                    borderColor: "var(--admin-border)",
                    background: "var(--admin-bg)",
                    color: "var(--admin-text)",
                    boxShadow: "var(--admin-shadow-sm)"
                  }}
                />
                <p className="text-xs mt-1 text-right" style={{ color: "var(--admin-text-muted)" }}>
                  {allOrdersSettlementNotes.length}/1000
                </p>
              </div>

              {/* Info Box */}
              <div className="p-4 rounded-lg" style={{ 
                background: "var(--admin-info-light)",
                borderColor: "var(--admin-info)",
                borderWidth: "1px"
              }}>
                <ul className="space-y-2 text-sm" style={{ color: "var(--admin-info-dark)" }}>
                  <li className="flex items-start gap-2">
                    <svg className="w-5 h-5 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span>Selected {selectedAllOrdersSummary.count} order{selectedAllOrdersSummary.count !== 1 ? "s" : ""} will be settled</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <svg className="w-5 h-5 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span>Amount is auto-calculated (COD: vendor owes commission, Online: admin owes vendor payable)</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <svg className="w-5 h-5 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span>You can adjust the amount if needed</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <svg className="w-5 h-5 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span>Settlement will be marked as completed once created</span>
                  </li>
                </ul>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-6 border-t flex items-center justify-end gap-3" style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}>
              <button
                onClick={() => setShowAllOrdersSettlementModal(false)}
                className="px-5 py-2.5 rounded-lg text-sm font-medium transition-all"
                style={{ 
                  borderColor: "var(--admin-border)",
                  borderWidth: "1px",
                  background: "var(--admin-bg-card)",
                  color: "var(--admin-text)"
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleCreateAllOrdersSettlement}
                disabled={
                  selectedAllOrders.size === 0 || 
                  !allOrdersSettlementAmount || 
                  parseFloat(allOrdersSettlementAmount || "0") <= 0 ||
                  (allOrdersSettlementPaymentMethod === "upi" && !allOrdersSettlementReferenceId) ||
                  creatingAllOrdersSettlement
                }
                className="px-5 py-2.5 rounded-lg text-sm font-medium text-white transition-all hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
                style={{ background: "var(--admin-secondary)", boxShadow: "var(--admin-shadow-sm)" }}
              >
                {creatingAllOrdersSettlement ? (
                  <span className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Creating...
                  </span>
                ) : (
                  "Create Settlement"
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Settlement Creation Modal for Pending Orders */}
      {showSettlementModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <div 
            className="rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200"
            style={{ background: "var(--admin-bg-card)", boxShadow: "var(--admin-shadow-xl)" }}
          >
            {/* Modal Header */}
            <div className="p-6 border-b" style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}>
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold mb-1" style={{ color: "var(--admin-text)" }}>Create Settlement</h2>
                  <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
                    Settle {selectedOrdersSummary.count} selected order{selectedOrdersSummary.count !== 1 ? "s" : ""}
                  </p>
                </div>
                <button
                  onClick={() => setShowSettlementModal(false)}
                  className="p-2 rounded-lg transition-all hover:bg-opacity-10 hover:bg-gray-500"
                  style={{ color: "var(--admin-text-muted)" }}
                >
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Modal Content */}
            <div className="p-6 space-y-6 overflow-y-auto max-h-[calc(90vh-200px)]">
              {/* Financial Summary Card */}
              <div className="p-5 rounded-xl border-2" style={{ 
                borderColor: selectedOrdersSummary.net_amount > 0 ? "var(--admin-warning)" : "var(--admin-info)",
                background: selectedOrdersSummary.net_amount > 0 ? "var(--admin-warning-light)" : "var(--admin-info-light)",
                boxShadow: "var(--admin-shadow-md)"
              }}>
                <div className="flex items-center gap-3 mb-4">
                  <div className="p-3 rounded-lg" style={{ 
                    background: selectedOrdersSummary.net_amount > 0 ? "rgba(245, 158, 11, 0.3)" : "rgba(59, 130, 246, 0.3)" 
                  }}>
                    <svg className="w-6 h-6" style={{ 
                      color: selectedOrdersSummary.net_amount > 0 ? "var(--admin-warning-dark)" : "var(--admin-info-dark)" 
                    }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-semibold mb-1" style={{ 
                      color: selectedOrdersSummary.net_amount > 0 ? "var(--admin-warning-dark)" : "var(--admin-info-dark)" 
                    }}>
                      Net Settlement Amount
                    </p>
                    <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                      {selectedOrdersSummary.net_amount > 0 
                        ? "Vendor needs to pay this amount to admin" 
                        : "Admin needs to pay this amount to vendor"}
                    </p>
                  </div>
                </div>
                <p className="text-4xl font-bold mb-4" style={{ 
                  color: selectedOrdersSummary.net_amount > 0 ? "var(--admin-warning-dark)" : "var(--admin-info-dark)" 
                }}>
                  {selectedOrdersSummary.net_amount > 0 ? "+" : ""}₹{Math.abs(selectedOrdersSummary.net_amount).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
                <div className="grid grid-cols-2 gap-4 pt-4 border-t" style={{ borderColor: "var(--admin-border)" }}>
                  <div>
                    <p className="text-xs font-medium mb-1" style={{ color: "var(--admin-text-muted)" }}>Vendor Owes (COD)</p>
                    <p className="text-lg font-bold" style={{ color: "var(--admin-warning-dark)" }}>
                      ₹{selectedOrdersSummary.vendor_owes.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium mb-1" style={{ color: "var(--admin-text-muted)" }}>Admin Owes (Online)</p>
                    <p className="text-lg font-bold" style={{ color: "var(--admin-info-dark)" }}>
                      ₹{selectedOrdersSummary.admin_owes.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                  </div>
                </div>
              </div>

              {/* Settlement Details */}
              <div className="space-y-4">
                {/* Settlement Amount (Editable, defaults to calculated) */}
                <div className="p-5 rounded-xl border-2" style={{ 
                  borderColor: "var(--admin-secondary)",
                  background: "var(--admin-secondary-light)",
                  boxShadow: "var(--admin-shadow-sm)"
                }}>
                  <label className="block text-sm font-semibold mb-2" style={{ color: "var(--admin-secondary-dark)" }}>
                    Settlement Amount <span className="text-red-500">*</span>
                    <span className="text-xs font-normal ml-2" style={{ color: "var(--admin-text-muted)" }}>
                      (Auto-calculated, editable)
                    </span>
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={settlementAmount || Math.abs(selectedOrdersSummary.net_amount).toFixed(2)}
                    onChange={(e) => {
                      const value = e.target.value;
                      setSettlementAmount(value);
                    }}
                    placeholder={`₹${Math.abs(selectedOrdersSummary.net_amount).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                    className="w-full px-4 py-3 rounded-lg border-2 text-xl font-bold transition-all focus:outline-none focus:ring-2"
                    style={{ 
                      borderColor: "var(--admin-secondary)",
                      background: "white",
                      color: "var(--admin-secondary-dark)",
                      boxShadow: "var(--admin-shadow-sm)"
                    }}
                  />
                  <p className="text-xs mt-2" style={{ color: "var(--admin-text-muted)" }}>
                    Based on {selectedOrdersSummary.count} selected order{selectedOrdersSummary.count !== 1 ? "s" : ""}
                  </p>
                </div>

                {/* Payment Method */}
                <div>
                  <label className="block text-sm font-semibold mb-2" style={{ color: "var(--admin-text)" }}>
                    Payment Method <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={settlementPaymentMethod}
                    onChange={(e) => {
                      setSettlementPaymentMethod(e.target.value as any);
                      if (e.target.value === "cash") {
                        setSettlementReferenceId("");
                      }
                    }}
                    className="w-full px-4 py-3 rounded-lg border text-sm font-medium transition-all focus:outline-none focus:ring-2"
                    style={{ 
                      borderColor: "var(--admin-border)",
                      background: "var(--admin-bg)",
                      color: "var(--admin-text)",
                      boxShadow: "var(--admin-shadow-sm)"
                    }}
                  >
                    <option value="upi">UPI</option>
                    <option value="cash">Cash</option>
                    <option value="bank_transfer">Bank Transfer</option>
                    <option value="neft">NEFT</option>
                    <option value="rtgs">RTGS</option>
                    <option value="imps">IMPS</option>
                    <option value="cheque">Cheque</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                {/* Reference ID (Conditional) */}
                {(settlementPaymentMethod === "upi" || settlementPaymentMethod === "bank_transfer" || settlementPaymentMethod === "neft" || settlementPaymentMethod === "rtgs" || settlementPaymentMethod === "imps" || settlementPaymentMethod === "cheque") && (
                  <div>
                    <label className="block text-sm font-semibold mb-2" style={{ color: "var(--admin-text)" }}>
                      Reference Number 
                      {settlementPaymentMethod === "upi" && <span className="text-red-500">*</span>}
                      {settlementPaymentMethod !== "upi" && <span className="text-xs font-normal" style={{ color: "var(--admin-text-muted)" }}>(Optional)</span>}
                    </label>
                    <input
                      type="text"
                      value={settlementReferenceId}
                      onChange={(e) => setSettlementReferenceId(e.target.value)}
                      placeholder={
                        settlementPaymentMethod === "upi" ? "UPI Transaction ID (Required)" :
                        settlementPaymentMethod === "cheque" ? "Cheque Number" :
                        "Transaction/Reference Number"
                      }
                      required={settlementPaymentMethod === "upi"}
                      maxLength={100}
                      className="w-full px-4 py-3 rounded-lg border text-sm transition-all focus:outline-none focus:ring-2"
                      style={{ 
                        borderColor: "var(--admin-border)",
                        background: "var(--admin-bg)",
                        color: "var(--admin-text)",
                        boxShadow: "var(--admin-shadow-sm)"
                      }}
                    />
                    {settlementPaymentMethod === "upi" && !settlementReferenceId && (
                      <p className="text-xs mt-1" style={{ color: "var(--admin-error)" }}>
                        Reference ID is required for UPI payments
                      </p>
                    )}
                  </div>
                )}

                {/* Notes */}
                <div>
                  <label className="block text-sm font-semibold mb-2" style={{ color: "var(--admin-text)" }}>
                    Notes (Optional)
                  </label>
                  <textarea
                    value={settlementNotes}
                    onChange={(e) => {
                      if (e.target.value.length <= 1000) {
                        setSettlementNotes(e.target.value);
                      }
                    }}
                    rows={3}
                    placeholder="Additional notes about this settlement..."
                    maxLength={1000}
                    className="w-full px-4 py-3 rounded-lg border text-sm resize-none transition-all focus:outline-none focus:ring-2"
                    style={{ 
                      borderColor: "var(--admin-border)",
                      background: "var(--admin-bg)",
                      color: "var(--admin-text)",
                      boxShadow: "var(--admin-shadow-sm)"
                    }}
                  />
                  <p className="text-xs mt-1" style={{ color: "var(--admin-text-muted)" }}>
                    {settlementNotes.length}/1000 characters
                  </p>
                </div>
              </div>

              {/* Info Box */}
              <div className="p-4 rounded-lg border" style={{ 
                background: "var(--admin-info-light)", 
                borderColor: "var(--admin-info)",
                boxShadow: "var(--admin-shadow-sm)"
              }}>
                <div className="flex items-start gap-3">
                  <svg className="w-5 h-5 flex-shrink-0 mt-0.5" style={{ color: "var(--admin-info-dark)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <div className="text-sm" style={{ color: "var(--admin-info-dark)" }}>
                    <p className="font-semibold mb-1">How it works:</p>
                    <ul className="space-y-1 text-xs list-disc list-inside opacity-90">
                      <li>Selected {selectedOrdersSummary.count} order{selectedOrdersSummary.count !== 1 ? "s" : ""} will be settled</li>
                      <li>Amount is auto-calculated (COD: vendor owes, Online: admin owes)</li>
                      <li>You can adjust the amount if needed</li>
                      <li>Settlement will be marked as completed once created</li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Validation Errors */}
              {(!settlementAmount || parseFloat(settlementAmount || "0") <= 0 || (settlementPaymentMethod === "upi" && !settlementReferenceId)) && (
                <div className="p-3 rounded-lg border" style={{ 
                  borderColor: "var(--admin-error)",
                  background: "var(--admin-error-light)",
                  boxShadow: "var(--admin-shadow-sm)"
                }}>
                  <p className="text-xs font-semibold mb-1" style={{ color: "var(--admin-error-dark)" }}>
                    Please fix the following:
                  </p>
                  <ul className="text-xs space-y-0.5 list-disc list-inside" style={{ color: "var(--admin-error-dark)" }}>
                    {(!settlementAmount || parseFloat(settlementAmount || "0") <= 0) && <li>Settlement amount must be greater than 0</li>}
                    {settlementPaymentMethod === "upi" && !settlementReferenceId && <li>Reference ID is required for UPI payments</li>}
                  </ul>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setShowSettlementModal(false)}
                  disabled={creatingSettlement}
                  className="px-5 py-2.5 rounded-lg text-sm font-medium flex-1 transition-all hover:opacity-80 disabled:opacity-50"
                  style={{ 
                    background: "var(--admin-bg)", 
                    border: "1px solid var(--admin-border)", 
                    color: "var(--admin-text)",
                    boxShadow: "var(--admin-shadow-sm)"
                  }}
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateSettlement}
                  disabled={
                    creatingSettlement || 
                    selectedOrders.size === 0 || 
                    !settlementAmount || 
                    parseFloat(settlementAmount || "0") <= 0 ||
                    (settlementPaymentMethod === "upi" && !settlementReferenceId)
                  }
                  className="px-5 py-2.5 rounded-lg text-sm font-medium text-white flex-1 transition-all hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  style={{ 
                    background: "var(--admin-secondary)",
                    boxShadow: "var(--admin-shadow-md)"
                  }}
                >
                  {creatingSettlement ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Creating...
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                      Create Settlement
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Collection Modal - For COD Collections (Vendor Owes Admin) */}
      {(showCollectionModal && financialSummary && (financialSummary.totals?.vendor_owes_total || 0) > 0) ? (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <div 
            className="rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl animate-in zoom-in-95 duration-200"
            style={{ background: "var(--admin-bg-card)", boxShadow: "var(--admin-shadow-xl)" }}
          >
            {/* Modal Header */}
            <div className="p-6 border-b sticky top-0 z-10" style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}>
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold mb-1" style={{ color: "var(--admin-text)" }}>Collect Settlement</h2>
                  <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
                    Record manual collection from vendor (COD orders)
                  </p>
                </div>
                <button
                  onClick={() => {
                    setShowCollectionModal(false);
                    setCollectionTotal("");
                    setCollectionAmount("");
                    setCollectionDue("");
                    setReferenceId("");
                    setCollectionNotes("");
                  }}
                  className="p-2 rounded-lg transition-all hover:bg-opacity-10 hover:bg-gray-500"
                  style={{ color: "var(--admin-text-muted)" }}
                >
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Modal Content */}
            <div className="p-6 space-y-6">
              {/* Total Amount Due */}
              <div className="p-5 rounded-xl border-2" style={{ 
                borderColor: "var(--admin-warning)",
                background: "var(--admin-warning-light)",
                boxShadow: "var(--admin-shadow-sm)"
              }}>
                <label className="block text-sm font-semibold mb-2" style={{ color: "var(--admin-warning-dark)" }}>
                  Total Amount Due <span className="text-red-500">*</span>
                  <span className="text-xs font-normal ml-2" style={{ color: "var(--admin-text-muted)" }}>
                    (Editable)
                  </span>
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={collectionTotal}
                  onChange={(e) => {
                    const value = e.target.value;
                    setCollectionTotal(value);
                  }}
                  placeholder="Enter total amount due"
                  className="w-full px-4 py-3 rounded-lg border-2 text-lg font-bold transition-all focus:outline-none focus:ring-2"
                  style={{ 
                    borderColor: "var(--admin-warning)",
                    background: "white",
                    color: "var(--admin-warning-dark)",
                    boxShadow: "var(--admin-shadow-sm)"
                  }}
                />
              </div>

              {/* Amount Being Collected */}
              <div>
                <label className="block text-sm font-semibold mb-2" style={{ color: "var(--admin-text)" }}>
                  Amount Being Collected <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max={collectionTotal || undefined}
                  value={collectionAmount}
                  onChange={(e) => {
                    const value = e.target.value;
                    setCollectionAmount(value);
                  }}
                  placeholder="Enter amount to collect"
                  className="w-full px-4 py-3 rounded-lg border text-lg font-semibold transition-all focus:outline-none focus:ring-2"
                  style={{ 
                    borderColor: "var(--admin-border)",
                    background: "var(--admin-bg)",
                    color: "var(--admin-text)",
                    boxShadow: "var(--admin-shadow-sm)"
                  }}
                />
                {collectionTotal && parseFloat(collectionAmount || "0") > parseFloat(collectionTotal || "0") && (
                  <p className="text-xs mt-1" style={{ color: "var(--admin-error)" }}>
                    Collected amount cannot exceed total amount
                  </p>
                )}
              </div>

              {/* Due Amount (Read-only, Calculated) */}
              <div className="p-4 rounded-lg border-2" style={{ 
                borderColor: "var(--admin-info)",
                background: "var(--admin-info-light)",
                boxShadow: "var(--admin-shadow-sm)"
              }}>
                <p className="text-sm font-semibold mb-1" style={{ color: "var(--admin-info-dark)" }}>
                  Remaining Due Amount
                </p>
                <p className="text-2xl font-bold" style={{ color: "var(--admin-info-dark)" }}>
                  ₹{parseFloat(collectionDue || "0").toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
              </div>

              {/* Payment Method */}
              <div>
                <label className="block text-sm font-semibold mb-2" style={{ color: "var(--admin-text)" }}>
                  Payment Method <span className="text-red-500">*</span>
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => {
                    setPaymentMethod(e.target.value as any);
                    // Clear reference if switching to cash
                    if (e.target.value === "cash") {
                      setReferenceId("");
                    }
                  }}
                  className="w-full px-4 py-3 rounded-lg border text-sm font-medium transition-all focus:outline-none focus:ring-2"
                  style={{ 
                    borderColor: "var(--admin-border)",
                    background: "var(--admin-bg)",
                    color: "var(--admin-text)",
                    boxShadow: "var(--admin-shadow-sm)"
                  }}
                >
                  <option value="upi">UPI</option>
                  <option value="cash">Cash</option>
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="neft">NEFT</option>
                  <option value="rtgs">RTGS</option>
                  <option value="imps">IMPS</option>
                  <option value="cheque">Cheque</option>
                  <option value="other">Other</option>
                </select>
              </div>

              {/* Reference ID (Required for UPI/Bank) */}
              {(paymentMethod === "upi" || paymentMethod === "bank_transfer" || paymentMethod === "neft" || paymentMethod === "rtgs" || paymentMethod === "imps" || paymentMethod === "cheque") && (
                <div>
                  <label className="block text-sm font-semibold mb-2" style={{ color: "var(--admin-text)" }}>
                    Reference ID / Transaction Number 
                    {paymentMethod === "upi" && <span className="text-red-500">*</span>}
                    {paymentMethod !== "upi" && <span className="text-xs font-normal" style={{ color: "var(--admin-text-muted)" }}>(Optional)</span>}
                  </label>
                  <input
                    type="text"
                    value={referenceId}
                    onChange={(e) => setReferenceId(e.target.value)}
                    placeholder={
                      paymentMethod === "upi" ? "UPI Transaction ID (Required)" :
                      paymentMethod === "cheque" ? "Cheque Number" :
                      paymentMethod === "bank_transfer" ? "Bank Transaction Reference" :
                      "Transaction/Reference Number"
                    }
                    required={paymentMethod === "upi"}
                    maxLength={100}
                    className="w-full px-4 py-3 rounded-lg border text-sm transition-all focus:outline-none focus:ring-2"
                    style={{ 
                      borderColor: "var(--admin-border)",
                      background: "var(--admin-bg)",
                      color: "var(--admin-text)",
                      boxShadow: "var(--admin-shadow-sm)"
                    }}
                  />
                  {paymentMethod === "upi" && !referenceId && (
                    <p className="text-xs mt-1" style={{ color: "var(--admin-error)" }}>
                      Reference ID is required for UPI payments
                    </p>
                  )}
                </div>
              )}

              {/* Collection Date */}
              <div>
                <label className="block text-sm font-semibold mb-2" style={{ color: "var(--admin-text)" }}>
                  Collection Date <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  value={new Date().toISOString().split('T')[0]}
                  readOnly
                  className="w-full px-4 py-3 rounded-lg border text-sm transition-all bg-gray-100 cursor-not-allowed"
                  style={{ 
                    borderColor: "var(--admin-border)",
                    background: "var(--admin-bg)",
                    color: "var(--admin-text-muted)",
                    boxShadow: "var(--admin-shadow-sm)"
                  }}
                />
                <p className="text-xs mt-1" style={{ color: "var(--admin-text-muted)" }}>
                  Automatically set to today's date
                </p>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-sm font-semibold mb-2" style={{ color: "var(--admin-text)" }}>
                  Notes (Optional)
                </label>
                <textarea
                  value={collectionNotes}
                  onChange={(e) => {
                    if (e.target.value.length <= 1000) {
                      setCollectionNotes(e.target.value);
                    }
                  }}
                  rows={3}
                  placeholder="Additional notes about this collection..."
                  maxLength={1000}
                  className="w-full px-4 py-3 rounded-lg border text-sm resize-none transition-all focus:outline-none focus:ring-2"
                  style={{ 
                    borderColor: "var(--admin-border)",
                    background: "var(--admin-bg)",
                    color: "var(--admin-text)",
                    boxShadow: "var(--admin-shadow-sm)"
                  }}
                />
                <p className="text-xs mt-1" style={{ color: "var(--admin-text-muted)" }}>
                  {collectionNotes.length}/1000 characters
                </p>
              </div>

              {/* Collection History Summary */}
              {collectionSummary && collectionSummary.all_time_transaction_count > 0 && (
                <div className="p-4 rounded-lg border" style={{ 
                  borderColor: "var(--admin-border)",
                  background: "var(--admin-bg)",
                  boxShadow: "var(--admin-shadow-sm)"
                }}>
                  <p className="text-xs font-semibold mb-3 uppercase tracking-wide" style={{ color: "var(--admin-text-muted)" }}>
                    Collection History Summary
                  </p>
                  <div className="grid grid-cols-2 gap-3 text-sm mb-3">
                    <div>
                      <p className="font-medium mb-1" style={{ color: "var(--admin-text-muted)" }}>Total Collected</p>
                      <p className="text-lg font-bold" style={{ color: "var(--admin-success-dark)" }}>
                        ₹{collectionSummary.all_time_total_collected.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </p>
                    </div>
                    <div>
                      <p className="font-medium mb-1" style={{ color: "var(--admin-text-muted)" }}>Current Due</p>
                      <p className="text-lg font-bold" style={{ color: "var(--admin-warning-dark)" }}>
                        ₹{collectionSummary.current_due.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </p>
                    </div>
                  </div>
                  <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                    {collectionSummary.all_time_transaction_count} transaction{collectionSummary.all_time_transaction_count !== 1 ? "s" : ""} recorded
                    {collectionSummary.first_collection_date && (
                      <> • First: {new Date(collectionSummary.first_collection_date).toLocaleDateString("en-IN")}</>
                    )}
                    {collectionSummary.last_collection_date && (
                      <> • Last: {new Date(collectionSummary.last_collection_date).toLocaleDateString("en-IN")}</>
                    )}
                  </p>
                </div>
              )}

              {/* Validation Errors Summary */}
              {(!collectionTotal || !collectionAmount || parseFloat(collectionAmount || "0") <= 0 || parseFloat(collectionAmount || "0") > parseFloat(collectionTotal || "0") || (paymentMethod === "upi" && !referenceId)) && (
                <div className="p-3 rounded-lg border" style={{ 
                  borderColor: "var(--admin-error)",
                  background: "var(--admin-error-light)",
                  boxShadow: "var(--admin-shadow-sm)"
                }}>
                  <p className="text-xs font-semibold mb-1" style={{ color: "var(--admin-error-dark)" }}>
                    Please fix the following:
                  </p>
                  <ul className="text-xs space-y-0.5 list-disc list-inside" style={{ color: "var(--admin-error-dark)" }}>
                    {!collectionTotal && <li>Total amount is required</li>}
                    {!collectionAmount && <li>Collected amount is required</li>}
                    {collectionAmount && parseFloat(collectionAmount) <= 0 && <li>Collected amount must be greater than 0</li>}
                    {collectionTotal && collectionAmount && parseFloat(collectionAmount) > parseFloat(collectionTotal) && <li>Collected amount cannot exceed total amount</li>}
                    {paymentMethod === "upi" && !referenceId && <li>Reference ID is required for UPI payments</li>}
                  </ul>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-3 pt-2 sticky bottom-0 bg-inherit pb-2 border-t pt-4" style={{ borderColor: "var(--admin-border)" }}>
                <button
                  onClick={() => {
                    setShowCollectionModal(false);
                    setCollectionTotal("");
                    setCollectionAmount("");
                    setCollectionDue("");
                    setReferenceId("");
                    setCollectionNotes("");
                  }}
                  disabled={collecting}
                  className="px-5 py-2.5 rounded-lg text-sm font-medium flex-1 transition-all hover:opacity-80 disabled:opacity-50"
                  style={{ 
                    background: "var(--admin-bg)", 
                    border: "1px solid var(--admin-border)", 
                    color: "var(--admin-text)",
                    boxShadow: "var(--admin-shadow-sm)"
                  }}
                >
                  Cancel
                </button>
                <button
                  onClick={handleCollectSettlement}
                  disabled={
                    collecting || 
                    !collectionTotal || 
                    !collectionAmount || 
                    parseFloat(collectionAmount || "0") <= 0 || 
                    parseFloat(collectionAmount || "0") > parseFloat(collectionTotal || "0") ||
                    (paymentMethod === "upi" && !referenceId)
                  }
                  className="px-5 py-2.5 rounded-lg text-sm font-medium text-white flex-1 transition-all hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  style={{ 
                    background: "var(--admin-secondary)",
                    boxShadow: "var(--admin-shadow-md)"
                  }}
                >
                  {collecting ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Recording...
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                      Record Collection
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
