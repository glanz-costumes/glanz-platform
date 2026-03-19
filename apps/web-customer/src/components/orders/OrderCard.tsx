"use client";

import Link from "next/link";
import Image from "next/image";
import { ChevronRight, Package, Calendar, CreditCard } from "lucide-react";
import { format } from "date-fns";
import type { Order, OrderItem } from "@glanz/contracts";

interface OrderWithItems extends Order {
    order_items: OrderItem[];
}

interface OrderCardProps {
    order: OrderWithItems;
}

export function OrderCard({ order }: OrderCardProps) {
    const firstItem = order.order_items?.[0];
    const itemCount = order.order_items?.length || 0;
    
    const isDelivered = order.status === "delivered";
    const isCancelled = order.status === "cancelled";
    const isPending = order.status === "pending";

    const getStatusStyles = (status: string) => {
        switch (status) {
            case "delivered":
                return "bg-green-500/10 text-green-600 border-green-200";
            case "cancelled":
            case "failed":
                return "bg-red-500/10 text-red-600 border-red-200";
            case "shipped":
                return "bg-blue-500/10 text-blue-600 border-blue-200";
            case "pending":
                return "bg-orange-500/10 text-orange-600 border-orange-200";
            default:
                return "bg-primary/10 text-primary border-primary/20";
        }
    };

    const statusLabel = order.status.replace(/_/g, " ").toUpperCase();

    return (
        <div className="group relative bg-white rounded-[2rem] border border-gray-100 shadow-sm transition-all duration-500 hover:shadow-xl hover:shadow-gray-200/50 hover:-translate-y-1 overflow-hidden">
            <Link href={`/orders/${order.id}`} className="absolute inset-0 z-10" aria-label="View Order Details" />
            
            <div className="p-5 sm:p-8">
                {/* Top Row: Order Header */}
                <div className="flex flex-wrap items-center justify-between gap-4 mb-6 sm:mb-8 pb-6 border-b border-gray-50">
                    <div className="flex flex-col gap-1">
                        <span className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] leading-none mb-1">Order Number</span>
                        <h4 className="text-sm sm:text-base font-black text-gray-900 tracking-tight font-mono">
                            {order.order_number || order.id.substring(0, 8)}
                        </h4>
                    </div>
                    
                    <div className="flex items-center gap-3 sm:gap-6">
                        <div className="flex flex-col items-end gap-1">
                            <span className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] leading-none mb-1">Date</span>
                            <div className="flex items-center gap-2 text-gray-600">
                                <Calendar className="w-3.5 h-3.5 opacity-40" />
                                <span className="text-xs sm:text-sm font-bold uppercase tracking-tight">
                                    {format(new Date(order.created_at), "MMM d, yyyy")}
                                </span>
                            </div>
                        </div>
                        
                        <div className={`px-4 py-1.5 rounded-full border text-[10px] font-black tracking-[0.1em] transition-colors ${getStatusStyles(order.status)}`}>
                            {statusLabel}
                        </div>
                    </div>
                </div>

                {/* Middle Row: Content */}
                <div className="flex flex-col sm:flex-row gap-6 sm:gap-10">
                    {/* Image Preview Area */}
                    <div className="flex shrink-0">
                        <div className="relative">
                            {/* Main Image */}
                            <div className="relative w-24 h-24 sm:w-32 sm:h-32 rounded-[1.5rem] overflow-hidden bg-gray-50 border border-gray-100 shadow-sm group-hover:scale-[1.02] transition-transform duration-500">
                                {firstItem?.product_image_url ? (
                                    <Image
                                        src={firstItem.product_image_url}
                                        alt={firstItem.product_name}
                                        fill
                                        className="object-cover"
                                    />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center bg-neutral-50 text-gray-300">
                                        <Package className="w-8 h-8" />
                                    </div>
                                )}
                            </div>
                            
                            {/* Multiple Items Indicator */}
                            {itemCount > 1 && (
                                <div className="absolute -bottom-3 -right-3 w-10 h-10 sm:w-12 sm:h-12 bg-gray-900 text-white rounded-2xl flex items-center justify-center border-4 border-white shadow-lg z-20">
                                    <span className="text-[10px] sm:text-xs font-black">+{itemCount - 1}</span>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Order Summary Details */}
                    <div className="flex-1 flex flex-col justify-between py-1">
                        <div>
                            <h3 className="text-lg sm:text-xl font-black font-playfair-custom text-gray-900 leading-tight mb-2 line-clamp-1">
                                {firstItem?.product_name || "New Order"}
                            </h3>
                            <p className="text-[10px] sm:text-xs font-black uppercase tracking-widest text-gray-400/80 mb-4 sm:mb-6">
                                {itemCount === 1 ? "1 ITEM" : `${itemCount} ITEMS IN THIS ORDER`}
                            </p>
                        </div>

                        <div className="flex items-center justify-between sm:justify-start sm:gap-12">
                            <div className="flex flex-col gap-1">
                                <span className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] leading-none mb-1">Total Amount</span>
                                <div className="flex items-baseline gap-1 text-primary">
                                    <span className="text-sm font-bold">₹</span>
                                    <span className="text-xl sm:text-2xl font-black tracking-tighter">
                                        {Number(order.total_amount).toFixed(2)}
                                    </span>
                                </div>
                            </div>
                            
                            <div className="flex flex-col gap-1">
                                <span className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] leading-none mb-1">Status</span>
                                <p className="text-xs sm:text-sm font-bold text-gray-600">
                                    {isDelivered 
                                        ? `Delivered on ${format(new Date(order.delivered_at || order.updated_at), "MMM d")}`
                                        : isPending 
                                            ? "Waiting for Payment" 
                                            : "Being Processed"}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Desktop Right Action */}
                    <div className="hidden lg:flex flex-col justify-center pl-8 border-l border-gray-50 group-hover:pl-10 transition-all duration-500">
                        <div className="w-12 h-12 rounded-2xl bg-gray-50 flex items-center justify-center text-gray-300 group-hover:bg-primary group-hover:text-white transition-all duration-500 shadow-sm">
                            <ChevronRight className="w-6 h-6" />
                        </div>
                    </div>
                </div>
            </div>

            {/* Premium Progress Bar (Visual Only) */}
            <div className="absolute bottom-0 left-0 h-1 bg-primary/10 w-full overflow-hidden">
                <div 
                    className={`h-full ${isCancelled ? "bg-red-500" : isDelivered ? "bg-green-500" : "bg-primary"} transition-all duration-1000 ease-out`}
                    style={{ 
                        width: isDelivered ? '100%' : isCancelled ? '100%' : '30%',
                        opacity: 0.6
                    }}
                />
            </div>
        </div>
    );
}
