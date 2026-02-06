/**
 * Customers API Route
 * Handles customer listing and creation (for vendor panel)
 */

import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@glanz/supabase-client";
import { getAuthenticatedUser, getVendorId } from "@/lib/api/auth";

/**
 * GET - List customers (for vendor to search/select)
 */
export async function GET(request: NextRequest) {
    try {
        console.log("[GET /api/customers] Starting request...");
        
        // Auth check and get vendor
        let user, supabase, vendorId;
        try {
            const authResult = await getAuthenticatedUser(request);
            user = authResult.user;
            supabase = authResult.supabase;
            console.log("[GET /api/customers] User authenticated:", user.id, user.email);
        } catch (authError) {
            console.error("[GET /api/customers] Auth error:", authError);
            return NextResponse.json(
                { error: "Unauthorized", details: authError instanceof Error ? authError.message : "Authentication failed" },
                { status: 401 }
            );
        }

        try {
            vendorId = await getVendorId(supabase, user.id);
            console.log("[GET /api/customers] Vendor ID:", vendorId);
        } catch (vendorError) {
            console.error("[GET /api/customers] Vendor ID error:", vendorError);
            return NextResponse.json(
                { error: "Failed to get vendor ID", details: vendorError instanceof Error ? vendorError.message : "Unknown error" },
                { status: 500 }
            );
        }

        if (!vendorId) {
            console.error("[GET /api/customers] Vendor not found for user:", user.id);
            return NextResponse.json({ error: "Vendor not found" }, { status: 404 });
        }

        const adminClient = createAdminClient();
        console.log("[GET /api/customers] Fetching customers...");

        // Get all customers with their addresses (using admin client to bypass RLS)
        const { data: customers, error } = await adminClient
            .from("users")
            .select(
                `
                id, 
                email, 
                phone, 
                full_name,
                addresses (
                    id,
                    full_name,
                    phone,
                    address_line1,
                    address_line2,
                    landmark,
                    city,
                    state,
                    pincode,
                    country,
                    is_default
                )
            `
            )
            .eq("role", "customer")
            .order("created_at", { ascending: false })
            .limit(500);

        if (error) {
            console.error("[GET /api/customers] Customer fetch error:", error);
            return NextResponse.json({ error: "Failed to fetch customers", details: error.message, code: error.code }, { status: 500 });
        }

        console.log("[GET /api/customers] Fetched", customers?.length || 0, "customers");

        // Transform addresses to array
        const customersWithAddresses = (customers || []).map((customer: { id?: string; email?: string; phone?: string | null; full_name?: string | null; addresses?: unknown }) => ({
            ...customer,
            addresses: Array.isArray(customer.addresses) ? customer.addresses : [],
        }));

        return NextResponse.json({ customers: customersWithAddresses }, { status: 200 });
    } catch (error) {
        console.error("[GET /api/customers] Unexpected error:", error);
        const errorDetails = error instanceof Error ? { message: error.message, stack: error.stack } : { message: "Unknown error" };
        return NextResponse.json(
            { error: "Internal server error", details: errorDetails },
            { status: 500 }
        );
    }
}

/**
 * Create a new customer
 */
export async function POST(request: NextRequest) {
    try {
        // Auth check and get vendor
        const { user, supabase } = await getAuthenticatedUser(request);
        const vendorId = await getVendorId(supabase, user.id);

        if (!vendorId) {
            return NextResponse.json({ error: "Vendor not found" }, { status: 404 });
        }

        const body = await request.json();
        const { email, phone, name } = body;

        // Validate required fields
        if (!email || !email.trim()) {
            return NextResponse.json({ error: "Email is required" }, { status: 400 });
        }

        if (!phone || !phone.trim()) {
            return NextResponse.json({ error: "Phone is required" }, { status: 400 });
        }

        const adminClient = createAdminClient();

        // Check if customer already exists
        const { data: existingCustomer } = await adminClient
            .from("users")
            .select(
                `
                id, 
                email, 
                phone, 
                full_name,
                addresses (
                    id,
                    full_name,
                    phone,
                    address_line1,
                    address_line2,
                    landmark,
                    city,
                    state,
                    pincode,
                    country,
                    is_default
                )
            `
            )
            .eq("email", email.trim().toLowerCase())
            .eq("role", "customer")
            .maybeSingle();

        if (existingCustomer) {
            // Transform addresses to array
            const customerWithAddresses = {
                ...existingCustomer,
                addresses: Array.isArray(existingCustomer.addresses) ? existingCustomer.addresses : [],
            };
            // Return existing customer with addresses
            return NextResponse.json({ customer: customerWithAddresses, existing: true }, { status: 200 });
        }

        // Create new customer
        const { data: newCustomer, error: customerError } = await adminClient
            .from("users")
            .insert({
                email: email.trim().toLowerCase(),
                phone: phone.trim(),
                full_name: name?.trim() || null,
                role: "customer",
            })
            .select(
                `
                id, 
                email, 
                phone, 
                full_name,
                addresses (
                    id,
                    full_name,
                    phone,
                    address_line1,
                    address_line2,
                    landmark,
                    city,
                    state,
                    pincode,
                    country,
                    is_default
                )
            `
            )
            .single();

        if (customerError) {
            console.error("Customer creation error:", customerError);
            return NextResponse.json({ error: "Failed to create customer", details: customerError.message }, { status: 500 });
        }

        if (!newCustomer || !newCustomer.id) {
            return NextResponse.json({ error: "Failed to create customer" }, { status: 500 });
        }

        // Transform addresses to array
        const customerWithAddresses = {
            ...newCustomer,
            addresses: Array.isArray(newCustomer.addresses) ? newCustomer.addresses : [],
        };

        return NextResponse.json({ customer: customerWithAddresses, existing: false }, { status: 201 });
    } catch (error) {
        console.error("Create customer API error:", error);
        return NextResponse.json(
            { error: "Internal server error", details: error instanceof Error ? error.message : "Unknown error" },
            { status: 500 }
        );
    }
}
