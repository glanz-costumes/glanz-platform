import 'package:flutter/services.dart';
import 'package:intl/intl.dart';
import 'package:pdf/pdf.dart';
import 'package:pdf/widgets.dart' as pw;

import '../models/order_detail_models.dart';

class InvoiceService {
  Future<Uint8List> generateInvoice(OrderDetail order) async {
    final pdf = pw.Document();

    final currencyFormat = NumberFormat.currency(
      locale: 'en_IN',
      symbol: '',
      decimalDigits: 2,
    );
    final dateFormat = DateFormat('dd MMM, yyyy');

    // Load logo from assets
    pw.Widget logoWidget;
    try {
      final ByteData logoData = await rootBundle.load('assets/logo.png');
      final Uint8List logoBytes = logoData.buffer.asUint8List();
      final pw.MemoryImage logoPwImage = pw.MemoryImage(logoBytes);
      logoWidget = pw.Image(logoPwImage, height: 14 * PdfPageFormat.mm);
    } catch (e) {
      // Fallback to text logo if image fails to load
      logoWidget = pw.Container(
        height: 14 * PdfPageFormat.mm,
        alignment: pw.Alignment.centerLeft,
        child: pw.Text(
          'GLANZ',
          style: pw.TextStyle(
            fontSize: 20,
            fontWeight: pw.FontWeight.bold,
            color: PdfColor.fromHex('#da3d34'),
          ),
        ),
      );
    }

    pdf.addPage(
      pw.MultiPage(
        pageFormat: PdfPageFormat.a4,
        margin: const pw.EdgeInsets.all(10 * PdfPageFormat.mm),
        build: (pw.Context context) {
          return [
            // ========== HEADER ==========
            pw.Container(
              decoration: pw.BoxDecoration(
                border: pw.Border.all(color: PdfColors.black, width: 0.2),
              ),
              child: pw.Padding(
                padding: const pw.EdgeInsets.all(3 * PdfPageFormat.mm),
                child: pw.Row(
                  mainAxisAlignment: pw.MainAxisAlignment.spaceBetween,
                  children: [
                    pw.Row(
                      children: [
                        logoWidget,
                        pw.SizedBox(width: 4 * PdfPageFormat.mm),
                        if (!(logoWidget
                            is pw.Container)) // Only show text if logo image is present
                          pw.Text(
                            'GLANZ',
                            style: pw.TextStyle(
                              fontSize: 14,
                              fontWeight: pw.FontWeight.bold,
                              color: PdfColor.fromHex('#da3d34'),
                            ),
                          ),
                      ],
                    ),
                    pw.Text(
                      'Tax Invoice',
                      style: pw.TextStyle(
                        fontSize: 16,
                        fontWeight: pw.FontWeight.bold,
                      ),
                    ),
                    pw.Column(
                      crossAxisAlignment: pw.CrossAxisAlignment.end,
                      children: [
                        pw.Text(
                          'Invoice No: ${order.invoiceNumber ?? 'N/A'}',
                          style: pw.TextStyle(fontSize: 8),
                        ),
                        pw.Text(
                          'Date: ${dateFormat.format(order.createdAt)}',
                          style: pw.TextStyle(fontSize: 8),
                        ),
                        pw.Text(
                          'Order No: ${order.orderNumber ?? order.id.substring(0, 8).toUpperCase()}',
                          style: pw.TextStyle(fontSize: 8),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ),

            // ========== SELLER & BUYER INFO ==========
            pw.Row(
              children: [
                // Sold By (Left)
                pw.Expanded(
                  child: pw.Container(
                    height: 35 * PdfPageFormat.mm,
                    decoration: pw.BoxDecoration(
                      border: pw.Border.all(color: PdfColors.black, width: 0.2),
                    ),
                    padding: const pw.EdgeInsets.all(3 * PdfPageFormat.mm),
                    child: pw.Column(
                      crossAxisAlignment: pw.CrossAxisAlignment.start,
                      children: [
                        pw.Text(
                          'Sold By:',
                          style: pw.TextStyle(
                            fontSize: 9,
                            fontWeight: pw.FontWeight.bold,
                          ),
                        ),
                        pw.Text(
                          order.vendor?.storeName ?? 'Glanz Ecommerce',
                          style: pw.TextStyle(fontSize: 8),
                        ),
                        if (order.vendor?.addressLine1 != null &&
                            order.vendor!.addressLine1!.isNotEmpty)
                          pw.Text(
                            order.vendor!.addressLine1!,
                            style: pw.TextStyle(fontSize: 8),
                          ),
                        if ((order.vendor?.city != null &&
                                order.vendor!.city!.isNotEmpty) ||
                            (order.vendor?.state != null &&
                                order.vendor!.state!.isNotEmpty))
                          pw.Text(
                            '${order.vendor?.city ?? ""}${order.vendor?.city != null && order.vendor!.city!.isNotEmpty && order.vendor?.state != null && order.vendor!.state!.isNotEmpty ? ", " : ""}${order.vendor?.state ?? ""}${order.vendor?.pincode != null && order.vendor!.pincode!.isNotEmpty ? " - ${order.vendor!.pincode}" : ""}',
                            style: pw.TextStyle(fontSize: 8),
                          ),
                        if (order.vendor?.gstNumber != null &&
                            order.vendor!.gstNumber!.isNotEmpty)
                          pw.Text(
                            'GSTIN: ${order.vendor!.gstNumber}',
                            style: pw.TextStyle(fontSize: 8),
                          ),
                        if (order.vendor?.panNumber != null &&
                            order.vendor!.panNumber!.isNotEmpty)
                          pw.Text(
                            'PAN: ${order.vendor!.panNumber}',
                            style: pw.TextStyle(fontSize: 8),
                          ),
                      ],
                    ),
                  ),
                ),
                // Shipping Address (Right)
                pw.Expanded(
                  child: pw.Container(
                    height: 35 * PdfPageFormat.mm,
                    decoration: pw.BoxDecoration(
                      border: pw.Border.all(color: PdfColors.black, width: 0.2),
                    ),
                    padding: const pw.EdgeInsets.all(3 * PdfPageFormat.mm),
                    child: pw.Column(
                      crossAxisAlignment: pw.CrossAxisAlignment.start,
                      children: [
                        pw.Text(
                          'Shipping Address:',
                          style: pw.TextStyle(
                            fontSize: 9,
                            fontWeight: pw.FontWeight.bold,
                          ),
                        ),
                        pw.Text(
                          order.shippingAddress?.fullName ?? 'Customer',
                          style: pw.TextStyle(fontSize: 8),
                        ),
                        pw.Text(
                          order.shippingAddress?.addressLine1 ?? '',
                          style: pw.TextStyle(fontSize: 8),
                        ),
                        if (order.shippingAddress?.addressLine2 != null)
                          pw.Text(
                            order.shippingAddress!.addressLine2!,
                            style: pw.TextStyle(fontSize: 8),
                          ),
                        pw.Text(
                          '${order.shippingAddress?.city ?? ''}, ${order.shippingAddress?.state ?? ''} - ${order.shippingAddress?.postalCode ?? ''}',
                          style: pw.TextStyle(fontSize: 8),
                        ),
                        pw.Text(
                          'Phone: ${order.shippingAddress?.phone ?? ''}',
                          style: pw.TextStyle(fontSize: 8),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),

            // ========== PRODUCT TABLE ==========
            pw.Table(
              border: pw.TableBorder.all(color: PdfColors.black, width: 0.2),
              children: [
                // Header
                pw.TableRow(
                  decoration: const pw.BoxDecoration(color: PdfColors.grey200),
                  children: [
                    _tableHeader('S.No', width: 10),
                    _tableHeader('Description', width: 85),
                    _tableHeader('Qty', width: 15),
                    _tableHeader('Unit Price (Rs)', width: 25),
                    _tableHeader('Tax (Rs)', width: 30),
                    _tableHeader('Amount (Rs)', width: 25),
                  ],
                ),
                // Data Rows
                ...List.generate(order.items.length, (index) {
                  final item = order.items[index];
                  final taxRate = 18.0;
                  final itemTotal = item.totalPrice;
                  final taxAmount =
                      itemTotal - (itemTotal / (1 + taxRate / 100));
                  final baseAmount = itemTotal - taxAmount;
                  final unitPrice = baseAmount / item.quantity;

                  return pw.TableRow(
                    children: [
                      _tableCell((index + 1).toString()),
                      _tableCell(() {
                        String desc =
                            '${item.productName}${item.variantName != null ? ' (${item.variantName})' : ''}';
                        if (desc.length > 45) {
                          desc = '${desc.substring(0, 42)}...';
                        }
                        return desc;
                      }()),
                      _tableCell(item.quantity.toString()),
                      _tableCell(currencyFormat.format(unitPrice)),
                      pw.Container(
                        padding: const pw.EdgeInsets.all(2),
                        child: pw.RichText(
                          text: pw.TextSpan(
                            children: [
                              pw.TextSpan(
                                text: currencyFormat.format(taxAmount),
                                style: const pw.TextStyle(fontSize: 7),
                              ),
                              pw.TextSpan(
                                text: ' ($taxRate%)',
                                style: pw.TextStyle(
                                  fontSize: 7,
                                  fontWeight: pw.FontWeight.bold,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                      _tableCell(currencyFormat.format(itemTotal)),
                    ],
                  );
                }),
              ],
            ),

            pw.SizedBox(height: 3 * PdfPageFormat.mm),

            // ========== TOTALS SECTION ==========
            pw.Row(
              mainAxisAlignment: pw.MainAxisAlignment.end,
              children: [
                pw.Container(
                  width: 80 * PdfPageFormat.mm,
                  child: pw.Column(
                    children: [
                      _totalRow(
                        'Subtotal (Excl. Tax):',
                        'Rs. ${currencyFormat.format(order.totalAmount - order.taxAmount - order.shippingAmount + order.discountAmount)}',
                      ),
                      _totalRow(
                        'Tax (GST 18%):',
                        'Rs. ${currencyFormat.format(order.taxAmount)}',
                      ),
                      if (order.shippingAmount > 0)
                        _totalRow(
                          'Shipping:',
                          'Rs. ${currencyFormat.format(order.shippingAmount)}',
                        ),
                      if (order.discountAmount > 0)
                        _totalRow(
                          'Discount:',
                          'Rs. ${currencyFormat.format(order.discountAmount)}',
                        ),
                      pw.Divider(color: PdfColors.black, thickness: 0.5),
                      pw.Row(
                        mainAxisAlignment: pw.MainAxisAlignment.spaceBetween,
                        children: [
                          pw.Text(
                            'TOTAL:',
                            style: pw.TextStyle(
                              fontSize: 10,
                              fontWeight: pw.FontWeight.bold,
                            ),
                          ),
                          pw.Text(
                            'Rs. ${currencyFormat.format(order.totalAmount)}',
                            style: pw.TextStyle(
                              fontSize: 10,
                              fontWeight: pw.FontWeight.bold,
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ],
            ),

            pw.SizedBox(height: 5 * PdfPageFormat.mm),

            // ========== AMOUNT IN WORDS ==========
            pw.Container(
              width: double.infinity,
              decoration: pw.BoxDecoration(
                border: pw.Border.all(color: PdfColors.black, width: 0.2),
              ),
              padding: const pw.EdgeInsets.all(3 * PdfPageFormat.mm),
              child: pw.Text(
                'Amount in Words: ${numberToWords(order.totalAmount)}',
                style: pw.TextStyle(
                  fontSize: 8,
                  fontStyle: pw.FontStyle.italic,
                ),
              ),
            ),

            pw.SizedBox(height: 15 * PdfPageFormat.mm),

            // ========== FOOTER ==========
            pw.Row(
              mainAxisAlignment: pw.MainAxisAlignment.spaceBetween,
              crossAxisAlignment: pw.CrossAxisAlignment.start,
              children: [
                pw.Column(
                  crossAxisAlignment: pw.CrossAxisAlignment.start,
                  children: [
                    pw.Text(
                      'This is a computer generated invoice and does not require a signature.',
                      style: pw.TextStyle(fontSize: 7, color: PdfColors.grey),
                    ),
                    pw.Text(
                      'Thank you for shopping with Glanz Ecommerce!',
                      style: pw.TextStyle(fontSize: 7, color: PdfColors.grey),
                    ),
                  ],
                ),
                pw.Column(
                  crossAxisAlignment: pw.CrossAxisAlignment.end,
                  children: [
                    pw.Text(
                      'For Glanz Ecommerce',
                      style: pw.TextStyle(fontSize: 7),
                    ),
                    pw.SizedBox(height: 10 * PdfPageFormat.mm),
                    pw.Text(
                      'Authorized Signatory',
                      style: pw.TextStyle(fontSize: 7),
                    ),
                  ],
                ),
              ],
            ),
          ];
        },
      ),
    );

    return pdf.save();
  }

  static pw.Widget _tableHeader(String text, {double? width}) {
    return pw.Container(
      width: width,
      padding: const pw.EdgeInsets.all(2),
      child: pw.Text(
        text,
        style: pw.TextStyle(fontSize: 8, fontWeight: pw.FontWeight.bold),
      ),
    );
  }

  static pw.Widget _tableCell(String text) {
    return pw.Container(
      padding: const pw.EdgeInsets.all(2),
      child: pw.Text(text, style: const pw.TextStyle(fontSize: 7)),
    );
  }

  static pw.Widget _totalRow(String label, String value) {
    return pw.Padding(
      padding: const pw.EdgeInsets.symmetric(vertical: 1),
      child: pw.Row(
        mainAxisAlignment: pw.MainAxisAlignment.spaceBetween,
        children: [
          pw.Text(label, style: const pw.TextStyle(fontSize: 8)),
          pw.Text(value, style: const pw.TextStyle(fontSize: 8)),
        ],
      ),
    );
  }

  String numberToWords(double num) {
    final ones = [
      "",
      "One",
      "Two",
      "Three",
      "Four",
      "Five",
      "Six",
      "Seven",
      "Eight",
      "Nine",
    ];
    final teens = [
      "Ten",
      "Eleven",
      "Twelve",
      "Thirteen",
      "Fourteen",
      "Fifteen",
      "Sixteen",
      "Seventeen",
      "Eighteen",
      "Nineteen",
    ];
    final tens = [
      "",
      "",
      "Twenty",
      "Thirty",
      "Forty",
      "Fifty",
      "Sixty",
      "Seventy",
      "Eighty",
      "Ninety",
    ];

    if (num == 0) return "Zero Rupees Only";

    String convert(int n) {
      if (n == 0) return "";
      if (n < 10) return ones[n];
      if (n < 20) return teens[n - 10];
      if (n < 100)
        return tens[n ~/ 10] + (n % 10 != 0 ? " " + ones[n % 10] : "");
      if (n < 1000)
        return ones[n ~/ 100] +
            " Hundred" +
            (n % 100 != 0 ? " " + convert(n % 100) : "");
      if (n < 100000)
        return convert(n ~/ 1000) +
            " Thousand" +
            (n % 1000 != 0 ? " " + convert(n % 1000) : "");
      if (n < 10000000)
        return convert(n ~/ 100000) +
            " Lakh" +
            (n % 100000 != 0 ? " " + convert(n % 100000) : "");
      return convert(n ~/ 10000000) +
          " Crore" +
          (n % 10000000 != 0 ? " " + convert(n % 10000000) : "");
    }

    final rupees = num.floor();
    final paisa = ((num - rupees) * 100).round();

    var result =
        (convert(rupees).isEmpty ? "Zero" : convert(rupees)) + " Rupees";
    if (paisa > 0) {
      result += " and " + convert(paisa) + " Paisa";
    }
    return result + " Only";
  }
}
