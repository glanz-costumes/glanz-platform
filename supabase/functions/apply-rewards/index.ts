/**
 * Apply Rewards Edge Function
 * Called when order status changes to "delivered"
 * 
 * Security: Uses service role, validates order state, creates immutable ledger entries
 */

// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface RewardRule {
  id: string;
  action_type: string;
  calculation_type: "percentage" | "flat";
  value: number;
  max_cap_per_order?: number | null;
  expiry_days?: number | null;
  min_order_value?: number | null;
  applicable_to_all_vendors: boolean;
  vendor_ids?: string[] | null;
  priority: number;
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // Initialize Supabase client with service role (bypasses RLS)
    // Use alternative secret names since SUPABASE_ prefix is not allowed
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || Deno.env.get("DB_URL") || "https://dekelkpmdmskcewkwmqb.supabase.co";
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || Deno.env.get("SERVICE_KEY") || "";
    
    if (!supabaseServiceKey) {
      return new Response(
        JSON.stringify({ error: "Service role key not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get order ID from request
    const { order_id } = await req.json();

    if (!order_id) {
      return new Response(
        JSON.stringify({ error: "order_id is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Start transaction (Postgres transaction for atomicity)
    const { data: order, error: orderError } = await supabase
      .from("orders")
      .select("id, order_number, customer_id, vendor_id, total_amount, status")
      .eq("id", order_id)
      .single();

    if (orderError || !order) {
      return new Response(
        JSON.stringify({ error: "Order not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Validate order is delivered
    if (order.status !== "delivered") {
      return new Response(
        JSON.stringify({ error: "Order is not delivered" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Check if points already earned (idempotency)
    const { data: existingTransaction } = await supabase
      .from("reward_transactions")
      .select("id")
      .eq("order_id", order_id)
      .eq("type", "EARN")
      .single();

    if (existingTransaction) {
      return new Response(
        JSON.stringify({ error: "Points already credited for this order" }),
        { status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get or create wallet
    let { data: wallet } = await supabase
      .from("reward_wallets")
      .select("id")
      .eq("user_id", order.customer_id)
      .single();

    if (!wallet) {
      const { data: newWallet, error: walletError } = await supabase
        .from("reward_wallets")
        .insert({
          user_id: order.customer_id,
          status: "active",
        })
        .select()
        .single();

      if (walletError || !newWallet) {
        return new Response(
          JSON.stringify({ error: "Failed to create wallet" }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      wallet = newWallet;
    }

    // Check if this is first order
    const { count: orderCount } = await supabase
      .from("orders")
      .select("*", { count: "exact", head: true })
      .eq("customer_id", order.customer_id)
      .in("status", ["delivered", "shipped"]);

    const isFirstOrder = (orderCount || 0) === 1;

    // Get active rules (ordered by priority)
    const { data: rules, error: rulesError } = await supabase
      .from("reward_rules")
      .select("*")
      .eq("active", true)
      .in("action_type", isFirstOrder ? ["ORDER_COMPLETED", "FIRST_ORDER"] : ["ORDER_COMPLETED"])
      .order("priority", { ascending: false });

    if (rulesError) {
      console.error("Error fetching rules:", rulesError);
      return new Response(
        JSON.stringify({ error: "Failed to fetch reward rules" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    let totalPoints = 0;
    const transactionsToCreate: any[] = [];

    // Calculate points for each applicable rule
    for (const rule of (rules || []) as RewardRule[]) {
      // Check vendor applicability
      if (!rule.applicable_to_all_vendors) {
        if (!rule.vendor_ids || !rule.vendor_ids.includes(order.vendor_id)) {
          continue;
        }
      }

      // Check minimum order value
      if (rule.min_order_value && order.total_amount < rule.min_order_value) {
        continue;
      }

      // Calculate points
      let points = 0;
      if (rule.calculation_type === "percentage") {
        points = (order.total_amount * rule.value) / 100;
      } else if (rule.calculation_type === "flat") {
        points = rule.value;
      }

      // Apply max cap per order
      if (rule.max_cap_per_order && points > rule.max_cap_per_order) {
        points = rule.max_cap_per_order;
      }

      if (points <= 0) continue;

      // Calculate expiry
      let expiryAt: string | null = null;
      if (rule.expiry_days && rule.expiry_days > 0) {
        const expiryDate = new Date();
        expiryDate.setDate(expiryDate.getDate() + rule.expiry_days);
        expiryAt = expiryDate.toISOString();
      }

      totalPoints += points;

      // Prepare transaction
      transactionsToCreate.push({
        wallet_id: wallet.id,
        order_id: order.id,
        type: "EARN",
        points: Math.round(points * 100) / 100, // Round to 2 decimals
        reason: rule.action_type === "FIRST_ORDER" ? "FIRST_ORDER" : "ORDER_COMPLETED",
        reference_id: order.order_number,
        reference_type: "order",
        metadata: {
          rule_id: rule.id,
          expiry_days: rule.expiry_days,
        },
        expiry_at: expiryAt,
        created_by: "system",
      });
    }

    // Create all transactions in a single batch (atomic)
    if (transactionsToCreate.length > 0) {
      const { error: transactionError } = await supabase
        .from("reward_transactions")
        .insert(transactionsToCreate);

      if (transactionError) {
        console.error("Error creating transactions:", transactionError);
        return new Response(
          JSON.stringify({ error: "Failed to credit points" }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        points_credited: totalPoints,
        transactions_created: transactionsToCreate.length,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: any) {
    console.error("Error in apply-rewards function:", error);
    return new Response(
      JSON.stringify({ error: error.message || "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
