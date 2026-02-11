# 3. Vendors

Vendor list, detail, create, and edit.

## Web-admin reference

- Routes: `/dashboard/vendors`, `/dashboard/vendors/new`, `/dashboard/vendors/[id]`, `/dashboard/vendors/[id]/edit`
- API: `GET/POST /api/vendors`, `GET/PUT /api/vendors/[id]`, `GET /api/vendors/[id]/financial`, `GET /api/vendors/[id]/orders`, etc.

## Main files to add

| File | Purpose |
|------|---------|
| `lib/features/vendors/screens/vendors_list_screen.dart` | List all vendors |
| `lib/features/vendors/screens/vendor_detail_screen.dart` | Vendor profile + tabs (Overview, Orders) |
| `lib/features/vendors/screens/vendor_edit_screen.dart` | Edit vendor |
| `lib/features/vendors/screens/vendor_create_screen.dart` | Create new vendor |
| `lib/features/vendors/services/vendors_service.dart` | API calls for vendors |
| `lib/features/vendors/models/vendor.dart` | Vendor model |

## Models / types

- Vendor, VendorProfile, VendorFinancial, VendorListItem

## Status

- [ ] Vendors list screen
- [ ] Vendor detail screen (overview + orders)
- [ ] Create / edit screens
- [ ] Vendors service
