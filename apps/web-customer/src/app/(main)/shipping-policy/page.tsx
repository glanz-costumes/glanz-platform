/**
 * Shipping Policy Page
 */

import { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
    title: "Shipping Policy | Glanz Costumes",
    description:
        "Learn about our shipping methods, delivery times, and shipping charges. We deliver across India with reliable shipping partners.",
    alternates: {
        canonical: "/shipping-policy",
    },
};

export default function ShippingPolicyPage() {
    return (
        <div className="bg-background min-h-screen">
            {/* Header */}
            <div className="bg-background border-b border-gray-200">
                <div className="container mx-auto px-4 sm:px-6 py-4 sm:py-6">
                    <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900 mb-1">Shipping Policy</h1>
                </div>
            </div>

            {/* Content */}
            <div className="container mx-auto px-4 sm:px-6 py-6 sm:py-8">
                <div className="bg-background rounded-xl sm:rounded-2xl border border-gray-100 shadow-sm p-4 sm:p-6 lg:p-8">
                    <div className="prose prose-gray max-w-none">
                        <p className="text-sm sm:text-base text-gray-600 mb-6">
                            At Glanz Costumes, we are committed to delivering your costumes in a timely and secure manner.
                            Please review our Shipping &amp; Delivery Policy to understand how your orders are processed and
                            delivered.
                        </p>

                        <div className="space-y-6">
                            {/* Section 1 */}
                            <div>
                                <h2 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">
                                    1. Shipping Coverage
                                </h2>
                                <p className="text-sm sm:text-base text-gray-600">
                                    Glanz Costumes currently delivers across India through reliable and trusted courier
                                    partners.
                                </p>
                            </div>

                            {/* Section 2 */}
                            <div>
                                <h2 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">
                                    2. Order Processing &amp; Dispatch
                                </h2>
                                <ul className="list-disc list-inside text-sm sm:text-base text-gray-600 space-y-1">
                                    <li>
                                        Orders are processed and dispatched within 24–48 hours after successful payment
                                        confirmation.
                                    </li>
                                    <li>
                                        Orders placed on Sundays or public holidays will be processed on the next working
                                        day.
                                    </li>
                                </ul>
                            </div>

                            {/* Section 3 */}
                            <div>
                                <h2 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">
                                    3. Estimated Delivery Time
                                </h2>
                                <ul className="list-disc list-inside text-sm sm:text-base text-gray-600 space-y-1">
                                    <li>
                                        Orders are typically delivered within 3–7 business days, depending on the delivery
                                        location.
                                    </li>
                                    <li>Delivery to remote or non-serviceable areas may take additional time.</li>
                                </ul>
                            </div>

                            {/* Section 4 */}
                            <div>
                                <h2 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">
                                    4. Shipping Charges
                                </h2>
                                <ul className="list-disc list-inside text-sm sm:text-base text-gray-600 space-y-1">
                                    <li>
                                        Shipping charges, if applicable, will be calculated and displayed during checkout.
                                    </li>
                                    <li>
                                        Free shipping may be offered on selected costumes, categories, or during special
                                        promotions.
                                    </li>
                                </ul>
                            </div>

                            {/* Section 5 */}
                            <div>
                                <h2 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">5. Order Tracking</h2>
                                <ul className="list-disc list-inside text-sm sm:text-base text-gray-600 space-y-1">
                                    <li>
                                        Once your order is shipped, tracking details will be shared via email and/or SMS.
                                    </li>
                                    <li>
                                        Customers can track their shipment using the provided tracking number on the courier
                                        partner&apos;s website.
                                    </li>
                                </ul>
                            </div>

                            {/* Section 6 */}
                            <div>
                                <h2 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">
                                    6. Delivery Delays
                                </h2>
                                <p className="text-sm sm:text-base text-gray-600 mb-2">
                                    While we make every effort to ensure timely delivery, Glanz Costumes shall not be held
                                    responsible for delays caused by:
                                </p>
                                <ul className="list-disc list-inside text-sm sm:text-base text-gray-600 space-y-1">
                                    <li>Courier partner operational issues</li>
                                    <li>Natural disasters or extreme weather conditions</li>
                                    <li>Strikes, lockdowns, or other unforeseen logistical challenges</li>
                                </ul>
                            </div>

                            {/* Section 7 - Contact */}
                            <div className="pt-4 border-t border-gray-100">
                                <h2 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">
                                    7. Contact Information
                                </h2>
                                <p className="text-sm sm:text-base text-gray-600 mb-3">
                                    For any questions or concerns related to shipping and delivery, please contact us:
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
