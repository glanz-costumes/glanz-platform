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
        <div className="flex items-center justify-between px-4 py-3 bg-blue-50 border-b border-blue-200">
            <div className="flex items-center gap-4">
                <span className="text-sm font-medium text-gray-900">{selectedCount} selected</span>
                <div className="flex items-center gap-2">
                    <button
                        onClick={onActivate}
                        className="px-3 py-1.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
                    >
                        Activate
                    </button>
                    <button
                        onClick={onDeactivate}
                        className="px-3 py-1.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
                    >
                        Deactivate
                    </button>
                    <button
                        onClick={onDelete}
                        className="px-3 py-1.5 text-sm font-medium text-red-600 bg-white border border-red-300 rounded-md hover:bg-red-50"
                    >
                        Delete
                    </button>
                </div>
            </div>
            <button
                onClick={onClearSelection}
                className="text-sm text-gray-600 hover:text-gray-900"
            >
                Clear selection
            </button>
        </div>
    );
}

