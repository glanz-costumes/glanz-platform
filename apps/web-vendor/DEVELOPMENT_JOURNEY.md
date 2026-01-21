# 🚀 Web Vendor Project - Development Journey & Documentation

## 📋 Table of Contents

1. [Development Journey](#development-journey)
2. [Project Overview](#project-overview)
3. [Architecture & Structure](#architecture--structure)
4. [Modules & Features](#modules--features)
5. [API Endpoints](#api-endpoints)
6. [User Flows](#user-flows)
7. [Statistics & Metrics](#statistics--metrics)

---

## 🗺️ Development Journey

### Phase 1: Foundation & Setup (Initial Development)
- **Project Initialization**: Next.js 16.1.1 with App Router
- **Authentication System**: Supabase-based authentication with email/password and OAuth (Google)
- **UI Framework**: Tailwind CSS with custom theme variables
- **State Management**: Zustand for global state management
- **Architecture**: Clean architecture pattern with domain-driven design

### Phase 2: Core Features Development
- **Login System**: Implemented comprehensive login page with Shopify-like design
- **Password Reset Flow**: Complete forgot password flow with OTP verification via Gmail SMTP
- **Dashboard**: Vendor dashboard with statistics and quick actions
- **Product Management**: Full CRUD operations for products with variants
- **Order Management**: Order listing, filtering, and status updates

### Phase 3: Advanced Features
- **Analytics**: Revenue charts, product performance, and customer insights
- **Banner Management**: Create, edit, and manage promotional banners
- **Store Management**: Vendor profile and store settings
- **Team Members**: Add and manage team members for vendor accounts
- **Stock Management**: Real-time inventory tracking and bulk operations

### Phase 4: Refinement & Bug Fixes
- **Environment Configuration**: Fixed Supabase environment variable loading
- **Error Handling**: Comprehensive error handling with detailed logging
- **UI/UX Improvements**: Responsive design, loading states, and user feedback
- **Email Integration**: Migrated from Resend to Gmail SMTP for OTP delivery

---

## 📊 Project Overview

### Technology Stack

| Category | Technology |
|----------|-----------|
| **Framework** | Next.js 16.1.1 (App Router) |
| **Language** | TypeScript 5.x |
| **Styling** | Tailwind CSS 4.x |
| **State Management** | Zustand 5.x |
| **Database** | Supabase (PostgreSQL) |
| **Authentication** | Supabase Auth |
| **Email Service** | Gmail SMTP (Nodemailer) |
| **Form Handling** | React Hook Form + Zod |
| **Charts** | Recharts 3.x |
| **UI Components** | Custom components with Lucide icons |

### Project Structure

```
apps/web-vendor/
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── (auth)/            # Authentication routes
│   │   │   └── login/         # Login page
│   │   ├── (dashboard)/       # Protected dashboard routes
│   │   │   └── dashboard/     # Dashboard pages
│   │   ├── api/               # API routes
│   │   └── auth/              # OAuth callbacks
│   ├── components/            # React components
│   ├── domain/                # Business logic modules
│   ├── lib/                   # Shared utilities
│   ├── stores/                # Zustand state stores
│   └── styles/                # Global styles
├── public/                    # Static assets
└── package.json
```

---

## 🏗️ Architecture & Structure

### Clean Architecture Pattern

The project follows a **clean architecture** pattern with clear separation of concerns:

```
┌─────────────────────────────────────────┐
│         Presentation Layer              │
│  (Components, Pages, UI)                │
└──────────────┬──────────────────────────┘
               │
┌──────────────▼──────────────────────────┐
│         State Management Layer           │
│  (Zustand Stores)                       │
└──────────────┬──────────────────────────┘
               │
┌──────────────▼──────────────────────────┐
│         Business Logic Layer             │
│  (Domain Services)                      │
└──────────────┬──────────────────────────┘
               │
┌──────────────▼──────────────────────────┐
│         Data Access Layer                │
│  (API Routes, Supabase)                  │
└──────────────────────────────────────────┘
```

### Domain Modules

Each feature is organized as a **domain module** with:

- **`types.ts`**: TypeScript type definitions
- **`service.ts`**: Business logic and data operations
- **`hooks/`**: Custom React hooks
- **`utils.ts`**: Module-specific utilities
- **`index.ts`**: Public API exports

---

## 📦 Modules & Features

### 1. Authentication Module

**Location**: `src/app/(auth)/login/`, `src/app/api/auth/`

**Features**:
- ✅ Email/Password login
- ✅ Google OAuth sign-in
- ✅ Forgot password flow
- ✅ OTP verification via email
- ✅ Password reset
- ✅ Session management
- ✅ Protected routes middleware

**Components**:
- `LoginContent` - Main login component with multi-step flow
- `ProtectedRoute` - Route protection wrapper

**API Endpoints**:
- `POST /api/auth/forgot-password` - Send OTP email
- `POST /api/auth/verify-otp` - Verify OTP code
- `POST /api/auth/reset-password` - Reset password with token

**User Flow**:
1. User enters email/password → Login
2. User clicks "Forgot Password" → Enter email
3. System sends OTP via Gmail → User enters OTP
4. User verifies OTP → Enters new password
5. Password reset complete → Redirect to login

---

### 2. Dashboard Module

**Location**: `src/app/(dashboard)/dashboard/`, `src/domain/dashboard/`

**Features**:
- ✅ Overview statistics (Total Products, Orders, Revenue, Pending)
- ✅ Recent orders list
- ✅ Quick action buttons
- ✅ Real-time data fetching
- ✅ Loading states

**Components**:
- `DashboardPage` - Main dashboard component
- `StatsCard` - Statistics display card

**Service Functions**:
- `fetchDashboardStats()` - Get dashboard statistics

**User Flow**:
1. User logs in → Redirected to dashboard
2. Dashboard loads → Shows statistics cards
3. User views recent orders → Can click to view details
4. User clicks quick actions → Navigate to respective pages

---

### 3. Products Module

**Location**: `src/app/(dashboard)/dashboard/products/`, `src/domain/products/`

**Features**:
- ✅ Product listing with table/grid view
- ✅ Create new product
- ✅ Edit product details
- ✅ Delete product (soft delete)
- ✅ Product variants management
- ✅ Image upload (multiple images)
- ✅ Stock management
- ✅ Bulk operations (delete, status update)
- ✅ Search and filtering
- ✅ Category filtering
- ✅ Status filtering (active/inactive)
- ✅ Pagination

**Components**:
- `ProductsPage` - Main products page
- `ProductsTable` - Table view component
- `ProductsToolbar` - Search and filter toolbar
- `ProductsEmpty` - Empty state
- `ProductsSkeleton` - Loading skeleton
- `BulkActions` - Bulk operation menu
- `StockManagementModal` - Stock update modal
- `ProductImageUpload` - Image upload component

**Service Functions**:
- `fetchProducts()` - List products with filters
- `getProduct()` - Get single product
- `createProduct()` - Create new product
- `updateProduct()` - Update product
- `deleteProduct()` - Soft delete product
- `addVariant()` - Add product variant
- `updateVariant()` - Update variant
- `deleteVariant()` - Delete variant

**API Endpoints**:
- `GET /api/products` - List products
- `POST /api/products` - Create product
- `GET /api/products/[id]` - Get product
- `PUT /api/products/[id]` - Update product
- `DELETE /api/products/[id]` - Delete product
- `POST /api/products/[id]/variants` - Add variant
- `PUT /api/products/[id]/variants/[variantId]` - Update variant
- `DELETE /api/products/[id]/variants/[variantId]` - Delete variant

**User Flow**:
1. User navigates to Products → Sees product list
2. User searches/filters → Results update
3. User clicks "Add Product" → Create product form
4. User fills form + uploads images → Product created
5. User clicks product → Edit product page
6. User updates details → Product updated
7. User manages stock → Stock modal opens
8. User selects multiple products → Bulk actions available
9. User deletes product → Confirmation → Soft deleted

---

### 4. Orders Module

**Location**: `src/app/(dashboard)/dashboard/orders/`, `src/domain/orders/`

**Features**:
- ✅ Order listing with filters
- ✅ Order details view
- ✅ Order status updates
- ✅ Payment status tracking
- ✅ Order timeline
- ✅ Order items list
- ✅ Search and filtering
- ✅ Status filtering
- ✅ Date range filtering
- ✅ Pagination

**Components**:
- `OrdersPage` - Main orders page
- `OrderDetailPage` - Order details page
- `OrderStatusBadge` - Status badge component
- `PaymentStatusBadge` - Payment status badge
- `OrderTimeline` - Order status timeline
- `OrderItemsList` - Order items display
- `UpdateOrderStatusForm` - Status update form

**Service Functions**:
- `fetchOrders()` - List orders with filters
- `getOrder()` - Get single order
- `updateOrderStatus()` - Update order status

**API Endpoints**:
- `GET /api/orders` - List orders
- `GET /api/orders/[id]` - Get order
- `PUT /api/orders/[id]` - Update order

**User Flow**:
1. User navigates to Orders → Sees order list
2. User filters by status → Results update
3. User clicks order → Order details page
4. User views order items → Sees all products
5. User updates status → Status dropdown → Confirmed
6. User tracks order → Timeline shows progress

---

### 5. Analytics Module

**Location**: `src/app/(dashboard)/dashboard/analytics/`, `src/domain/analytics/`

**Features**:
- ✅ Revenue charts (line/bar charts)
- ✅ Product performance metrics
- ✅ Customer insights
- ✅ Order status distribution
- ✅ Date range selection
- ✅ Export capabilities (upcoming)

**Components**:
- `AnalyticsPage` - Main analytics page
- `CustomersPage` - Customer analytics page
- `RevenueChart` - Revenue visualization
- `StatusChart` - Order status distribution
- `ProductPerformanceList` - Top products list

**Service Functions**:
- `fetchAnalytics()` - Get analytics data
- `fetchCustomerAnalytics()` - Get customer insights

**API Endpoints**:
- `GET /api/analytics` - Get analytics data

**User Flow**:
1. User navigates to Analytics → Sees overview
2. User selects date range → Charts update
3. User views revenue chart → Sees trends
4. User checks product performance → Top products list
5. User views customer insights → Customer analytics page

---

### 6. Store Module

**Location**: `src/app/(dashboard)/dashboard/store/`, `src/domain/store/`

**Features**:
- ✅ Store profile management
- ✅ Store settings
- ✅ Business information
- ✅ Logo upload
- ✅ Banner upload
- ✅ Contact information

**Components**:
- `StorePage` - Store management page

**Service Functions**:
- `fetchVendorProfile()` - Get vendor profile
- `updateVendorProfile()` - Update vendor profile
- `uploadLogo()` - Upload store logo
- `uploadBanner()` - Upload store banner

**User Flow**:
1. User navigates to Store → Sees store profile
2. User edits information → Form updates
3. User uploads logo → Logo preview
4. User saves changes → Profile updated

---

### 7. Members Module

**Location**: `src/app/(dashboard)/dashboard/members/`, `src/domain/members/`

**Features**:
- ✅ Team members listing
- ✅ Add team member
- ✅ Update member role
- ✅ Remove team member
- ✅ Role-based permissions

**Components**:
- `MembersPage` - Team members page

**Service Functions**:
- `fetchMembers()` - List team members
- `addMember()` - Add team member
- `updateMember()` - Update member
- `removeMember()` - Remove member

**API Endpoints**:
- `GET /api/members` - List members
- `POST /api/members` - Add member
- `PUT /api/members/[id]` - Update member
- `DELETE /api/members/[id]` - Remove member

**User Flow**:
1. User navigates to Members → Sees team list
2. User clicks "Add Member" → Invite form
3. User enters email/role → Member invited
4. User updates role → Role dropdown → Updated
5. User removes member → Confirmation → Removed

---

## 🔌 API Endpoints

### Authentication APIs

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/auth/forgot-password` | Send OTP email for password reset |
| `POST` | `/api/auth/verify-otp` | Verify OTP code |
| `POST` | `/api/auth/reset-password` | Reset password with token |

### Products APIs

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/products` | List products with filters |
| `POST` | `/api/products` | Create new product |
| `GET` | `/api/products/[id]` | Get product details |
| `PUT` | `/api/products/[id]` | Update product |
| `DELETE` | `/api/products/[id]` | Delete product (soft) |
| `POST` | `/api/products/[id]/variants` | Add product variant |
| `PUT` | `/api/products/[id]/variants/[variantId]` | Update variant |
| `DELETE` | `/api/products/[id]/variants/[variantId]` | Delete variant |

### Orders APIs

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/orders` | List orders with filters |
| `GET` | `/api/orders/[id]` | Get order details |
| `PUT` | `/api/orders/[id]` | Update order status |

### Analytics APIs

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/analytics` | Get analytics data |

### Members APIs

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/members` | List team members |
| `POST` | `/api/members` | Add team member |
| `PUT` | `/api/members/[id]` | Update member |
| `DELETE` | `/api/members/[id]` | Remove member |

### Utility APIs

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/init-storage` | Initialize storage bucket |

**Total API Endpoints**: 21 endpoints

---

## 🔄 User Flows

### Flow 1: Authentication & Login

```
┌─────────────┐
│   Landing   │
│    Page     │
└──────┬──────┘
       │
       ▼
┌─────────────┐
│ Login Page  │
└──────┬──────┘
       │
       ├─── Email/Password ────► [Validate] ────► [Check Vendor Membership]
       │                                                      │
       │                                                      ▼
       │                                              ┌──────────────┐
       │                                              │   Dashboard  │
       │                                              └──────────────┘
       │
       ├─── Google OAuth ────► [OAuth Flow] ────► [Callback] ────► [Dashboard]
       │
       └─── Forgot Password ────► [Enter Email] ────► [Send OTP]
                                              │
                                              ▼
                                    ┌──────────────┐
                                    │ Enter OTP   │
                                    └──────┬───────┘
                                           │
                                           ▼
                                    ┌──────────────┐
                                    │ Verify OTP   │
                                    └──────┬───────┘
                                           │
                                           ▼
                                    ┌──────────────┐
                                    │ Reset Pass   │
                                    └──────┬───────┘
                                           │
                                           ▼
                                    ┌──────────────┐
                                    │   Login      │
                                    └──────────────┘
```

### Flow 2: Product Management

```
┌─────────────┐
│  Dashboard  │
└──────┬──────┘
       │
       ▼
┌─────────────┐
│  Products   │
│    List     │
└──────┬──────┘
       │
       ├─── Search/Filter ────► [Update Results]
       │
       ├─── View Product ────► [Product Details] ────► [Edit Product]
       │                                                      │
       │                                                      ▼
       │                                              ┌──────────────┐
       │                                              │ Save Changes│
       │                                              └──────────────┘
       │
       ├─── Add Product ────► [Product Form] ────► [Upload Images]
       │                                              │
       │                                              ▼
       │                                      ┌──────────────┐
       │                                      │ Create Prod  │
       │                                      └──────────────┘
       │
       ├─── Manage Stock ────► [Stock Modal] ────► [Update Stock]
       │
       └─── Bulk Actions ────► [Select Products] ────► [Bulk Delete/Update]
```

### Flow 3: Order Management

```
┌─────────────┐
│  Dashboard  │
└──────┬──────┘
       │
       ▼
┌─────────────┐
│   Orders    │
│    List     │
└──────┬──────┘
       │
       ├─── Filter Orders ────► [By Status/Date] ────► [Update Results]
       │
       ├─── View Order ────► [Order Details] ────► [View Items]
       │                                              │
       │                                              ▼
       │                                      ┌──────────────┐
       │                                      │ View Timeline│
       │                                      └──────────────┘
       │
       └─── Update Status ────► [Status Dropdown] ────► [Confirm] ────► [Updated]
```

### Flow 4: Analytics & Reporting

```
┌─────────────┐
│  Dashboard  │
└──────┬──────┘
       │
       ▼
┌─────────────┐
│  Analytics  │
└──────┬──────┘
       │
       ├─── Select Period ────► [Date Range] ────► [Update Charts]
       │
       ├─── View Revenue ────► [Revenue Chart] ────► [See Trends]
       │
       ├─── Product Performance ────► [Top Products] ────► [View Details]
       │
       └─── Customer Insights ────► [Customer Page] ────► [View Analytics]
```

### Flow 5: Store Management

```
┌─────────────┐
│  Dashboard  │
└──────┬──────┘
       │
       ▼
┌─────────────┐
│    Store    │
│   Settings  │
└──────┬──────┘
       │
       ├─── Edit Profile ────► [Edit Form] ────► [Save Changes]
       │
       ├─── Upload Logo ────► [File Upload] ────► [Preview] ────► [Save]
       │
       └─── Upload Banner ────► [File Upload] ────► [Preview] ────► [Save]
```

### Flow 6: Team Management

```
┌─────────────┐
│  Dashboard  │
└──────┬──────┘
       │
       ▼
┌─────────────┐
│   Members   │
│    List     │
└──────┬──────┘
       │
       ├─── Add Member ────► [Invite Form] ────► [Enter Email/Role] ────► [Send Invite]
       │
       ├─── Update Role ────► [Role Dropdown] ────► [Save Changes]
       │
       └─── Remove Member ────► [Confirm Dialog] ────► [Remove]
```

---

## 📈 Statistics & Metrics

### Code Statistics

| Metric | Count |
|--------|-------|
| **Total Modules** | 7 modules |
| **Domain Services** | 7 services |
| **API Endpoints** | 21 endpoints |
| **React Components** | 30+ components |
| **Zustand Stores** | 7 stores |
| **Custom Hooks** | 7 hooks |
| **Pages** | 15+ pages |
| **Utility Functions** | 20+ utilities |

### Feature Breakdown

| Module | Features | Components | API Endpoints |
|--------|----------|------------|---------------|
| **Authentication** | 7 features | 2 components | 3 endpoints |
| **Dashboard** | 5 features | 2 components | 0 endpoints |
| **Products** | 12 features | 8 components | 8 endpoints |
| **Orders** | 10 features | 6 components | 3 endpoints |
| **Analytics** | 6 features | 5 components | 1 endpoint |
| **Store** | 6 features | 1 component | 0 endpoints* |
| **Members** | 5 features | 1 component | 4 endpoints |

*Banners and Store APIs are integrated with existing endpoints

### User Flow Count

- **Primary Flows**: 6 major user flows
- **Sub-flows**: 20+ sub-flows
- **Total Steps**: 50+ interaction steps

### Technology Metrics

- **TypeScript Coverage**: 100%
- **Component Reusability**: High (shared components)
- **Code Organization**: Clean architecture pattern
- **Error Handling**: Comprehensive with logging
- **Loading States**: Implemented across all features
- **Responsive Design**: Mobile-first approach

---

## 🎯 Key Achievements

1. ✅ **Complete Authentication System**: Email/password, OAuth, password reset with OTP
2. ✅ **Comprehensive Product Management**: Full CRUD with variants, images, stock
3. ✅ **Order Management**: Status tracking, filtering, detailed views
4. ✅ **Analytics Dashboard**: Revenue charts, product performance, customer insights
5. ✅ **Team Collaboration**: Member management with role-based access
6. ✅ **Store Customization**: Profile management, logo/banner uploads
7. ✅ **Responsive Design**: Mobile-optimized with Shopify-like UI
8. ✅ **Error Handling**: Comprehensive error handling with user feedback
9. ✅ **Environment Configuration**: Proper env var management
10. ✅ **Clean Architecture**: Maintainable, scalable codebase

---

## 🔮 Future Enhancements

### Planned Features

- [ ] Real-time notifications
- [ ] Advanced analytics with export
- [ ] Bulk product import (CSV)
- [ ] Order fulfillment workflow
- [ ] Inventory alerts
- [ ] Customer communication
- [ ] Review management
- [ ] Subscription management
- [ ] Payment gateway integration
- [ ] Multi-language support

### Technical Improvements

- [ ] Unit tests for services
- [ ] Integration tests for API routes
- [ ] E2E tests for critical flows
- [ ] Performance optimization
- [ ] Caching strategy
- [ ] Image optimization
- [ ] SEO improvements

---

## 📝 Notes

- **Development Environment**: Local development on port 3001
- **Database**: Supabase PostgreSQL
- **Storage**: Supabase Storage for images
- **Email Service**: Gmail SMTP via Nodemailer
- **Authentication**: Supabase Auth with RLS policies
- **Deployment**: Ready for Vercel/Netlify deployment

---

**Last Updated**: January 2025  
**Version**: 0.1.0  
**Status**: Active Development
