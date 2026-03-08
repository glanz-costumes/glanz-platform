/**
 * Reward Service
 * Handles reward point calculations and transactions
 * All server-side only - never trust frontend
 */

import { createAdminClient } from "@glanz/supabase-client";

interface RewardRule {
  id: string;
  action_type: string;
  calculation_type: "percentage" | "flat";
  value: number;
  max_cap_per_order?: number | null;
  max_cap_per_user?: number | null;
  max_cap_per_day?: number | null;
  expiry_days?: number | null;
  min_order_value?: number | null;
  applicable_to_all_vendors: boolean;
  vendor_ids?: string[] | null;
  priority: number;
}

interface OrderData {
  id: string;
  order_number: string;
  customer_id: string;
  vendor_id: string;
  total_amount: number;
  status: string;
  created_at: string;
}

/**
 * Calculate points to earn based on active rules
 */
export async function calculateRewardPoints(
  order: OrderData,
  actionType: "ORDER_COMPLETED" | "FIRST_ORDER" = "ORDER_COMPLETED"
): Promise<number> {
  const supabase = createAdminClient();

  // Get active rules for this action type, ordered by priority
  const { data: rules, error } = await supabase
    .from("reward_rules")
    .select("*")
    .eq("action_type", actionType)
    .eq("active", true)
    .order("priority", { ascending: false });

  if (error || !rules || rules.length === 0) {
    return 0; // No rules = no points
  }

  let totalPoints = 0;

  for (const rule of rules as RewardRule[]) {
    // Check if rule applies to this vendor
    if (!rule.applicable_to_all_vendors) {
      if (!rule.vendor_ids || !rule.vendor_ids.includes(order.vendor_id)) {
        continue; // Skip this rule
      }
    }

    // Check minimum order value
    if (rule.min_order_value && order.total_amount < rule.min_order_value) {
      continue; // Order value too low
    }

    // Calculate points based on rule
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

    // Check max cap per user (if this is first order check, skip for now)
    // This would require checking user's lifetime points
    // For MVP, we'll skip this check

    // Check max cap per day (would require checking today's points)
    // For MVP, we'll skip this check

    totalPoints += points;
  }

  return Math.round(totalPoints * 100) / 100; // Round to 2 decimal places
}

/**
 * Check if this is user's first order
 */
export async function isFirstOrder(userId: string): Promise<boolean> {
  const supabase = createAdminClient();

  const { count, error } = await supabase
    .from("orders")
    .select("*", { count: "exact", head: true })
    .eq("customer_id", userId)
    .in("status", ["delivered", "shipped"]); // Count delivered/shipped orders

  if (error) {
    console.error("Error checking first order:", error);
    return false;
  }

  return (count || 0) === 1; // This is first order if count is 1
}

/**
 * Credit points to wallet (creates EARN transaction)
 */
export async function creditRewardPoints(
  walletId: string,
  orderId: string,
  points: number,
  reason: "ORDER_COMPLETED" | "FIRST_ORDER" | "PROMOTIONAL",
  expiryDays?: number | null
): Promise<{ success: boolean; transactionId?: string; error?: string }> {
  const supabase = createAdminClient();

  try {
    // Calculate expiry date if provided
    let expiryAt: string | null = null;
    if (expiryDays && expiryDays > 0) {
      const expiryDate = new Date();
      expiryDate.setDate(expiryDate.getDate() + expiryDays);
      expiryAt = expiryDate.toISOString();
    }

    // Get order for reference
    const { data: order } = await supabase
      .from("orders")
      .select("order_number")
      .eq("id", orderId)
      .single();

    // Create EARN transaction
    const { data: transaction, error: transactionError } = await supabase
      .from("reward_transactions")
      .insert({
        wallet_id: walletId,
        order_id: orderId,
        type: "EARN",
        points: points,
        reason: reason,
        reference_id: order?.order_number || orderId,
        reference_type: "order",
        metadata: {
          expiry_days: expiryDays || null,
        },
        expiry_at: expiryAt,
        created_by: "system",
      })
      .select()
      .single();

    if (transactionError) {
      console.error("Failed to create reward transaction:", transactionError);
      return { success: false, error: transactionError.message };
    }

    return { success: true, transactionId: transaction.id };
  } catch (error: any) {
    console.error("Error crediting reward points:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Get or create wallet for user
 */
export async function getOrCreateWallet(userId: string): Promise<{ walletId: string; error?: string }> {
  const supabase = createAdminClient();

  try {
    // Try to get existing wallet
    const { data: existingWallet } = await supabase
      .from("reward_wallets")
      .select("id")
      .eq("user_id", userId)
      .single();

    if (existingWallet) {
      return { walletId: existingWallet.id };
    }

    // Create new wallet
    const { data: newWallet, error: createError } = await supabase
      .from("reward_wallets")
      .insert({
        user_id: userId,
        status: "active",
      })
      .select()
      .single();

    if (createError || !newWallet) {
      return { walletId: "", error: createError?.message || "Failed to create wallet" };
    }

    return { walletId: newWallet.id };
  } catch (error: any) {
    console.error("Error getting/creating wallet:", error);
    return { walletId: "", error: error.message };
  }
}

/**
 * Process reward points for delivered order
 * This should be called when order status changes to "delivered"
 */
export async function processOrderRewards(orderId: string): Promise<{ success: boolean; points?: number; error?: string }> {
  const supabase = createAdminClient();

  try {
    // Get order details
    const { data: order, error: orderError } = await supabase
      .from("orders")
      .select("id, order_number, customer_id, vendor_id, total_amount, status, created_at")
      .eq("id", orderId)
      .single();

    if (orderError || !order) {
      return { success: false, error: "Order not found" };
    }

    // Check if order is delivered
    if (order.status !== "delivered") {
      return { success: false, error: "Order is not delivered" };
    }

    // Check if points already earned for this order
    const { data: existingTransaction } = await supabase
      .from("reward_transactions")
      .select("id")
      .eq("order_id", orderId)
      .eq("type", "EARN")
      .single();

    if (existingTransaction) {
      return { success: false, error: "Points already credited for this order" };
    }

    // Get or create wallet
    const { walletId, error: walletError } = await getOrCreateWallet(order.customer_id);
    if (walletError || !walletId) {
      return { success: false, error: walletError || "Failed to get wallet" };
    }

    // Check if first order
    const firstOrder = await isFirstOrder(order.customer_id);

    // Calculate points
    let totalPoints = 0;

    // Regular order completion points
    const orderPoints = await calculateRewardPoints(order, "ORDER_COMPLETED");
    totalPoints += orderPoints;

    // First order bonus (if applicable)
    if (firstOrder) {
      const firstOrderPoints = await calculateRewardPoints(order, "FIRST_ORDER");
      totalPoints += firstOrderPoints;
    }

    if (totalPoints <= 0) {
      return { success: true, points: 0 }; // No points to credit, but not an error
    }

    // Get expiry days from rule (use first active ORDER_COMPLETED rule)
    const { data: rules } = await supabase
      .from("reward_rules")
      .select("expiry_days")
      .eq("action_type", "ORDER_COMPLETED")
      .eq("active", true)
      .order("priority", { ascending: false })
      .limit(1);

    const expiryDays = rules && rules.length > 0 ? rules[0].expiry_days : null;

    // Credit points
    const creditResult = await creditRewardPoints(
      walletId,
      orderId,
      totalPoints,
      firstOrder ? "FIRST_ORDER" : "ORDER_COMPLETED",
      expiryDays
    );

    if (!creditResult.success) {
      return { success: false, error: creditResult.error };
    }

    return { success: true, points: totalPoints };
  } catch (error: any) {
    console.error("Error processing order rewards:", error);
    return { success: false, error: error.message };
  }
}
