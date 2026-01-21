/**
 * API Client utilities for client-side API calls
 */

import { createBrowserClient } from "@glanz/supabase-client";

/**
 * Get authentication token for API calls
 */
export async function getAuthToken(): Promise<string> {
    const supabase = createBrowserClient();
    const {
        data: { session },
    } = await supabase.auth.getSession();

    if (!session?.access_token) {
        throw new Error("Session expired. Please sign in again.");
    }

    return session.access_token;
}

/**
 * Make authenticated API request
 */
export async function apiRequest<T>(
    endpoint: string,
    options: RequestInit = {}
): Promise<T> {
    const token = await getAuthToken();

    const response = await fetch(endpoint, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            ...options.headers,
        },
    });

    const data = await response.json();

    if (!response.ok) {
        const errorMessage = data.error || "Request failed";
        const errorDetails = data.details ? `: ${data.details}` : "";
        throw new Error(`${errorMessage}${errorDetails}`);
    }

    return data;
}
