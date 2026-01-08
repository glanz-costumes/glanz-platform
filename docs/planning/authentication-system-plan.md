# 🔐 Authentication System - Development Plan

**Phase:** Next Priority  
**Status:** Planning  
**Last Updated:** January 2025

---

## 📋 Overview

This document outlines the comprehensive plan for implementing the Authentication System across all three web applications (Customer, Vendor, Admin). The plan includes Login/Signup pages, Auth context & state management, and User account pages.

---

## 🎯 Goals

1. **Complete Authentication Flow** - Sign up, sign in, password reset, email verification
2. **Unified Auth State Management** - Consistent auth context across all apps
3. **User Account Management** - Profile pages, settings, account management
4. **Security & UX** - Secure authentication with excellent user experience
5. **Role-Based Access** - Proper role checking and route protection

---

## 📊 Current Status

### ✅ Already Implemented

#### Web Admin (`apps/web-admin`)
- ✅ Login page (`/login`)
- ✅ Auth Provider (`AuthProvider` with context)
- ✅ Protected routes (`ProtectedRoute` component)
- ✅ Role-based access control (admin only)
- ✅ Session management
- ✅ Sign out functionality

#### Web Vendor (`apps/web-vendor`)
- ✅ Login page (`/login`) with forgot password flow
- ✅ OAuth support (Google)
- ✅ OTP verification flow
- ✅ Password reset flow
- ✅ Middleware for session management
- ⚠️ **Missing:** Auth context/provider for state management
- ⚠️ **Missing:** Signup page
- ⚠️ **Missing:** User account pages

#### Web Customer (`apps/web-customer`)
- ❌ **No authentication pages**
- ❌ **No auth context/provider**
- ❌ **No protected routes**
- ❌ **No user account pages**

#### Shared Packages
- ✅ `@glanz/supabase-client` - Auth helpers (signUp, signIn, signOut, etc.)
- ✅ `@glanz/ui` - AuthGuard and RoleGuard components
- ✅ Database schema with users table and roles

---

## 🏗️ Implementation Plan

### Phase 1: Web Customer Authentication (Priority: HIGH)

**Target:** `apps/web-customer`

#### 1.1 Authentication Pages

**Pages to Create:**
- `/auth/signup` - Customer signup page
- `/auth/signin` - Customer signin page
- `/auth/verify-email` - Email verification page
- `/auth/forgot-password` - Password reset request
- `/auth/reset-password` - Password reset form
- `/auth/callback` - OAuth callback handler

**Features:**
- Email/password signup
- Email/password signin
- Google OAuth signin
- Phone OTP signin (optional)
- Email verification flow
- Password reset flow
- Form validation
- Error handling
- Loading states
- Responsive design

**Estimated Time:** 3-4 days

**Files to Create:**
```
apps/web-customer/src/app/
├── (auth)/
│   ├── signup/
│   │   └── page.tsx
│   ├── signin/
│   │   └── page.tsx
│   ├── verify-email/
│   │   └── page.tsx
│   ├── forgot-password/
│   │   └── page.tsx
│   ├── reset-password/
│   │   └── page.tsx
│   └── callback/
│       └── route.ts
└── api/
    └── auth/
        ├── signup/
        │   └── route.ts
        ├── verify-email/
        │   └── route.ts
        └── reset-password/
            └── route.ts
```

#### 1.2 Auth Context & State Management

**Components to Create:**
- `AuthProvider` - React context provider for auth state
- `useAuth` hook - Custom hook to access auth state
- `ProtectedRoute` component - Route protection wrapper
- `AuthGuard` wrapper - Higher-order component for auth

**Features:**
- User session management
- Auto-refresh session
- User profile data fetching
- Loading states
- Error handling
- Sign out functionality
- Role checking (customer role)

**Estimated Time:** 2 days

**Files to Create:**
```
apps/web-customer/src/
├── lib/
│   └── auth-provider.tsx
├── components/
│   ├── protected-route.tsx
│   └── auth-guard.tsx
└── hooks/
    └── use-auth.ts (re-export from provider)
```

#### 1.3 User Account Pages

**Pages to Create:**
- `/account` - Account dashboard/home
- `/account/profile` - Profile management
- `/account/settings` - Account settings
- `/account/security` - Security settings (password change, 2FA)
- `/account/addresses` - Address book management
- `/account/orders` - Order history (if not in separate dashboard)

**Features:**
- View/edit profile (name, email, phone, avatar)
- Change password
- Email verification status
- Phone verification status
- Address management (CRUD)
- Account deletion
- Privacy settings
- Notification preferences

**Estimated Time:** 4-5 days

**Files to Create:**
```
apps/web-customer/src/app/
└── account/
    ├── page.tsx (dashboard)
    ├── profile/
    │   └── page.tsx
    ├── settings/
    │   └── page.tsx
    ├── security/
    │   └── page.tsx
    └── addresses/
        ├── page.tsx
        └── [id]/
            └── page.tsx
```

**API Routes:**
```
apps/web-customer/src/app/api/
└── account/
    ├── profile/
    │   └── route.ts
    ├── password/
    │   └── route.ts
    └── addresses/
        ├── route.ts
        └── [id]/
            └── route.ts
```

---

### Phase 2: Web Vendor Authentication Enhancements (Priority: MEDIUM)

**Target:** `apps/web-vendor`

#### 2.1 Complete Auth Context

**Current State:** Has login page but no centralized auth context

**Components to Create:**
- `AuthProvider` - React context provider (similar to admin)
- `useAuth` hook - Custom hook
- Update existing pages to use auth context

**Features:**
- Centralized auth state
- User session management
- Vendor membership checking
- Role-based access
- Sign out functionality

**Estimated Time:** 1-2 days

**Files to Create:**
```
apps/web-vendor/src/
├── lib/
│   └── auth-provider.tsx
└── hooks/
    └── use-auth.ts
```

#### 2.2 Vendor Signup Page

**Current State:** Only login page exists

**Page to Create:**
- `/auth/signup` - Vendor signup page

**Features:**
- Email/password signup
- Business information collection
- Initial vendor record creation
- Email verification
- Redirect to onboarding after signup

**Estimated Time:** 2 days

**Files to Create:**
```
apps/web-vendor/src/app/
└── (auth)/
    └── signup/
        └── page.tsx
```

#### 2.3 Vendor Account Pages

**Pages to Create:**
- `/account` - Account dashboard
- `/account/profile` - Personal profile
- `/account/settings` - Account settings
- `/account/security` - Security settings
- `/account/members` - Team member management (if not in dashboard)

**Features:**
- Personal profile management
- Account settings
- Password change
- Email/phone verification
- Team member management (if applicable)
- Account deletion

**Estimated Time:** 3-4 days

**Files to Create:**
```
apps/web-vendor/src/app/
└── account/
    ├── page.tsx
    ├── profile/
    │   └── page.tsx
    ├── settings/
    │   └── page.tsx
    └── security/
        └── page.tsx
```

---

### Phase 3: Web Admin Enhancements (Priority: LOW)

**Target:** `apps/web-admin`

#### 3.1 Admin Account Pages

**Current State:** Has authentication but no account management pages

**Pages to Create:**
- `/account` - Account dashboard
- `/account/profile` - Profile management
- `/account/settings` - Account settings
- `/account/security` - Security settings

**Features:**
- Profile management
- Password change
- Email verification
- Account settings
- Security settings

**Estimated Time:** 2-3 days

**Files to Create:**
```
apps/web-admin/src/app/
└── (dashboard)/
    └── account/
        ├── page.tsx
        ├── profile/
        │   └── page.tsx
        ├── settings/
        │   └── page.tsx
        └── security/
            └── page.tsx
```

---

## 🎨 Design & UX Requirements

### Design Principles

1. **Consistent UI** - Use shared UI components from `@glanz/ui`
2. **Responsive Design** - Mobile-first approach
3. **Accessibility** - WCAG 2.1 AA compliance
4. **Loading States** - Clear loading indicators
5. **Error Handling** - User-friendly error messages
6. **Form Validation** - Real-time validation with helpful messages

### UI Components to Use

From `@glanz/ui`:
- `Button` - For form submissions
- `Input` - For form fields
- `Card` - For page containers
- `AuthGuard` - For route protection
- `RoleGuard` - For role-based access

### Design Patterns

1. **Auth Pages Layout**
   - Centered card layout
   - Logo/branding at top
   - Form with validation
   - Link to alternate auth pages
   - Social login buttons (where applicable)

2. **Account Pages Layout**
   - Sidebar navigation (desktop)
   - Tab navigation (mobile)
   - Form sections
   - Save/cancel actions
   - Success/error notifications

---

## 🔒 Security Requirements

### Authentication Security

1. **Password Requirements**
   - Minimum 8 characters
   - At least one uppercase letter
   - At least one lowercase letter
   - At least one number
   - At least one special character

2. **Session Management**
   - Secure HTTP-only cookies
   - Session refresh on activity
   - Auto-logout on inactivity (optional)
   - CSRF protection

3. **Email Verification**
   - Required for new signups
   - Resend verification email
   - Clear verification status

4. **Password Reset**
   - Secure token-based reset
   - Token expiration (1 hour)
   - One-time use tokens
   - Rate limiting

5. **OAuth Security**
   - PKCE flow for OAuth
   - Secure callback handling
   - State parameter validation

### Authorization Security

1. **Role-Based Access Control**
   - Verify user role on protected routes
   - Server-side role verification
   - Client-side role checking (UX only)

2. **Route Protection**
   - Middleware for route protection
   - Automatic redirects
   - Loading states during auth checks

---

## 📦 Dependencies & Integration

### Existing Packages

1. **`@glanz/supabase-client`**
   - Use `signUp`, `signIn`, `signOut` functions
   - Use `getUser`, `getSession` functions
   - Use `resetPassword` function
   - Use `signInWithOAuth` for social login

2. **`@glanz/ui`**
   - Use `AuthGuard` component
   - Use `RoleGuard` component
   - Use shared UI components

3. **`@glanz/contracts`**
   - Use `UserRole` enum
   - Use `User` type
   - Use database types

### New Dependencies (if needed)

- `react-hook-form` - Form management (if not already used)
- `zod` - Schema validation (if not already used)
- `sonner` or similar - Toast notifications

---

## 🧪 Testing Requirements

### Unit Tests

- Auth provider context
- Auth hooks
- Protected route component
- Form validation

### Integration Tests

- Signup flow
- Signin flow
- Password reset flow
- OAuth flow
- Session management

### E2E Tests

- Complete authentication flows
- Account management flows
- Route protection
- Role-based access

---

## 📅 Timeline Estimate

### Phase 1: Web Customer (9-11 days)
- Authentication Pages: 3-4 days
- Auth Context: 2 days
- User Account Pages: 4-5 days

### Phase 2: Web Vendor (6-8 days)
- Auth Context: 1-2 days
- Signup Page: 2 days
- Account Pages: 3-4 days

### Phase 3: Web Admin (2-3 days)
- Account Pages: 2-3 days

**Total Estimated Time:** 17-22 days (~3-4 weeks)

---

## 🚀 Implementation Order

### Week 1: Customer Authentication
1. Day 1-2: Auth context & state management
2. Day 3-5: Signup & Signin pages
3. Day 6-7: Password reset & email verification

### Week 2: Customer Account Pages
1. Day 1-2: Account dashboard & profile page
2. Day 3-4: Settings & security pages
3. Day 5: Address management

### Week 3: Vendor Enhancements
1. Day 1-2: Auth context implementation
2. Day 3-4: Signup page
3. Day 5: Account pages

### Week 4: Admin & Polish
1. Day 1-2: Admin account pages
2. Day 3-4: Testing & bug fixes
3. Day 5: Documentation & cleanup

---

## 📝 Detailed Task Breakdown

### Task 1: Customer Auth Context
- [ ] Create `AuthProvider` component
- [ ] Implement session management
- [ ] Add user profile fetching
- [ ] Create `useAuth` hook
- [ ] Add loading states
- [ ] Add error handling
- [ ] Test auth context

### Task 2: Customer Signup Page
- [ ] Create signup page UI
- [ ] Add form validation
- [ ] Implement signup logic
- [ ] Add email verification flow
- [ ] Add OAuth signup option
- [ ] Add error handling
- [ ] Test signup flow

### Task 3: Customer Signin Page
- [ ] Create signin page UI
- [ ] Add form validation
- [ ] Implement signin logic
- [ ] Add OAuth signin option
- [ ] Add "Remember me" option
- [ ] Add error handling
- [ ] Test signin flow

### Task 4: Customer Password Reset
- [ ] Create forgot password page
- [ ] Create reset password page
- [ ] Implement password reset API
- [ ] Add email sending logic
- [ ] Add token validation
- [ ] Test password reset flow

### Task 5: Customer Protected Routes
- [ ] Create `ProtectedRoute` component
- [ ] Add route protection logic
- [ ] Add redirect handling
- [ ] Add loading states
- [ ] Test route protection

### Task 6: Customer Account Dashboard
- [ ] Create account dashboard page
- [ ] Add navigation sidebar
- [ ] Add account overview cards
- [ ] Add quick actions
- [ ] Test dashboard

### Task 7: Customer Profile Page
- [ ] Create profile page UI
- [ ] Add profile form
- [ ] Implement profile update API
- [ ] Add avatar upload
- [ ] Add form validation
- [ ] Test profile updates

### Task 8: Customer Settings Page
- [ ] Create settings page UI
- [ ] Add notification preferences
- [ ] Add privacy settings
- [ ] Implement settings update API
- [ ] Test settings updates

### Task 9: Customer Security Page
- [ ] Create security page UI
- [ ] Add password change form
- [ ] Add email verification status
- [ ] Add phone verification status
- [ ] Implement security APIs
- [ ] Test security features

### Task 10: Customer Address Management
- [ ] Create addresses list page
- [ ] Create add/edit address form
- [ ] Implement address CRUD API
- [ ] Add default address selection
- [ ] Test address management

### Task 11: Vendor Auth Context
- [ ] Create `AuthProvider` component
- [ ] Add vendor membership checking
- [ ] Create `useAuth` hook
- [ ] Update existing pages
- [ ] Test auth context

### Task 12: Vendor Signup Page
- [ ] Create signup page UI
- [ ] Add business information form
- [ ] Implement signup logic
- [ ] Create initial vendor record
- [ ] Add email verification
- [ ] Test signup flow

### Task 13: Vendor Account Pages
- [ ] Create account dashboard
- [ ] Create profile page
- [ ] Create settings page
- [ ] Create security page
- [ ] Implement APIs
- [ ] Test account pages

### Task 14: Admin Account Pages
- [ ] Create account dashboard
- [ ] Create profile page
- [ ] Create settings page
- [ ] Create security page
- [ ] Implement APIs
- [ ] Test account pages

---

## 🔍 Success Criteria

### Functional Requirements
- ✅ Users can sign up with email/password
- ✅ Users can sign in with email/password
- ✅ Users can sign in with OAuth (Google)
- ✅ Users can reset their password
- ✅ Users can verify their email
- ✅ Users can manage their profile
- ✅ Users can change their password
- ✅ Users can manage their addresses (customers)
- ✅ Protected routes work correctly
- ✅ Role-based access works correctly

### Non-Functional Requirements
- ✅ All pages are responsive (mobile-friendly)
- ✅ Forms have proper validation
- ✅ Error messages are user-friendly
- ✅ Loading states are clear
- ✅ Security best practices are followed
- ✅ Code is well-documented
- ✅ Tests are written and passing

---

## 📚 Documentation Requirements

### Code Documentation
- JSDoc comments for all functions
- TypeScript types for all props
- README for auth system
- API documentation

### User Documentation
- How to sign up
- How to sign in
- How to reset password
- How to manage account

---

## 🐛 Known Issues & Considerations

### Current Issues
1. Web Customer has no authentication
2. Web Vendor lacks centralized auth context
3. Web Admin lacks account management pages

### Considerations
1. **Email Templates** - Need email templates for verification and password reset
2. **Rate Limiting** - Implement rate limiting for auth endpoints
3. **Analytics** - Track auth events for analytics
4. **Multi-factor Auth** - Consider 2FA for future
5. **Social Login** - May want to add more providers (Facebook, Apple)

---

## 🎯 Next Steps After Completion

1. **Order Management** - Customer order history
2. **Wishlist** - Customer wishlist feature
3. **Reviews** - Product review system
4. **Notifications** - Email/SMS notifications
5. **Two-Factor Auth** - Enhanced security

---

## 📞 Questions & Decisions Needed

1. **Phone OTP** - Should we implement phone OTP for customer signup?
2. **Social Login** - Which providers besides Google? (Facebook, Apple)
3. **Account Deletion** - Should users be able to delete their accounts?
4. **Session Timeout** - Should we implement auto-logout on inactivity?
5. **Email Templates** - Who will design email templates?

---

**Document Status:** Ready for Implementation  
**Last Review:** January 2025  
**Next Review:** After Phase 1 completion

