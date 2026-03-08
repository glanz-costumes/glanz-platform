/**
 * Reward Wallet Detail API
 * GET /api/reward-wallets/[id] - Get wallet details with transactions
 * PATCH /api/reward-wallets/[id] - Update wallet status (block/unblock)
 */

import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@glanz/supabase-client";

async function verifyAdmin(request: NextRequest, supabase: any) {
  const authHeader = request.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return { error: "Unauthorized", status: 401 };
  }
  
  const token = authHeader.substring(7);
  const { data: { user }, error: authError } = await supabase.auth.getUser(token);
  
  if (authError || !user) {
    return { error: "Invalid token", status: 401 };
  }

  const { data: adminUser } = await supabase
    .from("users")
    .select("role")
    .eq("id", user.id)
    .single();

  if (!adminUser || adminUser.role !== "admin") {
    return { error: "Forbidden", status: 403 };
  }

  return { user };
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = createAdminClient();
    const auth = await verifyAdmin(request, supabase);
    
    if ("error" in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "50");
    const offset = (page - 1) * limit;
    const transactionType = searchParams.get("type");

    // Get wallet
    const { data: wallet, error: walletError } = await supabase
      .from("reward_wallets")
      .select(`
        *,
        user:users!reward_wallets_user_id_fkey(
          id,
          full_name,
          email,
          phone
        )
      `)
      .eq("id", id)
      .single();

    if (walletError || !wallet) {
      return NextResponse.json({ error: "Wallet not found" }, { status: 404 });
    }

    // Get balance
    const { data: balance } = await supabase.rpc("get_wallet_balance", {
      wallet_uuid: id,
    });

    const { data: availablePoints } = await supabase.rpc("get_available_points", {
      wallet_uuid: id,
    });

    // Get transactions
    let transactionsQuery = supabase
      .from("reward_transactions")
      .select(`
        *,
        order:orders(id, order_number, total_amount)
      `, { count: "exact" })
      .eq("wallet_id", id)
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (transactionType) {
      transactionsQuery = transactionsQuery.eq("type", transactionType);
    }

    const { data: transactions, error: transactionsError, count } = await transactionsQuery;

    if (transactionsError) {
      console.error("Transactions fetch error:", transactionsError);
    }

    return NextResponse.json({
      wallet: {
        ...wallet,
        balance: balance || 0,
        available_points: availablePoints || 0,
      },
      transactions: transactions || [],
      pagination: {
        page,
        limit,
        total: count || 0,
        total_pages: Math.ceil((count || 0) / limit),
      },
    });
  } catch (error: any) {
    console.error("Wallet detail API error:", error);
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = createAdminClient();
    const auth = await verifyAdmin(request, supabase);
    
    if ("error" in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const body = await request.json();
    const { status } = body;

    if (status && !["active", "blocked"].includes(status)) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }

    // Get current wallet for audit
    const { data: currentWallet } = await supabase
      .from("reward_wallets")
      .select("status, user_id")
      .eq("id", id)
      .single();

    if (!currentWallet) {
      return NextResponse.json({ error: "Wallet not found" }, { status: 404 });
    }

    // Update wallet
    const { data: wallet, error } = await supabase
      .from("reward_wallets")
      .update({
        status: status || currentWallet.status,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select(`
        *,
        user:users!reward_wallets_user_id_fkey(id, full_name, email)
      `)
      .single();

    if (error || !wallet) {
      return NextResponse.json({ error: error?.message || "Failed to update wallet" }, { status: 500 });
    }

    // Log admin action
    try {
      await supabase.from("reward_admin_actions").insert({
        admin_id: auth.user.id,
        action_type: status === "blocked" ? "WALLET_BLOCKED" : "WALLET_UNBLOCKED",
        target_type: "wallet",
        target_id: id,
        details: {
          previous_status: currentWallet.status,
          new_status: status,
          user_id: currentWallet.user_id,
        },
        ip_address: request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || null,
        user_agent: request.headers.get("user-agent") || null,
      });
    } catch (auditError) {
      console.error("Failed to log admin action:", auditError);
    }

    return NextResponse.json({ wallet });
  } catch (error: any) {
    console.error("Wallet update error:", error);
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
  }
}
