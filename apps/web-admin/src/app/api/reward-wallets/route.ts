/**
 * Reward Wallets API
 * GET /api/reward-wallets - List all wallets with balances
 */

import { NextRequest, NextResponse } from "next/server";
import { verifyAdminAuth } from "@/lib/server-auth-utils";

export async function GET(request: NextRequest) {
  try {
    // Use verifyAdminAuth
    const { supabase, user, error: authError } = await verifyAdminAuth(request);
    
    if (authError || !user) {
      return NextResponse.json({ error: authError || "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("user_id");
    const status = searchParams.get("status");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "50");
    const offset = (page - 1) * limit;

    let query = supabase
      .from("reward_wallets")
      .select(`
        *,
        user:users!reward_wallets_user_id_fkey(
          id,
          full_name,
          email,
          phone
        )
      `, { count: "exact" });

    if (userId) {
      query = query.eq("user_id", userId);
    }
    if (status) {
      query = query.eq("status", status);
    }

    query = query.order("created_at", { ascending: false }).range(offset, offset + limit - 1);

    const { data: wallets, error, count } = await query;

    if (error) {
      console.error("Reward wallets fetch error:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const walletIds = (wallets || []).map((wallet: any) => wallet.id);

    let balancesMap = new Map<string, { balance: number; available_points: number }>();

    if (walletIds.length > 0) {
      const { data: batchBalances, error: batchError } = await supabase.rpc(
        "get_reward_wallet_balances_batch",
        {
          wallet_ids: walletIds,
        }
      );

      if (batchError) {
        console.error("Reward wallet balances batch RPC error:", batchError);
        return NextResponse.json({ error: "Failed to calculate wallet balances" }, { status: 500 });
      }

      balancesMap = new Map(
        (batchBalances || []).map((item: any) => [
          item.wallet_id,
          {
            balance: Number(item.balance || 0),
            available_points: Number(item.available_points || 0),
          },
        ])
      );
    }

    const walletsWithBalances = (wallets || []).map((wallet: any) => {
      const computed = balancesMap.get(wallet.id);
      return {
        ...wallet,
        balance: computed?.balance ?? 0,
        available_points: computed?.available_points ?? 0,
      };
    });

    return NextResponse.json({
      wallets: walletsWithBalances,
      pagination: {
        page,
        limit,
        total: count || 0,
        total_pages: Math.ceil((count || 0) / limit),
      },
    });
  } catch (error: any) {
    console.error("Reward wallets API error:", error);
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
  }
}
