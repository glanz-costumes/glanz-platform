/**
 * Vendor Members Store - Zustand-based state management for team members
 * Thin layer that delegates business logic to MembersService
 *
 * Note: All vendor users (including owner) are stored in vendor_members.
 * Roles: owner, admin, basic
 */

import { create } from "zustand";
import { toast } from "@/stores/use-toast-store";
import { MembersService } from "@/modules/members/service";
import type {
    VendorMemberWithUser,
    MemberRole,
    CreateMemberInput,
    UpdateMemberInput,
} from "@/modules/members/types";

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

            const response = await MembersService.fetchMembers();

            set({
                members: response.members || [],
                currentUserRole: response.currentUserRole || null,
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

            const response = await MembersService.addMember({ email, role, fullName, password });

            // Add new member to state
            if (response.member) {
                // Process member to ensure user is a single object
                const processedMember = {
                    ...response.member,
                    user: Array.isArray(response.member.user) ? response.member.user[0] : response.member.user,
                };
                set((state) => ({
                    members: [...state.members, processedMember],
                    isLoading: false,
                }));
            } else {
                // Refresh if member data not returned
                await get().fetchMembers();
            }

            const message = response.isNewUser
                ? "New user created and added as team member"
                : "Member added successfully";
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

            const member = await MembersService.updateMember(memberId, updates);

            // Update local state with returned member data
            if (member) {
                set((state) => ({
                    members: state.members.map((m) => (m.id === memberId ? member : m)),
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

            await MembersService.removeMember(memberId);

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

// Re-export types for backward compatibility
export type { VendorMemberWithUser, MemberRole } from "@/modules/members/types";
