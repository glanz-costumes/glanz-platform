/**
 * API Client utilities for client-side API calls
 */

import { createBrowserClient } from "@glanz/supabase-client";

/**
 * Custom Error class for API-related errors
 * Provides status code and structured data for better UI feedback
 */
export class ApiError extends Error {
    status: number;
    data: any;

    constructor(message: string, status: number, data?: any) {
        super(message);
        this.name = "ApiError";
        this.status = status;
        this.data = data;
    }
}

/**
 * Get authentication token for API calls
 */
export async function getAuthToken(): Promise<string> {
    const supabase = createBrowserClient();
    
    // First try to get current session
    let {
        data: { session },
    } = await supabase.auth.getSession();

    // If no session or token is missing, try to refresh
    if (!session?.access_token) {
        const {
            data: { session: refreshedSession },
        } = await supabase.auth.refreshSession();
        session = refreshedSession;
    }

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
        credentials: "omit", // Don't send cookies; we use Bearer token to avoid 431 Header Too Large
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            ...options.headers,
        },
    });

    // Handle 204 No Content specifically
    if (response.status === 204 || response.status === 205) {
        return {} as T;
    }

    const contentType = response.headers.get("content-type");
    const isJson = contentType?.includes("application/json");
    
    let data: any;
    try {
        if (isJson) {
            data = await response.json();
        } else {
            data = { message: await response.text() };
        }
    } catch (e) {
        data = { message: "Error parsing response from server" };
    }

    if (!response.ok) {
        // Industry standard: extract the best possible error message
        const message = data?.error || data?.message || response.statusText || "Request failed";
        throw new ApiError(message, response.status, data);
    }

    return data;
}
