/**
 * Terms and Conditions Page
 */

import { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
    title: "Terms and Conditions | Glanz Costumes",
    description:
        "Read our terms and conditions for using Glanz Costumes website and services. Understand your rights and responsibilities when shopping with us.",
};

export default function TermsAndConditionsPage() {
    return (
        <div className="bg-gray-50 min-h-screen">
            {/* Header */}
            <div className="bg-white border-b border-gray-200">
                <div className="container mx-auto px-4 sm:px-6 py-4 sm:py-6">
                    <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900 mb-1">Terms and Conditions</h1>
                    <p className="text-gray-500 text-xs sm:text-sm">Last Updated: 13-10-2025</p>
                </div>
            </div>

            {/* Content */}
            <div className="container mx-auto px-4 sm:px-6 py-6 sm:py-8">
                <div className="bg-white rounded-xl sm:rounded-2xl border border-gray-100 shadow-sm p-4 sm:p-6 lg:p-8">
                    <div className="prose prose-gray max-w-none">
                        <p className="text-sm sm:text-base text-gray-600 mb-4">
                            Welcome to Glanz Costumes. These Terms and Conditions (&quot;Terms&quot;) govern your access to
                            and use of our website, mobile application (if any), and services. By accessing or using Glanz
                            Costumes, you agree to be bound by these Terms. Please read them carefully.
                        </p>
                        <p className="text-sm sm:text-base text-gray-600 mb-6 font-medium">
                            If you do not agree with any part of these Terms, you must not use our platform.
                        </p>

                        <div className="space-y-6">
                            {/* Section 1 */}
                            <div>
                                <h2 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">1. Definitions</h2>
                                <ul className="list-disc list-inside text-sm sm:text-base text-gray-600 space-y-1">
                                    <li>
                                        <strong>
                                            &quot;Company,&quot; &quot;We,&quot; &quot;Us,&quot; &quot;Our&quot;
                                        </strong>{" "}
                                        refers to Glanz Costumes.
                                    </li>
                                    <li>
                                        <strong>&quot;User,&quot; &quot;You,&quot; &quot;Customer&quot;</strong> refers to
                                        any person accessing or using our platform.
                                    </li>
                                    <li>
                                        <strong>&quot;Products&quot;</strong> refers to costumes, accessories, and related
                                        items sold on our platform.
                                    </li>
                                </ul>
                            </div>

                            {/* Section 2 */}
                            <div>
                                <h2 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">
                                    2. Eligibility to Use
                                </h2>
                                <ul className="list-disc list-inside text-sm sm:text-base text-gray-600 space-y-1">
                                    <li>
                                        You must be at least 18 years of age or accessing the platform under the supervision
                                        of a legal guardian.
                                    </li>
                                    <li>
                                        By placing an order, you confirm that the information provided by you is accurate
                                        and complete.
                                    </li>
                                </ul>
                            </div>

                            {/* Section 3 */}
                            <div>
                                <h2 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">
                                    3. Account Responsibility
                                </h2>
                                <ul className="list-disc list-inside text-sm sm:text-base text-gray-600 space-y-1">
                                    <li>
                                        You are responsible for maintaining the confidentiality of your account credentials.
                                    </li>
                                    <li>
                                        Glanz Costumes shall not be liable for any loss arising from unauthorized use of
                                        your account.
                                    </li>
                                    <li>
                                        We reserve the right to suspend or terminate accounts found to be in violation of
                                        these Terms.
                                    </li>
                                </ul>
                            </div>

                            {/* Section 4 */}
                            <div>
                                <h2 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">
                                    4. Product Information &amp; Accuracy
                                </h2>
                                <ul className="list-disc list-inside text-sm sm:text-base text-gray-600 space-y-1">
                                    <li>
                                        We strive to display accurate product descriptions, images, sizing details, and
                                        prices.
                                    </li>
                                    <li>
                                        However, slight variations in color, design, or appearance may occur due to
                                        lighting, photography, or display settings.
                                    </li>
                                    <li>
                                        Glanz Costumes does not guarantee that all product descriptions or content are
                                        error-free.
                                    </li>
                                </ul>
                            </div>

                            {/* Section 5 */}
                            <div>
                                <h2 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">
                                    5. Pricing &amp; Availability
                                </h2>
                                <ul className="list-disc list-inside text-sm sm:text-base text-gray-600 space-y-1">
                                    <li>
                                        All prices are listed in Indian Rupees (INR) and are inclusive/exclusive of taxes as
                                        mentioned.
                                    </li>
                                    <li>Prices and availability are subject to change without prior notice.</li>
                                    <li>
                                        In the event of a pricing or stock error, we reserve the right to cancel the order
                                        and issue a refund.
                                    </li>
                                </ul>
                            </div>

                            {/* Section 6 */}
                            <div>
                                <h2 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">
                                    6. Order Acceptance &amp; Cancellation
                                </h2>
                                <ul className="list-disc list-inside text-sm sm:text-base text-gray-600 space-y-1">
                                    <li>
                                        Orders are considered confirmed only after successful payment and order
                                        confirmation.
                                    </li>
                                    <li>
                                        We reserve the right to cancel any order due to: Payment issues, Stock
                                        unavailability, Suspected fraudulent activity.
                                    </li>
                                    <li>
                                        Cancellation and refunds are governed by our Cancellation Policy and Return &amp;
                                        Refund Policy.
                                    </li>
                                </ul>
                            </div>

                            {/* Section 7 */}
                            <div>
                                <h2 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">7. Payments</h2>
                                <ul className="list-disc list-inside text-sm sm:text-base text-gray-600 space-y-1">
                                    <li>
                                        Payments must be made through authorized payment gateways available on the platform.
                                    </li>
                                    <li>
                                        Glanz Costumes is not responsible for payment failures caused by banks, gateways, or
                                        third-party service providers.
                                    </li>
                                    <li>Failed or unauthorized transactions will result in order cancellation.</li>
                                </ul>
                            </div>

                            {/* Section 8 */}
                            <div>
                                <h2 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">
                                    8. Shipping &amp; Delivery
                                </h2>
                                <ul className="list-disc list-inside text-sm sm:text-base text-gray-600 space-y-1">
                                    <li>
                                        Shipping timelines are estimates and may vary due to logistics or external factors.
                                    </li>
                                    <li>
                                        Delivery terms are governed by our{" "}
                                        <Link href="/shipping-policy" className="text-(--primary) hover:underline">
                                            Shipping &amp; Delivery Policy
                                        </Link>
                                        .
                                    </li>
                                </ul>
                            </div>

                            {/* Section 9 */}
                            <div>
                                <h2 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">
                                    9. Intellectual Property
                                </h2>
                                <ul className="list-disc list-inside text-sm sm:text-base text-gray-600 space-y-1">
                                    <li>
                                        All content on this platform, including logos, images, text, designs, and graphics,
                                        is the intellectual property of Glanz Costumes.
                                    </li>
                                    <li>
                                        You may not copy, reproduce, distribute, or exploit any content without prior
                                        written permission.
                                    </li>
                                </ul>
                            </div>

                            {/* Section 10 */}
                            <div>
                                <h2 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">
                                    10. Prohibited Activities
                                </h2>
                                <p className="text-sm sm:text-base text-gray-600 mb-2">You agree not to:</p>
                                <ul className="list-disc list-inside text-sm sm:text-base text-gray-600 space-y-1">
                                    <li>Use the platform for unlawful or fraudulent purposes</li>
                                    <li>Attempt to hack, disrupt, or compromise website security</li>
                                    <li>Misuse promotional offers or discount codes</li>
                                    <li>Upload false, misleading, or harmful content</li>
                                </ul>
                            </div>

                            {/* Section 11 */}
                            <div>
                                <h2 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">
                                    11. User Conduct &amp; Reviews
                                </h2>
                                <ul className="list-disc list-inside text-sm sm:text-base text-gray-600 space-y-1">
                                    <li>
                                        Users may submit reviews or feedback, provided they are honest and non-offensive.
                                    </li>
                                    <li>
                                        Glanz Costumes reserves the right to remove reviews that are abusive, misleading, or
                                        violate laws.
                                    </li>
                                </ul>
                            </div>

                            {/* Section 12 */}
                            <div>
                                <h2 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">
                                    12. Limitation of Liability
                                </h2>
                                <p className="text-sm sm:text-base text-gray-600 mb-2">
                                    Glanz Costumes shall not be liable for indirect, incidental, or consequential damages
                                    arising from:
                                </p>
                                <ul className="list-disc list-inside text-sm sm:text-base text-gray-600 space-y-1">
                                    <li>Use or inability to use the platform</li>
                                    <li>Delayed deliveries</li>
                                    <li>Third-party service failures</li>
                                </ul>
                                <p className="text-sm sm:text-base text-gray-600 mt-2">
                                    Our maximum liability shall not exceed the value of the product purchased.
                                </p>
                            </div>

                            {/* Section 13 */}
                            <div>
                                <h2 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">
                                    13. Indemnification
                                </h2>
                                <p className="text-sm sm:text-base text-gray-600">
                                    You agree to indemnify and hold Glanz Costumes harmless from any claims, damages, or
                                    losses arising from your violation of these Terms or misuse of the platform.
                                </p>
                            </div>

                            {/* Section 14 */}
                            <div>
                                <h2 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">14. Force Majeure</h2>
                                <p className="text-sm sm:text-base text-gray-600">
                                    Glanz Costumes shall not be held responsible for failure or delay in performance due to
                                    events beyond reasonable control, including natural disasters, strikes, pandemics, or
                                    government restrictions.
                                </p>
                            </div>

                            {/* Section 15 */}
                            <div>
                                <h2 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">
                                    15. Governing Law &amp; Jurisdiction
                                </h2>
                                <ul className="list-disc list-inside text-sm sm:text-base text-gray-600 space-y-1">
                                    <li>These Terms shall be governed by the laws of India.</li>
                                    <li>
                                        All disputes shall be subject to the exclusive jurisdiction of courts in
                                        Thiruvananthapuram, Kerala, India.
                                    </li>
                                </ul>
                            </div>

                            {/* Section 16 */}
                            <div>
                                <h2 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">
                                    16. Modifications to Terms
                                </h2>
                                <ul className="list-disc list-inside text-sm sm:text-base text-gray-600 space-y-1">
                                    <li>Glanz Costumes reserves the right to modify these Terms at any time.</li>
                                    <li>
                                        Continued use of the platform after updates constitutes acceptance of the revised
                                        Terms.
                                    </li>
                                </ul>
                            </div>

                            {/* Section 17 - Contact */}
                            <div className="pt-4 border-t border-gray-100">
                                <h2 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">
                                    17. Contact Information
                                </h2>
                                <p className="text-sm sm:text-base text-gray-600 mb-3">
                                    For any questions regarding these Terms &amp; Conditions, please contact us:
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
                                        <Link
                                            href="tel:04842996169"
                                            target="_blank"
                                            className="text-(--primary)"
                                        >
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
