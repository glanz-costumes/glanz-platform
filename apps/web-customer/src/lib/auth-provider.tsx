/**
 * Auth Provider - Client-side authentication state management for Customer App
 */

"use client";

import * as React from "react";
import { createBrowserClient, getUser } from "@glanz/supabase-client";
import { UserRole } from "@glanz/contracts";
import { useCartStore } from "@/stores/use-cart-store";

interface AuthUser {
    id: string;
    email: string;
    role: UserRole;
    fullName: string;
    phone?: string | null;
    avatarUrl?: string | null;
    isEmailVerified: boolean;
    isPhoneVerified: boolean;
}

interface AuthContextType {
    user: AuthUser | null;
    isLoading: boolean;
    isCustomer: boolean;
    signOut: () => Promise<void>;
}

const AuthContext = React.createContext<AuthContextType>({
    user: null,
    isLoading: true,
    isCustomer: false,
    signOut: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = React.useState<AuthUser | null>(null);
    const [isLoading, setIsLoading] = React.useState(true);

    const checkUser = React.useCallback(async () => {
        let timeoutId: NodeJS.Timeout | null = null;

        try {
            setIsLoading(true);
            const supabase = createBrowserClient();

            // Set a maximum timeout to prevent infinite loading
            timeoutId = setTimeout(() => {
                console.warn("Auth check taking too long, setting loading to false");
                setIsLoading(false);
            }, 5000); // Max 5 seconds

            const { data: userData, error: userError } = await getUser(supabase);

            if (timeoutId) clearTimeout(timeoutId);

            if (userError || !userData?.user) {
                setUser(null);
                setIsLoading(false);
                return;
            }

            // Check for user record (trigger should create it quickly)
            // Use shorter retries with exponential backoff for better UX
            let profileData = null;
            let profileError = null;
            let attempts = 0;
            const maxAttempts = 3; // Reduced from 5 to 3
            const delays = [300, 700, 1000]; // Shorter delays: 300ms, 700ms, 1000ms

            while (attempts < maxAttempts && !profileData) {
                const result = await supabase
                    .from("users")
                    .select("id, email, role, full_name, phone, avatar_url, is_email_verified, is_phone_verified")
                    .eq("id", userData.user.id)
                    .maybeSingle();

                profileData = result.data;
                profileError = result.error;

                if (profileData) {
                    break;
                }

                // Wait before retrying with exponential backoff (only if not the last attempt)
                if (attempts < maxAttempts - 1) {
                    await new Promise((resolve) => setTimeout(resolve, delays[attempts]));
                }
                attempts++;
            }

            if (profileError || !profileData) {
                // User record doesn't exist - this could be:
                // 1. New OAuth user and trigger hasn't created record yet
                // 2. User record was deleted
                // 3. RLS policy issue
                console.warn("User profile not found. Auth user exists but profile doesn't:", {
                    authUserId: userData.user.id,
                    error: profileError,
                });

                // Set user to null and stop loading - don't block UI
                // The trigger should create it, and user can refresh if needed
                setUser(null);
                setIsLoading(false);

                // Schedule a background retry after a longer delay (non-blocking)
                // Only retry once to avoid infinite loops
                // const retryTimeout = setTimeout(async () => {
                //     try {
                //         const retryResult = await supabase
                //             .from("users")
                //             .select("id, email, role, full_name, phone, avatar_url, is_email_verified, is_phone_verified")
                //             .eq("id", userData.user?.id || "")
                //             .maybeSingle();

                //         if (retryResult.data && retryResult.data.role === UserRole.CUSTOMER) {
                //             // User record found - update state
                //             setUser({
                //                 id: retryResult.data.id,
                //                 email: retryResult.data.email,
                //                 role: retryResult.data.role as UserRole,
                //                 fullName: retryResult.data.full_name || "",
                //                 phone: retryResult.data.phone,
                //                 avatarUrl: retryResult.data.avatar_url,
                //                 isEmailVerified: retryResult.data.is_email_verified,
                //                 isPhoneVerified: retryResult.data.is_phone_verified,
                //             });
                //         }
                //     } catch (err) {
                //         console.error("Background retry error:", err);
                //     }
                // }, 2000); // Retry after 2 seconds in background

                // Store timeout ID for cleanup (if needed)
                // Note: This is a one-time retry, so we don't need to track it

                return;
            }

            // Verify user is a customer (not vendor or admin)
            if (profileData.role !== UserRole.CUSTOMER) {
                setUser(null);
                setIsLoading(false);
                return;
            }

            setUser({
                id: profileData.id,
                email: profileData.email,
                role: profileData.role as UserRole,
                fullName: profileData.full_name || "",
                phone: profileData.phone,
                avatarUrl: profileData.avatar_url,
                isEmailVerified: profileData.is_email_verified,
                isPhoneVerified: profileData.is_phone_verified,
            });
            setIsLoading(false);
        } catch (error) {
            console.error("Auth check error:", error);
            if (timeoutId) clearTimeout(timeoutId);
            setUser(null);
            setIsLoading(false);
        }
    }, []);

    React.useEffect(() => {
        let isMounted = true;

        const initializeAuth = async () => {
            await checkUser();
        };

        initializeAuth();

        // Listen to auth state changes
        const supabase = createBrowserClient();
        const {
            data: { subscription },
        } = supabase.auth.onAuthStateChange((event, session) => {
            if (!isMounted) return;

            if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") {
                // Use setTimeout to avoid blocking signInWithPassword
                // The delay is handled inside for OAuth users
                const delay = event === "SIGNED_IN" ? 500 : 0;
                setTimeout(() => {
                    if (isMounted) {
                        checkUser();
                    }
                }, delay);
            } else if (event === "SIGNED_OUT") {
                if (isMounted) {
                    setUser(null);
                    setIsLoading(false);
                }
            }
        });

        // Cross-tab session synchronization
        // Re-check auth when tab becomes visible (user switched from another tab)
        const handleVisibilityChange = () => {
            if (document.visibilityState === "visible" && isMounted) {
                // Silently check if session changed in another tab
                checkUser();
            }
        };

        // Also check on window focus for better coverage
        const handleFocus = () => {
            if (isMounted) {
                checkUser();
            }
        };

        document.addEventListener("visibilitychange", handleVisibilityChange);
        window.addEventListener("focus", handleFocus);

        return () => {
            isMounted = false;
            subscription.unsubscribe();
            document.removeEventListener("visibilitychange", handleVisibilityChange);
            window.removeEventListener("focus", handleFocus);
        };
    }, [checkUser]);

    const signOut = async () => {
        try {
            const supabase = createBrowserClient();
            await supabase.auth.signOut();
            setUser(null);
            window.location.href = "/auth/signin";
        } catch (error) {
            console.error("Sign out error:", error);
        }
    };

    // Sync Cart on User Change
    React.useEffect(() => {
        if (user?.id) {
            useCartStore.getState().mergeLocalWithRemote();
        } else {
            // Clear cart on logout to remove previous user's items
            useCartStore.setState({ items: [] });
        }
    }, [user?.id]);

    return (
        <AuthContext.Provider
            value={{
                user,
                isLoading,
                isCustomer: user?.role === UserRole.CUSTOMER,
                signOut,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    return React.useContext(AuthContext);
}
