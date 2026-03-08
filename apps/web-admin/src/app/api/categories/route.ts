/**
 * Categories API
 * POST /api/categories - Create category
 * GET /api/categories - List categories
 */

import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@glanz/supabase-client";
import { CATEGORY_EVENT_VALUES } from "@/lib/constants";

/**
 * Create a new category
 */
export async function POST(request: NextRequest) {
    try {
        const supabase = createAdminClient();

        // Get auth token from header
        const authHeader = request.headers.get("authorization");
        if (!authHeader?.startsWith("Bearer ")) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const token = authHeader.substring(7);

        // Verify the token
        const {
            data: { user },
            error: authError,
        } = await supabase.auth.getUser(token);
        if (authError || !user) {
            return NextResponse.json({ error: "Invalid token" }, { status: 401 });
        }

        // Verify admin role
        const { data: adminUser } = await supabase.from("users").select("role").eq("id", user.id).single();

        if (!adminUser || adminUser.role !== "admin") {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }

        // Get request data
        const data = await request.json();
        const { name, description, image_url, banner_url, parent_id, event_type, is_active } = data;

        // Validate required fields
        if (!name || name.trim().length === 0) {
            return NextResponse.json({ error: "Category name is required" }, { status: 400 });
        }

        // Validate event_type if provided
        if (event_type && !CATEGORY_EVENT_VALUES.includes(event_type)) {
            return NextResponse.json({ error: "Invalid event type" }, { status: 400 });
        }

        // Validate parent_id if provided
        if (parent_id) {
            const { data: parentCategory } = await supabase.from("categories").select("id").eq("id", parent_id).single();

            if (!parentCategory) {
                return NextResponse.json({ error: "Parent category not found" }, { status: 400 });
            }
        }

        // Generate slug from name
        const baseSlug = name
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/(^-|-$)/g, "");

        // Check if slug exists and make it unique if needed
        const { data: existingSlugs } = await supabase.from("categories").select("slug").like("slug", `${baseSlug}%`);

        let slug = baseSlug;
        if (existingSlugs && existingSlugs.length > 0) {
            const existingSet = new Set(existingSlugs.map((c) => c.slug));
            if (existingSet.has(baseSlug)) {
                let counter = 1;
                while (existingSet.has(`${baseSlug}-${counter}`)) {
                    counter++;
                }
                slug = `${baseSlug}-${counter}`;
            }
        }

        // Create category
        const { data: category, error: categoryError } = await supabase
            .from("categories")
            .insert({
                name: name.trim(),
                slug,
                description: description?.trim() || null,
                image_url: image_url || null,
                banner_url: banner_url || null,
                parent_id: parent_id || null,
                event_type: event_type || null,
                is_active: is_active ?? true,
            })
            .select()
            .single();

        if (categoryError) {
            console.error("Category creation error:", categoryError);
            return NextResponse.json({ error: "Failed to create category" }, { status: 500 });
        }

        return NextResponse.json({
            success: true,
            category,
        });
    } catch (error: unknown) {
        console.error("Category creation error:", error);
        const message = error instanceof Error ? error.message : "Internal server error";
        return NextResponse.json({ error: message }, { status: 500 });
    }
}

/**
 * List categories with optional filters
 */
export async function GET(request: NextRequest) {
    try {
        const supabase = createAdminClient();

        // Get auth token from header
        const authHeader = request.headers.get("authorization");
        if (!authHeader?.startsWith("Bearer ")) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const token = authHeader.substring(7);
        const {
            data: { user },
            error: authError,
        } = await supabase.auth.getUser(token);

        if (authError || !user) {
            return NextResponse.json({ error: "Invalid token" }, { status: 401 });
        }

        const { data: adminUser } = await supabase.from("users").select("role").eq("id", user.id).single();
        if (!adminUser || adminUser.role !== "admin") {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }

        // Get query params
        const { searchParams } = new URL(request.url);
        const search = searchParams.get("search");
        const event_type = searchParams.get("event_type");
        const parent_id = searchParams.get("parent_id");
        const is_active = searchParams.get("is_active");
        const page = parseInt(searchParams.get("page") || "1");
        const limit = parseInt(searchParams.get("limit") || "20");
        const all = searchParams.get("all") === "true"; // Get all for dropdown

        // Build query
        let query = supabase
            .from("categories")
            .select("*", { count: "exact" })
            .eq("is_deleted", false)
            .order("name", { ascending: true });

        if (search) {
            query = query.or(`name.ilike.%${search}%,description.ilike.%${search}%`);
        }

        if (event_type) {
            query = query.eq("event_type", event_type);
        }

        if (parent_id === "null") {
            query = query.is("parent_id", null);
        } else if (parent_id) {
            query = query.eq("parent_id", parent_id);
        }

        if (is_active !== null && is_active !== "") {
            query = query.eq("is_active", is_active === "true");
        }

        // Pagination (unless getting all)
        if (!all) {
            const from = (page - 1) * limit;
            const to = from + limit - 1;
            query = query.range(from, to);
        }

        const { data: categories, count, error } = await query;

        if (error) {
            return NextResponse.json({ error: error.message }, { status: 500 });
        }

        return NextResponse.json({
            categories,
            total: count,
            page: all ? 1 : page,
            limit: all ? count : limit,
            totalPages: all ? 1 : Math.ceil((count || 0) / limit),
        });
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "Internal server error";
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
