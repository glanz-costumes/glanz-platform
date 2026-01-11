/**
 * Email Verification Page
 * Displays verification status and allows resending verification email
 */

"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";
import { useAuth } from "@/hooks/use-auth";
import { createBrowserClient } from "@glanz/supabase-client";
import { toast } from "sonner";

function VerifyEmailContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { user, session, isLoading } = useAuth();

    const emailFromUrl = searchParams.get("email");
    const [isVerified, setIsVerified] = React.useState(false);
    const [isChecking, setIsChecking] = React.useState(true);
    const [isResending, setIsResending] = React.useState(false);
    const [email, setEmail] = React.useState<string | null>(emailFromUrl || null);

    // Get email from auth or URL
    React.useEffect(() => {
        if (!isLoading) {
            if (user?.email) {
                setEmail(user.email);
            } else if (session?.user?.email) {
                setEmail(session.user.email);
            } else if (!email && !emailFromUrl) {
                // No email available, redirect to signin
                router.push("/auth/signin");
                return;
            }
        }
    }, [user, session, isLoading, emailFromUrl, router, email]);

    React.useEffect(() => {
        if (!isLoading && (user || session)) {
            checkVerificationStatus();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isLoading, user, session]);

    const checkVerificationStatus = async () => {
        try {
            setIsChecking(true);
            const supabase = createBrowserClient();

            const {
                data: { user: authUser },
            } = await supabase.auth.getUser();

            if (!authUser) {
                router.push("/auth/signin");
                return;
            }

            setEmail(authUser.email || email || null);

            // Check if email is verified
            if (authUser.email_confirmed_at) {
                setIsVerified(true);
                // Update users table
                const { error: updateError } = await supabase
                    .from("users")
                    .update({ is_email_verified: true })
                    .eq("id", authUser.id);

                if (updateError) {
                    console.warn("Failed to update email verification status:", updateError);
                }

                toast.success("Email verified successfully!");
                // Redirect to account after 2 seconds
                setTimeout(() => {
                    router.push("/account");
                }, 2000);
            } else {
                setIsVerified(false);
            }
        } catch (error) {
            console.error("Error checking verification status:", error);
            toast.error("Failed to check verification status. Please try again.");
        } finally {
            setIsChecking(false);
        }
    };

    const handleResendEmail = async () => {
        try {
            setIsResending(true);
            const supabase = createBrowserClient();

            const {
                data: { user: authUser },
            } = await supabase.auth.getUser();

            const emailToUse = authUser?.email || email;

            if (!emailToUse) {
                toast.error("Email address not found. Please sign in again.");
                router.push("/auth/signin");
                return;
            }

            const { error } = await supabase.auth.resend({
                type: "signup",
                email: emailToUse,
            });

            if (error) {
                if (error.message?.includes("rate limit")) {
                    toast.error("Too many requests. Please wait a few minutes before resending.");
                } else {
                    toast.error("Failed to resend email. Please try again.");
                }
                return;
            }

            toast.success("Verification email sent! Please check your inbox.");
        } catch (error) {
            console.error("Error resending email:", error);
            toast.error("Failed to resend email. Please try again.");
        } finally {
            setIsResending(false);
        }
    };

    if (isLoading || isChecking) {
        return (
            <div className="min-h-screen flex items-center justify-center px-3 sm:px-4 bg-(--background)">
                <div className="text-center">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 border-4 border-gray-200 border-t-(--primary) rounded-full animate-spin mx-auto"></div>
                    <p className="mt-3 sm:mt-4 text-xs sm:text-sm text-gray-600">Checking verification status...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen flex items-center justify-center px-3 sm:px-4 py-8 sm:py-12 bg-(--background)">
            <div className="w-full max-w-md text-center">
                {isVerified ? (
                    <>
                        <div className="w-12 h-12 sm:w-16 sm:h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3 sm:mb-4">
                            <svg
                                className="w-6 h-6 sm:w-8 sm:h-8 text-green-600"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                        </div>
                        <h1 className="text-xl sm:text-2xl font-bold text-(--foreground) mb-1.5 sm:mb-2">
                            Email Verified!
                        </h1>
                        <p className="text-sm sm:text-base text-gray-600 mb-4 sm:mb-6">
                            Your email has been successfully verified.
                        </p>
                        <p className="text-xs sm:text-sm text-gray-500">Redirecting to your account...</p>
                    </>
                ) : (
                    <>
                        <div className="w-12 h-12 sm:w-16 sm:h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3 sm:mb-4">
                            <svg
                                className="w-6 h-6 sm:w-8 sm:h-8 text-blue-600"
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
                        <h1 className="text-xl sm:text-2xl font-bold text-(--foreground) mb-1.5 sm:mb-2">
                            Verify Your Email
                        </h1>
                        {email && (
                            <p className="text-sm sm:text-base text-gray-600 mb-3 sm:mb-4">
                                We&apos;ve sent a verification email to <strong>{email}</strong>
                            </p>
                        )}
                        {!email && (
                            <p className="text-sm sm:text-base text-gray-600 mb-3 sm:mb-4">
                                Please check your email inbox for the verification link.
                            </p>
                        )}
                        <p className="text-xs sm:text-sm text-gray-500 mb-4 sm:mb-6">
                            Please check your inbox and click the verification link to activate your account.
                        </p>

                        <div className="space-y-3 sm:space-y-4">
                            <button
                                onClick={handleResendEmail}
                                disabled={isResending}
                                className="w-full py-2.5 sm:py-3 px-4 rounded-lg font-medium text-xs sm:text-sm text-(--primary) border-2 border-(--primary) bg-white hover:bg-(--primary) hover:text-white disabled:opacity-60 transition-colors"
                            >
                                {isResending ? "Sending..." : "Resend Verification Email"}
                            </button>

                            <button
                                onClick={checkVerificationStatus}
                                disabled={isChecking}
                                className="w-full py-2.5 sm:py-3 px-4 rounded-lg font-medium text-xs sm:text-sm text-white bg-(--primary) hover:bg-[#0320a0] disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
                            >
                                {isChecking ? "Checking..." : "Check Verification Status"}
                            </button>

                            <Link href="/auth/signin" className="block text-xs sm:text-sm text-(--primary) hover:underline">
                                Back to Sign In
                            </Link>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}

export default function VerifyEmailPage() {
    return (
        <Suspense
            fallback={
                <div className="min-h-screen flex items-center justify-center px-3 sm:px-4 bg-(--background)">
                    <div className="text-center">
                        <div className="w-10 h-10 sm:w-12 sm:h-12 border-4 border-gray-200 border-t-(--primary) rounded-full animate-spin mx-auto"></div>
                        <p className="mt-3 sm:mt-4 text-xs sm:text-sm text-gray-600">Loading...</p>
                    </div>
                </div>
            }
        >
            <VerifyEmailContent />
        </Suspense>
    );
}
