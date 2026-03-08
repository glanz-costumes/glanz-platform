/**
 * Confirmation Dialog Component
 * Modal dialog for confirming destructive actions
 * Now using shadcn/ui Dialog component
 */

"use client";

import * as React from "react";
import { Trash2, AlertTriangle } from "lucide-react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ConfirmDialogProps {
    open: boolean;
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    variant?: "danger" | "warning" | "default";
    onConfirm: () => void;
    onCancel: () => void;
}

export function ConfirmDialog({
    open,
    title,
    message,
    confirmText = "Confirm",
    cancelText = "Cancel",
    variant = "default",
    onConfirm,
    onCancel,
}: ConfirmDialogProps) {
    const isDanger = variant === "danger";
    const isWarning = variant === "warning";

    return (
        <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onCancel()}>
            <DialogContent className="sm:max-w-md" showCloseButton={false}>
                <DialogHeader>
                    {/* Icon */}
                    <div className="flex justify-center mb-4">
                        <div
                            className={cn(
                                "w-12 h-12 rounded-full flex items-center justify-center",
                                isDanger && "bg-destructive/10",
                                isWarning && "bg-yellow-500/10",
                                variant === "default" && "bg-primary/10"
                            )}
                        >
                            {isDanger ? (
                                <Trash2 className={cn("w-6 h-6", isDanger && "text-destructive")} />
                            ) : (
                                <AlertTriangle
                                    className={cn(
                                        "w-6 h-6",
                                        isWarning && "text-yellow-600",
                                        variant === "default" && "text-primary"
                                    )}
                                />
                            )}
                        </div>
                    </div>
                    <DialogTitle className="text-center">{title}</DialogTitle>
                    <DialogDescription className="text-center">{message}</DialogDescription>
                </DialogHeader>
                <DialogFooter className="sm:justify-center gap-2">
                    <Button variant="outline" onClick={onCancel}>
                        {cancelText}
                    </Button>
                    <Button
                        variant={isDanger ? "destructive" : "default"}
                        onClick={onConfirm}
                    >
                        {confirmText}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
