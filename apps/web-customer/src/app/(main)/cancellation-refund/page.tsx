/**
 * Cancellation Policy Page
 */

import { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
    title: "Cancellation Policy | Glanz Costumes",
    description: "Learn about our cancellation policy. Understand how to cancel orders at Glanz Costumes.",
};

export default function CancellationRefundPage() {
    return (
        <div className="bg-gray-50 min-h-screen">
            {/* Header */}
            <div className="bg-white border-b border-gray-200">
                <div className="container mx-auto px-4 sm:px-6 py-4 sm:py-6">
                    <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900 mb-1">Cancellation Policy</h1>
                    <p className="text-gray-500 text-xs sm:text-sm">Last Updated: 13-10-2025</p>
                </div>
            </div>

            {/* Content */}
            <div className="container mx-auto px-4 sm:px-6 py-6 sm:py-8">
                <div className="bg-white rounded-xl sm:rounded-2xl border border-gray-100 shadow-sm p-4 sm:p-6 lg:p-8">
                    <div className="prose prose-gray max-w-none">
                        <p className="text-sm sm:text-base text-gray-600 mb-6">
                            At Glanz Costumes, we understand that situations may arise where you need to cancel an order.
                            Please review our Cancellation Policy carefully to understand the applicable terms.
                        </p>

                        <div className="space-y-6">
                            {/* Section 1 */}
                            <div>
                                <h2 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">
                                    1. Order Cancellation
                                </h2>
                                <ul className="list-disc list-inside text-sm sm:text-base text-gray-600 space-y-1">
                                    <li>Orders can be cancelled only before they are shipped.</li>
                                    <li>Once an order has been dispatched, cancellation will not be permitted.</li>
                                    <li>
                                        If the order has already been shipped, customers may request a return only as per
                                        our Return &amp; Refund Policy, if applicable.
                                    </li>
                                </ul>
                            </div>

                            {/* Section 2 */}
                            <div>
                                <h2 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">
                                    2. Refund for Cancelled Orders
                                </h2>
                                <ul className="list-disc list-inside text-sm sm:text-base text-gray-600 space-y-1">
                                    <li>
                                        If an order is cancelled successfully before shipment, a full refund will be issued.
                                    </li>
                                    <li>
                                        Refunds will be processed within 7 business days and credited to the original mode
                                        of payment used during checkout.
                                    </li>
                                </ul>
                            </div>

                            {/* Section 3 */}
                            <div>
                                <h2 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">
                                    3. How to Request a Cancellation
                                </h2>
                                <ul className="list-disc list-inside text-sm sm:text-base text-gray-600 space-y-1">
                                    <li>
                                        To request cancellation, please contact us at{" "}
                                        <Link href="mailto:support@glanzcostumes.com" className="text-(--primary)">
                                            support@glanzcostumes.com
                                        </Link>{" "}
                                        with your order ID and registered contact details.
                                    </li>
                                    <li>
                                        Our support team will verify the order status and inform you whether the
                                        cancellation request is eligible.
                                    </li>
                                </ul>
                            </div>

                            {/* Section 4 */}
                            <div>
                                <h2 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">4. Exceptions</h2>
                                <ul className="list-disc list-inside text-sm sm:text-base text-gray-600 space-y-1">
                                    <li>
                                        Orders placed during clearance sales, festive offers, special promotions, or
                                        limited-stock campaigns may not be eligible for cancellation.
                                    </li>
                                    <li>
                                        In such cases, returns (if allowed) will be handled strictly according to our Return
                                        &amp; Refund Policy.
                                    </li>
                                </ul>
                            </div>

                            {/* Contact */}
                            <div className="pt-4 border-t border-gray-100">
                                <h2 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">
                                    5. Contact Information
                                </h2>
                                <p className="text-sm sm:text-base text-gray-600 mb-3">
                                    For any questions or assistance regarding order cancellations, please reach out to us:
                                </p>
                                <div className="text-sm sm:text-base text-gray-600 space-y-1">
                                    <p>
                                        <span className="font-medium">Email:</span>{" "}
                                        <Link
                                            href="mailto:support@glanzcostumes.com"
                                            target="_blank"
                                            className="text-(--primary)"
                                        >
                                            support@glanzcostumes.com
                                        </Link>
                                    </p>
                                    <p>
                                        <span className="font-medium">Phone:</span>{" "}
                                        <Link href="tel:04842996169" target="_blank" className="text-(--primary)">
                                            0484 299 6169
                                        </Link>
                                    </p>
                                    <p>
                                        <span className="font-medium">Address:</span>{" "}
                                        <Link
                                            href="https://maps.app.goo.gl/JzyC5urBCoUMtYHh8"
                                            target="_blank"
                                            className="text-(--primary)"
                                        >
                                            South star estate, 2nd floor, Parambithara Rd, Panampilly Nagar, Kochi, Kerala
                                            682036
                                        </Link>
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
