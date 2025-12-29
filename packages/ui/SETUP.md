# UI Component Library Setup Guide

## Quick Setup for Apps

### 1. Update App's Tailwind Config

In each app (`apps/web-customer`, `apps/web-vendor`, `apps/web-admin`), update `tailwind.config.ts`:

```ts
import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
    "../../packages/ui/src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: "#f0f9ff",
          100: "#e0f2fe",
          // ... full color scale from @glanz/tokens
        },
        // ... other colors
      },
    },
  },
  plugins: [],
};

export default config;
```

### 2. Import Shared Styles

In your app's `globals.css`:

```css
@import "tailwindcss";
@import "@glanz/ui/src/styles/tailwind.css";

/* Your app-specific styles */
```

### 3. Use Components

```tsx
import { Button, Card, Table } from '@glanz/ui'

export default function Page() {
  return (
    <Button>Click me</Button>
  )
}
```

## Component Checklist

### ✅ Available Now
- Button, Input, Label
- Card, Dialog
- Badge, Table
- Toast, Select, Separator
- Layout, Sidebar, Topbar

### 🔄 Add as Needed
- Checkbox, Radio, Switch
- Tabs, Breadcrumbs
- Alert, Progress, Skeleton
- Avatar, Tooltip, Popover

## Design System

All components follow the design tokens from `@glanz/tokens`:
- Colors: Primary (blue), Secondary (purple), Status colors
- Spacing: 4px base unit
- Typography: Geist Sans font family
- Border Radius: Consistent scale

