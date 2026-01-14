/**
 * Privacy Policy Page
 */

import { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
    title: "Privacy Policy | Glanz Costumes",
    description:
        "Learn how Glanz Costumes collects, uses, and protects your personal information. Your privacy is important to us.",
};

export default function PrivacyPolicyPage() {
    return (
        <div className="bg-gray-50 min-h-screen">
            {/* Header */}
            <div className="bg-white border-b border-gray-200">
                <div className="container mx-auto px-4 sm:px-6 py-4 sm:py-6">
                    <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900 mb-1">Privacy Policy</h1>
                    <p className="text-gray-500 text-xs sm:text-sm">Effective Date: October 14, 2025</p>
                </div>
            </div>

            {/* Content */}
            <div className="container mx-auto px-4 sm:px-6 py-6 sm:py-8">
                <div className="bg-white rounded-xl sm:rounded-2xl border border-gray-100 shadow-sm p-4 sm:p-6 lg:p-8">
                    <div className="prose prose-gray max-w-none">
                        <p className="text-sm sm:text-base text-gray-600 mb-6">
                            At Glanz Costumes, your privacy is important to us. This Privacy Policy explains how we collect,
                            use, disclose, and safeguard your information when you visit our website or use our services. By
                            accessing or using our platform, you agree to the terms of this policy.
                        </p>

                        <div className="space-y-6">
                            {/* Section 1 */}
                            <div>
                                <h2 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">
                                    1. Information We Collect
                                </h2>

                                <h3 className="text-sm sm:text-base font-medium text-gray-800 mt-3 mb-2">
                                    a. Personal Information
                                </h3>
                                <p className="text-sm sm:text-base text-gray-600 mb-2">
                                    We may collect the following personal information when you place an order, create an
                                    account, or contact us:
                                </p>
                                <ul className="list-disc list-inside text-sm sm:text-base text-gray-600 space-y-1 mb-2">
                                    <li>Full name</li>
                                    <li>Email address</li>
                                    <li>Phone number</li>
                                    <li>Shipping and billing address</li>
                                    <li>
                                        Payment-related information (processed securely via third-party payment gateways)
                                    </li>
                                </ul>
                                <p className="text-sm sm:text-base text-gray-600 font-medium">
                                    Note: We do not store your card or UPI details.
                                </p>

                                <h3 className="text-sm sm:text-base font-medium text-gray-800 mt-3 mb-2">
                                    b. Non-Personal Information
                                </h3>
                                <p className="text-sm sm:text-base text-gray-600 mb-2">
                                    We may automatically collect non-personal data such as:
                                </p>
                                <ul className="list-disc list-inside text-sm sm:text-base text-gray-600 space-y-1 mb-2">
                                    <li>IP address</li>
                                    <li>Browser type and version</li>
                                    <li>Device information</li>
                                    <li>Pages visited and time spent on the website</li>
                                </ul>
                                <p className="text-sm sm:text-base text-gray-600">
                                    This data helps us analyze trends and improve user experience.
                                </p>

                                <h3 className="text-sm sm:text-base font-medium text-gray-800 mt-3 mb-2">
                                    c. Cookies &amp; Tracking Technologies
                                </h3>
                                <p className="text-sm sm:text-base text-gray-600 mb-2">
                                    We use cookies and similar technologies to:
                                </p>
                                <ul className="list-disc list-inside text-sm sm:text-base text-gray-600 space-y-1 mb-2">
                                    <li>Enhance website functionality</li>
                                    <li>Remember user preferences</li>
                                    <li>Analyze traffic and performance</li>
                                </ul>
                                <p className="text-sm sm:text-base text-gray-600">
                                    You may manage or disable cookies through your browser settings.
                                </p>
                            </div>

                            {/* Section 2 */}
                            <div>
                                <h2 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">
                                    2. How We Use Your Information
                                </h2>
                                <p className="text-sm sm:text-base text-gray-600 mb-2">
                                    We use the information collected to:
                                </p>
                                <ul className="list-disc list-inside text-sm sm:text-base text-gray-600 space-y-1">
                                    <li>Process orders, payments, and deliveries</li>
                                    <li>Communicate order updates and customer support responses</li>
                                    <li>Send promotional messages and offers (only with your consent)</li>
                                    <li>Improve our products, services, and website performance</li>
                                    <li>Prevent fraud, misuse, and unauthorized access</li>
                                    <li>Comply with legal and regulatory requirements</li>
                                </ul>
                            </div>

                            {/* Section 3 */}
                            <div>
                                <h2 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">
                                    3. Sharing of Information
                                </h2>
                                <p className="text-sm sm:text-base text-gray-600 mb-2">
                                    We do not sell or rent your personal data. Your information may be shared only with:
                                </p>
                                <ul className="list-disc list-inside text-sm sm:text-base text-gray-600 space-y-1 mb-2">
                                    <li>Trusted logistics partners for order delivery</li>
                                    <li>Payment gateways for secure transaction processing</li>
                                    <li>Service providers assisting in website analytics or customer support</li>
                                    <li>Government or legal authorities when required by law</li>
                                </ul>
                                <p className="text-sm sm:text-base text-gray-600">
                                    All third parties are required to protect your information and use it only for
                                    authorized purposes.
                                </p>
                            </div>

                            {/* Section 4 */}
                            <div>
                                <h2 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">4. Data Security</h2>
                                <p className="text-sm sm:text-base text-gray-600 mb-2">
                                    We implement reasonable technical and organizational measures to protect your personal
                                    information against:
                                </p>
                                <ul className="list-disc list-inside text-sm sm:text-base text-gray-600 space-y-1 mb-2">
                                    <li>Unauthorized access</li>
                                    <li>Data loss or misuse</li>
                                    <li>Alteration or disclosure</li>
                                </ul>
                                <p className="text-sm sm:text-base text-gray-600">
                                    While we strive to protect your data, no method of transmission over the internet is
                                    completely secure.
                                </p>
                            </div>

                            {/* Section 5 */}
                            <div>
                                <h2 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">
                                    5. Your Rights &amp; Choices
                                </h2>
                                <p className="text-sm sm:text-base text-gray-600 mb-2">You have the right to:</p>
                                <ul className="list-disc list-inside text-sm sm:text-base text-gray-600 space-y-1 mb-2">
                                    <li>Access, update, or correct your personal information</li>
                                    <li>Request deletion of your data (subject to legal requirements)</li>
                                    <li>Opt out of promotional emails or messages at any time</li>
                                </ul>
                                <p className="text-sm sm:text-base text-gray-600">
                                    To exercise these rights, contact us at{" "}
                                    <Link href="mailto:support@glanzcostumes.com" className="text-(--primary)">
                                        support@glanzcostumes.com
                                    </Link>
                                    . We aim to respond within 15 working days.
                                </p>
                            </div>

                            {/* Section 6 */}
                            <div>
                                <h2 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">6. Data Retention</h2>
                                <p className="text-sm sm:text-base text-gray-600 mb-2">
                                    We retain your personal information only for as long as necessary to:
                                </p>
                                <ul className="list-disc list-inside text-sm sm:text-base text-gray-600 space-y-1">
                                    <li>Fulfill orders and services</li>
                                    <li>Meet legal, accounting, and regulatory obligations</li>
                                    <li>Resolve disputes or enforce agreements</li>
                                </ul>
                            </div>

                            {/* Section 7 */}
                            <div>
                                <h2 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">
                                    7. Children&apos;s Privacy
                                </h2>
                                <p className="text-sm sm:text-base text-gray-600">
                                    Our services are intended for individuals 18 years of age or older. We do not knowingly
                                    collect personal information from minors. If such data is identified, it will be deleted
                                    promptly.
                                </p>
                            </div>

                            {/* Section 8 */}
                            <div>
                                <h2 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">
                                    8. Changes to This Privacy Policy
                                </h2>
                                <p className="text-sm sm:text-base text-gray-600">
                                    We may update this Privacy Policy from time to time. Any changes will be posted on this
                                    page with an updated effective date. Continued use of our services constitutes
                                    acceptance of the revised policy.
                                </p>
                            </div>

                            {/* Contact */}
                            <div className="pt-4 border-t border-gray-100">
                                <h2 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">
                                    9. Contact Information
                                </h2>
                                <p className="text-sm sm:text-base text-gray-600 mb-3">
                                    For any questions, concerns, or requests regarding this Privacy Policy, please contact
                                    us:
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
