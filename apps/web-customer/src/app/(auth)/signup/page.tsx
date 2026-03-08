/**
 * Customer Signup Page
 */

"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { createBrowserClient, signInWithOAuth } from "@glanz/supabase-client";
import { toast } from "sonner";
import { Eye, EyeOff } from "lucide-react";
import { ensureUserRecord, validatePassword, isValidEmail } from "@/lib/auth-utils";

function SignupContent() {
    const router = useRouter();

    // Form state
    const [fullName, setFullName] = React.useState("");
    const [email, setEmail] = React.useState("");
    const [password, setPassword] = React.useState("");
    const [confirmPassword, setConfirmPassword] = React.useState("");

    // Loading state
    const [isLoading, setIsLoading] = React.useState(false);
    const [isGoogleLoading, setIsGoogleLoading] = React.useState(false);

    // Password visibility state
    const [showPassword, setShowPassword] = React.useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = React.useState(false);

    // Signup handler
    const handleSignup = async (e: React.FormEvent) => {
        e.preventDefault();

        // Professional validation
        if (!isValidEmail(email)) {
            toast.error("Please enter a valid email address");
            return;
        }

        if (password !== confirmPassword) {
            toast.error("Passwords do not match");
            return;
        }

        const passwordValidation = validatePassword(password);
        if (!passwordValidation.valid) {
            toast.error(passwordValidation.errors[0] || "Password does not meet requirements");
            return;
        }

        if (fullName.trim().length < 2) {
            toast.error("Full name must be at least 2 characters");
            return;
        }

        try {
            setIsLoading(true);

            const supabase = createBrowserClient();

            // Sign up with Supabase Auth
            const { data: authData, error: signUpError } = await supabase.auth.signUp({
                email,
                password,
                options: {
                    data: {
                        full_name: fullName,
                    },
                },
            });

            if (signUpError) {
                toast.error(signUpError.message || "Failed to create account");
                return;
            }

            if (!authData?.user) {
                toast.error("Failed to create account");
                return;
            }

            // Check if email confirmation is required
            if (authData.user.identities?.length === 0) {
                toast.error("An account with this email already exists");
                setIsLoading(false);
                return;
            }

            // Ensure user record exists (polls first, creates if needed)
            // This is professional - handles both trigger delay and manual creation
            const userRecord = await ensureUserRecord(supabase, {
                id: authData.user.id,
                email: authData.user.email || email,
                user_metadata: { full_name: fullName },
                email_confirmed_at: authData.user.email_confirmed_at,
            });

            // Verify user record was created before redirecting
            if (!userRecord) {
                toast.error("Account creation failed. Please try again or contact support.");
                setIsLoading(false);
                return;
            }

            toast.success("Account created successfully! Please check your email to verify your account.");

            // Small delay to ensure state is synced
            await new Promise((resolve) => setTimeout(resolve, 300));

            router.push("/login");
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "An error occurred";
            toast.error(message);
        } finally {
            setIsLoading(false);
        }
    };

    // Google sign-in handler
    const handleGoogleSignIn = async () => {
        try {
            setIsGoogleLoading(true);
            const supabase = createBrowserClient();
            const { error } = await signInWithOAuth(supabase, "google");

            if (error) {
                toast.error((error as { message?: string }).message || "Failed to sign in with Google");
            }
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "An error occurred";
            toast.error(message);
        } finally {
            setIsGoogleLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center px-4 bg-background py-12">
            <div className="w-full max-w-md p-8 rounded-2xl bg-background shadow-xl">
                {/* Header */}
                <div className="text-center mb-8">
                    <Link href="/" className="flex flex-col items-center gap-2 mb-6 group">
                        <div className="relative w-12 h-12 sm:w-16 sm:h-16 shrink-0">
                            <Image
                                src="/logo.png"
                                alt="Glanz"
                                fill
                                className="bg-transparent object-contain transition-transform group-hover:scale-110"
                                sizes="(max-width: 640px) 48px, 64px"
                                priority
                            />
                        </div>
                        <span className="font-bold font-playfair-custom text-3xl sm:text-4xl tracking-tight text-secondary">
                            GLANZ
                        </span>
                    </Link>
                    <h1 className="text-2xl font-bold text-gray-900">Create Account</h1>
                    <p className="text-gray-500 mt-2">Join us and start shopping</p>
                </div>

                {/* Form */}
                <form onSubmit={handleSignup} className="space-y-4">
                    <div>
                        <label htmlFor="fullName" className="block text-sm font-medium mb-1.5 text-gray-700">
                            Full Name
                        </label>
                        <input
                            id="fullName"
                            type="text"
                            required
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            disabled={isLoading}
                            placeholder="Enter your full name"
                            className="w-full px-4 py-3 rounded-xl border border-gray-200 outline-none transition-all focus:ring-2 focus:ring-(--primary)/20 focus:border-(--primary) text-base sm:text-sm"
                        />
                    </div>

                    <div>
                        <label htmlFor="email" className="block text-sm font-medium mb-1.5 text-gray-700">
                            Email
                        </label>
                        <input
                            id="email"
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            disabled={isLoading}
                            placeholder="Enter your email"
                            className="w-full px-4 py-3 rounded-xl border border-gray-200 outline-none transition-all focus:ring-2 focus:ring-(--primary)/20 focus:border-(--primary) text-base sm:text-sm"
                        />
                    </div>

                    <div>
                        <label htmlFor="password" className="block text-sm font-medium mb-1.5 text-gray-700">
                            Password
                        </label>
                        <div className="relative">
                            <input
                                id="password"
                                type={showPassword ? "text" : "password"}
                                required
                                minLength={8}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                disabled={isLoading}
                                placeholder="8+ chars, 1 upper, 1 lower, 1 number, 1 special"
                                className="w-full px-4 py-3 rounded-xl border border-gray-200 outline-none transition-all focus:ring-2 focus:ring-(--primary)/20 focus:border-(--primary) pr-11 text-base sm:text-sm"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
                            >
                                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                            </button>
                        </div>
                    </div>

                    <div>
                        <label htmlFor="confirmPassword" className="block text-sm font-medium mb-1.5 text-gray-700">
                            Confirm Password
                        </label>
                        <div className="relative">
                            <input
                                id="confirmPassword"
                                type={showConfirmPassword ? "text" : "password"}
                                required
                                minLength={8}
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                disabled={isLoading}
                                placeholder="Confirm your password"
                                className="w-full px-4 py-3 rounded-xl border border-gray-200 outline-none transition-all focus:ring-2 focus:ring-(--primary)/20 focus:border-(--primary) pr-11 text-base sm:text-sm"
                            />
                            <button
                                type="button"
                                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
                            >
                                {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                            </button>
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={isLoading || isGoogleLoading}
                        className="w-full py-3 cursor-pointer rounded-xl font-semibold text-white disabled:opacity-60 transition-all bg-(--primary) hover:bg-(--primary)/90 mt-2"
                    >
                        {isLoading ? "Creating account..." : "Create Account"}
                    </button>
                </form>

                {/* Divider */}
                <div className="relative my-6">
                    <div className="absolute inset-0 flex items-center">
                        <div className="w-full border-t border-gray-200" />
                    </div>
                    <div className="relative flex justify-center text-sm">
                        <span className="px-3 bg-white text-gray-500">or continue with</span>
                    </div>
                </div>

                {/* Google Sign In Button */}
                <button
                    type="button"
                    onClick={handleGoogleSignIn}
                    disabled={isLoading || isGoogleLoading}
                    className="w-full py-3 rounded-xl font-medium border border-gray-200 flex items-center justify-center gap-3 disabled:opacity-60 transition-all hover:bg-gray-50 cursor-pointer"
                >
                    {/* Google Icon */}
                    <svg width="20" height="20" viewBox="0 0 24 24">
                        <path
                            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                            fill="#4285F4"
                        />
                        <path
                            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                            fill="#34A853"
                        />
                        <path
                            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                            fill="#FBBC05"
                        />
                        <path
                            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                            fill="#EA4335"
                        />
                    </svg>
                    {isGoogleLoading ? "Signing in..." : "Google"}
                </button>

                {/* Login link */}
                <p className="mt-6 text-center text-sm text-gray-500">
                    Already have an account?{" "}
                    <Link href="/login" className="font-semibold text-(--primary) hover:underline">
                        Sign in
                    </Link>
                </p>
            </div>
        </div>
    );
}

// Loading fallback
function SignupSkeleton() {
    return (
        <div className="min-h-screen flex items-center justify-center px-4 bg-background">
            <div className="w-full max-w-md p-8 rounded-2xl bg-background shadow-xl animate-pulse">
                <div className="text-center mb-8">
                    <div className="w-16 h-16 mx-auto rounded-2xl bg-gray-200 mb-4" />
                    <div className="h-6 bg-background rounded w-32 mx-auto mb-2" />
                    <div className="h-4 bg-background rounded w-48 mx-auto" />
                </div>
                <div className="space-y-4">
                    <div className="h-12 bg-background rounded-xl" />
                    <div className="h-12 bg-background rounded-xl" />
                    <div className="h-12 bg-background rounded-xl" />
                    <div className="h-12 bg-background rounded-xl" />
                </div>
            </div>
        </div>
    );
}

export default function SignupPage() {
    return (
        <React.Suspense fallback={<SignupSkeleton />}>
            <SignupContent />
        </React.Suspense>
    );
}
