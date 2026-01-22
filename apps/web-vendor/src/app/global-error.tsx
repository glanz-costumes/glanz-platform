/**
 * Global Error Boundary
 * Catches errors that occur in the root layout
 * Must be a client component and cannot use the root layout
 */

"use client";

import type { ReactNode } from 'react';

// Force dynamic rendering to prevent static generation errors
export const dynamic = 'force-dynamic';

interface GlobalErrorProps {
    error: Error & { digest?: string };
    reset: () => void;
}

export default function GlobalError({ error, reset }: GlobalErrorProps): ReactNode {
    return (
        <html lang="en">
            <body>
                <div style={{
                    minHeight: '100vh',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '20px',
                    fontFamily: 'system-ui, -apple-system, sans-serif'
                }}>
                    <div style={{
                        textAlign: 'center',
                        maxWidth: '500px'
                    }}>
                        <h1 style={{
                            fontSize: '24px',
                            fontWeight: 'bold',
                            marginBottom: '16px',
                            color: '#dc2626'
                        }}>
                            Something went wrong!
                        </h1>
                        <p style={{
                            color: '#6b7280',
                            marginBottom: '24px'
                        }}>
                            {error.message || 'An unexpected error occurred'}
                        </p>
                        <button
                            onClick={reset}
                            style={{
                                padding: '10px 20px',
                                backgroundColor: '#2563eb',
                                color: 'white',
                                border: 'none',
                                borderRadius: '6px',
                                cursor: 'pointer',
                                fontSize: '14px',
                                fontWeight: '500'
                            }}
                        >
                            Try again
                        </button>
                    </div>
                </div>
            </body>
        </html>
    );
}
