import { createServerClient } from "@glanz/supabase-client";
import { cookies } from "next/headers";
import CheckoutContent from "./CheckoutContent";

export default async function CheckoutPage() {
    const cookieStore = await cookies();
    const supabase = createServerClient(cookieStore);

    // Get current user
    const { data: authData } = await supabase.auth.getUser();
    const user = authData?.user;

    let initialAddresses = [];

    if (user) {
        const { data } = await supabase
            .from("addresses")
            .select("*")
            .eq("user_id", user.id)
            .order("is_default", { ascending: false })
            .order("created_at", { ascending: false });

        if (data) initialAddresses = data;
    }

    return <CheckoutContent initialAddresses={initialAddresses} />;
}
