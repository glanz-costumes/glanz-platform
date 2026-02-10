/// Lightweight vendor user model used by the vendor app.
///
/// This mirrors the shape used in the web-vendor `use-auth-store`.
class VendorUser {
  const VendorUser({
    required this.id,
    required this.email,
    required this.role,
    required this.fullName,
  });

  final String id;
  final String email;
  final String role;
  final String fullName;
}

/// Vendor membership information from `vendor_members` table.
class VendorMembership {
  const VendorMembership({
    required this.id,
    required this.vendorId,
    required this.role,
  });

  final String id;
  final String vendorId;
  final String role;
}

