/**
 * Vendor Member by ID API Route
 *
 * PUT - Update member (role, email, name, password) - owner only
 * DELETE - Remove member (owner only)
 *
 * Note: Owner cannot be modified or deleted through this route.
 * Auth: Supports both cookie-based (web) and Bearer token (Flutter app).
 */

import { NextRequest, NextResponse } from "next/server";
import { createServerClient, createAdminClient } from "@glanz/supabase-client";
import { cookies } from "next/headers";
import { getAuthenticatedUser } from "@/lib/api/auth";

interface RouteParams {
    params: Promise<{ id: string }>;
}

// Valid member roles (for update)
const VALID_ROLES = ["admin", "basic"] as const;
type MemberRole = (typeof VALID_ROLES)[number];

async function getCurrentUser(request: NextRequest) {
    const authHeader = request.headers.get("authorization");
    if (authHeader?.startsWith("Bearer ")) {
        const { user } = await getAuthenticatedUser(request);
        return user;
    }
    const cookieStore = await cookies();
    const supabase = createServerClient(cookieStore);
    const { data: { user } } = await supabase.auth.getUser();
    return user;
}

// PUT - Update member (role, email, name, password)
export async function PUT(request: NextRequest, { params }: RouteParams) {
    try {
        const { id: memberId } = await params;
        const adminSupabase = createAdminClient();
        const user = await getCurrentUser(request);

        if (!user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        // Get request body
        const body = await request.json();
        const { role, email, fullName, password } = body;

        // Validate role if provided
        if (role && !VALID_ROLES.includes(role as MemberRole)) {
            return NextResponse.json({ error: "Invalid role. Must be 'admin' or 'basic'" }, { status: 400 });
        }

        // Get current user's vendor membership (must be owner)
        const { data: currentMembership, error: membershipError } = await adminSupabase
            .from("vendor_members")
            .select("vendor_id, role")
            .eq("user_id", user.id)
            .maybeSingle();

        if (membershipError || !currentMembership) {
            return NextResponse.json({ error: "You are not a member of any vendor" }, { status: 403 });
        }

        if (currentMembership.role !== "owner") {
            return NextResponse.json({ error: "Only the owner can update members" }, { status: 403 });
        }

        // Get the member to update
        const { data: member, error: memberError } = await adminSupabase
            .from("vendor_members")
            .select("id, vendor_id, user_id, role")
            .eq("id", memberId)
            .single();

        if (memberError || !member) {
            return NextResponse.json({ error: "Member not found" }, { status: 404 });
        }

        if (member.vendor_id !== currentMembership.vendor_id) {
            return NextResponse.json({ error: "Member does not belong to your vendor" }, { status: 403 });
        }

        if (member.role === "owner") {
            return NextResponse.json({ error: "Cannot modify owner through this endpoint" }, { status: 400 });
        }

        // Track what was updated
        const updates: string[] = [];

        // Update vendor_members role if provided
        if (role && role !== member.role) {
            const { error: roleUpdateError } = await adminSupabase
                .from("vendor_members")
                .update({ role })
                .eq("id", memberId);

            if (roleUpdateError) {
                console.error("Error updating member role:", roleUpdateError);
                return NextResponse.json({ error: "Failed to update member role" }, { status: 500 });
            }
            updates.push("role");
        }

        // Update user record if email or fullName provided
        if (email || fullName) {
            const userUpdate: Record<string, string> = {};

            if (email) {
                // Validate email format
                const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                if (!emailRegex.test(email)) {
                    return NextResponse.json({ error: "Invalid email format" }, { status: 400 });
                }

                // Check if email is already taken by another user
                const { data: existingUser } = await adminSupabase
                    .from("users")
                    .select("id")
                    .eq("email", email.toLowerCase())
                    .neq("id", member.user_id)
                    .single();

                if (existingUser) {
                    return NextResponse.json({ error: "Email is already in use by another user" }, { status: 400 });
                }

                userUpdate.email = email.toLowerCase();
                updates.push("email");
            }

            if (fullName) {
                userUpdate.full_name = fullName;
                updates.push("name");
            }

            if (Object.keys(userUpdate).length > 0) {
                const { error: userUpdateError } = await adminSupabase
                    .from("users")
                    .update(userUpdate)
                    .eq("id", member.user_id);

                if (userUpdateError) {
                    console.error("Error updating user record:", userUpdateError);
                    return NextResponse.json({ error: "Failed to update user information" }, { status: 500 });
                }
            }
        }

        // Update auth user email and password if provided
        if (email || password) {
            const authUpdate: Record<string, string> = {};

            if (email) {
                authUpdate.email = email.toLowerCase();
            }

            if (password) {
                if (password.length < 6) {
                    return NextResponse.json({ error: "Password must be at least 6 characters" }, { status: 400 });
                }
                authUpdate.password = password;
                updates.push("password");
            }

            if (Object.keys(authUpdate).length > 0) {
                const { error: authUpdateError } = await adminSupabase.auth.admin.updateUserById(
                    member.user_id,
                    authUpdate
                );

                if (authUpdateError) {
                    console.error("Error updating auth user:", authUpdateError);
                    return NextResponse.json({ error: "Failed to update user credentials" }, { status: 500 });
                }
            }
        }

        // Get updated member data
        const { data: updatedMember } = await adminSupabase
            .from("vendor_members")
            .select(
                `
                id,
                vendor_id,
                user_id,
                role,
                permissions,
                created_at,
                updated_at,
                user:users(id, email, full_name, avatar_url)
            `
            )
            .eq("id", memberId)
            .single();

        return NextResponse.json({
            success: true,
            member: updatedMember,
            updated: updates,
        });
    } catch (error) {
        console.error("Update member error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

// DELETE - Remove member
export async function DELETE(request: NextRequest, { params }: RouteParams) {
    try {
        const { id: memberId } = await params;
        const adminSupabase = createAdminClient();
        const user = await getCurrentUser(request);

        if (!user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        // Get current user's vendor membership (must be owner)
        const { data: currentMembership, error: membershipError } = await adminSupabase
            .from("vendor_members")
            .select("vendor_id, role")
            .eq("user_id", user.id)
            .maybeSingle();

        if (membershipError || !currentMembership) {
            return NextResponse.json({ error: "You are not a member of any vendor" }, { status: 403 });
        }

        if (currentMembership.role !== "owner") {
            return NextResponse.json({ error: "Only the owner can remove members" }, { status: 403 });
        }

        // Get the member to delete
        const { data: member, error: memberError } = await adminSupabase
            .from("vendor_members")
            .select("id, vendor_id, role")
            .eq("id", memberId)
            .single();

        if (memberError || !member) {
            return NextResponse.json({ error: "Member not found" }, { status: 404 });
        }

        if (member.vendor_id !== currentMembership.vendor_id) {
            return NextResponse.json({ error: "Member does not belong to your vendor" }, { status: 403 });
        }

        if (member.role === "owner") {
            return NextResponse.json({ error: "Cannot remove the owner" }, { status: 400 });
        }

        // Delete the member
        const { error: deleteError } = await adminSupabase.from("vendor_members").delete().eq("id", memberId);

        if (deleteError) {
            console.error("Error removing member:", deleteError);
            return NextResponse.json({ error: "Failed to remove member" }, { status: 500 });
        }

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("Remove member error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}
