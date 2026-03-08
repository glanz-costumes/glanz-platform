// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'order_model.dart';

// **************************************************************************
// TypeAdapterGenerator
// **************************************************************************

class OrderAdapter extends TypeAdapter<Order> {
  @override
  final int typeId = 5;

  @override
  Order read(BinaryReader reader) {
    final numOfFields = reader.readByte();
    final fields = <int, dynamic>{
      for (int i = 0; i < numOfFields; i++) reader.readByte(): reader.read(),
    };
    return Order(
      id: fields[0] as String,
      orderNumber: fields[1] as String,
      createdAt: fields[2] as DateTime,
      status: fields[3] as String,
      totalAmount: fields[4] as double,
      subtotal: fields[5] as double,
      taxAmount: fields[6] as double,
      shippingAmount: fields[7] as double,
      discountAmount: fields[8] as double,
      commissionAmount: fields[9] as double,
      vendorPayable: fields[10] as double,
      settlementId: fields[11] as String?,
      settlementStatus: fields[12] as String?,
      paymentMethod: fields[13] as String?,
      paymentStatus: fields[14] as String?,
      shippingAddress: (fields[15] as Map?)?.cast<String, dynamic>(),
      vendor: fields[16] as VendorInfo?,
      customer: fields[17] as CustomerInfo?,
      items: (fields[18] as List?)?.cast<OrderItem>(),
      payments: (fields[19] as List?)?.cast<PaymentInfo>(),
      itemsCount: fields[20] as int,
    );
  }

  @override
  void write(BinaryWriter writer, Order obj) {
    writer
      ..writeByte(21)
      ..writeByte(0)
      ..write(obj.id)
      ..writeByte(1)
      ..write(obj.orderNumber)
      ..writeByte(2)
      ..write(obj.createdAt)
      ..writeByte(3)
      ..write(obj.status)
      ..writeByte(4)
      ..write(obj.totalAmount)
      ..writeByte(5)
      ..write(obj.subtotal)
      ..writeByte(6)
      ..write(obj.taxAmount)
      ..writeByte(7)
      ..write(obj.shippingAmount)
      ..writeByte(8)
      ..write(obj.discountAmount)
      ..writeByte(9)
      ..write(obj.commissionAmount)
      ..writeByte(10)
      ..write(obj.vendorPayable)
      ..writeByte(11)
      ..write(obj.settlementId)
      ..writeByte(12)
      ..write(obj.settlementStatus)
      ..writeByte(13)
      ..write(obj.paymentMethod)
      ..writeByte(14)
      ..write(obj.paymentStatus)
      ..writeByte(15)
      ..write(obj.shippingAddress)
      ..writeByte(16)
      ..write(obj.vendor)
      ..writeByte(17)
      ..write(obj.customer)
      ..writeByte(18)
      ..write(obj.items)
      ..writeByte(19)
      ..write(obj.payments)
      ..writeByte(20)
      ..write(obj.itemsCount);
  }

  @override
  int get hashCode => typeId.hashCode;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is OrderAdapter &&
          runtimeType == other.runtimeType &&
          typeId == other.typeId;
}

class OrderItemAdapter extends TypeAdapter<OrderItem> {
  @override
  final int typeId = 6;

  @override
  OrderItem read(BinaryReader reader) {
    final numOfFields = reader.readByte();
    final fields = <int, dynamic>{
      for (int i = 0; i < numOfFields; i++) reader.readByte(): reader.read(),
    };
    return OrderItem(
      id: fields[0] as String,
      productName: fields[1] as String,
      variantName: fields[2] as String?,
      productImageUrl: fields[3] as String?,
      unitPrice: fields[4] as double,
      quantity: fields[5] as int,
      totalPrice: fields[6] as double,
    );
  }

  @override
  void write(BinaryWriter writer, OrderItem obj) {
    writer
      ..writeByte(7)
      ..writeByte(0)
      ..write(obj.id)
      ..writeByte(1)
      ..write(obj.productName)
      ..writeByte(2)
      ..write(obj.variantName)
      ..writeByte(3)
      ..write(obj.productImageUrl)
      ..writeByte(4)
      ..write(obj.unitPrice)
      ..writeByte(5)
      ..write(obj.quantity)
      ..writeByte(6)
      ..write(obj.totalPrice);
  }

  @override
  int get hashCode => typeId.hashCode;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is OrderItemAdapter &&
          runtimeType == other.runtimeType &&
          typeId == other.typeId;
}

class VendorInfoAdapter extends TypeAdapter<VendorInfo> {
  @override
  final int typeId = 7;

  @override
  VendorInfo read(BinaryReader reader) {
    final numOfFields = reader.readByte();
    final fields = <int, dynamic>{
      for (int i = 0; i < numOfFields; i++) reader.readByte(): reader.read(),
    };
    return VendorInfo(
      id: fields[0] as String,
      storeName: fields[1] as String,
      email: fields[2] as String?,
    );
  }

  @override
  void write(BinaryWriter writer, VendorInfo obj) {
    writer
      ..writeByte(3)
      ..writeByte(0)
      ..write(obj.id)
      ..writeByte(1)
      ..write(obj.storeName)
      ..writeByte(2)
      ..write(obj.email);
  }

  @override
  int get hashCode => typeId.hashCode;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is VendorInfoAdapter &&
          runtimeType == other.runtimeType &&
          typeId == other.typeId;
}

class CustomerInfoAdapter extends TypeAdapter<CustomerInfo> {
  @override
  final int typeId = 8;

  @override
  CustomerInfo read(BinaryReader reader) {
    final numOfFields = reader.readByte();
    final fields = <int, dynamic>{
      for (int i = 0; i < numOfFields; i++) reader.readByte(): reader.read(),
    };
    return CustomerInfo(
      id: fields[0] as String,
      fullName: fields[1] as String,
      email: fields[2] as String?,
      phone: fields[3] as String?,
    );
  }

  @override
  void write(BinaryWriter writer, CustomerInfo obj) {
    writer
      ..writeByte(4)
      ..writeByte(0)
      ..write(obj.id)
      ..writeByte(1)
      ..write(obj.fullName)
      ..writeByte(2)
      ..write(obj.email)
      ..writeByte(3)
      ..write(obj.phone);
  }

  @override
  int get hashCode => typeId.hashCode;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is CustomerInfoAdapter &&
          runtimeType == other.runtimeType &&
          typeId == other.typeId;
}

class PaymentInfoAdapter extends TypeAdapter<PaymentInfo> {
  @override
  final int typeId = 9;

  @override
  PaymentInfo read(BinaryReader reader) {
    final numOfFields = reader.readByte();
    final fields = <int, dynamic>{
      for (int i = 0; i < numOfFields; i++) reader.readByte(): reader.read(),
    };
    return PaymentInfo(
      id: fields[0] as String,
      status: fields[1] as String,
      amount: fields[2] as double,
      gateway: fields[3] as String?,
    );
  }

  @override
  void write(BinaryWriter writer, PaymentInfo obj) {
    writer
      ..writeByte(4)
      ..writeByte(0)
      ..write(obj.id)
      ..writeByte(1)
      ..write(obj.status)
      ..writeByte(2)
      ..write(obj.amount)
      ..writeByte(3)
      ..write(obj.gateway);
  }

  @override
  int get hashCode => typeId.hashCode;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is PaymentInfoAdapter &&
          runtimeType == other.runtimeType &&
          typeId == other.typeId;
}
