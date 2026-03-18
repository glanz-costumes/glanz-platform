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

    // Calculate balances for each wallet
    const walletsWithBalances = await Promise.all(
      (wallets || []).map(async (wallet: any) => {
        // Get balance from transactions
        const { data: balanceData } = await supabase.rpc("get_wallet_balance", {
          wallet_uuid: wallet.id,
        });
        
        // Get available points (non-expired)
        const { data: availableData } = await supabase.rpc("get_available_points", {
          wallet_uuid: wallet.id,
        });

        return {
          ...wallet,
          balance: balanceData || 0,
          available_points: availableData || 0,
        };
      })
    );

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
