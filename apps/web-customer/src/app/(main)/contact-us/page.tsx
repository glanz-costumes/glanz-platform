/**
 * Contact Us Page
 */

import { Metadata } from "next";
import Link from "next/link";
import { Mail, Phone, MapPin, Clock } from "lucide-react";

export const metadata: Metadata = {
    title: "Contact Us | Glanz Costumes",
    description: "Get in touch with Glanz Costumes. We're here to help with your questions, orders, and inquiries.",
};

export default function ContactUsPage() {
    return (
        <div className="bg-gray-50 min-h-screen">
            {/* Header */}
            <div className="bg-white border-b border-gray-200">
                <div className="container mx-auto px-4 sm:px-6 py-4 sm:py-6">
                    <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900 mb-1">Contact Us</h1>
                    <p className="text-gray-500 text-xs sm:text-sm">We&apos;re here to help you</p>
                </div>
            </div>

            {/* Content */}
            <div className="container mx-auto px-4 sm:px-6 py-6 sm:py-8">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Contact Information */}
                    <div className="bg-white rounded-xl sm:rounded-2xl border border-gray-100 shadow-sm p-4 sm:p-6 lg:p-8">
                        <h2 className="text-lg sm:text-xl font-semibold text-gray-900 mb-4">Get in Touch</h2>
                        <p className="text-sm sm:text-base text-gray-600 mb-6">
                            Have questions about our costumes, orders, or anything else? We&apos;d love to hear from you.
                            Reach out to us using any of the methods below.
                        </p>

                        <div className="space-y-4">
                            {/* Email */}
                            <div className="flex items-start gap-3">
                                <div className="w-10 h-10 rounded-lg bg-(--primary)/10 flex items-center justify-center shrink-0">
                                    <Mail className="w-5 h-5 text-(--primary)" />
                                </div>
                                <div>
                                    <h3 className="font-medium text-gray-900 text-sm sm:text-base">Email</h3>
                                    <Link
                                        href="mailto:support@glanzcostumes.com"
                                        target="_blank"
                                        className="text-sm sm:text-base text-(--primary)"
                                    >
                                        support@glanzcostumes.com
                                    </Link>
                                </div>
                            </div>

                            {/* Phone */}
                            <div className="flex items-start gap-3">
                                <div className="w-10 h-10 rounded-lg bg-(--primary)/10 flex items-center justify-center shrink-0">
                                    <Phone className="w-5 h-5 text-(--primary)" />
                                </div>
                                <div>
                                    <h3 className="font-medium text-gray-900 text-sm sm:text-base">Phone</h3>
                                    <Link
                                        href="tel:04842996169"
                                        target="_blank"
                                        className="text-sm sm:text-base text-(--primary)"
                                    >
                                        0484 299 6169
                                    </Link>
                                </div>
                            </div>

                            {/* Address */}
                            <div className="flex items-start gap-3">
                                <div className="w-10 h-10 rounded-lg bg-(--primary)/10 flex items-center justify-center shrink-0">
                                    <MapPin className="w-5 h-5 text-(--primary)" />
                                </div>
                                <div>
                                    <h3 className="font-medium text-gray-900 text-sm sm:text-base">Address</h3>
                                    <Link
                                        href="https://maps.app.goo.gl/JzyC5urBCoUMtYHh8"
                                        target="_blank"
                                        className="text-sm sm:text-base text-(--primary)"
                                    >
                                        South star estate, 2nd floor,
                                        <br />
                                        Parambithara Rd, Panampilly Nagar,
                                        <br />
                                        Kochi, Kerala 682036
                                    </Link>
                                </div>
                            </div>

                            {/* Business Hours */}
                            <div className="flex items-start gap-3">
                                <div className="w-10 h-10 rounded-lg bg-(--primary)/10 flex items-center justify-center shrink-0">
                                    <Clock className="w-5 h-5 text-(--primary)" />
                                </div>
                                <div>
                                    <h3 className="font-medium text-gray-900 text-sm sm:text-base">Business Hours</h3>
                                    <p className="text-sm sm:text-base text-gray-600">
                                        Monday - Friday: 10:00 AM - 08:00 PM
                                        <br />
                                        Saturday: 10:00 AM - 07:00 PM
                                        <br />
                                        Sunday: Closed
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Map or Additional Info */}
                    <div className="bg-white rounded-xl sm:rounded-2xl border border-gray-100 shadow-sm p-4 sm:p-6 lg:p-8">
                        <h2 className="text-lg sm:text-xl font-semibold text-gray-900 mb-4">Visit Our Store</h2>
                        <p className="text-sm sm:text-base text-gray-600 mb-4">
                            Come visit us at our store in Kochi. We&apos;d love to help you find the perfect costume!
                        </p>

                        {/* Embedded Map */}
                        <div className="w-full h-64 sm:h-80 rounded-lg overflow-hidden bg-gray-100">
                            <iframe
                                src="https://www.google.com/maps/embed?pb=!1m14!1m8!1m3!1d1965.8!2d76.2890625!3d9.9688506!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3b0872b7ba44ab6d%3A0x8dac398ec16d978d!2sGlanz%20Costumes!5e0!3m2!1sen!2sin!4v1768367165019!5m2!1sen!2sin"
                                width="100%"
                                height="100%"
                                style={{ border: 0 }}
                                allowFullScreen
                                loading="lazy"
                                referrerPolicy="no-referrer-when-downgrade"
                                title="Glanz Costumes Location"
                            />
                        </div>

                        <div className="mt-4">
                            <Link
                                href="https://maps.app.goo.gl/JzyC5urBCoUMtYHh8"
                                target="_blank"
                                className="inline-flex items-center gap-2 px-4 py-2 bg-(--primary) text-white text-sm font-medium rounded-lg hover:bg-(--primary)/90 transition-colors"
                            >
                                <MapPin className="w-4 h-4" />
                                Get Directions
                            </Link>
                        </div>
                    </div>
                </div>

                {/* FAQ Section */}
                <div className="mt-6 bg-white rounded-xl sm:rounded-2xl border border-gray-100 shadow-sm p-4 sm:p-6 lg:p-8">
                    <h2 className="text-lg sm:text-xl font-semibold text-gray-900 mb-4">Frequently Asked Questions</h2>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <h3 className="font-medium text-gray-900 text-sm sm:text-base mb-1">
                                How can I track my order?
                            </h3>
                            <p className="text-sm text-gray-600">
                                Once your order is shipped, you will receive a tracking number via email and SMS. You can
                                track your order through your account or the courier&apos;s website.
                            </p>
                        </div>

                        <div>
                            <h3 className="font-medium text-gray-900 text-sm sm:text-base mb-1">
                                What is your return policy?
                            </h3>
                            <p className="text-sm text-gray-600">
                                We accept returns within 7 days of delivery for eligible products. Please see our{" "}
                                <Link href="/cancellation-refund" className="text-(--primary)">
                                    Cancellation and Refund Policy
                                </Link>{" "}
                                for details.
                            </p>
                        </div>

                        <div>
                            <h3 className="font-medium text-gray-900 text-sm sm:text-base mb-1">
                                Do you offer custom costumes?
                            </h3>
                            <p className="text-sm text-gray-600">
                                Yes! Contact us with your requirements and we&apos;ll be happy to discuss customization
                                options.
                            </p>
                        </div>

                        <div>
                            <h3 className="font-medium text-gray-900 text-sm sm:text-base mb-1">
                                What payment methods do you accept?
                            </h3>
                            <p className="text-sm text-gray-600">
                                We accept UPI, Credit/Debit Cards, Net Banking, and Cash on Delivery for eligible orders.
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
