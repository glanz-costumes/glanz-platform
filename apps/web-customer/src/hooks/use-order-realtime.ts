"use client";

import { useEffect, useRef } from "react";
import { createBrowserClient } from "@glanz/supabase-client";
import type { OrderStatus } from "@glanz/contracts";

interface OrderUpdatePayload {
    id: string;
    status: OrderStatus;
    shipped_at?: string | null;
    delivered_at?: string | null;
    updated_at: string;
    [key: string]: any;
}

interface UseOrderRealtimeOptions {
    userId?: string;
    orderId?: string;
    onUpdate: (payload: OrderUpdatePayload) => void;
}

/**
 * Reusable hook for real-time order updates for customers.
 * Subscribes only to changes for the specified user or a specific order.
 */
export function useOrderRealtime({ userId, orderId, onUpdate }: UseOrderRealtimeOptions) {
    const callbackRef = useRef(onUpdate);

    // Update the ref whenever the callback changes
    useEffect(() => {
        callbackRef.current = onUpdate;
    }, [onUpdate]);

    useEffect(() => {
        // Only subscribe if we have either a userId or a specific orderId
        if (!userId && !orderId) return;

        let isMounted = true;
        const supabase = createBrowserClient();
        
        // Construct the channel name based on context
        const channelName = orderId 
            ? `customer-order-${orderId}` 
            : `customer-orders-${userId}`;

        console.log(`[Realtime] Initializing subscription to ${channelName}...`);

        let channel: any = null;

        const initializeSubscription = async () => {
            // Use getUser() to ensure a fresh session check
            const { data: { user: authUser }, error: authError } = await supabase.auth.getUser();
            
            if (!isMounted) return;

            if (authError || !authUser) {
                console.warn(`[Realtime] No authenticated user found for ${channelName}. Subscription may fail if RLS is enabled.`, authError);
            } else {
                console.log(`[Realtime] Authenticated user ${authUser.id} found for ${channelName}, proceeding.`);
            }

            channel = supabase
                .channel(channelName)
                .on(
                    "postgres_changes",
                    {
                        event: "UPDATE",
                        schema: "public",
                        table: "orders",
                        filter: orderId 
                            ? `id=eq.${orderId}` 
                            : (userId ? `customer_id=eq.${userId}` : undefined),
                    },
                    (payload) => {
                        console.log(`[Realtime] Received update for ${channelName}:`, payload);
                        if (payload.new) {
                            callbackRef.current(payload.new as OrderUpdatePayload);
                        }
                    }
                )
                .subscribe((status, err) => {
                    if (status === 'SUBSCRIBED') {
                        console.log(`[Realtime] Successfully subscribed to ${channelName}`);
                    } else if (status === 'CHANNEL_ERROR') {
                        console.error(`[Realtime] Failed to subscribe to ${channelName}. Error:`, err);
                    } else if (status === 'TIMED_OUT') {
                        console.error(`[Realtime] Subscription timed out for ${channelName}. This often means the filter is too complex or REPLICA IDENTITY FULL is missing.`);
                    }
                });
        };

        initializeSubscription();

        return () => {
            isMounted = false;
            if (channel) {
                console.log(`[Realtime] Unsubscribing from ${channelName}`);
                supabase.removeChannel(channel);
            }
        };
    }, [userId, orderId]); // onUpdate is stable via callbackRef
}
