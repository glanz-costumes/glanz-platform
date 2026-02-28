/**
 * Vendor Members Page
 * Manage team members who can access this vendor account
 */

"use client";

import * as React from "react";
import { useMembersStore, MemberRole, VendorMemberWithUser } from "@/stores/use-members-store";

export default function MembersPage() {
    const { members, isLoading, currentUserRole, fetchMembers, addMember, updateMember, removeMember } = useMembersStore();

    const [showAddModal, setShowAddModal] = React.useState(false);
    const [deleteConfirmId, setDeleteConfirmId] = React.useState<string | null>(null);
    const [editingMember, setEditingMember] = React.useState<VendorMemberWithUser | null>(null);

    // Initial fetch
    React.useEffect(() => {
        fetchMembers();
    }, [fetchMembers]);

    const isOwner = currentUserRole === "owner";

    const getRoleBadgeColor = (role: MemberRole) => {
        switch (role) {
            case "owner":
                return { background: "var(--admin-secondary)", color: "#fff" };
            case "admin":
                return { background: "var(--admin-warning)", color: "#fff" };
            default:
                return { background: "var(--admin-border)", color: "var(--admin-text)" };
        }
    };

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
        });
    };

    return (
        <div>
            {/* Page Header */}
            <div className="rounded-xl border border-[var(--admin-border)] bg-[var(--admin-bg-card)] p-5 md:p-6 mb-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold" style={{ color: "var(--admin-text)" }}>
                            Team Members
                        </h1>
                        <p style={{ color: "var(--admin-text-muted)" }}>
                            Manage who can access and manage your store ({members.length} members)
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium" style={{ background: "var(--admin-secondary-light)", color: "var(--admin-secondary)" }}>
                            Your role: {currentUserRole || "member"}
                        </span>
                        {isOwner && (
                            <button
                                onClick={() => setShowAddModal(true)}
                                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg font-medium text-white"
                                style={{ background: "var(--admin-secondary)" }}
                            >
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                </svg>
                                Add Member
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* Role Info Banner */}
            {!isOwner && (
                <div
                    className="rounded-lg p-4 mb-6 flex items-center gap-3"
                    style={{ background: "var(--admin-bg)", border: "1px solid var(--admin-border)" }}
                >
                    <svg
                        className="w-5 h-5"
                        style={{ color: "var(--admin-text-muted)" }}
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                    </svg>
                    <p style={{ color: "var(--admin-text-muted)" }}>
                        Only the store owner can add, edit, or remove team members.
                    </p>
                </div>
            )}

            {/* Members List */}
            {isLoading ? (
                <div className="rounded-xl overflow-hidden border" style={{ background: "var(--admin-bg-card)", borderColor: "var(--admin-border)" }}>
                    <div className="px-6 py-4 border-b" style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}>
                        <div className="h-4 w-36 rounded animate-pulse" style={{ background: "var(--admin-border-light)" }} />
                    </div>
                    <div className="divide-y" style={{ borderColor: "var(--admin-border)" }}>
                        {Array.from({ length: 5 }).map((_, i) => (
                            <div key={i} className="px-6 py-4 flex items-center justify-between gap-4 animate-pulse">
                                <div className="flex items-center gap-3 min-w-0 flex-1">
                                    <div className="w-10 h-10 rounded-full" style={{ background: "var(--admin-border-light)" }} />
                                    <div className="space-y-2 min-w-0 flex-1">
                                        <div className="h-4 w-40 rounded" style={{ background: "var(--admin-border-light)" }} />
                                        <div className="h-3 w-52 rounded" style={{ background: "var(--admin-border-light)" }} />
                                    </div>
                                </div>
                                <div className="h-6 w-20 rounded-full" style={{ background: "var(--admin-border-light)" }} />
                                <div className="h-4 w-20 rounded" style={{ background: "var(--admin-border-light)" }} />
                            </div>
                        ))}
                    </div>
                </div>
            ) : members.length === 0 ? (
                <div
                    className="rounded-xl p-12 text-center border"
                    style={{ background: "var(--admin-bg-card)", borderColor: "var(--admin-border)" }}
                >
                    <div className="w-14 h-14 rounded-full mx-auto mb-4 flex items-center justify-center" style={{ background: "var(--admin-bg)" }}>
                        <svg
                            className="w-7 h-7"
                            style={{ color: "var(--admin-text-muted)" }}
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={1.5}
                                d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                            />
                        </svg>
                    </div>
                    <h3 className="text-lg font-semibold mb-2" style={{ color: "var(--admin-text)" }}>
                        No team members yet
                    </h3>
                    <p style={{ color: "var(--admin-text-muted)" }} className="mb-6">
                        Add team members to help manage your store
                    </p>
                    {isOwner && (
                        <button
                            onClick={() => setShowAddModal(true)}
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-white"
                            style={{ background: "var(--admin-secondary)" }}
                        >
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                            </svg>
                            Add Your First Team Member
                        </button>
                    )}
                </div>
            ) : (
                <div
                    className="rounded-xl overflow-hidden border"
                    style={{ background: "var(--admin-bg-card)", borderColor: "var(--admin-border)" }}
                >
                    <table className="w-full">
                        <thead style={{ background: "var(--admin-bg)" }}>
                            <tr>
                                <th
                                    className="px-6 py-4 text-left font-medium"
                                    style={{ color: "var(--admin-text-muted)" }}
                                >
                                    Member
                                </th>
                                <th
                                    className="px-6 py-4 text-left font-medium"
                                    style={{ color: "var(--admin-text-muted)" }}
                                >
                                    Role
                                </th>
                                <th
                                    className="px-6 py-4 text-left font-medium"
                                    style={{ color: "var(--admin-text-muted)" }}
                                >
                                    Joined
                                </th>
                                {isOwner && (
                                    <th
                                        className="px-6 py-4 text-right font-medium"
                                        style={{ color: "var(--admin-text-muted)" }}
                                    >
                                        Actions
                                    </th>
                                )}
                            </tr>
                        </thead>
                        <tbody>
                            {members.map((member) => (
                                <tr key={member.id} className="border-t" style={{ borderColor: "var(--admin-border)" }}>
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-3">
                                            <div
                                                className="w-10 h-10 rounded-full flex items-center justify-center text-white font-medium"
                                                style={{ background: "var(--admin-secondary)" }}
                                            >
                                                {member.user?.full_name?.[0]?.toUpperCase() ||
                                                    member.user?.email?.[0]?.toUpperCase() ||
                                                    "?"}
                                            </div>
                                            <div>
                                                <p className="font-medium" style={{ color: "var(--admin-text)" }}>
                                                    {member.user?.full_name || "Unknown User"}
                                                </p>
                                                <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
                                                    {member.user?.email || "No email"}
                                                </p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span
                                            className="px-3 py-1 rounded-full text-sm font-medium capitalize"
                                            style={getRoleBadgeColor(member.role)}
                                        >
                                            {member.role}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4" style={{ color: "var(--admin-text-muted)" }}>
                                        {formatDate(member.created_at)}
                                    </td>
                                    {isOwner && (
                                        <td className="px-6 py-4 text-right">
                                            {member.role !== "owner" ? (
                                                <div className="flex items-center justify-end gap-2">
                                                    <button
                                                        onClick={() => setEditingMember(member)}
                                                        className="p-2 rounded-lg hover:bg-gray-100"
                                                        style={{ color: "var(--admin-text-muted)" }}
                                                        title="Edit role"
                                                    >
                                                        <svg
                                                            className="w-4 h-4"
                                                            fill="none"
                                                            viewBox="0 0 24 24"
                                                            stroke="currentColor"
                                                        >
                                                            <path
                                                                strokeLinecap="round"
                                                                strokeLinejoin="round"
                                                                strokeWidth={2}
                                                                d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                                                            />
                                                        </svg>
                                                    </button>
                                                    <button
                                                        onClick={() => setDeleteConfirmId(member.id)}
                                                        className="p-2 rounded-lg hover:bg-red-50"
                                                        style={{ color: "var(--admin-danger)" }}
                                                        title="Remove member"
                                                    >
                                                        <svg
                                                            className="w-4 h-4"
                                                            fill="none"
                                                            viewBox="0 0 24 24"
                                                            stroke="currentColor"
                                                        >
                                                            <path
                                                                strokeLinecap="round"
                                                                strokeLinejoin="round"
                                                                strokeWidth={2}
                                                                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                                                            />
                                                        </svg>
                                                    </button>
                                                </div>
                                            ) : (
                                                <span className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
                                                    (You)
                                                </span>
                                            )}
                                        </td>
                                    )}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Add Member Modal */}
            {showAddModal && (
                <AddMemberModal
                    onClose={() => setShowAddModal(false)}
                    onAdd={async (email, role, fullName, password) => {
                        const success = await addMember(email, role, fullName, password);
                        if (success) setShowAddModal(false);
                    }}
                />
            )}

            {/* Edit Member Modal */}
            {editingMember && (
                <EditMemberModal
                    member={editingMember}
                    onClose={() => setEditingMember(null)}
                    onSave={async (updates) => {
                        const success = await updateMember(editingMember.id, updates);
                        if (success) setEditingMember(null);
                    }}
                />
            )}

            {/* Delete Confirmation Modal */}
            {deleteConfirmId && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
                    <div className="rounded-xl p-6 w-full max-w-md" style={{ background: "var(--admin-bg-card)" }}>
                        <h3 className="text-lg font-semibold mb-2" style={{ color: "var(--admin-text)" }}>
                            Remove Team Member?
                        </h3>
                        <p style={{ color: "var(--admin-text-muted)" }} className="mb-6">
                            This member will no longer have access to your store. This action cannot be undone.
                        </p>
                        <div className="flex gap-3 justify-end">
                            <button
                                onClick={() => setDeleteConfirmId(null)}
                                className="px-4 py-2 rounded-lg cursor-pointer"
                                style={{ border: "1px solid var(--admin-border)" }}
                            >
                                Cancel
                            </button>
                            <button
                                onClick={async () => {
                                    const success = await removeMember(deleteConfirmId);
                                    if (success) setDeleteConfirmId(null);
                                }}
                                className="px-4 py-2 rounded-lg text-white cursor-pointer"
                                style={{ background: "var(--admin-danger)" }}
                            >
                                Remove
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

// Add Member Modal Component
function AddMemberModal({
    onClose,
    onAdd,
}: {
    onClose: () => void;
    onAdd: (email: string, role: "admin" | "basic", fullName?: string, password?: string) => Promise<void>;
}) {
    const [email, setEmail] = React.useState("");
    const [fullName, setFullName] = React.useState("");
    const [password, setPassword] = React.useState("");
    const [role, setRole] = React.useState<"admin" | "basic">("basic");
    const [isSubmitting, setIsSubmitting] = React.useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!email.trim()) {
            return;
        }

        // Validate required fields
        if (!fullName.trim()) {
            alert("Full name is required");
            return;
        }
        if (!password || password.trim().length < 6) {
            alert("Password is required and must be at least 6 characters");
            return;
        }

        setIsSubmitting(true);
        try {
            await onAdd(
                email.trim().toLowerCase(),
                role,
                fullName.trim(),
                password.trim()
            );
        } catch (error) {
            console.error("Error adding member:", error);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="rounded-xl w-full max-w-md" style={{ background: "var(--admin-bg-card)" }}>
                {/* Header */}
                <div
                    className="flex items-center justify-between p-6 border-b"
                    style={{ borderColor: "var(--admin-border)" }}
                >
                    <h2 className="text-xl font-bold" style={{ color: "var(--admin-text)" }}>
                        Add Team Member
                    </h2>
                    <button
                        onClick={onClose}
                        className="p-2 rounded-lg cursor-pointer hover:bg-gray-100"
                        style={{ color: "var(--admin-text-muted)" }}
                    >
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    <div>
                        <label
                            htmlFor="email"
                            className="block text-sm font-medium mb-1.5"
                            style={{ color: "var(--admin-text)" }}
                        >
                            Email Address *
                        </label>
                        <input
                            id="email"
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            disabled={isSubmitting}
                            placeholder="Enter member's email"
                            className="w-full px-4 py-2.5 rounded-lg border outline-none transition-all focus:ring-2"
                            style={{
                                borderColor: "var(--admin-border)",
                                background: "var(--admin-bg)",
                            }}
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="fullName"
                            className="block text-sm font-medium mb-1.5"
                            style={{ color: "var(--admin-text)" }}
                        >
                            Full Name *
                        </label>
                        <input
                            id="fullName"
                            type="text"
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            disabled={isSubmitting}
                            placeholder="Enter full name"
                            required
                            className="w-full px-4 py-2.5 rounded-lg border outline-none transition-all focus:ring-2"
                            style={{
                                borderColor: "var(--admin-border)",
                                background: "var(--admin-bg)",
                            }}
                        />
                        <p className="text-xs mt-1" style={{ color: "var(--admin-text-muted)" }}>
                            Required for creating the user account
                        </p>
                    </div>

                    <div>
                        <label
                            htmlFor="password"
                            className="block text-sm font-medium mb-1.5"
                            style={{ color: "var(--admin-text)" }}
                        >
                            Password *
                        </label>
                        <input
                            id="password"
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            disabled={isSubmitting}
                            placeholder="Min 6 characters"
                            required
                            minLength={6}
                            className="w-full px-4 py-2.5 rounded-lg border outline-none transition-all focus:ring-2"
                            style={{
                                borderColor: "var(--admin-border)",
                                background: "var(--admin-bg)",
                            }}
                        />
                        <p className="text-xs mt-1" style={{ color: "var(--admin-text-muted)" }}>
                            Minimum 6 characters required
                        </p>
                    </div>

                    <div>
                        <label
                            htmlFor="role"
                            className="block text-sm font-medium mb-1.5"
                            style={{ color: "var(--admin-text)" }}
                        >
                            Role
                        </label>
                        <select
                            id="role"
                            value={role}
                            onChange={(e) => setRole(e.target.value as "admin" | "basic")}
                            disabled={isSubmitting}
                            className="w-full px-4 py-2.5 rounded-lg border outline-none"
                            style={{
                                borderColor: "var(--admin-border)",
                                background: "var(--admin-bg)",
                                color: "var(--admin-text)",
                            }}
                        >
                            <option value="admin">Admin - Full access (except member management)</option>
                            <option value="basic">Basic - Limited access</option>
                        </select>
                    </div>

                    {/* Footer */}
                    <div className="flex gap-3 justify-end pt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={isSubmitting}
                            className="px-4 py-2 rounded-lg cursor-pointer"
                            style={{ border: "1px solid var(--admin-border)" }}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting || !email.trim()}
                            className="px-4 py-2 rounded-lg text-white cursor-pointer disabled:opacity-60"
                            style={{ background: "var(--admin-secondary)" }}
                        >
                            {isSubmitting ? "Adding..." : "Add Member"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

// Edit Member Modal Component
function EditMemberModal({
    member,
    onClose,
    onSave,
}: {
    member: VendorMemberWithUser;
    onClose: () => void;
    onSave: (updates: { role?: "admin" | "basic"; email?: string; fullName?: string; password?: string }) => Promise<void>;
}) {
    const [email, setEmail] = React.useState(member.user?.email || "");
    const [fullName, setFullName] = React.useState(member.user?.full_name || "");
    const [password, setPassword] = React.useState("");
    const [role, setRole] = React.useState<"admin" | "basic">(member.role === "basic" ? "basic" : "admin");
    const [isSubmitting, setIsSubmitting] = React.useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        // Build updates object with only changed fields
        const updates: { role?: "admin" | "basic"; email?: string; fullName?: string; password?: string } = {};

        if (role !== member.role) {
            updates.role = role;
        }
        if (email !== member.user?.email) {
            updates.email = email;
        }
        if (fullName !== member.user?.full_name) {
            updates.fullName = fullName;
        }
        if (password) {
            updates.password = password;
        }

        // Check if anything changed
        if (Object.keys(updates).length === 0) {
            onClose();
            return;
        }

        setIsSubmitting(true);
        await onSave(updates);
        setIsSubmitting(false);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="rounded-xl w-full max-w-md" style={{ background: "var(--admin-bg-card)" }}>
                {/* Header */}
                <div
                    className="flex items-center justify-between p-6 border-b"
                    style={{ borderColor: "var(--admin-border)" }}
                >
                    <h2 className="text-xl font-bold" style={{ color: "var(--admin-text)" }}>
                        Edit Team Member
                    </h2>
                    <button
                        onClick={onClose}
                        className="p-2 rounded-lg cursor-pointer hover:bg-gray-100"
                        style={{ color: "var(--admin-text-muted)" }}
                    >
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    <div>
                        <label
                            htmlFor="edit-email"
                            className="block text-sm font-medium mb-1.5"
                            style={{ color: "var(--admin-text)" }}
                        >
                            Email Address
                        </label>
                        <input
                            id="edit-email"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            disabled={isSubmitting}
                            placeholder="Enter email"
                            className="w-full px-4 py-2.5 rounded-lg border outline-none transition-all focus:ring-2"
                            style={{
                                borderColor: "var(--admin-border)",
                                background: "var(--admin-bg)",
                            }}
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="edit-fullName"
                            className="block text-sm font-medium mb-1.5"
                            style={{ color: "var(--admin-text)" }}
                        >
                            Full Name
                        </label>
                        <input
                            id="edit-fullName"
                            type="text"
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            disabled={isSubmitting}
                            placeholder="Enter full name"
                            className="w-full px-4 py-2.5 rounded-lg border outline-none transition-all focus:ring-2"
                            style={{
                                borderColor: "var(--admin-border)",
                                background: "var(--admin-bg)",
                            }}
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="edit-password"
                            className="block text-sm font-medium mb-1.5"
                            style={{ color: "var(--admin-text)" }}
                        >
                            New Password
                        </label>
                        <input
                            id="edit-password"
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            disabled={isSubmitting}
                            placeholder="Leave empty to keep current"
                            className="w-full px-4 py-2.5 rounded-lg border outline-none transition-all focus:ring-2"
                            style={{
                                borderColor: "var(--admin-border)",
                                background: "var(--admin-bg)",
                            }}
                        />
                        <p className="text-xs mt-1" style={{ color: "var(--admin-text-muted)" }}>
                            Min 6 characters. Leave empty to keep current password.
                        </p>
                    </div>

                    <div>
                        <label
                            htmlFor="edit-role"
                            className="block text-sm font-medium mb-1.5"
                            style={{ color: "var(--admin-text)" }}
                        >
                            Role
                        </label>
                        <select
                            id="edit-role"
                            value={role}
                            onChange={(e) => setRole(e.target.value as "admin" | "basic")}
                            disabled={isSubmitting}
                            className="w-full px-4 py-2.5 rounded-lg border outline-none"
                            style={{
                                borderColor: "var(--admin-border)",
                                background: "var(--admin-bg)",
                                color: "var(--admin-text)",
                            }}
                        >
                            <option value="admin">Admin - Full access (except member management)</option>
                            <option value="basic">Basic - Limited access</option>
                        </select>
                    </div>

                    {/* Footer */}
                    <div className="flex gap-3 justify-end pt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={isSubmitting}
                            className="px-4 py-2 rounded-lg cursor-pointer"
                            style={{ border: "1px solid var(--admin-border)" }}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="px-4 py-2 rounded-lg text-white cursor-pointer disabled:opacity-60"
                            style={{ background: "var(--admin-secondary)" }}
                        >
                            {isSubmitting ? "Saving..." : "Save Changes"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
