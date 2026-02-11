// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'vendor_model.dart';

// **************************************************************************
// TypeAdapterGenerator
// **************************************************************************

class VendorAdapter extends TypeAdapter<Vendor> {
  @override
  final int typeId = 0;

  @override
  Vendor read(BinaryReader reader) {
    final numOfFields = reader.readByte();
    final fields = <int, dynamic>{
      for (int i = 0; i < numOfFields; i++) reader.readByte(): reader.read(),
    };
    return Vendor(
      id: fields[0] as String,
      userId: fields[1] as String,
      storeName: fields[2] as String,
      storeSlug: fields[3] as String,
      description: fields[4] as String?,
      logoUrl: fields[5] as String?,
      bannerUrl: fields[6] as String?,
      status: fields[7] as String,
      subscriptionPlan: fields[8] as String?,
      businessName: fields[9] as String,
      ownerName: fields[10] as String?,
      gstNumber: fields[11] as String?,
      panNumber: fields[12] as String?,
      email: fields[13] as String,
      phone: fields[14] as String,
      alternatePhone: fields[15] as String?,
      addressLine1: fields[16] as String?,
      addressLine2: fields[17] as String?,
      city: fields[18] as String?,
      state: fields[19] as String?,
      pincode: fields[20] as String?,
      totalProducts: fields[21] as int,
      totalOrders: fields[22] as int,
      totalRevenue: fields[23] as double,
      ratingAverage: fields[24] as double,
      ratingCount: fields[25] as int,
      createdAt: fields[26] as DateTime,
      updatedAt: fields[27] as DateTime,
    );
  }

  @override
  void write(BinaryWriter writer, Vendor obj) {
    writer
      ..writeByte(28)
      ..writeByte(0)
      ..write(obj.id)
      ..writeByte(1)
      ..write(obj.userId)
      ..writeByte(2)
      ..write(obj.storeName)
      ..writeByte(3)
      ..write(obj.storeSlug)
      ..writeByte(4)
      ..write(obj.description)
      ..writeByte(5)
      ..write(obj.logoUrl)
      ..writeByte(6)
      ..write(obj.bannerUrl)
      ..writeByte(7)
      ..write(obj.status)
      ..writeByte(8)
      ..write(obj.subscriptionPlan)
      ..writeByte(9)
      ..write(obj.businessName)
      ..writeByte(10)
      ..write(obj.ownerName)
      ..writeByte(11)
      ..write(obj.gstNumber)
      ..writeByte(12)
      ..write(obj.panNumber)
      ..writeByte(13)
      ..write(obj.email)
      ..writeByte(14)
      ..write(obj.phone)
      ..writeByte(15)
      ..write(obj.alternatePhone)
      ..writeByte(16)
      ..write(obj.addressLine1)
      ..writeByte(17)
      ..write(obj.addressLine2)
      ..writeByte(18)
      ..write(obj.city)
      ..writeByte(19)
      ..write(obj.state)
      ..writeByte(20)
      ..write(obj.pincode)
      ..writeByte(21)
      ..write(obj.totalProducts)
      ..writeByte(22)
      ..write(obj.totalOrders)
      ..writeByte(23)
      ..write(obj.totalRevenue)
      ..writeByte(24)
      ..write(obj.ratingAverage)
      ..writeByte(25)
      ..write(obj.ratingCount)
      ..writeByte(26)
      ..write(obj.createdAt)
      ..writeByte(27)
      ..write(obj.updatedAt);
  }

  @override
  int get hashCode => typeId.hashCode;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is VendorAdapter &&
          runtimeType == other.runtimeType &&
          typeId == other.typeId;
}
