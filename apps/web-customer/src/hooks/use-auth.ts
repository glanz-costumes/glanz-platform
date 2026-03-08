/**
 * Authentication Hooks - TanStack Query Integration
 *
 * MNC-level authentication hooks using TanStack Query for server state
 * and Zustand for client state management.
 *
 * Features:
 * - Automatic caching and refetching
 * - Optimistic updates
 * - Error handling
 * - Loading states
 * - Type safety
 */

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createBrowserClient } from "@glanz/supabase-client";
import { signIn, signUp, signInWithOAuth, signOut as supabaseSignOut } from "@glanz/supabase-client";
import { useAuthStore, type AuthUser } from "@/stores/use-auth-store";
import { useCartStore } from "@/stores/use-cart-store";
import { useWishlistStore } from "@/stores/use-wishlist-store";
import { pollForUserRecord, ensureUserRecord } from "@/lib/auth-utils";
import { UserRole } from "@glanz/contracts";
import type { Session } from "@supabase/supabase-js";
import { queryKeys } from "@/lib/query-keys";


/**
 * Transform database user to AuthUser type
 */
interface UserData {
    id: string;
    email: string;
    role: string;
    full_name: string | null;
    phone?: string | null;
    avatar_url?: string | null;
    is_email_verified: boolean;
    is_phone_verified: boolean;
}

function transformUser(userData: UserData | null): AuthUser | null {
    if (!userData) return null;

    return {
        id: userData.id,
        email: userData.email || "",
        role: (userData.role as UserRole) || UserRole.CUSTOMER,
        fullName: userData.full_name || "",
        phone: userData.phone || null,
        avatarUrl: userData.avatar_url || null,
        isEmailVerified: userData.is_email_verified || false,
        isPhoneVerified: userData.is_phone_verified || false,
    };
}

/**
 * Hook to get the current session
 */
export function useAuthSession() {
    const { setSession, setLoading } = useAuthStore();

    return useQuery({
        queryKey: queryKeys.auth.session(),
        queryFn: async (): Promise<Session | null> => {
            try {
                setLoading(true);
                const supabase = createBrowserClient();
                const { data: { user }, error: userError } = await supabase.auth.getUser();
                const { data: { session } } = await supabase.auth.getSession();

                if (userError || !user) {
                    // console.error("[Auth] Session check error:", userError);
                    setSession(null);
                    useCartStore.getState().reset();
                    useWishlistStore.getState().reset();
                    return null;
                }

                setSession(session);
                if (!session) {
                    useCartStore.getState().reset();
                    useWishlistStore.getState().reset();
                }
                return session;
            } catch (error) {
                setSession(null);
                useCartStore.getState().reset();
                useWishlistStore.getState().reset();
                throw error;
            } finally {
                setLoading(false);
            }
        },
        staleTime: 1000 * 60 * 5, // 5 minutes
        gcTime: 1000 * 60 * 10, // 10 minutes (formerly cacheTime)
        retry: (failureCount, error: unknown) => {
            // Don't retry on auth errors (401, 403) - session is invalid
            const errorStatus = (error as { status?: number })?.status;
            if (errorStatus === 401 || errorStatus === 403) {
                return false;
            }
            // Retry once for other errors
            return failureCount < 1;
        },
        refetchOnWindowFocus: false,
        refetchOnMount: true,
        refetchOnReconnect: true,
    });
}

/**
 * Hook to get the current user profile
 */
export function useAuthUser() {
    const { setUser, setSession, setLoading, setInitialized } = useAuthStore();
    const sessionQuery = useAuthSession();

    return useQuery({
        queryKey: queryKeys.auth.user(sessionQuery.data?.user?.id),
        queryFn: async (): Promise<AuthUser | null> => {
            const session = sessionQuery.data;

            if (!session?.user) {
                setUser(null);
                setInitialized(true);
                setLoading(false);
                return null;
            }

            try {
                setLoading(true);
                const supabase = createBrowserClient();

                // Poll for user record with exponential backoff
                let userData = await pollForUserRecord(supabase, session.user.id, {
                    maxWait: 5000,
                    interval: 200,
                    exponentialBackoff: true,
                });

                // If not found, try to ensure it exists (for OAuth users or race conditions)
                if (!userData && session.user) {
                    // console.log("[Auth] User record not found, attempting to ensure it exists...");
                    userData = await ensureUserRecord(supabase, {
                        id: session.user.id,
                        email: session.user.email || "",
                        user_metadata: session.user.user_metadata,
                        email_confirmed_at: session.user.email_confirmed_at,
                    });
                }

                // If still not found after ensure attempt, something is wrong (RLS, DB error)
                if (!userData) {
                    console.error(
                        "[Auth] Critical: User profile missing for authenticated session. Signing out to prevent loop."
                    );
                    await supabase.auth.signOut();
                    setSession(null);
                    setUser(null);
                    setInitialized(true);
                    setLoading(false);
                    return null;
                }

                const authUser = transformUser(userData);
                setUser(authUser);
                setInitialized(true);
                setLoading(false);
                return authUser;
            } catch (error) {
                // console.error("[Auth] User fetch error:", error);
                setUser(null);
                setInitialized(true);
                setLoading(false);
                return null;
            }
        },
        enabled: !!sessionQuery.data?.user && !sessionQuery.isLoading,
        staleTime: 1000 * 60 * 5, // 5 minutes
        gcTime: 1000 * 60 * 10, // 10 minutes
        retry: (failureCount, error: unknown) => {
            // Don't retry on auth errors (401, 403) - session is invalid
            const errorStatus = (error as { status?: number })?.status;
            if (errorStatus === 401 || errorStatus === 403) {
                return false;
            }
            // Retry up to 2 times for other errors
            return failureCount < 2;
        },
        refetchOnWindowFocus: false,
    });
}

/**
 * Hook for email/password sign in
 */
export function useSignIn() {
    const queryClient = useQueryClient();
    const { setLoading } = useAuthStore();

    return useMutation({
        mutationFn: async ({
            email,
            password,
        }: {
            email: string;
            password: string;
        }): Promise<{ user: AuthUser; session: Session }> => {
            setLoading(true);
            const supabase = createBrowserClient();
            const trimmedEmail = email.trim().toLowerCase();

            // Sign in with Supabase
            const { data: authData, error } = await signIn(supabase, trimmedEmail, password);

            if (error) {
                throw error;
            }

            if (!authData?.user) {
                throw new Error("Authentication failed");
            }

            // Wait for user record (database triggers might be delayed)
            const userData = await pollForUserRecord(supabase, authData.user.id, {
                maxWait: 3000,
                interval: 200,
                exponentialBackoff: true,
            });

            if (!userData) {
                // User record doesn't exist - this shouldn't happen on login
                await supabase.auth.signOut();
                throw new Error("Account not found. Please sign up first.");
            }

            // Verify user is a customer (or allow all authenticated users)
            // You can enforce strict role checking here if needed
            const authUser = transformUser(userData);

            if (!authUser) {
                await supabase.auth.signOut();
                throw new Error("Failed to load user profile");
            }

            // Invalidate and refetch auth queries
            await queryClient.invalidateQueries({ queryKey: queryKeys.auth.all });
            await queryClient.refetchQueries({ queryKey: queryKeys.auth.all });

            return { user: authUser, session: authData.session! };
        },
        onError: (error: unknown) => {
            // console.error("[Auth] Sign in error:", error);
            setLoading(false);
        },
        onSuccess: () => {
            setLoading(false);
        },
    });
}

/**
 * Hook for email/password sign up
 */
export function useSignUp() {
    const queryClient = useQueryClient();
    const { setLoading } = useAuthStore();

    return useMutation({
        mutationFn: async ({
            email,
            password,
            fullName,
        }: {
            email: string;
            password: string;
            fullName: string;
        }): Promise<{
            user: AuthUser | null;
            session: Session | null;
            requiresEmailVerification: boolean;
        }> => {
            setLoading(true);
            const supabase = createBrowserClient();
            const trimmedEmail = email.trim().toLowerCase();

            // Sign up with Supabase
            const { data: authData, error } = await signUp(supabase, trimmedEmail, password, {
                full_name: fullName,
            });

            if (error) {
                throw error;
            }

            if (!authData?.user) {
                throw new Error("Account creation failed");
            }

            // Poll for user record (database trigger should create it)
            let userData = await pollForUserRecord(supabase, authData.user.id, {
                maxWait: 5000,
                interval: 200,
                exponentialBackoff: true,
            });

            // If still not found, try to ensure it exists (for cases where trigger hasn't run)
            if (!userData && authData.user) {
                // console.log("[Auth] User record not found after signup, attempting to create...");
                userData = await ensureUserRecord(supabase, {
                    id: authData.user.id,
                    email: authData.user.email || "",
                    user_metadata: authData.user.user_metadata,
                    email_confirmed_at: authData.user.email_confirmed_at,
                });
            }

            const authUser = userData ? transformUser(userData) : null;

            // Determine if email verification is required
            // If no session and email not confirmed, verification is required
            // OR if Supabase requires email confirmation (config setting)
            const requiresEmailVerification =
                !authData.session && !authData.user.email_confirmed_at && authData.user.identities?.length === 0; // Supabase returns empty identities when email confirmation is required

            // Invalidate auth queries to refresh state
            if (authData.session) {
                await queryClient.invalidateQueries({ queryKey: queryKeys.auth.all });
            }

            return {
                user: authUser,
                session: authData.session,
                requiresEmailVerification,
            };
        },
        onError: (error: unknown) => {
            // console.error("[Auth] Sign up error:", error);
            setLoading(false);
        },
        onSuccess: () => {
            setLoading(false);
        },
    });
}

/**
 * Hook for Google OAuth sign in/sign up
 */
export function useGoogleSignIn() {
    const { setLoading } = useAuthStore();

    return useMutation({
        mutationFn: async ({ redirectTo }: { redirectTo?: string }): Promise<void> => {
            setLoading(true);
            const supabase = createBrowserClient();
            const redirectUrl = redirectTo
                ? `${window.location.origin}/auth/callback?redirect=${encodeURIComponent(redirectTo)}`
                : `${window.location.origin}/auth/callback`;

            const { data, error } = await signInWithOAuth(supabase, "google", redirectUrl);

            if (error) {
                throw error;
            }

            if (!data?.url) {
                throw new Error("Failed to initiate Google sign in");
            }

            // Redirect to Google OAuth URL
            window.location.href = data.url;
        },
        onError: (error: unknown) => {
            // console.error("[Auth] Google sign in error:", error);
            setLoading(false);
        },
    });
}

/**
 * Hook for sign out
 */
export function useSignOut() {
    const queryClient = useQueryClient();
    const { clearAuth } = useAuthStore();

    return useMutation({
        mutationFn: async (): Promise<void> => {
            const supabase = createBrowserClient();
            const { error } = await supabaseSignOut(supabase);

            if (error) {
                throw error;
            }
        },
        onSuccess: () => {
            clearAuth();
            useCartStore.getState().reset();
            useWishlistStore.getState().reset();
            queryClient.clear(); // Clear all queries
        },
        onError: (error: unknown) => {
            // console.error("[Auth] Sign out error:", error);
            // Still clear local state even if sign out fails
            clearAuth();
            useCartStore.getState().reset();
            useWishlistStore.getState().reset();
            queryClient.clear();
        },
    });
}

/**
 * Main authentication hook
 * Combines all auth state and provides a clean API
 */
export function useAuth() {
    const sessionQuery = useAuthSession();
    const userQuery = useAuthUser();
    const store = useAuthStore();
    const signOutMutation = useSignOut();

    // Combine loading states
    // isLoading should be true if:
    // 1. The store is explicitly loading
    // 2. The session query is loading (first time)
    // 3. We have a session but the user profile is still loading and hasn't been initialized in store
    const isLoading = 
        store.isLoading || 
        sessionQuery.isLoading || 
        (!!sessionQuery.data?.user && userQuery.isLoading && !store.user);

    // Computed values
    const isAuthenticated = !!(store.user && store.session);
    const isCustomer = !!(store.user && (store.user.role === UserRole.CUSTOMER || !!store.user));
    const isVendor = store.user?.role === UserRole.VENDOR;
    const isAdmin = store.user?.role === UserRole.ADMIN;

    return {
        // State
        user: store.user,
        session: store.session,
        isLoading,
        isInitialized: store.isInitialized,

        // Computed
        isAuthenticated,
        isCustomer,
        isVendor,
        isAdmin,

        // Actions
        signOut: () => signOutMutation.mutate(),

        // Query status
        isSessionLoading: sessionQuery.isLoading,
        isUserLoading: userQuery.isLoading,
        sessionError: sessionQuery.error,
        userError: userQuery.error,

        // Refresh
        refetch: () => {
            sessionQuery.refetch();
            userQuery.refetch();
        },
    };
}
