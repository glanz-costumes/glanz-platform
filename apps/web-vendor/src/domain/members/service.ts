/**
 * Members Domain - Business Logic Service
 * Handles all team member-related business operations
 */

import { apiRequest } from "@/lib/api/client";
import type { VendorMemberWithUser, CreateMemberInput, UpdateMemberInput, MembersListResponse } from "./types";

const API_BASE = "/api/members";

/**
 * Members Service
 */
export class MembersService {
    /**
     * Fetch all members
     */
    static async fetchMembers(): Promise<MembersListResponse> {
        return apiRequest<MembersListResponse>(API_BASE);
    }

    /**
     * Add new member
     */
    static async addMember(data: CreateMemberInput): Promise<{ member: VendorMemberWithUser; isNewUser: boolean }> {
        const response = await apiRequest<{ member: VendorMemberWithUser; isNewUser: boolean }>(API_BASE, {
            method: "POST",
            body: JSON.stringify(data),
        });
        return response;
    }

    /**
     * Update member
     */
    static async updateMember(memberId: string, updates: UpdateMemberInput): Promise<VendorMemberWithUser> {
        const response = await apiRequest<{ member: VendorMemberWithUser }>(`${API_BASE}/${memberId}`, {
            method: "PUT",
            body: JSON.stringify(updates),
        });
        return response.member;
    }

    /**
     * Remove member
     */
    static async removeMember(memberId: string): Promise<void> {
        await apiRequest(`${API_BASE}/${memberId}`, {
            method: "DELETE",
        });
    }
}
