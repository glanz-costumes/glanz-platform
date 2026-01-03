# Developer 2: Store Management Tasks

## Overview
Enable vendors to manage their store profile, business information, contact details, and branding.

---

## Phase 1: Backend API Implementation

### Task 1.1: Create Vendor Store API Route
**File:** `apps/web-vendor/src/app/api/store/route.ts`

**GET Handler:**
- Authenticate vendor (same pattern as products API)
- Get vendor_id from authenticated user
- Fetch vendor record from `vendors` table
- Return vendor data:
  - Store information (name, slug, description)
  - Business details (business_name, gst_number, pan_number)
  - Contact (email, phone, alternate_phone)
  - Address (all address fields)
  - Bank details (account_number, ifsc_code, holder_name, bank_name)
  - Branding (logo_url, banner_url)
  - Status and subscription info
- Handle 404 if vendor not found

**PUT Handler:**
- Authenticate vendor and get vendor_id
- Accept JSON body with updatable fields:
```typescript
{
  store_name?: string;
  description?: string;
  business_name?: string;
  gst_number?: string;
  pan_number?: string;
  email?: string;
  phone?: string;
  alternate_phone?: string;
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state?: string;
  pincode?: string;
  country?: string;
  bank_account_number?: string;
  bank_ifsc_code?: string;
  bank_account_holder_name?: string;
  bank_name?: string;
}
```

**Validations:**
- Store name: Required if provided, min 3 chars, max 100 chars
- Email: Valid email format
- Phone: Valid Indian phone format (10 digits, optional +91)
- GST Number: Valid GST format (15 alphanumeric, pattern: `XX1234567890X1X`)
- PAN Number: Valid PAN format (10 alphanumeric, pattern: `ABCDE1234F`)
- Pincode: 6 digits
- IFSC Code: Valid IFSC format (11 alphanumeric, pattern: `XXXX0123456`)

---

### Task 1.2: Create Store Image Upload API Route
**File:** `apps/web-vendor/src/app/api/store/upload/route.ts`

**POST Handler for Logo Upload:**
- Authenticate vendor
- Accept multipart/form-data with `file` field
- Validate file:
  - Type: image/jpeg, image/png, image/webp
  - Size: Max 5MB
- Upload to Supabase Storage:
  - Bucket: `vendor-assets`
  - Path: `vendors/{vendor_id}/logo.{ext}`
- Update vendor record `logo_url` field
- Return: `{ logo_url: string }`

**POST Handler for Banner Upload:**
- Similar to logo upload
- Banner path: `vendors/{vendor_id}/banner.{ext}`
- Update `banner_url` field
- Return: `{ banner_url: string }`

---

### Task 1.3: Create Store Zustand Store
**File:** `apps/web-vendor/src/stores/use-store-store.ts`

**State Structure:**
```typescript
interface StoreState {
  store: Vendor | null;
  loading: boolean;
  error: string | null;
}
```

**Actions:**
- `fetchStore()`: Fetch vendor store data
- `updateStore(updates)`: Update store information
- `uploadLogo(file)`: Upload logo image
- `uploadBanner(file)`: Upload banner image
- `clearError()`: Clear error state

---

## Phase 2: Frontend Pages and Components

### Task 2.1: Create Store Management Page
**File:** `apps/web-vendor/src/app/(dashboard)/dashboard/store/page.tsx`

Replace "Coming Soon" page with:

**Page Structure:**
- Header with title "My Store" and Save button
- Tabbed interface (or sections):

| Tab | Fields |
|-----|--------|
| **Basic Information** | Store Name, Store Slug (read-only), Description |
| **Business Details** | Business Name, GST Number, PAN Number |
| **Contact Information** | Email, Phone, Alternate Phone |
| **Address** | Address Line 1 & 2, City, State dropdown, Pincode, Country |
| **Bank Details** | Account Number (masked), IFSC Code, Account Holder Name, Bank Name |
| **Branding** | Logo upload, Banner upload with drag-and-drop |

**Requirements:**
- Form validation with real-time feedback
- Loading skeleton while fetching
- Error state with retry button
- Success feedback on save
- Responsive design (mobile-friendly)

---

### Task 2.2: Create Store Form Components

**Files to create:**
- `apps/web-vendor/src/components/store/logo-upload.tsx`
- `apps/web-vendor/src/components/store/banner-upload.tsx`
- `apps/web-vendor/src/components/store/store-form.tsx`

**LogoUpload Component:**
- Props: `currentLogoUrl?`, `onUpload`, `onRemove`
- Display current logo or placeholder
- Drag-and-drop zone
- Image preview, upload progress, error display

**BannerUpload Component:**
- Similar to LogoUpload
- Different aspect ratio (banner is wide)

---

### Task 2.3: Validation Utilities
**File:** `apps/web-vendor/src/lib/validation.ts`

Create validation functions:
```typescript
validateGST(gst: string): { valid: boolean; error?: string }
validatePAN(pan: string): { valid: boolean; error?: string }
validateIFSC(ifsc: string): { valid: boolean; error?: string }
validateIndianPhone(phone: string): { valid: boolean; error?: string }
validatePincode(pincode: string): { valid: boolean; error?: string }
validateEmail(email: string): { valid: boolean; error?: string }
```

**Regex Patterns:**
- GST: `/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/`
- PAN: `/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/`
- IFSC: `/^[A-Z]{4}0[A-Z0-9]{6}$/`
- Indian Phone: `/^(\+91[\-\s]?)?[0]?(91)?[789]\d{9}$/`
- Pincode: `/^[1-9][0-9]{5}$/`

---

## Phase 3: Additional Features

### Task 3.1: Store Slug Generation
- Auto-generate slug from store name
- Ensure uniqueness (append number if exists)
- Allow manual editing
- Show preview of store URL

### Task 3.2: Store Preview
- "Preview Store" button
- Opens storefront preview (if customer-facing store page exists)

---

## Checklist

- [ ] Backend API: GET store endpoint
- [ ] Backend API: PUT store endpoint
- [ ] Backend API: Image upload endpoints (logo + banner)
- [ ] Store Zustand store
- [ ] Store management page
- [ ] Form sections (basic, business, contact, address, bank, branding)
- [ ] Image upload components (logo, banner)
- [ ] Validation utilities
- [ ] Form validation (client-side)
- [ ] Responsive design
- [ ] Store slug generation
- [ ] Store preview (optional)

---

## ⚠️ Important Notes

1. **Don't touch these files** (Developer 1 is working on them):
   - `/api/orders/*`
   - `/api/analytics/*`
   - `/dashboard/orders/*`
   - `/dashboard/analytics/*`
   - `use-orders-store.ts`
   - `use-analytics-store.ts`
   - `order-*.tsx` components
   - `analytics/*.tsx` components

2. **Coordinate before modifying:**
   - `vendor-sidebar.tsx` (adding navigation link)
   - Any shared types in `@glanz/contracts`

3. **Reference existing patterns:**
   - Products API for authentication pattern
   - Existing Zustand stores for state management pattern
