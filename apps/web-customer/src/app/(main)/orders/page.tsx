import { createServerClient } from "@glanz/supabase-client";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import OrdersContent from "./OrdersContent";

interface OrdersPageProps {
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function OrdersPage({ searchParams }: OrdersPageProps) {
    const cookieStore = await cookies();
    const supabase = createServerClient(cookieStore);

    const { data: authData } = await supabase.auth.getUser();
    const user = authData?.user;

    if (!user) {
        redirect("/login?redirect=/orders");
    }

    const resolvedSearchParams = await searchParams;
    const query = typeof resolvedSearchParams.q === "string" ? resolvedSearchParams.q : undefined;
    const statusParam = resolvedSearchParams.status;

    // Parse status from CSV string or array
    let finalStatus: string[] = [];
    if (typeof statusParam === "string") {
        finalStatus = statusParam.split(",").filter(Boolean);
    } else if (Array.isArray(statusParam)) {
        finalStatus = statusParam as string[];
    }

    let queryBuilder = supabase
        .from("orders")
        .select(`
            *,
            order_items!inner (*),
            payments (*)
        `)
        .eq("customer_id", user.id);

    if (finalStatus.length > 0) {
        queryBuilder = queryBuilder.in("status", finalStatus);
    }

    if (query) {
        queryBuilder = queryBuilder.or(`order_number.ilike.%${query}%,order_items.product_name.ilike.%${query}%`);
    }

    const { data: orders } = await queryBuilder
        .order("created_at", { ascending: false })
        .range(0, 7);

    return <OrdersContent initialOrders={(orders as any) || []} />;
}
