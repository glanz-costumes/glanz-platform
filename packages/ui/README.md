# @glanz/ui

Shared UI component library for Glanz Platform. Built with shadcn/ui and Radix UI primitives.

## Installation

This package is part of the monorepo and is automatically available to all apps via npm workspaces.

```bash
npm install
```

## Usage

### Import Components

```tsx
import { Button, Card, Input, Table } from '@glanz/ui'
```

### Setup Tailwind

In your app's `globals.css`, import the shared styles:

```css
@import "@glanz/ui/src/styles/tailwind.css";
```

Or extend the Tailwind config in your app:

```ts
// apps/web-customer/tailwind.config.ts
import baseConfig from "@glanz/ui/tailwind.config";

export default {
  ...baseConfig,
  content: [
    ...baseConfig.content,
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
};
```

## Components

### Core Components

- **Button** - Primary, secondary, outline, ghost, link variants
- **Input** - Text input with validation states
- **Label** - Form labels
- **Card** - Container with header, content, footer
- **Dialog** - Modal dialogs
- **Badge** - Status badges and chips
- **Table** - Data tables with sorting
- **Toast** - Notification toasts
- **Select** - Dropdown selects
- **Separator** - Visual dividers

### Layout Components

- **Layout** - Main app layout wrapper
- **Sidebar** - Navigation sidebar
- **Topbar** - Top navigation bar

## Examples

### Button

```tsx
import { Button } from '@glanz/ui'

<Button>Click me</Button>
<Button variant="outline">Outline</Button>
<Button variant="destructive">Delete</Button>
<Button size="sm">Small</Button>
<Button size="lg">Large</Button>
```

### Card

```tsx
import { Card, CardHeader, CardTitle, CardContent } from '@glanz/ui'

<Card>
  <CardHeader>
    <CardTitle>Card Title</CardTitle>
  </CardHeader>
  <CardContent>
    Card content goes here
  </CardContent>
</Card>
```

### Table

```tsx
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@glanz/ui'

<Table>
  <TableHeader>
    <TableRow>
      <TableHead>Name</TableHead>
      <TableHead>Email</TableHead>
    </TableRow>
  </TableHeader>
  <TableBody>
    <TableRow>
      <TableCell>John Doe</TableCell>
      <TableCell>john@example.com</TableCell>
    </TableRow>
  </TableBody>
</Table>
```

### Layout with Sidebar

```tsx
import { Layout, Sidebar, SidebarHeader, SidebarNav, SidebarNavItem, Topbar } from '@glanz/ui'

<Layout
  sidebar={
    <Sidebar>
      <SidebarHeader>
        <h2>Glanz Platform</h2>
      </SidebarHeader>
      <SidebarNav>
        <SidebarNavItem active>Dashboard</SidebarNavItem>
        <SidebarNavItem>Products</SidebarNavItem>
        <SidebarNavItem>Orders</SidebarNavItem>
      </SidebarNav>
    </Sidebar>
  }
  topbar={
    <Topbar>
      <TopbarTitle>Dashboard</TopbarTitle>
    </Topbar>
  }
>
  <div>Main content</div>
</Layout>
```

### Dialog

```tsx
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@glanz/ui'

<Dialog>
  <DialogTrigger>Open</DialogTrigger>
  <DialogContent>
    <DialogHeader>
      <DialogTitle>Are you sure?</DialogTitle>
      <DialogDescription>
        This action cannot be undone.
      </DialogDescription>
    </DialogHeader>
  </DialogContent>
</Dialog>
```

## Design Tokens

All components use design tokens from `@glanz/tokens`:

- Colors: Primary, Secondary, Success, Warning, Error, Info
- Spacing: 4px base unit scale
- Typography: Font sizes, weights, line heights
- Border Radius: Consistent rounded corners
- Shadows: Elevation system

## Styling

Components are styled with Tailwind CSS and can be customized via:

1. **Props**: Most components accept `className` prop
2. **CSS Variables**: Override theme variables
3. **Tailwind Config**: Extend theme in your app

## TypeScript

All components are fully typed with TypeScript. Props extend standard HTML attributes where applicable.

## Accessibility

Components are built on Radix UI primitives, which provide:

- Keyboard navigation
- Screen reader support
- ARIA attributes
- Focus management

## Related Packages

- `@glanz/tokens` - Design tokens
- `@glanz/contracts` - TypeScript types
- `@glanz/supabase-client` - Backend client

## Component Status

### ✅ Core Components (Complete)
- Button, Input, Label, Card, Dialog, Badge, Table, Toast, Select, Separator

### ✅ Layout Components (Complete)
- Layout, Sidebar, Topbar

### 🔄 Additional Components (Can be added as needed)
- Form components (Checkbox, Radio, Switch)
- Navigation (Breadcrumbs, Tabs)
- Feedback (Alert, Progress, Skeleton)
- Data Display (Avatar, Tooltip, Popover)

## Contributing

When adding new components:

1. Follow shadcn/ui patterns
2. Use Radix UI primitives
3. Include TypeScript types
4. Add to `src/index.ts` exports
5. Update this README

