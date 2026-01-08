/**
 * Vendor Members Store - Zustand-based state management for team members
 *
 * Note: All vendor users (including owner) are stored in vendor_members.
 * Roles: owner, admin, basic
 */

import { create } from "zustand";
import { toast } from "@/stores/use-toast-store";

// Member role type
export type MemberRole = "owner" | "admin" | "basic";

// Vendor member with user details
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

interface MembersState {
    members: VendorMemberWithUser[];
    isLoading: boolean;
    error: string | null;
    currentUserRole: MemberRole | null;

    // Actions
    fetchMembers: () => Promise<void>;
    addMember: (email: string, role: "admin" | "basic", fullName?: string, password?: string) => Promise<boolean>;
    updateMember: (
        memberId: string,
        updates: { role?: "admin" | "basic"; email?: string; fullName?: string; password?: string }
    ) => Promise<boolean>;
    removeMember: (memberId: string) => Promise<boolean>;
    setLoading: (loading: boolean) => void;
    setError: (error: string | null) => void;
    reset: () => void;
}

export const useMembersStore = create<MembersState>((set, get) => ({
    members: [],
    isLoading: false,
    error: null,
    currentUserRole: null,

    fetchMembers: async () => {
        try {
            set({ isLoading: true, error: null });

            const response = await fetch("/api/members");
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Failed to fetch members");
            }

            set({
                members: data.members || [],
                currentUserRole: data.currentUserRole || null,
                isLoading: false,
            });
        } catch (error) {
            const message = error instanceof Error ? error.message : "Failed to fetch members";
            set({ error: message, isLoading: false });
            toast.error(message);
        }
    },

    addMember: async (email: string, role: "admin" | "basic", fullName?: string, password?: string) => {
        try {
            set({ isLoading: true, error: null });

            const response = await fetch("/api/members", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, role, fullName, password }),
            });

            const data = await response.json();

            if (!response.ok) {
                const errorMsg = data.error || data.details || "Failed to add member";
                console.error("Add member API error:", data);
                throw new Error(errorMsg);
            }

            // Add new member to state
            if (data.member) {
                // Process member to ensure user is a single object
                const processedMember = {
                    ...data.member,
                    user: Array.isArray(data.member.user) ? data.member.user[0] : data.member.user,
                };
                set((state) => ({
                    members: [...state.members, processedMember],
                    isLoading: false,
                }));
            } else {
                // Refresh if member data not returned
                await get().fetchMembers();
            }

            const message = data.isNewUser ? "New user created and added as team member" : "Member added successfully";
            toast.success(message);
            return true;
        } catch (error) {
            const message = error instanceof Error ? error.message : "Failed to add member";
            console.error("Add member error:", error);
            set({ error: message, isLoading: false });
            toast.error(message);
            return false;
        }
    },

    updateMember: async (
        memberId: string,
        updates: { role?: "admin" | "basic"; email?: string; fullName?: string; password?: string }
    ) => {
        try {
            set({ isLoading: true, error: null });

            const response = await fetch(`/api/members/${memberId}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(updates),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Failed to update member");
            }

            // Update local state with returned member data
            if (data.member) {
                set((state) => ({
                    members: state.members.map((m) => (m.id === memberId ? data.member : m)),
                    isLoading: false,
                }));
            } else {
                set({ isLoading: false });
            }

            toast.success("Member updated successfully");
            return true;
        } catch (error) {
            const message = error instanceof Error ? error.message : "Failed to update member";
            set({ error: message, isLoading: false });
            toast.error(message);
            return false;
        }
    },

    removeMember: async (memberId: string) => {
        try {
            set({ isLoading: true, error: null });

            const response = await fetch(`/api/members/${memberId}`, {
                method: "DELETE",
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Failed to remove member");
            }

            // Update local state
            set((state) => ({
                members: state.members.filter((m) => m.id !== memberId),
                isLoading: false,
            }));

            toast.success("Member removed successfully");
            return true;
        } catch (error) {
            const message = error instanceof Error ? error.message : "Failed to remove member";
            set({ error: message, isLoading: false });
            toast.error(message);
            return false;
        }
    },

    setLoading: (loading: boolean) => set({ isLoading: loading }),
    setError: (error: string | null) => set({ error }),
    reset: () => set({ members: [], isLoading: false, error: null, currentUserRole: null }),
}));
