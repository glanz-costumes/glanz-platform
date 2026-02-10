/// Vendor profile model for "My Store" feature.
///
/// Mirrors a subset of `VendorProfile` from the web-vendor
/// store domain.
class VendorProfile {
  VendorProfile({
    required this.id,
    required this.storeName,
    this.ownerName,
    this.description,
    this.logoUrl,
    this.bannerUrl,
    this.businessName,
    this.gstNumber,
    this.panNumber,
    this.email,
    this.phone,
    this.addressLine1,
    this.city,
    this.state,
    this.pincode,
    this.country,
    this.bankAccountNumber,
    this.bankIfscCode,
    this.bankAccountHolderName,
    this.bankName,
    this.bankUpi,
  });

  final String id;
  final String storeName;
  final String? ownerName;
  final String? description;
  final String? logoUrl;
  final String? bannerUrl;
  final String? businessName;
  final String? gstNumber;
  final String? panNumber;
  final String? email;
  final String? phone;
  final String? addressLine1;
  final String? city;
  final String? state;
  final String? pincode;
  final String? country;
  final String? bankAccountNumber;
  final String? bankIfscCode;
  final String? bankAccountHolderName;
  final String? bankName;
  final String? bankUpi;

  factory VendorProfile.fromJson(Map<String, dynamic> json) {
    return VendorProfile(
      id: json['id'] as String,
      storeName: json['store_name'] as String? ?? '',
      ownerName: json['owner_name'] as String?,
      description: json['description'] as String?,
      logoUrl: json['logo_url'] as String?,
      bannerUrl: json['banner_url'] as String?,
      businessName: json['business_name'] as String?,
      gstNumber: json['gst_number'] as String?,
      panNumber: json['pan_number'] as String?,
      email: json['email'] as String?,
      phone: json['phone'] as String?,
      addressLine1: json['address_line1'] as String?,
      city: json['city'] as String?,
      state: json['state'] as String?,
      pincode: json['pincode'] as String?,
      country: json['country'] as String?,
      bankAccountNumber: json['bank_account_number'] as String?,
      bankIfscCode: json['bank_ifsc_code'] as String?,
      bankAccountHolderName: json['bank_account_holder_name'] as String?,
      bankName: json['bank_name'] as String?,
      bankUpi: json['bank_upi'] as String?,
    );
  }
}

