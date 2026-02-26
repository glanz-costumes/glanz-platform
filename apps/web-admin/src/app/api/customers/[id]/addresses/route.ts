/**
 * Customer Addresses API
 * GET /api/customers/[id]/addresses - List addresses for a specific customer
 */

import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@glanz/supabase-client";
import { getCachedAdmin } from "@/lib/auth-cache";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = createAdminClient();
    const { id: customerId } = await params;

    // Verify admin access
    const auth = await getCachedAdmin(request, supabase);
    if ("error" in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    if (!customerId) {
      return NextResponse.json({ error: "Customer ID is required" }, { status: 400 });
    }

    // Fetch active addresses for the customer
    const { data: addresses, error } = await supabase
      .from("addresses")
      .select("*")
      .eq("user_id", customerId)
      .eq("is_active", true)
      .order("is_default", { ascending: false })
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Customer addresses fetch error:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ addresses });
  } catch (error: any) {
    console.error("Customer addresses API error:", error);
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
  }
}
