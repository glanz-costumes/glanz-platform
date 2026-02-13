import Link from "next/link";
import Image from "next/image";
import { ChevronRight } from "lucide-react";
import { resolveOrderItemImage } from "@/utils/order-images";
import { format } from "date-fns";

interface OrderItemCardProps {
    orderId: string;
    item: {
        product_id: string;
        product_name: string;
        product_image_url: string;
        variant_name?: string;
        variant_id?: string | null;
        quantity: number;
        unit_price: number;
        status: string;
        delivered_at?: string;
        slug: string;
        variant?: {
            id?: string;
            color?: string | null;
            image_url?: string | null;
        } | null;
        product?: {
            slug: string;
            image_urls?: string[];
            primary_image_url?: string;
            product_colors?: Array<{
                color_name: string;
                product_color_images: Array<{
                    image_url: string;
                    sort_order?: number;
                }>;
            }>;
        };
    };
}

export function OrderItemCard({ orderId, item }: OrderItemCardProps) {
    const isDelivered = item.status === "delivered";
    const isCancelledOrFailed = item.status === "cancelled" || item.status === "failed";
    const statusColor = isDelivered ? "bg-green-500" : isCancelledOrFailed ? "bg-red-500" : "bg-primary";
    const deliveryDate = item.delivered_at ? format(new Date(item.delivered_at), "MMM dd, yyyy") : "Tomorrow, by 9pm";

    const getStatusDetails = (status: string) => {
        switch (status) {
            case "placed":
                return { title: "Order Placed", description: "Your order has been placed" };
            case "confirmed":
                return { title: "Order Confirmed", description: "Your order has been confirmed" };
            case "packed":
                return { title: "Packed", description: "Your order is being packed" };
            case "shipped":
                return { title: "Shipped", description: "Your order is on the way" };
            case "out_for_delivery":
                return { title: "Out for Delivery", description: "Your order is out for delivery" };
            case "delivered":
                return {
                    title: `Delivered on ${deliveryDate}`,
                    description: "Your item has been delivered successfully",
                };
            case "cancelled":
                return { title: "Order Cancelled", description: "Your order was cancelled" };
            case "returned":
                return { title: "Returned", description: "Your order was returned" };
            case "pending":
                return { title: "Payment Pending", description: "Your order is pending payment" };
            case "failed":
                return { title: "Failed", description: "Your order payment failed" };
            default:
                return { title: status, description: "Your order status is updated" };
        }
    };

    const statusDetails = getStatusDetails(item.status);

    // Robust Image Logic matching Cart
    const imageUrl = resolveOrderItemImage({
        product_image_url: item.product_image_url,
        variant: item.variant,
        product: item.product
    });

    return (
        <div className="p-4 sm:p-8 transition-all duration-300 relative group hover:bg-neutral-50/50">
            {/* Desktop Overlay Link */}
            <Link
                href={`/orders/${orderId}?itemId=${item.product_id}`}
                className="hidden sm:block absolute inset-0 z-10"
                aria-label="View Order Details"
            />

            <div className="hidden sm:flex flex-row gap-8">
                {/* Image Container with Hover Effect */}
                <div className="relative w-28 h-28 shrink-0 rounded-[1.5rem] overflow-hidden bg-gray-50 border border-gray-100 group-hover:shadow-md transition-shadow duration-300">
                    <Image
                        src={imageUrl}
                        alt={item.product_name}
                        fill
                        className="object-cover transition-transform duration-500 group-hover:scale-110"
                    />
                </div>

                {/* Content Area */}
                <div className="flex-1 flex flex-row gap-8">
                    <div className="flex-1 min-w-0 py-1">
                        <div className="flex items-start justify-between mb-3">
                            <Link
                                href={`/products/${item.slug}`}
                                className="font-black font-playfair-custom text-gray-900 text-[clamp(0.75rem,3vw,1.125rem)] leading-tight line-clamp-2 relative z-20 hover:text-primary transition-colors"
                            >
                                {item.product_name}
                            </Link>
                        </div>
                        
                        <div className="flex items-center gap-2 mb-4">
                            <span className="text-[11px] sm:text-xs font-black uppercase tracking-widest text-primary/70 bg-primary/5 px-2 py-0.5 rounded-md">
                                {item.variant_name || "Standard"}
                            </span>
                            <span className="w-1.5 h-1.5 rounded-full bg-gray-200" />
                            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest leading-none">Qty: {item.quantity}</span>
                        </div>

                        <div className="flex items-baseline gap-1">
                            <span className="text-sm sm:text-base md:text-lg font-black text-gray-900 tracking-tight leading-none block">
                                ₹{(item.unit_price * item.quantity).toFixed(2)}
                            </span>
                        </div>
                    </div>

                    {/* Status & Actions */}
                    <div className="w-72 border-l border-gray-100 pl-6 sm:pl-8 flex flex-col justify-center pointer-events-none">
                        <div className="flex items-start gap-3 sm:gap-4">
                            <div className="relative mt-1.5">
                                <div className={`w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full ${statusColor} shadow-sm shadow-current/20`} />
                                <div className={`absolute -inset-1 rounded-full ${statusColor} opacity-20 animate-ping`} />
                            </div>
                            <div>
                                <p className="font-black text-[10px] sm:text-xs uppercase tracking-widest text-gray-900 mb-0.5 sm:mb-1 leading-none">{statusDetails.title}</p>
                                <p className="text-[9px] sm:text-[10px] font-medium text-gray-400 leading-relaxed uppercase tracking-wider">{statusDetails.description}</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Mobile Layout - GLANZ Style */}
            <Link
                href={`/orders/${orderId}?itemId=${item.product_id}`}
                className="sm:hidden flex gap-4 items-start relative z-20"
            >
                <div className="relative w-20 h-20 shrink-0 rounded-2xl overflow-hidden bg-gray-50 border border-gray-100">
                    <Image
                        src={imageUrl}
                        alt={item.product_name}
                        fill
                        className="object-cover"
                    />
                </div>

                <div className="flex-1 min-w-0 flex flex-col gap-1 sm:gap-1.5 py-0.5">
                    <p className={`text-[10px] font-black uppercase tracking-widest leading-none ${isCancelledOrFailed ? "text-red-500" : isDelivered ? "text-gray-900" : "text-blue-600"}`}>
                        {statusDetails.title}
                    </p>
                    <p className="font-black font-playfair-custom text-gray-900 text-[clamp(0.75rem,3vw,1rem)] leading-tight line-clamp-2">
                        {item.product_name}
                    </p>
                    <p className="text-sm sm:text-base font-black text-gray-900 tracking-tight leading-none">
                        ₹{(item.unit_price * item.quantity).toFixed(2)}
                    </p>
                </div>

                <div className="shrink-0 self-center">
                    <ChevronRight className="w-5 h-5 text-gray-300" />
                </div>
            </Link>
        </div>
    );
}
