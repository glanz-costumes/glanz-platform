/**
 * Category API - Single Category Operations
 * GET /api/categories/[id] - Get category by ID
 * PATCH /api/categories/[id] - Update category
 * DELETE /api/categories/[id] - Delete category
 */

import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@glanz/supabase-client";
import { CATEGORY_EVENT_VALUES } from "@/lib/constants";

interface RouteParams {
    params: Promise<{ id: string }>;
}

/**
 * Get category by ID
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
    try {
        const { id } = await params;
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

        // Get category - only needed columns
        const { data: category, error } = await supabase
            .from("categories")
            .select("id, name, slug, description, image_url, banner_url, parent_id, event_type, is_active, is_deleted, created_at, updated_at")
            .eq("id", id)
            .eq("is_deleted", false)
            .single();

        if (error || !category) {
            return NextResponse.json({ error: "Category not found" }, { status: 404 });
        }

        return NextResponse.json({ category });
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "Internal server error";
        return NextResponse.json({ error: message }, { status: 500 });
    }
}

/**
 * Update category
 */
export async function PATCH(request: NextRequest, { params }: RouteParams) {
    try {
        const { id } = await params;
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

        // Verify admin role
        const { data: adminUser } = await supabase.from("users").select("role").eq("id", user.id).single();

        if (!adminUser || adminUser.role !== "admin") {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }

        // Check if category exists
        const { data: existingCategory } = await supabase.from("categories").select("id, slug").eq("id", id).single();

        if (!existingCategory) {
            return NextResponse.json({ error: "Category not found" }, { status: 404 });
        }

        // Get request data
        const data = await request.json();
        const { name, description, image_url, banner_url, parent_id, event_type, is_active } = data;

        // Build update object
        const updateData: Record<string, unknown> = {};

        if (name !== undefined) {
            if (!name || name.trim().length === 0) {
                return NextResponse.json({ error: "Category name cannot be empty" }, { status: 400 });
            }
            updateData.name = name.trim();

            // Generate new slug if name changed
            const baseSlug = name
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, "-")
                .replace(/(^-|-$)/g, "");

            // Check if slug exists (excluding current category)
            const { data: existingSlugs } = await supabase
                .from("categories")
                .select("slug")
                .like("slug", `${baseSlug}%`)
                .neq("id", id);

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
            updateData.slug = slug;
        }

        if (description !== undefined) {
            updateData.description = description?.trim() || null;
        }

        if (image_url !== undefined) {
            updateData.image_url = image_url || null;
        }

        if (banner_url !== undefined) {
            updateData.banner_url = banner_url || null;
        }

        if (parent_id !== undefined) {
            // Prevent self-referencing
            if (parent_id === id) {
                return NextResponse.json({ error: "Category cannot be its own parent" }, { status: 400 });
            }

            // Validate parent exists
            if (parent_id) {
                const { data: parentCategory } = await supabase
                    .from("categories")
                    .select("id, parent_id")
                    .eq("id", parent_id)
                    .single();

                if (!parentCategory) {
                    return NextResponse.json({ error: "Parent category not found" }, { status: 400 });
                }

                // Prevent circular reference (parent can't be a child of this category)
                if (parentCategory.parent_id === id) {
                    return NextResponse.json({ error: "Circular parent reference detected" }, { status: 400 });
                }
            }

            updateData.parent_id = parent_id || null;
        }

        if (event_type !== undefined) {
            if (event_type && !CATEGORY_EVENT_VALUES.includes(event_type)) {
                return NextResponse.json({ error: "Invalid event type" }, { status: 400 });
            }
            updateData.event_type = event_type || null;
        }

        if (is_active !== undefined) {
            updateData.is_active = is_active;
        }

        // Update category
        const { data: category, error: updateError } = await supabase
            .from("categories")
            .update(updateData)
            .eq("id", id)
            .select()
            .single();

        if (updateError) {
            console.error("Category update error:", updateError);
            return NextResponse.json({ error: "Failed to update category" }, { status: 500 });
        }

        return NextResponse.json({
            success: true,
            category,
        });
    } catch (error: unknown) {
        console.error("Category update error:", error);
        const message = error instanceof Error ? error.message : "Internal server error";
        return NextResponse.json({ error: message }, { status: 500 });
    }
}

/**
 * Delete category
 */
export async function DELETE(request: NextRequest, { params }: RouteParams) {
    try {
        const { id } = await params;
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

        // Verify admin role
        const { data: adminUser } = await supabase.from("users").select("role").eq("id", user.id).single();

        if (!adminUser || adminUser.role !== "admin") {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }

        // Check if category exists
        const { data: category } = await supabase.from("categories").select("id, name").eq("id", id).single();

        if (!category) {
            return NextResponse.json({ error: "Category not found" }, { status: 404 });
        }

        // Reassign subcategories to top-level (parent_id = null) so we can delete this category
        const { count: childCount } = await supabase
            .from("categories")
            .select("id", { count: "exact", head: true })
            .eq("parent_id", id);

        if (childCount && childCount > 0) {
            const { error: reassignError } = await supabase
                .from("categories")
                .update({ parent_id: null })
                .eq("parent_id", id);

            if (reassignError) {
                console.error("Failed to reassign subcategories:", reassignError);
                return NextResponse.json(
                    { error: "Failed to reassign subcategories before delete" },
                    { status: 500 }
                );
            }
        }

        // Check if category has active (non–soft-deleted) products
        const { count: productCount } = await supabase
            .from("products")
            .select("id", { count: "exact", head: true })
            .eq("category_id", id)
            .eq("is_deleted", false);

        if (productCount && productCount > 0) {
            return NextResponse.json(
                {
                    error: `Cannot delete category with ${productCount} products. Remove or reassign them first.`,
                },
                { status: 400 }
            );
        }

        // Soft delete category
        const { error: deleteError } = await supabase.from("categories").update({ is_deleted: true }).eq("id", id);

        if (deleteError) {
            console.error("Category deletion error:", deleteError);
            return NextResponse.json({ error: "Failed to delete category" }, { status: 500 });
        }

        return NextResponse.json({
            success: true,
            message: `Category "${category.name}" deleted successfully`,
        });
    } catch (error: unknown) {
        console.error("Category deletion error:", error);
        const message = error instanceof Error ? error.message : "Internal server error";
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
