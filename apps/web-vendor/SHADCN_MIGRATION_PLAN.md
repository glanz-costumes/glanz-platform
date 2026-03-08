# 🎨 Shadcn/UI Migration Plan - Web Vendor

## 📋 Overview

This document outlines the plan to migrate all custom components to shadcn/ui components for better consistency, maintainability, and modern UI patterns.

## 🎯 Goals

1. Replace all custom components with shadcn/ui equivalents
2. Maintain existing functionality and styling
3. Improve accessibility and UX
4. Reduce custom code maintenance burden
5. Ensure consistent design system

## 📦 Required Shadcn Components

### Core Components Needed:
- ✅ **Button** - Replace custom buttons
- ✅ **Card** - Replace custom card components
- ✅ **Dialog** - Replace custom modals (confirm-dialog, stock-management-modal)
- ✅ **Dropdown Menu** - Replace custom dropdown-menu
- ✅ **Table** - Replace custom table components
- ✅ **Form** - Replace custom form components
- ✅ **Input** - Replace custom input fields
- ✅ **Select** - Replace custom select dropdowns
- ✅ **Checkbox** - Replace custom checkboxes
- ✅ **Label** - Replace custom labels
- ✅ **Textarea** - Replace custom textareas
- ✅ **Badge** - Replace custom status badges
- ✅ **Skeleton** - Replace custom loading skeletons
- ✅ **Separator** - Replace custom separators
- ✅ **Tabs** - For tabbed interfaces
- ✅ **Popover** - For tooltips and popovers
- ✅ **Sheet** - For mobile sidebars/modals
- ✅ **Alert** - For notifications/alerts
- ✅ **Toast** - Already using sonner (keep)

## 📄 Pages to Migrate

### 1. Dashboard (`/dashboard/page.tsx`)
**Components to replace:**
- Custom `StatsCard` → shadcn `Card`
- Custom cards → shadcn `Card`
- Custom buttons → shadcn `Button`

### 2. Products List (`/dashboard/products/page.tsx`)
**Components to replace:**
- Custom `DropdownMenu` → shadcn `DropdownMenu`
- Custom table → shadcn `Table`
- Custom modals → shadcn `Dialog`
- Custom selects → shadcn `Select`
- Custom checkboxes → shadcn `Checkbox`
- Custom buttons → shadcn `Button`

### 3. Products New/Edit (`/dashboard/products/new/page.tsx`, `/dashboard/products/[id]/page.tsx`)
**Components to replace:**
- Custom form inputs → shadcn `Input`, `Textarea`
- Custom selects → shadcn `Select`
- Custom checkboxes → shadcn `Checkbox`
- Custom form sections → shadcn `Card` + `Form`
- Custom buttons → shadcn `Button`

### 4. Orders List (`/dashboard/orders/page.tsx`)
**Components to replace:**
- Custom table → shadcn `Table`
- Custom selects → shadcn `Select`
- Custom buttons → shadcn `Button`
- Custom badges → shadcn `Badge`

### 5. Orders Detail (`/dashboard/orders/[id]/page.tsx`)
**Components to replace:**
- Custom cards → shadcn `Card`
- Custom buttons → shadcn `Button`
- Custom modals → shadcn `Dialog`
- Custom forms → shadcn `Form`

### 6. Orders Create (`/dashboard/orders/create/page.tsx`)
**Components to replace:**
- Custom forms → shadcn `Form`
- Custom inputs → shadcn `Input`, `Select`
- Custom buttons → shadcn `Button`

### 7. Store Settings (`/dashboard/store/page.tsx`)
**Components to replace:**
- Custom form inputs → shadcn `Input`, `Textarea`
- Custom selects → shadcn `Select`
- Custom buttons → shadcn `Button`
- Custom cards → shadcn `Card`

### 8. Analytics (`/dashboard/analytics/page.tsx`)
**Components to replace:**
- Custom cards → shadcn `Card`
- Custom selects → shadcn `Select`
- Custom buttons → shadcn `Button`

### 9. Members (`/dashboard/members/page.tsx`)
**Components to replace:**
- Custom table → shadcn `Table`
- Custom buttons → shadcn `Button`
- Custom modals → shadcn `Dialog`

## 🔧 Component Mapping

### Custom → Shadcn Mapping:

| Custom Component | Shadcn Component | Location |
|-----------------|------------------|----------|
| `DropdownMenu` | `DropdownMenu` | `products/_components/dropdown-menu.tsx` |
| `ConfirmDialog` | `Dialog` | `components/confirm-dialog.tsx` |
| `ProductsTable` | `Table` | `products/_components/products-table.tsx` |
| Custom selects | `Select` | Multiple pages |
| Custom inputs | `Input` | Multiple pages |
| Custom buttons | `Button` | All pages |
| Custom cards | `Card` | All pages |
| Custom checkboxes | `Checkbox` | Multiple pages |
| `FormSection` | `Card` + `Form` | `components/products/product-form/FormSection.tsx` |
| `StockManagementModal` | `Dialog` | `products/_components/stock-management-modal.tsx` |

## 📝 Migration Steps

### Phase 1: Setup (✅ First)
1. Install shadcn/ui CLI
2. Initialize shadcn/ui in project
3. Install required components
4. Configure theme/tailwind

### Phase 2: Core Components (Priority 1)
1. Button
2. Card
3. Dialog
4. Input
5. Select
6. Table
7. Checkbox
8. Label
9. Badge

### Phase 3: Form Components (Priority 2)
1. Form (react-hook-form integration)
2. Textarea
3. Form validation with zod

### Phase 4: Advanced Components (Priority 3)
1. DropdownMenu
2. Popover
3. Sheet
4. Tabs
5. Skeleton
6. Separator

### Phase 5: Page Migrations (Priority 4)
1. Products pages (highest usage)
2. Orders pages
3. Dashboard
4. Store settings
5. Analytics
6. Members

## 🎨 Styling Considerations

### Theme Variables
- Map existing CSS variables to shadcn theme
- Maintain current color scheme
- Ensure dark/light mode compatibility

### Custom Styling
- Some components may need custom variants
- Maintain existing spacing and sizing
- Keep responsive design patterns

## ✅ Testing Checklist

For each migrated component:
- [ ] Visual appearance matches original
- [ ] Functionality works as expected
- [ ] Accessibility (keyboard navigation, screen readers)
- [ ] Responsive design
- [ ] Dark/light mode (if applicable)
- [ ] Error states
- [ ] Loading states
- [ ] Edge cases

## 📊 Progress Tracking

### Setup: ⏳ Pending
- [ ] Install shadcn/ui
- [ ] Configure components.json
- [ ] Install base components

### Components: ⏳ Pending
- [ ] Button
- [ ] Card
- [ ] Dialog
- [ ] Table
- [ ] Form
- [ ] Input
- [ ] Select
- [ ] DropdownMenu
- [ ] Checkbox
- [ ] Badge
- [ ] Skeleton
- [ ] Others...

### Pages: ⏳ Pending
- [ ] Dashboard
- [ ] Products List
- [ ] Products New/Edit
- [ ] Orders List
- [ ] Orders Detail
- [ ] Orders Create
- [ ] Store Settings
- [ ] Analytics
- [ ] Members

## 🚀 Next Steps

1. **Complete remaining todos** (dynamic imports, API optimizations)
2. **Set up shadcn/ui** (install CLI, initialize)
3. **Install core components** (Button, Card, Dialog, etc.)
4. **Start with Products pages** (highest impact)
5. **Gradually migrate other pages**

---

**Status**: Planning Phase  
**Last Updated**: January 2025
