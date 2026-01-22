"use client";

/**
 * Global Error Boundary
 *
 * This is a required component for Next.js App Router that handles
 * uncaught errors at the root level. It must include its own <html>
 * and <body> tags as it replaces the root layout when an error occurs.
 *
 * Note: This file is marked as "use client" because error boundaries
 * must be Client Components in Next.js.
 */

// Prevent static prerendering - this is required to work around a Next.js 16 bug
// where workUnitAsyncStorage throws an invariant error during static generation
export const dynamic = "force-dynamic";

export default function GlobalError({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    return (
        <html lang="en">
            <body>
                <div
                    style={{
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        justifyContent: "center",
                        minHeight: "100vh",
                        padding: "20px",
                        fontFamily:
                            "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
                        backgroundColor: "#f9fafb",
                    }}
                >
                    <div
                        style={{
                            maxWidth: "480px",
                            textAlign: "center",
                            padding: "40px",
                            backgroundColor: "#fff",
                            borderRadius: "12px",
                            boxShadow: "0 4px 6px rgba(0, 0, 0, 0.1)",
                        }}
                    >
                        <h1
                            style={{
                                fontSize: "24px",
                                fontWeight: "600",
                                color: "#dc2626",
                                marginBottom: "16px",
                            }}
                        >
                            Something went wrong!
                        </h1>
                        <p
                            style={{
                                fontSize: "16px",
                                color: "#6b7280",
                                marginBottom: "24px",
                            }}
                        >
                            An unexpected error occurred. Please try again.
                        </p>
                        {error?.digest && (
                            <p
                                style={{
                                    fontSize: "12px",
                                    color: "#9ca3af",
                                    marginBottom: "24px",
                                }}
                            >
                                Error ID: {error.digest}
                            </p>
                        )}
                        <button
                            onClick={() => reset()}
                            style={{
                                padding: "12px 24px",
                                fontSize: "14px",
                                fontWeight: "500",
                                color: "#fff",
                                backgroundColor: "#2563eb",
                                border: "none",
                                borderRadius: "8px",
                                cursor: "pointer",
                            }}
                        >
                            Try Again
                        </button>
                    </div>
                </div>
            </body>
        </html>
    );
}
