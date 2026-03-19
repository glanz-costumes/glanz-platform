/**
 * Reward Wallet Adjustment API
 * POST /api/reward-wallets/[id]/adjust - Manual admin adjustment (audited)
 */

import { NextRequest, NextResponse } from "next/server";
import { verifyAdminAuth } from "@/lib/server-auth-utils";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    // Use verifyAdminAuth
    const { supabase, user, error: authError } = await verifyAdminAuth(request);
    
    if (authError || !user) {
      return NextResponse.json({ error: authError || "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { points, reason, reference_id, notes } = body;

    // Validation
    if (points === undefined || points === null) {
      return NextResponse.json({ error: "Points amount is required" }, { status: 400 });
    }

    if (points === 0) {
      return NextResponse.json({ error: "Points amount cannot be zero" }, { status: 400 });
    }

    const validReasons = [
      "ADMIN_CREDIT",
      "ADMIN_DEBIT",
      "FRAUD_CORRECTION",
      "GOODWILL_GESTURE",
    ];

    if (!reason || !validReasons.includes(reason)) {
      return NextResponse.json(
        { error: `Invalid reason. Must be one of: ${validReasons.join(", ")}` },
        { status: 400 }
      );
    }

    // Get wallet
    const { data: wallet, error: walletError } = await supabase
      .from("reward_wallets")
      .select("id, user_id, status")
      .eq("id", id)
      .single();

    if (walletError || !wallet) {
      return NextResponse.json({ error: "Wallet not found" }, { status: 404 });
    }

    if (wallet.status === "blocked") {
      return NextResponse.json({ error: "Cannot adjust points for blocked wallet" }, { status: 400 });
    }

    // Determine transaction type based on points sign
    const transactionType = points > 0 ? "ADMIN_ADJUSTMENT" : "ADMIN_ADJUSTMENT";
    const transactionReason = reason;

    // Create transaction (ledger entry)
    const { data: transaction, error: transactionError } = await supabase
      .from("reward_transactions")
      .insert({
        wallet_id: id,
        type: transactionType,
        points: points, // Can be positive or negative
        reason: transactionReason,
        reference_id: reference_id || null,
        reference_type: "admin_action",
        metadata: {
          admin_id: user.id,
          notes: notes || null,
          adjustment_type: points > 0 ? "credit" : "debit",
        },
        created_by: user.id,
      })
      .select()
      .single();

    if (transactionError) {
      console.error("Transaction creation error:", transactionError);
      return NextResponse.json({ error: transactionError.message }, { status: 500 });
    }

    // Log admin action
    try {
      await supabase.from("reward_admin_actions").insert({
        admin_id: user.id,
        action_type: "POINTS_ADJUSTED",
        target_type: "wallet",
        target_id: id,
        details: {
          points,
          reason,
          reference_id,
          notes,
          transaction_id: transaction.id,
          user_id: wallet.user_id,
        },
        ip_address: request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || null,
        user_agent: request.headers.get("user-agent") || null,
      });
    } catch (auditError) {
      console.error("Failed to log admin action:", auditError);
      // Non-blocking, but log the error
    }

    // Get updated balance
    const { data: newBalance } = await supabase.rpc("get_wallet_balance", {
      wallet_uuid: id,
    });

    return NextResponse.json({
      success: true,
      transaction,
      new_balance: newBalance || 0,
    });
  } catch (error: any) {
    console.error("Wallet adjustment error:", error);
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
  }
}
