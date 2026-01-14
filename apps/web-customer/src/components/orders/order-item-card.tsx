import Link from "next/link";
import Image from "next/image";
import { Star, ChevronRight } from "lucide-react";
import { format } from "date-fns";

interface OrderItemCardProps {
    orderId: string;
    item: {
        product_id: string;
        product_name: string;
        product_image_url: string;
        variant_name?: string;
        quantity: number;
        unit_price: number;
        status: string;
        delivered_at?: string;
        slug: string;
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

    return (
        <div className="p-3 sm:p-6 hover:bg-gray-50 transition-colors relative group">
            {/* Desktop Overlay Link (covers entire card including padding) */}
            <Link
                href={`/orders/${orderId}?itemId=${item.product_id}`}
                className="hidden sm:block absolute inset-0 z-10"
                aria-label="View Order Details"
            />

            {/* Desktop Layout - Preserved */}
            <div className="hidden sm:flex flex-row gap-6">
                {/* Image */}
                <div className="relative w-24 h-24 shrink-0 rounded-md overflow-hidden bg-gray-50 border border-gray-100">
                    <Image
                        src={item.product_image_url || "/placeholder.png"}
                        alt={item.product_name}
                        fill
                        className="object-cover rounded-md"
                    />
                </div>

                {/* Content */}
                <div className="flex-1 flex flex-row gap-6">
                    <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between mb-2">
                            <Link
                                href={`/products/${item.slug}`}
                                className="font-semibold text-gray-900 hover:text-primary transition-colors line-clamp-2 relative z-20"
                            >
                                {item.product_name}
                            </Link>
                        </div>
                        <p className="text-sm text-gray-500 mb-4 flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded bg-gray-100 font-medium text-xs text-gray-700">
                                {item.variant_name || "Standard"}
                            </span>
                            <span className="w-1 h-1 rounded-full bg-gray-300" />
                            <span>Qty: {item.quantity}</span>
                        </p>
                        <div className="font-bold text-lg text-gray-900">
                            ₹ <span className="text-primary">{item.unit_price.toFixed(2)}</span>
                        </div>
                    </div>

                    {/* Status & Actions */}
                    <div className="w-64 border-l border-gray-100 pl-6 flex flex-col pointer-events-none">
                        <div className="flex items-start gap-3 mb-auto">
                            <div className="relative mt-1">
                                <div className={`w-2.5 h-2.5 rounded-full ${statusColor}`} />
                            </div>
                            <div>
                                <p className="font-semibold text-gray-900">{statusDetails.title}</p>
                                <p className="text-xs text-gray-500 mt-1 line-clamp-2">{statusDetails.description}</p>
                            </div>
                        </div>

                        {isDelivered && (
                            <button className="flex items-center gap-2 text-primary font-medium text-sm mt-4 hover:underline transition-all w-fit -ml-2 p-2 relative z-20 pointer-events-auto">
                                <Star className="w-4 h-4 fill-current" />
                                Rate Product
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* Mobile Layout - New (Flipkart Style) */}
            <Link
                href={`/orders/${orderId}?itemId=${item.product_id}`}
                className="sm:hidden flex gap-3 items-start relative z-20"
            >
                <div className="relative w-16 h-16 shrink-0 rounded-md overflow-hidden bg-gray-50 border border-gray-100">
                    <Image
                        src={item.product_image_url || "/placeholder.png"}
                        alt={item.product_name}
                        fill
                        className="object-cover rounded-md"
                    />
                </div>

                <div className="flex-1 min-w-0 flex flex-col gap-0.5">
                    {/* Status - Highlighted */}
                    <p
                        className={`text-xs font-semibold ${isCancelledOrFailed ? "text-red-600" : isDelivered ? "text-gray-900" : "text-green-600"}`}
                    >
                        {statusDetails.title}
                    </p>

                    {/* Product Name */}
                    <p className="text-xs text-gray-500 line-clamp-2 leading-snug">{item.product_name}</p>

                    {/* Rating / Action Prompts */}
                    {isDelivered ? (
                        <div className="mt-0.5">
                            <div className="flex items-center gap-0.5 mb-0.5">
                                {[1, 2, 3, 4, 5].map((i) => (
                                    <Star key={i} className="w-3.5 h-3.5 text-gray-200 fill-gray-200" />
                                ))}
                            </div>
                            <p className="text-[10px] text-gray-400">Rate this product now</p>
                        </div>
                    ) : null}
                </div>

                <div className="shrink-0 self-center">
                    <ChevronRight className="w-4 h-4 text-gray-400" />
                </div>
            </Link>
        </div>
    );
}
