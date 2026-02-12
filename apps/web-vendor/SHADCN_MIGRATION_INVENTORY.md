# 🎨 Shadcn/UI Migration Inventory - Web Vendor

## ✅ Setup Complete

- [x] Shadcn CLI initialized
- [x] Core components installed (18 components)
- [x] Utils file created
- [x] CSS variables configured

## 📦 Installed Components

✅ Button  
✅ Card  
✅ Dialog  
✅ Table  
✅ Input  
✅ Select  
✅ Checkbox  
✅ Label  
✅ Textarea  
✅ Badge  
✅ Skeleton  
✅ Separator  
✅ Dropdown Menu  
✅ Popover  
✅ Sheet  
✅ Tabs  
✅ Alert  
✅ Form  

## 📄 Complete Page Inventory

### 1. Dashboard Home (`/dashboard/page.tsx`)
**Current Custom Components:**
- `StatsCard` (custom card component)
- Custom buttons
- Custom cards for recent orders and quick actions

**Shadcn Replacements:**
- `StatsCard` → `Card` component
- Custom buttons → `Button` component
- Custom cards → `Card` component

**Files to Modify:**
- `src/app/(dashboard)/dashboard/page.tsx`

---

### 2. Products List (`/dashboard/products/page.tsx`)
**Current Custom Components:**
- `DropdownMenu` (custom) → `@/components/ui/dropdown-menu`
- `ProductsTable` (custom table) → `Table` component
- Custom selects → `Select` component
- Custom checkboxes → `Checkbox` component
- Custom buttons → `Button` component
- Custom modals → `Dialog` component
- Custom cards → `Card` component

**Files to Modify:**
- `src/app/(dashboard)/dashboard/products/page.tsx`
- `src/app/(dashboard)/dashboard/products/_components/products-table.tsx`
- `src/app/(dashboard)/dashboard/products/_components/products-toolbar.tsx`
- `src/app/(dashboard)/dashboard/products/_components/bulk-actions.tsx`
- `src/app/(dashboard)/dashboard/products/_components/dropdown-menu.tsx` (DELETE - replace with shadcn)
- `src/app/(dashboard)/dashboard/products/_components/stock-management-modal.tsx`

---

### 3. Products New (`/dashboard/products/new/page.tsx`)
**Current Custom Components:**
- `FormSection` (custom) → `Card` + `Form`
- Custom inputs → `Input` component
- Custom textareas → `Textarea` component
- Custom selects → `Select` component
- Custom checkboxes → `Checkbox` component
- Custom buttons → `Button` component

**Files to Modify:**
- `src/app/(dashboard)/dashboard/products/new/page.tsx`
- `src/components/products/product-form/FormSection.tsx` (refactor to use Card)

---

### 4. Products Edit (`/dashboard/products/[id]/page.tsx`)
**Current Custom Components:**
- Same as Products New page
- `FormSection` → `Card` + `Form`
- Custom inputs → `Input`, `Textarea`, `Select`
- Custom checkboxes → `Checkbox`
- Custom buttons → `Button`

**Files to Modify:**
- `src/app/(dashboard)/dashboard/products/[id]/page.tsx`

---

### 5. Orders List (`/dashboard/orders/page.tsx`)
**Current Custom Components:**
- Custom table → `Table` component
- Custom selects → `Select` component
- Custom buttons → `Button` component
- Custom badges → `Badge` component
- Custom cards → `Card` component

**Files to Modify:**
- `src/app/(dashboard)/dashboard/orders/page.tsx`

---

### 6. Orders Detail (`/dashboard/orders/[id]/page.tsx`)
**Current Custom Components:**
- Custom cards → `Card` component
- Custom buttons → `Button` component
- Custom modals → `Dialog` component
- Custom forms → `Form` component
- Custom inputs → `Input`, `Select`
- Custom badges → `Badge` component

**Files to Modify:**
- `src/app/(dashboard)/dashboard/orders/[id]/page.tsx`
- `src/components/orders/update-order-status-form.tsx`
- `src/components/orders/order-status-badge.tsx`
- `src/components/orders/order-items-list.tsx`
- `src/components/orders/order-timeline.tsx`

---

### 7. Orders Create (`/dashboard/orders/create/page.tsx`)
**Current Custom Components:**
- Custom forms → `Form` component
- Custom inputs → `Input`, `Select`
- Custom buttons → `Button` component
- Custom cards → `Card` component

**Files to Modify:**
- `src/app/(dashboard)/dashboard/orders/create/page.tsx`
- `src/components/product-picker.tsx`
- `src/components/customer-search.tsx`

---

### 8. Store Settings (`/dashboard/store/page.tsx`)
**Current Custom Components:**
- Custom form inputs → `Input`, `Textarea`
- Custom selects → `Select` component
- Custom buttons → `Button` component
- Custom cards → `Card` component (Section component)

**Files to Modify:**
- `src/app/(dashboard)/dashboard/store/page.tsx`

---

### 9. Analytics (`/dashboard/analytics/page.tsx`)
**Current Custom Components:**
- Custom cards → `Card` component
- Custom selects → `Select` component
- Custom buttons → `Button` component
- Custom stats cards → `Card` component

**Files to Modify:**
- `src/app/(dashboard)/dashboard/analytics/page.tsx`
- `src/components/analytics/revenue-chart.tsx` (keep recharts, but wrap in Card)
- `src/components/analytics/status-chart.tsx` (keep recharts, but wrap in Card)
- `src/components/analytics/product-performance-list.tsx`

---

### 10. Analytics Customers (`/dashboard/analytics/customers/page.tsx`)
**Current Custom Components:**
- Custom cards → `Card` component
- Custom tables → `Table` component
- Custom buttons → `Button` component

**Files to Modify:**
- `src/app/(dashboard)/dashboard/analytics/customers/page.tsx`

---

### 11. Members (`/dashboard/members/page.tsx`)
**Current Custom Components:**
- Custom table → `Table` component
- Custom buttons → `Button` component
- Custom modals → `Dialog` component
- Custom forms → `Form` component

**Files to Modify:**
- `src/app/(dashboard)/dashboard/members/page.tsx`

---

## 🔧 Shared Components to Migrate

### 1. Confirm Dialog (`src/components/confirm-dialog.tsx`)
**Replace with:** `Dialog` component from shadcn

**Files to Modify:**
- `src/components/confirm-dialog.tsx` (refactor to use Dialog)
- All files that import `ConfirmDialog`

---

### 2. Product Image Upload (`src/components/products/product-image-upload.tsx`)
**Enhancements:**
- Use `Button` component
- Use `Card` for container
- Use `Dialog` for image preview modal

**Files to Modify:**
- `src/components/products/product-image-upload.tsx`

---

### 3. Variant Image Upload (`src/components/products/variant-image-upload.tsx`)
**Enhancements:**
- Use `Button` component
- Use `Dialog` for image preview

**Files to Modify:**
- `src/components/products/variant-image-upload.tsx`

---

### 4. Searchable Category Select (`src/components/products/searchable-category-select.tsx`)
**Replace with:**
- `Select` component (or `Popover` + `Command` if search needed)
- `Input` for search
- `Button` for trigger

**Files to Modify:**
- `src/components/products/searchable-category-select.tsx`

---

### 5. Product Picker (`src/components/product-picker.tsx`)
**Enhancements:**
- Use `Dialog` component
- Use `Input` for search
- Use `Table` or `Card` for product list
- Use `Button` component

**Files to Modify:**
- `src/components/product-picker.tsx`

---

### 6. Customer Search (`src/components/customer-search.tsx`)
**Enhancements:**
- Use `Popover` or `Dialog`
- Use `Input` for search
- Use `Button` component

**Files to Modify:**
- `src/components/customer-search.tsx`

---

## 📋 Migration Priority Order

### Phase 1: Core Components (High Priority)
1. ✅ Setup shadcn/ui
2. Replace `ConfirmDialog` → `Dialog`
3. Replace custom `DropdownMenu` → shadcn `DropdownMenu`
4. Replace custom buttons → `Button`

### Phase 2: Products Pages (Highest Usage)
1. Products List page (table, dropdowns, modals)
2. Products New/Edit pages (forms, inputs)
3. Product components (image upload, category select)

### Phase 3: Orders Pages
1. Orders List page
2. Orders Detail page
3. Orders Create page
4. Order components

### Phase 4: Other Pages
1. Dashboard page
2. Store Settings page
3. Analytics pages
4. Members page

### Phase 5: Polish & Cleanup
1. Remove old custom components
2. Update all imports
3. Test all pages
4. Update documentation

---

## 🎨 Theme Integration

**Current Theme Variables:**
- `--admin-bg`, `--admin-text`, `--admin-border`, etc.

**Shadcn Variables:**
- `--background`, `--foreground`, `--border`, etc.

**Action Required:**
- Map existing CSS variables to shadcn variables
- Ensure color scheme consistency
- Test dark/light mode compatibility

---

## ✅ Migration Checklist Template

For each page/component:

- [ ] Identify all custom components
- [ ] Map to shadcn equivalents
- [ ] Replace components one by one
- [ ] Test functionality
- [ ] Test responsive design
- [ ] Test accessibility
- [ ] Update imports
- [ ] Remove old custom component files (if no longer used)
- [ ] Update documentation

---

**Status**: Ready to Start Migration  
**Last Updated**: January 2025
