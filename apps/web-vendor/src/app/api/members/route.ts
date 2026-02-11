/**
 * Vendor Members API Route
 *
 * GET - List all members for current vendor
 * POST - Add a new member by email (creates user if not exists)
 *
 * Note: All vendor users (including owner) are stored in vendor_members.
 * The owner is created by super-admin when they create the vendor.
 *
 * Auth: Supports both cookie-based (web) and Bearer token (Flutter app).
 */

import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@glanz/supabase-client";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { getAuthenticatedUser } from "@/lib/api/auth";

// Create admin client for server-side operations
function createAdminClient() {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

    if (!supabaseUrl || !serviceRoleKey) {
        throw new Error("Supabase configuration is missing. Please check your environment variables.");
    }

    return createClient(supabaseUrl, serviceRoleKey, {
        auth: {
            autoRefreshToken: false,
            persistSession: false,
        },
    });
}

// Valid member roles
const VALID_ROLES = ["admin", "basic"] as const;
type MemberRole = (typeof VALID_ROLES)[number];

/** Get current user from cookies (web) or Bearer token (Flutter/mobile). */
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

// GET - List members
export async function GET(request: NextRequest) {
    try {
        const adminSupabase = createAdminClient();
        const user = await getCurrentUser(request);

        if (!user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        // Get membership from vendor_members (works for both owner and members)
        const { data: currentMembership, error: membershipError } = await adminSupabase
            .from("vendor_members")
            .select("vendor_id, role")
            .eq("user_id", user.id)
            .maybeSingle();

        // Get current user's vendor membership
        const { data: currentMembership, error: membershipError } = await supabase
            .from("vendor_members")
            .select("vendor_id, role")
            .eq("user_id", user.id)
            .single();

        if (membershipError || !currentMembership) {
            return NextResponse.json({ error: "You are not a member of any vendor" }, { status: 403 });
        }

        // Only owner can list members
        if (currentMembership.role !== "owner") {
            return NextResponse.json({ error: "Only the owner can view team members" }, { status: 403 });
        }

        const vendorId = currentMembership.vendor_id;
        const currentUserRole = currentMembership.role;

        // Get all members for this vendor with user details (use admin to bypass RLS on users)
        const { data: members, error: membersError } = await adminSupabase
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
            .eq("vendor_id", vendorId)
            .order("role", { ascending: true }) // owner first, then admin, then basic
            .order("created_at", { ascending: true });

        if (membersError) {
            console.error("Error fetching members:", membersError);
            return NextResponse.json({ error: "Failed to fetch members" }, { status: 500 });
        }

        // Process members to ensure user is a single object (Supabase may return array)
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const processedMembers = (members || []).map((member: any) => ({
            ...member,
            user: Array.isArray(member.user) ? member.user[0] : member.user,
        }));

        return NextResponse.json({
            members: processedMembers,
            currentUserRole,
        });
    } catch (error) {
        console.error("Members API error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

// POST - Add a new member (owner only)
// Creates auth user and users record if they don't exist
export async function POST(request: NextRequest) {
    try {
        const adminSupabase = createAdminClient();
        const user = await getCurrentUser(request);

        if (!user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        // Get request body
        const body = await request.json();
        const { email, role, fullName, password } = body;

        if (!email) {
            return NextResponse.json({ error: "Email is required" }, { status: 400 });
        }

        if (!role || !VALID_ROLES.includes(role as MemberRole)) {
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
            return NextResponse.json({ error: "Only the owner can add members" }, { status: 403 });
        }

        const vendorId = currentMembership.vendor_id;

        // Check if user already exists
        const { data: existingUser } = await adminSupabase
            .from("users")
            .select("id, email, full_name")
            .eq("email", email.toLowerCase())
            .single();

        let targetUserId: string;

        if (existingUser) {
            // User exists - check if already a member of this vendor
            const { data: existingMember } = await adminSupabase
                .from("vendor_members")
                .select("id")
                .eq("vendor_id", vendorId)
                .eq("user_id", existingUser.id)
                .maybeSingle();

            if (existingMember) {
                return NextResponse.json({ error: "User is already a team member" }, { status: 400 });
            }

            targetUserId = existingUser.id;
        } else {
            // User doesn't exist - create new user
            // For new users, fullName and password are required
            if (!fullName || !fullName.trim()) {
                return NextResponse.json(
                    { error: "Full name is required when creating a new user account" },
                    { status: 400 }
                );
            }

            if (!password || password.trim().length < 6) {
                return NextResponse.json(
                    { error: "Password is required and must be at least 6 characters for new users" },
                    { status: 400 }
                );
            }

            try {
                // Create auth user
                const { data: authData, error: createUserError } = await adminSupabase.auth.admin.createUser({
                    email: email.toLowerCase().trim(),
                    password: password.trim(),
                    email_confirm: true,
                    user_metadata: {
                        full_name: fullName.trim(),
                    },
                });

                if (createUserError || !authData.user) {
                    console.error("Auth user creation error:", createUserError);
                    return NextResponse.json(
                        {
                            error: createUserError?.message || "Failed to create user account",
                            details: createUserError,
                        },
                        { status: 500 }
                    );
                }

                // Create or update users record (use upsert since trigger may have already created it)
                // The trigger creates a record with role='customer', we need to update it to 'vendor'
                const { error: userRecordError } = await adminSupabase
                    .from("users")
                    .upsert(
                        {
                            id: authData.user.id,
                            email: email.toLowerCase().trim(),
                            full_name: fullName.trim(),
                            role: "vendor", // Vendor team member
                        },
                        {
                            onConflict: "id",
                        }
                    );

                if (userRecordError) {
                    // Rollback: delete auth user
                    try {
                        await adminSupabase.auth.admin.deleteUser(authData.user.id);
                    } catch (deleteError) {
                        console.error("Failed to rollback auth user:", deleteError);
                    }
                    console.error("User record creation/update error:", userRecordError);
                    return NextResponse.json(
                        {
                            error: "Failed to create or update user record",
                            details: userRecordError.message || userRecordError,
                        },
                        { status: 500 }
                    );
                }

                targetUserId = authData.user.id;
            } catch (error) {
                console.error("Error creating new user:", error);
                return NextResponse.json(
                    {
                        error: error instanceof Error ? error.message : "Failed to create user",
                        details: error,
                    },
                    { status: 500 }
                );
            }
        }

        // Add the member
        const { data: newMember, error: insertError } = await adminSupabase
            .from("vendor_members")
            .insert({
                vendor_id: vendorId,
                user_id: targetUserId,
                role: role,
                permissions: {},
            })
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
            .single();

        if (insertError) {
            console.error("Error adding member:", insertError);
            return NextResponse.json({ error: "Failed to add member" }, { status: 500 });
        }

        return NextResponse.json({
            success: true,
            member: newMember,
            isNewUser: !existingUser,
        });
    } catch (error) {
        console.error("Add member error:", error);
        const errorMessage = error instanceof Error ? error.message : "Internal server error";
        return NextResponse.json({ 
            error: errorMessage,
            details: error instanceof Error ? error.stack : undefined
        }, { status: 500 });
    }
}
