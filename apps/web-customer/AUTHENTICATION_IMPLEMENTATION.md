# MNC-Level Authentication Implementation

## Overview

This document describes the MNC-grade authentication system implemented for the web-customer application using Zustand and TanStack Query.

## Architecture

### State Management Strategy

- **Zustand**: Client-side state (auth store)
- **TanStack Query**: Server state (API calls, caching, refetching)
- **Supabase Auth**: Authentication backend

### Key Components

1. **Zustand Auth Store** (`src/stores/use-auth-store.ts`)
   - Manages client-side authentication state
   - Provides reactive state updates
   - Devtools integration for debugging

2. **TanStack Query Hooks** (`src/hooks/use-auth.ts`)
   - `useAuthSession()`: Fetches and caches session
   - `useAuthUser()`: Fetches and caches user profile
   - `useSignIn()`: Email/password sign in mutation
   - `useSignUp()`: Email/password sign up mutation
   - `useGoogleSignIn()`: Google OAuth sign in/sign up
   - `useSignOut()`: Sign out mutation
   - `useAuth()`: Main hook combining all auth state

3. **Providers**
   - `QueryClientProvider`: Provides React Query context
   - `AuthSync`: Syncs Supabase auth events with React Query and Zustand

## Features

✅ **Email/Password Authentication**
- Sign up with validation
- Sign in with error handling
- Password reset flow

✅ **Google OAuth**
- Single sign-in/sign-up flow
- Automatic user record creation
- Proper callback handling

✅ **State Synchronization**
- Automatic session refresh
- User profile caching
- Optimistic updates
- Race condition prevention

✅ **Error Handling**
- User-friendly error messages
- Retry logic with exponential backoff
- Graceful failure handling

✅ **Type Safety**
- Full TypeScript support
- Type-safe hooks and stores

## Usage

### Basic Auth Check

```tsx
import { useAuth } from "@/hooks/use-auth";

function MyComponent() {
  const { user, isLoading, isAuthenticated, isCustomer } = useAuth();

  if (isLoading) return <div>Loading...</div>;
  if (!isAuthenticated) return <div>Please sign in</div>;

  return <div>Welcome, {user?.fullName}</div>;
}
```

### Sign In

```tsx
import { useSignIn } from "@/hooks/use-auth";
import { toast } from "sonner";

function SignInForm() {
  const signInMutation = useSignIn();

  const handleSubmit = (e) => {
    e.preventDefault();
    signInMutation.mutate(
      { email, password },
      {
        onSuccess: () => {
          toast.success("Signed in successfully");
          router.push("/account");
        },
        onError: (error) => {
          toast.error(error.message);
        },
      }
    );
  };

  return (
    <form onSubmit={handleSubmit}>
      {/* form fields */}
      <button disabled={signInMutation.isPending}>
        {signInMutation.isPending ? "Signing in..." : "Sign In"}
      </button>
    </form>
  );
}
```

### Sign Out

```tsx
import { useSignOut } from "@/hooks/use-auth";

function SignOutButton() {
  const signOutMutation = useSignOut();

  return (
    <button
      onClick={() => signOutMutation.mutate()}
      disabled={signOutMutation.isPending}
    >
      Sign Out
    </button>
  );
}
```

### Google OAuth

```tsx
import { useGoogleSignIn } from "@/hooks/use-auth";

function GoogleSignInButton() {
  const googleSignInMutation = useGoogleSignIn();

  return (
    <button
      onClick={() => googleSignInMutation.mutate({ redirectTo: "/account" })}
      disabled={googleSignInMutation.isPending}
    >
      Continue with Google
    </button>
  );
}
```

## File Structure

```
apps/web-customer/src/
├── stores/
│   └── use-auth-store.ts          # Zustand auth store
├── hooks/
│   └── use-auth.ts                 # TanStack Query hooks
├── providers/
│   └── query-provider.tsx          # React Query provider
├── components/
│   └── auth-sync.tsx               # Auth state synchronization
├── app/
│   ├── layout.tsx                  # Root layout with providers
│   ├── auth/
│   │   ├── signin/
│   │   │   └── page.tsx            # Sign in page
│   │   └── signup/
│   │       └── page.tsx            # Sign up page
│   └── (main)/
│       └── auth/
│           └── callback/
│               └── route.ts        # OAuth callback handler
└── lib/
    └── auth-utils.ts               # Auth utility functions
```

## Benefits

1. **No Race Conditions**: Single source of truth for auth state
2. **Automatic Caching**: React Query handles caching and refetching
3. **Optimistic Updates**: Immediate UI feedback
4. **Error Recovery**: Built-in retry logic
5. **Type Safety**: Full TypeScript support
6. **Developer Experience**: Devtools for debugging
7. **Performance**: Optimized re-renders with selectors
8. **Scalability**: Easy to extend and maintain

## Migration Notes

- Old `auth-provider.tsx` can be removed (kept for now as backup)
- All components updated to use new hooks
- Routes updated to use `/auth/signin` instead of `/login`
- OAuth callback redirects to `/auth/signin` on errors

## Testing Checklist

- [x] Email/password sign up
- [x] Email/password sign in
- [x] Google OAuth sign in
- [x] Sign out
- [x] Protected routes
- [x] Session refresh
- [x] Error handling
- [x] Loading states
- [x] State synchronization

## Next Steps

1. Remove old `auth-provider.tsx` file
2. Remove duplicate `(auth)/login` page if not needed
3. Add unit tests for auth hooks
4. Add integration tests for auth flows
5. Add E2E tests for critical paths
