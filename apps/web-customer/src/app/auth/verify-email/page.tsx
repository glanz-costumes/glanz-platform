/**
 * Email Verification Page
 * Displays verification status and allows resending verification email
 */

"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createBrowserClient } from "@glanz/supabase-client";

export default function VerifyEmailPage() {
    const router = useRouter();
    const [isVerified, setIsVerified] = React.useState(false);
    const [isChecking, setIsChecking] = React.useState(true);
    const [isResending, setIsResending] = React.useState(false);
    const [email, setEmail] = React.useState<string | null>(null);

    React.useEffect(() => {
        checkVerificationStatus();
    }, []);

    const checkVerificationStatus = async () => {
        try {
            setIsChecking(true);
            const supabase = createBrowserClient();

            const {
                data: { user },
            } = await supabase.auth.getUser();

            if (!user) {
                router.push("/auth/signin");
                return;
            }

            setEmail(user.email || null);

            // Check if email is verified
            if (user.email_confirmed_at) {
                setIsVerified(true);
                // Update users table
                await supabase
                    .from("users")
                    .update({ is_email_verified: true })
                    .eq("id", user.id);

                // Redirect to account after 2 seconds
                setTimeout(() => {
                    router.push("/account");
                }, 2000);
            } else {
                setIsVerified(false);
            }
        } catch (error) {
            console.error("Error checking verification status:", error);
        } finally {
            setIsChecking(false);
        }
    };

    const handleResendEmail = async () => {
        try {
            setIsResending(true);
            const supabase = createBrowserClient();

            const {
                data: { user },
            } = await supabase.auth.getUser();

            if (!user || !user.email) {
                return;
            }

            const { error } = await supabase.auth.resend({
                type: "signup",
                email: user.email,
            });

            if (error) {
                alert("Failed to resend email. Please try again.");
                return;
            }

            alert("Verification email sent! Please check your inbox.");
        } catch (error) {
            console.error("Error resending email:", error);
            alert("Failed to resend email. Please try again.");
        } finally {
            setIsResending(false);
        }
    };

    if (isChecking) {
        return (
            <div className="min-h-screen flex items-center justify-center px-4 bg-[var(--background)]">
                <div className="text-center">
                    <div className="w-12 h-12 border-4 border-gray-200 border-t-[var(--primary)] rounded-full animate-spin mx-auto"></div>
                    <p className="mt-4 text-sm text-gray-600">Checking verification status...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-[var(--background)]">
            <div className="w-full max-w-md text-center">
                {isVerified ? (
                    <>
                        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <svg
                                className="w-8 h-8 text-green-600"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M5 13l4 4L19 7"
                                />
                            </svg>
                        </div>
                        <h1 className="text-2xl font-bold text-[var(--foreground)] mb-2">Email Verified!</h1>
                        <p className="text-gray-600 mb-6">Your email has been successfully verified.</p>
                        <p className="text-sm text-gray-500">Redirecting to your account...</p>
                    </>
                ) : (
                    <>
                        <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <svg
                                className="w-8 h-8 text-blue-600"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                                />
                            </svg>
                        </div>
                        <h1 className="text-2xl font-bold text-[var(--foreground)] mb-2">Verify Your Email</h1>
                        <p className="text-gray-600 mb-4">
                            We've sent a verification email to <strong>{email}</strong>
                        </p>
                        <p className="text-sm text-gray-500 mb-6">
                            Please check your inbox and click the verification link to activate your account.
                        </p>

                        <div className="space-y-4">
                            <button
                                onClick={handleResendEmail}
                                disabled={isResending}
                                className="w-full py-3 px-4 rounded-lg font-medium text-[var(--primary)] border-2 border-[var(--primary)] bg-white hover:bg-[var(--primary)] hover:text-white disabled:opacity-60 transition-colors"
                            >
                                {isResending ? "Sending..." : "Resend Verification Email"}
                            </button>

                            <button
                                onClick={checkVerificationStatus}
                                className="w-full py-3 px-4 rounded-lg font-medium text-white bg-[var(--primary)] hover:bg-[#0320a0] transition-colors"
                            >
                                Check Verification Status
                            </button>

                            <Link
                                href="/auth/signin"
                                className="block text-sm text-[var(--primary)] hover:underline"
                            >
                                Back to Sign In
                            </Link>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}

