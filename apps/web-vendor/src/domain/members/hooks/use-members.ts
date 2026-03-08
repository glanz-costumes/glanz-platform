/**
 * Members Domain Hook
 * Business logic for managing team members
 */

import { useState, useCallback } from "react";
import { toast } from "sonner";
import { MembersService } from "../service";
import type { VendorMemberWithUser, CreateMemberInput, UpdateMemberInput, MemberRole } from "../types";

interface UseMembersReturn {
    members: VendorMemberWithUser[];
    currentUserRole: MemberRole | null;
    loading: boolean;
    error: string | null;
    fetchMembers: () => Promise<void>;
    addMember: (data: CreateMemberInput) => Promise<boolean>;
    updateMember: (memberId: string, updates: UpdateMemberInput) => Promise<boolean>;
    removeMember: (memberId: string) => Promise<boolean>;
}

/**
 * Custom hook for members management
 */
export function useMembers(): UseMembersReturn {
    const [members, setMembers] = useState<VendorMemberWithUser[]>([]);
    const [currentUserRole, setCurrentUserRole] = useState<MemberRole | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const fetchMembers = useCallback(async () => {
        try {
            setLoading(true);
            setError(null);
            const response = await MembersService.fetchMembers();
            setMembers(response.members || []);
            setCurrentUserRole(response.currentUserRole || null);
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Failed to fetch members";
            setError(message);
            toast.error(message);
        } finally {
            setLoading(false);
        }
    }, []);

    const addMember = useCallback(async (data: CreateMemberInput): Promise<boolean> => {
        try {
            setLoading(true);
            setError(null);
            const response = await MembersService.addMember(data);
            
            // Process member to ensure user is a single object
            const processedMember = {
                ...response.member,
                user: Array.isArray(response.member.user) ? response.member.user[0] : response.member.user,
            };
            
            setMembers((prev) => [...prev, processedMember]);
            
            const message = response.isNewUser
                ? "New user created and added as team member"
                : "Member added successfully";
            toast.success(message);
            return true;
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Failed to add member";
            setError(message);
            toast.error(message);
            return false;
        } finally {
            setLoading(false);
        }
    }, []);

    const updateMember = useCallback(async (memberId: string, updates: UpdateMemberInput): Promise<boolean> => {
        try {
            setLoading(true);
            setError(null);
            const member = await MembersService.updateMember(memberId, updates);
            setMembers((prev) => prev.map((m) => (m.id === memberId ? member : m)));
            toast.success("Member updated successfully");
            return true;
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Failed to update member";
            setError(message);
            toast.error(message);
            return false;
        } finally {
            setLoading(false);
        }
    }, []);

    const removeMember = useCallback(async (memberId: string): Promise<boolean> => {
        try {
            setLoading(true);
            setError(null);
            await MembersService.removeMember(memberId);
            setMembers((prev) => prev.filter((m) => m.id !== memberId));
            toast.success("Member removed successfully");
            return true;
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Failed to remove member";
            setError(message);
            toast.error(message);
            return false;
        } finally {
            setLoading(false);
        }
    }, []);

    return {
        members,
        currentUserRole,
        loading,
        error,
        fetchMembers,
        addMember,
        updateMember,
        removeMember,
    };
}
