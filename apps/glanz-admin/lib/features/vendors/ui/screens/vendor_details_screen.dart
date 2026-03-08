import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import '../../logic/vendor_provider.dart';
import '../../data/models/vendor_model.dart';
import '../../../../features/auth/logic/auth_provider.dart';
import '../../../../features/products/logic/product_provider.dart';

class VendorDetailsScreen extends StatefulWidget {
  final String vendorId;

  const VendorDetailsScreen({super.key, required this.vendorId});

  @override
  State<VendorDetailsScreen> createState() => _VendorDetailsScreenState();
}

class _VendorDetailsScreenState extends State<VendorDetailsScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      context.read<VendorProvider>().fetchVendorDetails(widget.vendorId);
      context.read<ProductProvider>().fetchVendorProducts(widget.vendorId);
    });
  }

  Future<void> _makePhoneCall(String phoneNumber) async {
    final Uri launchUri = Uri(scheme: 'tel', path: phoneNumber);
    if (await canLaunchUrl(launchUri)) {
      await launchUrl(launchUri);
    }
  }

  Future<void> _openWhatsApp(String phoneNumber) async {
    String phone = phoneNumber.replaceAll(RegExp(r'[^0-9]'), '');
    if (phone.length == 10) phone = '91$phone';
    final Uri launchUri = Uri.parse("https://wa.me/$phone");
    if (await canLaunchUrl(launchUri)) {
      await launchUrl(launchUri, mode: LaunchMode.externalApplication);
    }
  }

  void _updateStatus(String status) async {
    final adminId = context.read<AuthProvider>().user?.id;
    if (adminId == null) return;

    try {
      await context.read<VendorProvider>().updateVendorStatus(widget.vendorId, status, adminId);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Vendor status updated to ${status.toUpperCase()}')),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Error: $e')));
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Vendor Details')),
      body: Consumer<VendorProvider>(
        builder: (context, provider, _) {
          if (provider.isDetailLoading) {
            return const Center(child: CircularProgressIndicator());
          }

          final vendor = provider.selectedVendor;
          if (vendor == null) {
            return const Center(child: Text('Vendor not found'));
          }

          return SingleChildScrollView(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                _buildHeader(vendor),
                const SizedBox(height: 24),
                _buildStatsGrid(vendor),
                const SizedBox(height: 24),
                _buildContactInfo(vendor),
                const SizedBox(height: 24),
                _buildBusinessInfo(vendor),
                const SizedBox(height: 24),
                _buildBankInfo(vendor),
                const SizedBox(height: 24),
                _buildVendorProducts(),
                const SizedBox(height: 32),
                _buildActions(vendor),
                const SizedBox(height: 40),
              ],
            ),
          );
        },
      ),
    );
  }

  Widget _buildHeader(Vendor vendor) {
    return Column(
      children: [
        Center(
          child: Container(
            width: 100,
            height: 100,
            decoration: BoxDecoration(
              color: Colors.grey.shade100,
              shape: BoxShape.circle,
              border: Border.all(color: Colors.grey.shade200, width: 2),
              image: vendor.logoUrl != null
                  ? DecorationImage(image: NetworkImage(vendor.logoUrl!), fit: BoxFit.cover)
                  : null,
            ),
            child: vendor.logoUrl == null
                ? const Icon(Icons.storefront, size: 50, color: Colors.grey)
                : null,
          ),
        ),
        const SizedBox(height: 16),
        Text(
          vendor.storeName,
          style: const TextStyle(fontSize: 22, fontWeight: FontWeight.bold),
        ),
        const SizedBox(height: 4),
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
          decoration: BoxDecoration(
            color: _getStatusColor(vendor.status).withOpacity(0.1),
            borderRadius: BorderRadius.circular(20),
          ),
          child: Text(
            vendor.status.toUpperCase(),
            style: TextStyle(
              color: _getStatusColor(vendor.status),
              fontSize: 12,
              fontWeight: FontWeight.bold,
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildStatsGrid(Vendor vendor) {
    return Row(
      children: [
        Expanded(child: _StatsCard(label: 'Products', value: vendor.totalProducts.toString(), icon: Icons.inventory_2_outlined)),
        const SizedBox(width: 12),
        Expanded(child: _StatsCard(label: 'Orders', value: vendor.totalOrders.toString(), icon: Icons.shopping_bag_outlined)),
        const SizedBox(width: 12),
        Expanded(child: _StatsCard(label: 'Revenue', value: '₹${vendor.totalRevenue.toStringAsFixed(0)}', icon: Icons.account_balance_wallet_outlined, color: Colors.green)),
      ],
    );
  }

  Widget _buildContactInfo(Vendor vendor) {
    return _buildCard(
      title: 'Contact Information',
      child: Column(
        children: [
          _buildInfoRow('Owner Name', vendor.businessName),
          _buildInfoRow('Email', vendor.email),
          _buildInfoRow('Phone', vendor.phone),
          const SizedBox(height: 16),
          Row(
            children: [
              Expanded(
                child: ElevatedButton.icon(
                  onPressed: () => _makePhoneCall(vendor.phone),
                  icon: const Icon(Icons.call, size: 18),
                  label: const Text('Call'),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Colors.blue,
                    foregroundColor: Colors.white,
                  ),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: ElevatedButton.icon(
                  onPressed: () => _openWhatsApp(vendor.phone),
                  icon: const Icon(Icons.chat_bubble_outline, size: 18),
                  label: const Text('WhatsApp'),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFF25D366),
                    foregroundColor: Colors.white,
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildBusinessInfo(Vendor vendor) {
    final address = [
      vendor.addressLine1,
      vendor.addressLine2,
      vendor.city,
      vendor.state,
      vendor.pincode
    ].where((e) => e != null && e.isNotEmpty).join(', ');

    return _buildCard(
      title: 'Business Details',
      child: Column(
        children: [
          _buildInfoRow('GST Number', vendor.gstNumber ?? 'N/A'),
          _buildInfoRow('Store Slug', vendor.storeSlug),
          _buildInfoRow('Address', address.isEmpty ? 'N/A' : address),
          _buildInfoRow('Member Since', DateFormat('MMM d, y').format(vendor.createdAt)),
        ],
      ),
    );
  }

  Widget _buildBankInfo(Vendor vendor) {
    // Hidden in this version or optional, but requested as "dito copy of web-admin"
    // Web-admin might show bank details for verification
    return _buildCard(
      title: 'Verification Info',
      child: Column(
        children: [
          _buildInfoRow('PAN Number', vendor.panNumber ?? 'N/A'),
          _buildInfoRow('Subscription', vendor.subscriptionPlan ?? 'Basic'),
        ],
      ),
    );
  }

  Widget _buildActions(Vendor vendor) {
    return Column(
      children: [
        if (vendor.status == 'pending')
          SizedBox(
            width: double.infinity,
            child: ElevatedButton(
              onPressed: () => _updateStatus('active'),
              style: ElevatedButton.styleFrom(
                backgroundColor: Colors.green,
                foregroundColor: Colors.white,
                padding: const EdgeInsets.symmetric(vertical: 16),
              ),
              child: const Text('APPROVE VENDOR'),
            ),
          ),
        if (vendor.status == 'active')
          SizedBox(
            width: double.infinity,
            child: OutlinedButton(
              onPressed: () => _updateStatus('suspended'),
              style: OutlinedButton.styleFrom(
                foregroundColor: Colors.red,
                side: const BorderSide(color: Colors.red),
                padding: const EdgeInsets.symmetric(vertical: 16),
              ),
              child: const Text('SUSPEND VENDOR'),
            ),
          ),
        if (vendor.status == 'suspended')
          SizedBox(
            width: double.infinity,
            child: ElevatedButton(
              onPressed: () => _updateStatus('active'),
              style: ElevatedButton.styleFrom(
                backgroundColor: Colors.green,
                foregroundColor: Colors.white,
                padding: const EdgeInsets.symmetric(vertical: 16),
              ),
              child: const Text('REACTIVATE VENDOR'),
            ),
          ),
      ],
    );
  }

  Widget _buildCard({required String title, required Widget child}) {
    return Card(
      elevation: 0,
      shape: RoundedRectangleBorder(
        side: BorderSide(color: Colors.grey.shade200),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(title, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
            const SizedBox(height: 12),
            const Divider(height: 1),
            const SizedBox(height: 12),
            child,
          ],
        ),
      ),
    );
  }

  Widget _buildInfoRow(String label, String value) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 6),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 100,
            child: Text(label, style: TextStyle(color: Colors.grey.shade600, fontSize: 13)),
          ),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              value,
              style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w500),
              textAlign: TextAlign.end,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildVendorProducts() {
    return Consumer<ProductProvider>(
      builder: (context, provider, _) {
        if (provider.isVendorProductsLoading) {
          return const Center(child: Padding(
            padding: EdgeInsets.all(20.0),
            child: CircularProgressIndicator(),
          ));
        }

        final products = provider.vendorProducts;
        if (products.isEmpty) {
          return _buildCard(
            title: 'Products',
            child: const Center(child: Text('No products found for this vendor')),
          );
        }
        final productCount = products.length;

        return _buildCard(
          title: 'Products ($productCount)',
          child: ListView.separated(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            itemCount: products.length,
            separatorBuilder: (_, __) => const Divider(),
            itemBuilder: (context, index) {
              final product = products[index];
              final mainImage = product.mainImage;
              return ListTile(
                contentPadding: EdgeInsets.zero,
                leading: mainImage != null
                    ? ClipRRect(
                        borderRadius: BorderRadius.circular(4),
                        child: Image.network(mainImage, width: 40, height: 40, fit: BoxFit.cover),
                      )
                    : Container(width: 40, height: 40, color: Colors.grey.shade100, child: const Icon(Icons.inventory_2_outlined, size: 20)),
                title: Text(product.name, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.bold)),
                subtitle: Text(product.category?.name ?? 'No Category', style: const TextStyle(fontSize: 12)),
                trailing: const Icon(Icons.chevron_right, size: 20),
                onTap: () => context.push('/products/${product.id}'),
              );
            },
          ),
        );
      },
    );
  }

  Color _getStatusColor(String status) {
    switch (status.toLowerCase()) {
      case 'active': return Colors.green;
      case 'pending': return Colors.orange;
      case 'suspended': return Colors.red;
      default: return Colors.grey;
    }
  }
}

class _StatsCard extends StatelessWidget {
  final String label;
  final String value;
  final IconData icon;
  final Color? color;

  const _StatsCard({required this.label, required this.value, required this.icon, this.color});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: (color ?? Colors.blue).withOpacity(0.05),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: (color ?? Colors.blue).withOpacity(0.1)),
      ),
      child: Column(
        children: [
          Icon(icon, color: color ?? Colors.blue, size: 20),
          const SizedBox(height: 8),
          Text(value, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
          Text(label, style: TextStyle(color: Colors.grey.shade600, fontSize: 10)),
        ],
      ),
    );
  }
}
