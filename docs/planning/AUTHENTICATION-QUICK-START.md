# 🔐 Authentication System - Quick Start Guide

**Quick reference for implementing the Authentication System**

---

## 📋 What Needs to Be Built

### Web Customer (Priority 1)
- ✅ Auth context & state management
- ✅ Login/Signup pages
- ✅ Password reset flow
- ✅ Email verification
- ✅ User account pages (profile, settings, security, addresses)

### Web Vendor (Priority 2)
- ✅ Complete auth context
- ✅ Signup page
- ✅ Account pages

### Web Admin (Priority 3)
- ✅ Account pages

---

## 🚀 Implementation Order

### Week 1: Customer Auth Foundation
1. **Day 1-2:** Auth Context (`apps/web-customer/src/lib/auth-provider.tsx`)
2. **Day 3-5:** Signup & Signin Pages
3. **Day 6-7:** Password Reset & Email Verification

### Week 2: Customer Account Pages
1. **Day 1-2:** Account Dashboard & Profile
2. **Day 3-4:** Settings & Security
3. **Day 5:** Address Management

### Week 3: Vendor Enhancements
1. **Day 1-2:** Auth Context
2. **Day 3-4:** Signup Page
3. **Day 5:** Account Pages

### Week 4: Admin & Polish
1. **Day 1-2:** Admin Account Pages
2. **Day 3-4:** Testing & Bug Fixes
3. **Day 5:** Documentation

---

## 📁 Key Files to Create

### Customer App
```
apps/web-customer/src/
├── lib/
│   └── auth-provider.tsx          # Auth context
├── components/
│   └── protected-route.tsx        # Route protection
└── app/
    ├── (auth)/
    │   ├── signup/page.tsx
    │   ├── signin/page.tsx
    │   ├── forgot-password/page.tsx
    │   ├── reset-password/page.tsx
    │   └── verify-email/page.tsx
    └── account/
        ├── page.tsx
        ├── profile/page.tsx
        ├── settings/page.tsx
        ├── security/page.tsx
        └── addresses/
            ├── page.tsx
            └── [id]/page.tsx
```

### Vendor App
```
apps/web-vendor/src/
├── lib/
│   └── auth-provider.tsx          # Auth context
└── app/
    ├── (auth)/
    │   └── signup/page.tsx
    └── account/
        ├── page.tsx
        ├── profile/page.tsx
        ├── settings/page.tsx
        └── security/page.tsx
```

### Admin App
```
apps/web-admin/src/app/(dashboard)/
└── account/
    ├── page.tsx
    ├── profile/page.tsx
    ├── settings/page.tsx
    └── security/page.tsx
```

---

## 🛠 Tools & Packages to Use

### Existing Packages
- `@glanz/supabase-client` - Auth functions (signUp, signIn, signOut, etc.)
- `@glanz/ui` - UI components (Button, Input, AuthGuard, RoleGuard)
- `@glanz/contracts` - Types (UserRole, User, etc.)

### Functions from `@glanz/supabase-client`
```typescript
import {
  createBrowserClient,
  signUp,
  signIn,
  signOut,
  signInWithOAuth,
  resetPassword,
  getUser,
  getSession,
} from "@glanz/supabase-client";
```

### Components from `@glanz/ui`
```typescript
import { AuthGuard, RoleGuard } from "@glanz/ui";
```

---

## 📝 Quick Code Snippets

### Auth Provider Example
```typescript
// apps/web-customer/src/lib/auth-provider.tsx
import { createBrowserClient, getUser } from "@glanz/supabase-client";
import { createContext, useContext, useEffect, useState } from "react";

const AuthContext = createContext({...});

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    checkUser();
  }, []);

  const checkUser = async () => {
    const supabase = createBrowserClient();
    const { data } = await getUser(supabase);
    // ... set user state
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
```

### Protected Route Example
```typescript
// apps/web-customer/src/components/protected-route.tsx
import { useAuth } from "@/lib/auth-provider";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export function ProtectedRoute({ children }) {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !user) {
      router.push("/auth/signin");
    }
  }, [user, isLoading, router]);

  if (isLoading) return <div>Loading...</div>;
  if (!user) return null;

  return <>{children}</>;
}
```

### Signup Page Example
```typescript
// apps/web-customer/src/app/(auth)/signup/page.tsx
"use client";

import { signUp } from "@glanz/supabase-client";
import { useState } from "react";

export default function SignupPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    const supabase = createBrowserClient();
    const { data, error } = await signUp(supabase, email, password);

    if (error) {
      // Handle error
      return;
    }

    // Redirect to verify email or dashboard
  };

  return (
    <form onSubmit={handleSubmit}>
      {/* Form fields */}
    </form>
  );
}
```

---

## ✅ Testing Checklist

After each feature:
- [ ] Test signup flow
- [ ] Test signin flow
- [ ] Test password reset
- [ ] Test protected routes
- [ ] Test account pages
- [ ] Test on mobile
- [ ] Test error handling

---

## 📚 Full Documentation

- **Complete Plan:** [authentication-system-plan.md](./authentication-system-plan.md)
- **Detailed Checklist:** [authentication-checklist.md](./authentication-checklist.md)
- **Next Steps:** [next-steps.md](./next-steps.md)

---

## 🎯 Start Here

1. **Read the full plan:** [authentication-system-plan.md](./authentication-system-plan.md)
2. **Use the checklist:** [authentication-checklist.md](./authentication-checklist.md)
3. **Start with:** Customer Auth Context (`apps/web-customer/src/lib/auth-provider.tsx`)

---

**Ready to implement!** 🚀

