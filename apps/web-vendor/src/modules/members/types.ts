/**
 * Members Module - Type Definitions
 */

export type MemberRole = "owner" | "admin" | "basic";

export interface VendorMemberWithUser {
    id: string;
    vendor_id: string;
    user_id: string;
    role: MemberRole;
    permissions: Record<string, unknown>;
    created_at: string;
    updated_at: string;
    // Joined user info
    user?: {
        id: string;
        email: string;
        full_name: string | null;
        avatar_url: string | null;
    };
}

export interface CreateMemberInput {
    email: string;
    role: "admin" | "basic";
    fullName?: string;
    password?: string;
}

export interface UpdateMemberInput {
    role?: "admin" | "basic";
    email?: string;
    fullName?: string;
    password?: string;
}

export interface MembersListResponse {
    members: VendorMemberWithUser[];
    currentUserRole: MemberRole | null;
}
