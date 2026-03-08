/**
 * Session Timeout Warning Modal
 * Warns users before their session expires
 */

"use client";

import * as React from "react";

interface SessionTimeoutModalProps {
  open: boolean;
  secondsRemaining: number;
  onExtend: () => void;
  onLogout: () => void;
}

export function SessionTimeoutModal({
  open,
  secondsRemaining,
  onExtend,
  onLogout,
}: SessionTimeoutModalProps) {
  const [countdown, setCountdown] = React.useState(secondsRemaining);

  React.useEffect(() => {
    if (open) {
      setCountdown(secondsRemaining);
      const interval = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(interval);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => clearInterval(interval);
    }
  }, [open, secondsRemaining]);

  if (!open) return null;

  const minutes = Math.floor(countdown / 60);
  const seconds = countdown % 60;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div
        className="w-full max-w-md p-6 rounded-2xl"
        style={{
          background: "var(--admin-bg-card)",
          boxShadow: "var(--admin-shadow-lg)",
        }}
      >
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full mb-4" style={{ background: "var(--admin-warning-light)" }}>
            <svg className="w-8 h-8" style={{ color: "var(--admin-warning)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h2 className="text-xl font-bold mb-2" style={{ color: "var(--admin-text)" }}>
            Session Expiring Soon
          </h2>
          <p className="text-sm mb-4" style={{ color: "var(--admin-text-muted)" }}>
            Your session will expire in{" "}
            <span className="font-semibold" style={{ color: "var(--admin-warning)" }}>
              {minutes}:{seconds.toString().padStart(2, "0")}
            </span>
          </p>
          <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
            Click "Stay Logged In" to extend your session
          </p>
        </div>

        <div className="flex gap-3">
          <button
            onClick={onLogout}
            className="flex-1 py-2.5 px-4 rounded-lg font-medium border transition-colors"
            style={{
              borderColor: "var(--admin-border)",
              color: "var(--admin-text)",
              background: "transparent",
            }}
          >
            Logout
          </button>
          <button
            onClick={onExtend}
            className="flex-1 py-2.5 px-4 rounded-lg font-medium text-white transition-colors"
            style={{ background: "var(--admin-secondary)" }}
          >
            Stay Logged In
          </button>
        </div>
      </div>
    </div>
  );
}
