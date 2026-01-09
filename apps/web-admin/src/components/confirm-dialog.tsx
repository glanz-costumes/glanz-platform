/**
 * Confirmation Dialog Component
 * Modal dialog for confirming destructive actions
 */

"use client";

import * as React from "react";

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
  if (!open) return null;

  const confirmColors = {
    danger: "var(--admin-error)",
    warning: "var(--admin-warning)",
    default: "var(--admin-secondary)",
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/50"
        onClick={onCancel}
      />
      
      {/* Dialog */}
      <div 
        className="relative w-full max-w-md mx-4 p-6 rounded-xl animate-in fade-in zoom-in-95 duration-200"
        style={{ background: "var(--admin-bg-card)", boxShadow: "var(--admin-shadow-lg)" }}
      >
        {/* Icon */}
        <div 
          className="w-12 h-12 mx-auto mb-4 rounded-full flex items-center justify-center"
          style={{ background: variant === "danger" ? "var(--admin-error-light)" : "var(--admin-warning-light)" }}
        >
          {variant === "danger" ? (
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke={confirmColors[variant]}>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          ) : (
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke={confirmColors[variant]}>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          )}
        </div>

        {/* Content */}
        <div className="text-center mb-6">
          <h3 className="text-lg font-semibold mb-2" style={{ color: "var(--admin-text)" }}>
            {title}
          </h3>
          <p style={{ color: "var(--admin-text-muted)" }}>
            {message}
          </p>
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 px-4 py-2.5 rounded-lg font-medium transition-colors"
            style={{ 
              background: "var(--admin-bg)",
              color: "var(--admin-text)",
              border: "1px solid var(--admin-border)"
            }}
          >
            {cancelText}
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 px-4 py-2.5 rounded-lg font-medium text-white transition-colors"
            style={{ background: confirmColors[variant] }}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}

// Hook for easier usage
export function useConfirmDialog() {
  const [state, setState] = React.useState<{
    open: boolean;
    title: string;
    message: string;
    confirmText: string;
    cancelText: string;
    variant: "danger" | "warning" | "default";
    onConfirm: () => void;
  }>({
    open: false,
    title: "",
    message: "",
    confirmText: "Confirm",
    cancelText: "Cancel",
    variant: "default",
    onConfirm: () => {},
  });

  const confirm = React.useCallback((options: {
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    variant?: "danger" | "warning" | "default";
  }): Promise<boolean> => {
    return new Promise((resolve) => {
      setState({
        open: true,
        title: options.title,
        message: options.message,
        confirmText: options.confirmText || "Confirm",
        cancelText: options.cancelText || "Cancel",
        variant: options.variant || "default",
        onConfirm: () => {
          setState(s => ({ ...s, open: false }));
          resolve(true);
        },
      });
    });
  }, []);

  const cancel = React.useCallback(() => {
    setState(s => ({ ...s, open: false }));
  }, []);

  const DialogComponent = React.useCallback(() => (
    <ConfirmDialog
      open={state.open}
      title={state.title}
      message={state.message}
      confirmText={state.confirmText}
      cancelText={state.cancelText}
      variant={state.variant}
      onConfirm={state.onConfirm}
      onCancel={cancel}
    />
  ), [state, cancel]);

  return { confirm, cancel, DialogComponent };
}
