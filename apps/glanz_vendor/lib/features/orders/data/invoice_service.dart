import 'dart:io';

import 'package:path_provider/path_provider.dart';
import 'package:pdf/pdf.dart';
import 'package:pdf/widgets.dart' as pw;

import '../models/order_models.dart';
import '../../store/models/vendor_profile.dart';

/// Generates invoice PDF matching web-vendor design.
/// Uses same layout: header, vendor/customer, items table, totals, footer.
class InvoiceService {
  static String _formatCurrency(double amount) {
    return 'Rs ${amount.toStringAsFixed(2)}';
  }

  static String _formatDate(DateTime d) {
    const months = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December',
    ];
    return '${d.day} ${months[d.month - 1]} ${d.year}';
  }

  static String _paymentMethodDisplay(String? method) {
    if (method == null || method.isEmpty) return 'N/A';
    final m = method.toLowerCase();
    if (m == 'razorpay' || m == 'online') return 'Razorpay';
    if (m == 'stripe') return 'Online';
    if (m == 'cod' || m == 'cash_on_delivery') return 'Cash on Delivery';
    return method.toUpperCase();
  }

  /// Generate PDF bytes for the given order and vendor profile.
  static Future<pw.Document> generateInvoice({
    required OrderDetail order,
    required VendorProfile vendor,
  }) async {
    final pdf = pw.Document();
    const margin = 20.0;

    pdf.addPage(
      pw.MultiPage(
        pageFormat: PdfPageFormat.a4,
        margin: pw.EdgeInsets.all(margin),
        build: (context) => [
          // Header
          pw.Center(
            child: pw.Text(
              'INVOICE',
              style: pw.TextStyle(
                fontSize: 24,
                fontWeight: pw.FontWeight.bold,
              ),
            ),
          ),
          pw.SizedBox(height: 15),

          // From (vendor) - left
          pw.Row(
            crossAxisAlignment: pw.CrossAxisAlignment.start,
            children: [
              pw.Expanded(
                child: pw.Column(
                  crossAxisAlignment: pw.CrossAxisAlignment.start,
                  children: [
                    pw.Text('From:', style: pw.TextStyle(fontSize: 10)),
                    pw.SizedBox(height: 4),
                    pw.Text(
                      vendor.storeName.isNotEmpty
                          ? vendor.storeName
                          : (vendor.businessName ?? 'Vendor'),
                      style: pw.TextStyle(fontSize: 10, fontWeight: pw.FontWeight.bold),
                    ),
                    ..._buildAddressLines(
                      vendor.addressLine1,
                      null,
                      vendor.city,
                      vendor.state,
                      vendor.pincode,
                    ),
                    if (vendor.email != null) pw.Text('Email: ${vendor.email}', style: pw.TextStyle(fontSize: 10)),
                    if (vendor.phone != null) pw.Text('Phone: ${vendor.phone}', style: pw.TextStyle(fontSize: 10)),
                    if (vendor.gstNumber != null && vendor.gstNumber!.isNotEmpty)
                      pw.Text('GSTIN: ${vendor.gstNumber}', style: pw.TextStyle(fontSize: 10)),
                  ],
                ),
              ),
              pw.Expanded(
                child: pw.Column(
                  crossAxisAlignment: pw.CrossAxisAlignment.end,
                  children: [
                    pw.Text('Bill To:', style: pw.TextStyle(fontSize: 10)),
                    pw.SizedBox(height: 4),
                    pw.Text(
                      order.customer?.fullName ??
                          order.shippingAddress?.fullName ??
                          'Customer',
                      style: pw.TextStyle(fontSize: 10, fontWeight: pw.FontWeight.bold),
                    ),
                    if (order.shippingAddress != null) ...[
                      ..._buildAddressLines(
                        order.shippingAddress!.addressLine1,
                        order.shippingAddress!.addressLine2,
                        order.shippingAddress!.city,
                        order.shippingAddress!.state,
                        order.shippingAddress!.pincode,
                      ),
                    ],
                    if (order.customer?.email != null)
                      pw.Text('Email: ${order.customer!.email}', style: pw.TextStyle(fontSize: 10)),
                    if (order.customer?.phone != null)
                      pw.Text('Phone: ${order.customer!.phone}', style: pw.TextStyle(fontSize: 10)),
                  ],
                ),
              ),
            ],
          ),
          pw.SizedBox(height: 12),

          // Invoice details (right)
          pw.Align(
            alignment: pw.Alignment.centerRight,
            child: pw.Column(
              crossAxisAlignment: pw.CrossAxisAlignment.end,
              children: [
                pw.Text('Invoice #: ${order.orderNumber}', style: pw.TextStyle(fontSize: 10)),
                pw.Text('Date: ${_formatDate(order.createdAt)}', style: pw.TextStyle(fontSize: 10)),
                if (order.shippedAt != null)
                  pw.Text('Shipped: ${_formatDate(order.shippedAt!)}', style: pw.TextStyle(fontSize: 10)),
              ],
            ),
          ),
          pw.SizedBox(height: 10),

          pw.Divider(thickness: 0.5),
          pw.SizedBox(height: 10),

          // Items table header
          pw.Table(
            border: pw.TableBorder.all(width: 0.3),
            columnWidths: {
              0: const pw.FlexColumnWidth(3),
              1: const pw.FlexColumnWidth(0.8),
              2: const pw.FlexColumnWidth(1.2),
              3: const pw.FlexColumnWidth(1.2),
            },
            children: [
              pw.TableRow(
                decoration: pw.BoxDecoration(color: PdfColors.grey200),
                children: [
                  pw.Padding(
                    padding: const pw.EdgeInsets.all(6),
                    child: pw.Text('Item', style: pw.TextStyle(fontSize: 10, fontWeight: pw.FontWeight.bold)),
                  ),
                  pw.Padding(
                    padding: const pw.EdgeInsets.all(6),
                    child: pw.Text('Qty', style: pw.TextStyle(fontSize: 10, fontWeight: pw.FontWeight.bold)),
                  ),
                  pw.Padding(
                    padding: const pw.EdgeInsets.all(6),
                    child: pw.Text('Unit Price', style: pw.TextStyle(fontSize: 10, fontWeight: pw.FontWeight.bold)),
                  ),
                  pw.Padding(
                    padding: const pw.EdgeInsets.all(6),
                    child: pw.Text('Total', style: pw.TextStyle(fontSize: 10, fontWeight: pw.FontWeight.bold)),
                  ),
                ],
              ),
              ...order.orderItems.map((item) {
                final name = item.variantName != null && item.variantName!.isNotEmpty
                    ? '${item.productName ?? 'Item'} (${item.variantName})'
                    : (item.productName ?? 'Item');
                return pw.TableRow(
                  children: [
                    pw.Padding(
                      padding: const pw.EdgeInsets.all(6),
                      child: pw.Text(name, style: const pw.TextStyle(fontSize: 10)),
                    ),
                    pw.Padding(
                      padding: const pw.EdgeInsets.all(6),
                      child: pw.Text('${item.quantity}', style: const pw.TextStyle(fontSize: 10)),
                    ),
                    pw.Padding(
                      padding: const pw.EdgeInsets.all(6),
                      child: pw.Text(_formatCurrency(item.unitPrice), style: const pw.TextStyle(fontSize: 10)),
                    ),
                    pw.Padding(
                      padding: const pw.EdgeInsets.all(6),
                      child: pw.Text(_formatCurrency(item.totalPrice), style: const pw.TextStyle(fontSize: 10)),
                    ),
                  ],
                );
              }),
            ],
          ),
          pw.SizedBox(height: 10),

          pw.Divider(thickness: 0.5),
          pw.SizedBox(height: 10),

          // Totals
          pw.Align(
            alignment: pw.Alignment.centerRight,
            child: pw.Column(
              crossAxisAlignment: pw.CrossAxisAlignment.end,
              children: [
                _totalRow('Subtotal:', order.subtotal),
                if (order.taxAmount > 0) _totalRow('GST:', order.taxAmount),
                if (order.shippingAmount > 0) _totalRow('Shipping:', order.shippingAmount),
                if (order.discountAmount > 0) _totalRow('Discount:', -order.discountAmount),
                pw.SizedBox(height: 4),
                pw.Container(
                  padding: const pw.EdgeInsets.symmetric(vertical: 4),
                  decoration: const pw.BoxDecoration(
                    border: pw.Border(
                      bottom: pw.BorderSide(width: 0.3),
                    ),
                  ),
                ),
                pw.SizedBox(height: 4),
                pw.Row(
                  mainAxisAlignment: pw.MainAxisAlignment.end,
                  children: [
                    pw.Text('Total:', style: pw.TextStyle(fontSize: 12, fontWeight: pw.FontWeight.bold)),
                    pw.SizedBox(width: 20),
                    pw.Text(_formatCurrency(order.totalAmount),
                        style: pw.TextStyle(fontSize: 12, fontWeight: pw.FontWeight.bold)),
                  ],
                ),
              ],
            ),
          ),
          pw.SizedBox(height: 16),

          // Payment method
          pw.Text(
            'Payment Method: ${_paymentMethodDisplay(order.paymentMethodAtOrderTime)}',
            style: pw.TextStyle(fontSize: 10),
          ),
          pw.SizedBox(height: 24),

          // Footer
          pw.Center(
            child: pw.Text(
              'This is a computer-generated invoice and does not require a signature.',
              style: pw.TextStyle(fontSize: 8, color: PdfColor.fromHex('#6B7280')),
              textAlign: pw.TextAlign.center,
            ),
          ),
        ],
      ),
    );

    return pdf;
  }

  static List<pw.Widget> _buildAddressLines(
    String? line1,
    String? line2,
    String? city,
    String? state,
    String? pincode,
  ) {
    final list = <pw.Widget>[];
    if (line1 != null && line1.isNotEmpty) {
      list.add(pw.Text(line1, style: pw.TextStyle(fontSize: 10)));
    }
    if (line2 != null && line2.isNotEmpty) {
      list.add(pw.Text(line2, style: pw.TextStyle(fontSize: 10)));
    }
    if (city != null || state != null || pincode != null) {
      final parts = [city, state, pincode].where((x) => x != null && x.toString().isNotEmpty).toList();
      if (parts.isNotEmpty) {
        list.add(pw.Text(parts.join(', '), style: pw.TextStyle(fontSize: 10)));
      }
    }
    return list;
  }

  static pw.Widget _totalRow(String label, double amount) {
    return pw.Padding(
      padding: const pw.EdgeInsets.only(bottom: 4),
      child: pw.Row(
        mainAxisAlignment: pw.MainAxisAlignment.end,
        children: [
          pw.Text(label, style: const pw.TextStyle(fontSize: 10)),
          pw.SizedBox(width: 20),
          pw.Text(
            amount < 0 ? '-${_formatCurrency(-amount)}' : _formatCurrency(amount),
            style: const pw.TextStyle(fontSize: 10),
          ),
        ],
      ),
    );
  }

  /// Save PDF to device and return file path.
  /// Saves to external storage Downloads folder on Android so the user
  /// can find the file easily. Falls back to app documents directory.
  static Future<File> saveInvoice({
    required OrderDetail order,
    required VendorProfile vendor,
  }) async {
    final pdf = await generateInvoice(order: order, vendor: vendor);
    final bytes = await pdf.save();
    final fileName = 'invoice-${order.orderNumber}.pdf';

    // Try external Downloads folder first (Android)
    Directory? dir;
    if (Platform.isAndroid) {
      dir = Directory('/storage/emulated/0/Download');
      if (!await dir.exists()) {
        dir = await getApplicationDocumentsDirectory();
      }
    } else {
      dir = await getApplicationDocumentsDirectory();
    }

    final file = File('${dir.path}/$fileName');
    await file.writeAsBytes(bytes);
    return file;
  }
}
