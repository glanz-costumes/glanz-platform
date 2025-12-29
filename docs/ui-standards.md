# UI Standards & Design System

**MNC-Grade UI System for Glanz Platform**

This document defines the UI standards, patterns, and rules that all developers must follow to maintain consistency across web-customer, web-vendor, and web-admin applications.

---

## 🎯 Objective

One UI language across all three apps that:
- Scales to 10+ developers
- Prevents UI drift
- Enforces accessibility + consistency
- Ships fast

---

## 📐 Four-Layer Architecture

### Layer 1: Tokens (Source of Truth)

**Location:** `packages/tokens/`

**JSON Files (Source of Truth):**
- `tokens/colors.json` - All color definitions
- `tokens/spacing.json` - Spacing scale
- `tokens/radius.json` - Border radius
- `tokens/typography.json` - Typography scale
- `tokens/shadows.json` - Shadow definitions
- `tokens/motion.json` - Animation durations & easing
- `tokens/z-index.json` - Z-index scale

**Usage:**
- Import in Tailwind config
- Map to CSS variables
- Use in components via Tailwind classes

**Rule:** Never hardcode colors, spacing, or other design values. Always use tokens.

---

### Layer 2: Foundations (Rules + Primitives)

**Location:** `packages/ui/src/components/foundations/`

**Components:**
- `AppShell` - Main layout wrapper
- `PageHeader` - Standardized page headers
- `Section` - Content sections
- `StatCard` - Statistics display
- `EmptyState` - No data state
- `ErrorState` - Error state
- `LoadingSkeleton` - Loading state
- `Toolbar` - Action toolbar

**Layout Rules:**
- Page max width: `1280px`
- Page padding: `1.5rem` (24px)
- Section gap: `2rem` (32px)
- Responsive breakpoints: sm (640px), md (768px), lg (1024px), xl (1280px), 2xl (1536px)

**Typography Rules:**
- H1: 2.25rem (36px), font-weight 700
- H2: 1.875rem (30px), font-weight 600
- H3: 1.5rem (24px), font-weight 600
- H4: 1.25rem (20px), font-weight 600
- Body: 1rem (16px), line-height 1.5
- Muted: 0.875rem (14px), gray-500
- Caption: 0.75rem (12px), gray-500

**State Requirements:**
Every screen MUST support:
- ✅ Loading skeleton
- ✅ Empty state
- ✅ Error state
- ✅ Disabled state
- ✅ Success state

---

### Layer 3: Components (shadcn/ui + Extensions)

**Location:** `packages/ui/src/components/`

#### Core Components (shadcn/ui)
- Button, Input, Label, Card, Dialog, Badge, Table, Toast, Select, Separator, Tabs

#### Extended Components (Product-Grade)
- **Forms:** Form, TextField, SelectField (react-hook-form + zod)
- **Data:** DataTable (server pagination), StatusBadge, FileUpload
- **Layout:** AppShell, PageHeader, Section, Toolbar
- **States:** EmptyState, ErrorState, LoadingSkeleton
- **Guards:** AuthGuard, RoleGuard

**Component Rules:**
1. All components must be fully typed (TypeScript)
2. All components must support `className` prop for customization
3. All form components must integrate with react-hook-form
4. All interactive components must have proper ARIA labels
5. All components must support keyboard navigation

---

### Layer 4: Patterns (Repeatable Page Templates)

**Location:** `packages/ui/src/components/patterns/`

#### Pattern A: List + Filters + Actions
**Component:** `ListPage`
**Used for:** Vendors, Products, Orders, Categories

**Structure:**
```
PageHeader (title + action)
Toolbar (search + filters + actions)
DataTable (with server pagination)
EmptyState / ErrorState / LoadingSkeleton
```

#### Pattern B: Create/Edit Form
**Component:** `FormPage`
**Used for:** Vendor create/edit, Product add/edit

**Structure:**
```
Sticky Header (back + save + save as draft)
Form with Sections
Dirty-state warning dialog
```

#### Pattern C: Detail Page
**Component:** `DetailPage`
**Used for:** Vendor detail, Order detail, Product detail

**Structure:**
```
PageHeader (title + actions)
Summary Cards (key facts)
Tabs (Overview / Activity / Settings)
```

#### Pattern D: Operations Actions
**Component:** `ConfirmDialog`
**Used for:** Approve, Suspend, Delete actions

**Rules:**
- Always confirm destructive actions
- Always log admin actions (audit)
- Show clear warning for dangerous operations

---

## 🎨 Design Tokens

### Colors

**Primary (Brand):**
- Main: `primary-600` (#0284c7)
- Hover: `primary-700` (#0369a1)
- Light: `primary-50` (#f0f9ff)

**Status Colors:**
- Success: `success-600` (#16a34a)
- Warning: `warning-600` (#d97706)
- Error: `error-600` (#dc2626)
- Info: `info-600` (#2563eb)

**Neutrals:**
- Background: `background` (#ffffff)
- Foreground: `foreground` (#171717)
- Muted: `muted` (#f3f4f6)
- Border: `border` (#e5e7eb)

### Spacing

Base unit: **4px**

Scale: `2, 4, 6, 8, 10, 12, 16, 20, 24, 32, 40, 48, 64`

Page padding: `24px` (6)
Section gap: `32px` (8)

### Typography

Font family: Geist Sans (via CSS variable)

Scale: `xs, sm, base, lg, xl, 2xl, 3xl, 4xl, 5xl, 6xl`

Line heights: `tight (1.25), normal (1.5), relaxed (1.625)`

### Border Radius

Scale: `sm (2px), DEFAULT (4px), md (6px), lg (8px), xl (12px), 2xl (16px), full`

### Shadows

Only 3 shadows:
- `sm` - Subtle elevation
- `DEFAULT` - Standard elevation
- `lg` - High elevation

---

## ♿ Accessibility Standards

### Non-Negotiable Requirements

1. **Keyboard Navigation**
   - All interactive elements must be keyboard accessible
   - Tab order must be logical
   - Focus indicators must be visible

2. **Focus Management**
   - Use `focus-visible` styles (not `focus`)
   - Focus ring: 2px solid primary-600, 2px offset
   - Skip to main content link required

3. **ARIA Labels**
   - All form inputs must have labels
   - All buttons must have accessible names
   - All dialogs must have titles and descriptions
   - All icons must have `aria-hidden="true"` or descriptive text

4. **Color Contrast**
   - Text must meet WCAG AA (4.5:1 for normal text, 3:1 for large text)
   - Never rely on color alone to convey information

5. **Screen Readers**
   - Use semantic HTML
   - Provide alternative text for images
   - Use `sr-only` class for screen-reader-only content

6. **Motion**
   - Respect `prefers-reduced-motion`
   - Disable animations for users who prefer reduced motion

### Implementation

All accessibility styles are in `packages/ui/src/styles/accessibility.css`

---

## 📋 Component Checklist

### ✅ Must-Have Components (Implemented - 30+)

**Layout (6):**
- ✅ AppShell
- ✅ PageHeader
- ✅ Section
- ✅ Toolbar
- ✅ Sidebar
- ✅ Topbar

**Data Display (6):**
- ✅ DataTable (server pagination)
- ✅ StatusBadge
- ✅ StatCard
- ✅ Pagination (integrated)
- ⚠️ KeyValue list (use Card + grid)
- ⚠️ Timeline/Activity (add if needed)

**Forms (12):**
- ✅ Form (react-hook-form + zod)
- ✅ TextField
- ✅ SelectField
- ✅ FileUpload (supports multiple)
- ⚠️ TextArea (add if needed)
- ⚠️ Combobox (add if needed)
- ⚠️ Switch, Checkbox, RadioGroup (add if needed)
- ⚠️ DatePicker (add only if needed)

**Feedback (7):**
- ✅ Toast
- ✅ EmptyState
- ✅ ErrorState
- ✅ LoadingSkeleton
- ✅ ConfirmDialog
- ⚠️ Alert (use Card variant)
- ⚠️ LoadingOverlay (add if needed)

**Overlays (4):**
- ✅ Dialog
- ✅ ConfirmDialog
- ⚠️ Sheet/Drawer (add if needed)
- ⚠️ DropdownMenu (add if needed)

**Guards (2):**
- ✅ AuthGuard
- ✅ RoleGuard

**Total:** 30+ core components ✅

### 🔄 Add as Needed (Optional)

Only add these when a specific screen requires them:
- TextArea, Combobox
- Switch, Checkbox, RadioGroup
- DatePicker, PhoneInput
- MultiSelect, TagInput
- AlertBanner, LoadingOverlay
- Sheet/Drawer, DropdownMenu
- Avatar, Tooltip, Popover
- Breadcrumbs, CommandPalette

---

## 🚫 Rules That Prevent UI Drift

### Rule 1: No New Patterns
**No new screen can invent new UI patterns.**

All screens must be built using one of the 7 patterns:
- Pattern A: ListPage (List + Filters + Actions)
- Pattern B: FormPage (Create/Edit forms)
- Pattern C: DetailPage (Detail pages with tabs)
- Pattern D: ConfirmDialog (Destructive actions)
- Pattern E: UploadPattern (Upload with preview/replace/remove)
- Pattern F: EmptyOnboarding (Empty state with onboarding)
- Pattern G: SettingsPage (Settings with grouped toggles)

### Rule 2: Token Usage Only
**Never hardcode design values.**

✅ Correct:
```tsx
<div className="p-6 bg-primary-600 text-white">
```

❌ Wrong:
```tsx
<div className="p-[24px] bg-[#0284c7] text-white">
```

### Rule 3: Component Reuse
**Always use shared components from `@glanz/ui`.**

✅ Correct:
```tsx
import { Button, Card, Table } from '@glanz/ui'
```

❌ Wrong:
```tsx
<button className="px-4 py-2 bg-blue-600">Click</button>
```

### Rule 4: State Handling
**Every screen must handle all states.**

✅ Required:
- Loading state (skeleton)
- Empty state
- Error state
- Success state (toast)

### Rule 5: Form Validation
**All forms must use react-hook-form + zod.**

✅ Correct:
```tsx
<Form schema={schema} onSubmit={handleSubmit}>
  <TextField name="email" label="Email" />
</Form>
```

❌ Wrong:
```tsx
<input type="email" />
```

---

## 📐 Layout Conventions

### App Shell Structure

```
AppShell
├── Sidebar (navigation)
├── Topbar (header)
└── Main Content
    ├── PageHeader
    ├── Toolbar (optional)
    └── Content Area
```

### Page Structure

**List Page:**
```
PageHeader
Toolbar (search + filters)
DataTable
Pagination
```

**Form Page:**
```
Sticky Header (back + save)
Form Sections
  Section 1
  Section 2
```

**Detail Page:**
```
PageHeader
Summary Cards
Tabs
  Tab 1 Content
  Tab 2 Content
```

---

## 🎯 Component Usage Examples

### List Page Pattern

```tsx
import { ListPage } from '@glanz/ui'

<ListPage
  title="Vendors"
  description="Manage vendor accounts"
  headerAction={{
    label: "Add Vendor",
    onClick: () => router.push('/vendors/new')
  }}
  search={{
    value: searchQuery,
    onChange: setSearchQuery
  }}
  columns={vendorColumns}
  data={vendors}
  pagination={{
    page: currentPage,
    pageSize: 20,
    total: totalVendors,
    onPageChange: setCurrentPage
  }}
  rowActions={(vendor) => (
    <DropdownMenu>
      <DropdownMenuItem>Edit</DropdownMenuItem>
      <DropdownMenuItem>Suspend</DropdownMenuItem>
    </DropdownMenu>
  )}
/>
```

### Form Page Pattern

```tsx
import { FormPage } from '@glanz/ui'
import { z } from 'zod'

const schema = z.object({
  name: z.string().min(1),
  email: z.string().email()
})

<FormPage
  title="Create Vendor"
  schema={schema}
  onSubmit={handleSubmit}
  sections={[
    {
      title: "Basic Information",
      children: (
        <>
          <TextField name="name" label="Name" required />
          <TextField name="email" label="Email" required />
        </>
      )
    }
  ]}
/>
```

---

## 🔍 Quality Checklist

Before merging any UI code, verify:

- [ ] Uses tokens (no hardcoded values)
- [ ] Uses shared components from `@glanz/ui`
- [ ] Follows one of the 4 patterns
- [ ] Handles all states (loading, empty, error)
- [ ] Keyboard navigable
- [ ] ARIA labels present
- [ ] Focus indicators visible
- [ ] Color contrast meets WCAG AA
- [ ] Responsive (mobile, tablet, desktop)
- [ ] TypeScript types correct

---

## 📚 Related Documentation

- [Tokens Package](../../packages/tokens/README.md)
- [UI Package](../../packages/ui/README.md)
- [Development Plan](./web-development-plan.md)

---

**Last Updated:** December 29, 2025  
**Maintained By:** Glanz Platform Team

**Remember:** One rule prevents UI drift - **No new screens can invent new UI patterns.**

