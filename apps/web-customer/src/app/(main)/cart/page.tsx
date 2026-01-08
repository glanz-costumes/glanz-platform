import { createServerClient } from "@glanz/supabase-client";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import CartContent from "./cart-content";

export const dynamic = "force-dynamic";

export default async function CartPage() {
    const supabase = createServerClient(await cookies());
    const {
        data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
        redirect("/login?redirect=/cart");
    }

    const { data: cartItems } = await supabase
        .from("cart_items")
        .select("*, product:products(*), variant:product_variants(*)")
        .eq("user_id", user.id);

    return <CartContent />;
}
