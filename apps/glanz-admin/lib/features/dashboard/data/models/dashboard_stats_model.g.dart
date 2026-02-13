// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'dashboard_stats_model.dart';

// **************************************************************************
// TypeAdapterGenerator
// **************************************************************************

class DashboardStatsAdapter extends TypeAdapter<DashboardStats> {
  @override
  final int typeId = 10;

  @override
  DashboardStats read(BinaryReader reader) {
    final numOfFields = reader.readByte();
    final fields = <int, dynamic>{
      for (int i = 0; i < numOfFields; i++) reader.readByte(): reader.read(),
    };
    return DashboardStats(
      totalProducts: fields[0] as int,
      activeProducts: fields[1] as int,
      totalOrders: fields[2] as int,
      pendingOrders: fields[3] as int,
      totalRevenue: fields[4] as double,
      totalCommission: fields[5] as double,
      vendorEarnings: fields[6] as double,
      totalVendors: fields[7] as int,
      activeVendors: fields[8] as int,
      totalCustomers: fields[9] as int,
    );
  }

  @override
  void write(BinaryWriter writer, DashboardStats obj) {
    writer
      ..writeByte(10)
      ..writeByte(0)
      ..write(obj.totalProducts)
      ..writeByte(1)
      ..write(obj.activeProducts)
      ..writeByte(2)
      ..write(obj.totalOrders)
      ..writeByte(3)
      ..write(obj.pendingOrders)
      ..writeByte(4)
      ..write(obj.totalRevenue)
      ..writeByte(5)
      ..write(obj.totalCommission)
      ..writeByte(6)
      ..write(obj.vendorEarnings)
      ..writeByte(7)
      ..write(obj.totalVendors)
      ..writeByte(8)
      ..write(obj.activeVendors)
      ..writeByte(9)
      ..write(obj.totalCustomers);
  }

  @override
  int get hashCode => typeId.hashCode;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is DashboardStatsAdapter &&
          runtimeType == other.runtimeType &&
          typeId == other.typeId;
}
