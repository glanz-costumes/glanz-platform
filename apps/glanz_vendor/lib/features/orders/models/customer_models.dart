/// Customer models for create order flow.
/// Mirrors web-vendor Customer and CustomerAddress types.
class CustomerAddress {
  CustomerAddress({
    required this.id,
    required this.fullName,
    required this.phone,
    required this.addressLine1,
    this.addressLine2,
    this.landmark,
    required this.city,
    required this.state,
    required this.pincode,
    required this.country,
    this.isDefault = false,
  });

  final String id;
  final String fullName;
  final String phone;
  final String addressLine1;
  final String? addressLine2;
  final String? landmark;
  final String city;
  final String state;
  final String pincode;
  final String country;
  final bool isDefault;

  factory CustomerAddress.fromJson(Map<String, dynamic> json) {
    return CustomerAddress(
      id: json['id'] as String? ?? '',
      fullName: json['full_name'] as String? ?? '',
      phone: json['phone'] as String? ?? '',
      addressLine1: json['address_line1'] as String? ?? '',
      addressLine2: json['address_line2'] as String?,
      landmark: json['landmark'] as String?,
      city: json['city'] as String? ?? '',
      state: json['state'] as String? ?? '',
      pincode: json['pincode'] as String? ?? '',
      country: json['country'] as String? ?? 'India',
      isDefault: json['is_default'] as bool? ?? false,
    );
  }
}

class Customer {
  Customer({
    required this.id,
    required this.email,
    this.phone,
    this.fullName,
    this.addresses = const [],
  });

  final String id;
  final String email;
  final String? phone;
  final String? fullName;
  final List<CustomerAddress> addresses;

  factory Customer.fromJson(Map<String, dynamic> json) {
    final addrRaw = json['addresses'];
    List<CustomerAddress> addrs = [];
    if (addrRaw is List) {
      addrs = addrRaw
          .whereType<Map<String, dynamic>>()
          .map(CustomerAddress.fromJson)
          .toList();
    }
    return Customer(
      id: json['id'] as String? ?? '',
      email: json['email'] as String? ?? '',
      phone: json['phone'] as String?,
      fullName: json['full_name'] as String?,
      addresses: addrs,
    );
  }
}
