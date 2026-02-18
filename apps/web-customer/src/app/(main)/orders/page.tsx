import { createServerClient, getUserOrderItems } from "@glanz/supabase-client";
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
    let finalStatus: string[] | undefined = undefined;
    if (typeof statusParam === "string") {
        finalStatus = statusParam.split(",").filter(Boolean);
    } else if (Array.isArray(statusParam)) {
        finalStatus = statusParam as string[];
    }

    const { data: items } = await getUserOrderItems(
        supabase,
        user.id,
        {
            search: query,
            status: finalStatus,
        },
        8, // limit
        0 // offset
    );

    return <OrdersContent items={items || []} />;
}
