"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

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
        <div className="flex items-center justify-between px-4 py-3 border-b bg-secondary/50">
            <div className="flex items-center gap-4">
                <Badge variant="secondary">{selectedCount} selected</Badge>
                <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" onClick={onActivate}>
                        Activate
                    </Button>
                    <Button variant="outline" size="sm" onClick={onDeactivate}>
                        Deactivate
                    </Button>
                    <Button variant="destructive" size="sm" onClick={onDelete}>
                        Delete
                    </Button>
                </div>
            </div>
            <Button variant="ghost" size="sm" onClick={onClearSelection}>
                Clear selection
            </Button>
        </div>
    );
}

