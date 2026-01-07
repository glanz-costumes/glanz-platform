"use client";

import * as React from "react";

interface BulkActionsProps {
    selectedCount: number;
    onActivate: () => void;
    onDeactivate: () => void;
    onDelete: () => void;
    onClearSelection: () => void;
}

export function BulkActions({
    selectedCount,
    onActivate,
    onDeactivate,
    onDelete,
    onClearSelection,
}: BulkActionsProps) {
    if (selectedCount === 0) return null;

    return (
        <div
            className="flex items-center justify-between px-4 py-3 border-b"
            style={{
                background: "var(--admin-secondary-light)",
                borderColor: "var(--admin-border)",
            }}
        >
            <div className="flex items-center gap-4">
                <span className="text-sm font-medium" style={{ color: "var(--admin-text)" }}>
                    {selectedCount} selected
                </span>
                <div className="flex items-center gap-2">
                    <button
                        onClick={onActivate}
                        className="px-3 py-1.5 text-sm font-medium rounded border transition-colors"
                        style={{
                            background: "var(--admin-bg-card)",
                            borderColor: "var(--admin-border)",
                            color: "var(--admin-text)",
                        }}
                        onMouseEnter={(e) => {
                            e.currentTarget.style.background = "var(--admin-bg-hover)";
                        }}
                        onMouseLeave={(e) => {
                            e.currentTarget.style.background = "var(--admin-bg-card)";
                        }}
                    >
                        Activate
                    </button>
                    <button
                        onClick={onDeactivate}
                        className="px-3 py-1.5 text-sm font-medium rounded border transition-colors"
                        style={{
                            background: "var(--admin-bg-card)",
                            borderColor: "var(--admin-border)",
                            color: "var(--admin-text)",
                        }}
                        onMouseEnter={(e) => {
                            e.currentTarget.style.background = "var(--admin-bg-hover)";
                        }}
                        onMouseLeave={(e) => {
                            e.currentTarget.style.background = "var(--admin-bg-card)";
                        }}
                    >
                        Deactivate
                    </button>
                    <button
                        onClick={onDelete}
                        className="px-3 py-1.5 text-sm font-medium rounded border transition-colors"
                        style={{
                            background: "var(--admin-bg-card)",
                            borderColor: "var(--admin-accent)",
                            color: "var(--admin-accent)",
                        }}
                        onMouseEnter={(e) => {
                            e.currentTarget.style.background = "var(--admin-accent-light)";
                        }}
                        onMouseLeave={(e) => {
                            e.currentTarget.style.background = "var(--admin-bg-card)";
                        }}
                    >
                        Delete
                    </button>
                </div>
            </div>
            <button
                onClick={onClearSelection}
                className="text-sm transition-colors hover:opacity-80"
                style={{ color: "var(--admin-text-muted)" }}
            >
                Clear selection
            </button>
        </div>
    );
}

