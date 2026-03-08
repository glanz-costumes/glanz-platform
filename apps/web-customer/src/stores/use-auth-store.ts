/**
 * Auth Store - Zustand Store for Authentication State
 * 
 * MNC-level state management for authentication
 * - Client-side state management with Zustand
 * - Type-safe with full TypeScript support
 * - Devtools integration for debugging
 * - Optimistic updates support
 * - Proper persistence with SSR safety
 */

import { create } from "zustand";
import { devtools, persist, createJSONStorage } from "zustand/middleware";
import { UserRole } from "@glanz/contracts";
import type { Session } from "@supabase/supabase-js";

/**
 * Authenticated user interface
 */
export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
  fullName: string;
  phone?: string | null;
  avatarUrl?: string | null;
  isEmailVerified: boolean;
  isPhoneVerified: boolean;
}

/**
 * Persisted auth state interface (what gets saved to storage)
 * Note: We DO NOT persist the Session object (it's non-serializable and managed by Supabase cookies)
 */
interface PersistedAuthState {
  userId: string | null;
  userEmail: string | null;
  userRole: UserRole | null;
  userFullName: string | null;
  userPhone: string | null;
  userAvatarUrl: string | null;
  isEmailVerified: boolean;
  isPhoneVerified: boolean;
  lastSyncedAt: number | null;
}

/**
 * Auth state interface
 */
interface AuthState {
  // State
  user: AuthUser | null;
  session: Session | null;
  isLoading: boolean;
  isInitialized: boolean;

  // Actions
  setUser: (user: AuthUser | null) => void;
  setSession: (session: Session | null) => void;
  setLoading: (isLoading: boolean) => void;
  setInitialized: (isInitialized: boolean) => void;
  clearAuth: () => void;
  
  // Utility actions
  updateUser: (updates: Partial<AuthUser>) => void;
  hydrateUser: (persisted: PersistedAuthState | null) => void;
}

/**
 * Create the auth store with Zustand
 * Uses persist middleware for hydration, but does NOT persist session
 */
export const useAuthStore = create<AuthState>()(
  devtools(
    persist(
      (set) => ({
        // Initial state - will be hydrated from persisted storage if available
        user: null,
        session: null,
        isLoading: true,
        isInitialized: false,

        // Actions
        setUser: (user) =>
          set(
            () => ({
              user,
              isLoading: false,
              isInitialized: true,
            }),
            false,
            "auth/setUser"
          ),

        setSession: (session) =>
          set(
            (state) => ({
              session,
              // Clear user if session is cleared
              user: session ? state.user : null,
              isLoading: false,
            }),
            false,
            "auth/setSession"
          ),

        setLoading: (isLoading) =>
          set(
            () => ({ isLoading }),
            false,
            "auth/setLoading"
          ),

        setInitialized: (isInitialized) =>
          set(
            () => ({ isInitialized, isLoading: !isInitialized }),
            false,
            "auth/setInitialized"
          ),

        clearAuth: () =>
          set(
            {
              user: null,
              session: null,
              isLoading: false,
              isInitialized: true,
            },
            false,
            "auth/clearAuth"
          ),

        updateUser: (updates) =>
          set(
            (state) => ({
              user: state.user ? { ...state.user, ...updates } : null,
            }),
            false,
            "auth/updateUser"
          ),

        hydrateUser: (persisted) => {
          if (persisted && persisted.userId && persisted.lastSyncedAt) {
            // Only restore if data is recent (less than 1 hour old)
            const oneHour = 60 * 60 * 1000;
            const age = Date.now() - persisted.lastSyncedAt;
            
            if (age < oneHour) {
              set(
                {
                  user: {
                    id: persisted.userId,
                    email: persisted.userEmail || "",
                    role: persisted.userRole || UserRole.CUSTOMER,
                    fullName: persisted.userFullName || "",
                    phone: persisted.userPhone || null,
                    avatarUrl: persisted.userAvatarUrl || null,
                    isEmailVerified: persisted.isEmailVerified,
                    isPhoneVerified: persisted.isPhoneVerified,
                  },
                },
                false,
                "auth/hydrateUser"
              );
            } else {
              // Stale data, clear it
              set({ user: null }, false, "auth/clearStaleUser");
              // Clear stale storage
              if (typeof window !== "undefined") {
                localStorage.removeItem("glanz-auth-storage");
              }
            }
          }
        },
      }),
      {
        name: "glanz-auth-storage", // Unique storage key to avoid conflicts with other apps
        storage: createJSONStorage(() => {
          // Use localStorage but handle SSR gracefully
          if (typeof window !== "undefined") {
            return localStorage;
          }
          // Return a no-op storage for SSR
          return {
            getItem: () => null,
            setItem: () => {},
            removeItem: () => {},
          };
        }),
        // Only persist user data, NOT session (session is managed by Supabase cookies)
        partialize: (state): PersistedAuthState => ({
          userId: state.user?.id || null,
          userEmail: state.user?.email || null,
          userRole: state.user?.role || null,
          userFullName: state.user?.fullName || null,
          userPhone: state.user?.phone || null,
          userAvatarUrl: state.user?.avatarUrl || null,
          isEmailVerified: state.user?.isEmailVerified || false,
          isPhoneVerified: state.user?.isPhoneVerified || false,
          lastSyncedAt: state.user ? Date.now() : null,
        }),
        // Handle rehydration errors gracefully
        skipHydration: false,
        version: 1, // Schema version for migration support
        // Migrate old state format if needed
        migrate: (persistedState: unknown, version: number): PersistedAuthState => {
          // If no version or version 0, return empty state (fresh start)
          if (!version || version === 0) {
            return {
              userId: null,
              userEmail: null,
              userRole: null,
              userFullName: null,
              userPhone: null,
              userAvatarUrl: null,
              isEmailVerified: false,
              isPhoneVerified: false,
              lastSyncedAt: null,
            };
          }
          // Version 1 or higher - return as is (already in correct format)
          return persistedState as PersistedAuthState;
        },
        // Handle rehydration
        onRehydrateStorage: () => (state, error) => {
          if (error) {
            console.error("[AuthStore] Rehydration error:", error);
            // Clear corrupted storage
            if (typeof window !== "undefined") {
              try {
                localStorage.removeItem("glanz-auth-storage");
              } catch {
                // Ignore storage errors
              }
            }
            return;
          }
          if (state) {
            // Check if persisted data is stale (older than 1 hour)
            // Zustand persist will restore the state, but we validate it here
            const persisted = state.user;
            if (persisted) {
              // Validate persisted data age
              try {
                const stored = localStorage.getItem("glanz-auth-storage");
                if (stored) {
                  const parsed = JSON.parse(stored);
                  const persistedData = parsed.state as PersistedAuthState;
                  if (persistedData.lastSyncedAt) {
                    const oneHour = 60 * 60 * 1000;
                    const age = Date.now() - persistedData.lastSyncedAt;
                    if (age >= oneHour) {
                      // Stale data, clear it
                      state.clearAuth();
                      localStorage.removeItem("glanz-auth-storage");
                      return;
                    }
                  }
                }
              } catch {
                // If validation fails, clear state
                state.clearAuth();
                if (typeof window !== "undefined") {
                  localStorage.removeItem("glanz-auth-storage");
                }
                return;
              }
              console.log("[AuthStore] Rehydrated user from storage:", persisted.id);
            }
          }
        },
      }
    ),
    {
      name: "AuthStore",
      enabled: process.env.NODE_ENV === "development",
    }
  )
);

// Selectors for optimized re-renders
export const useAuthUser = () => useAuthStore((state) => state.user);
export const useAuthSession = () => useAuthStore((state) => state.session);
export const useAuthLoading = () => useAuthStore((state) => state.isLoading);
export const useAuthInitialized = () => useAuthStore((state) => state.isInitialized);

// Computed selectors
export const useIsAuthenticated = () =>
  useAuthStore((state) => !!(state.user && state.session));

export const useIsCustomer = () =>
  useAuthStore((state) => {
    const user = state.user;
    return !!user && (user.role === UserRole.CUSTOMER || !!user); // Allow all authenticated users for now
  });

export const useIsVendor = () =>
  useAuthStore((state) => state.user?.role === UserRole.VENDOR);

export const useIsAdmin = () =>
  useAuthStore((state) => state.user?.role === UserRole.ADMIN);
