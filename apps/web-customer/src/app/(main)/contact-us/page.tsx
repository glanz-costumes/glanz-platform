/**
 * Contact Us Page - Premium Redesign
 */

import { Metadata } from "next";
import Link from "next/link";
import { Mail, Phone, MapPin, Clock, ArrowRight } from "lucide-react";

export const metadata: Metadata = {
    title: "Contact Us | Glanz Costumes",
    description: "Get in touch with Glanz Costumes. We're here to help.",
};

export default function ContactUsPage() {
    return (
        <div className="bg-background min-h-screen">
            {/* Minimal Header */}
            <div className="pt-8 pb-6 md:pt-20 md:pb-16 text-center px-4">
                <h1 className="text-2xl md:text-5xl font-bold font-playfair-custom text-gray-900 mb-3 md:mb-6 tracking-tight">
                    Get in Touch
                </h1>
                <p className="text-gray-500 max-w-lg mx-auto text-sm md:text-lg font-light leading-relaxed">
                    We are here to assist you with your orders and inquiries.
                    <br className="hidden md:block" /> Reach out to us directly or visit our boutiques.
                </p>
            </div>

            <div className="container mx-auto px-4 md:px-6 max-w-7xl pb-10 md:pb-24">
                {/* Contact Methods Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-12 mb-10 md:mb-24">
                    {/* Phone Column */}
                    <div className="bg-background p-5 md:p-0 rounded-2xl md:rounded-none flex flex-col items-center text-center group transition-colors">
                        <div className="w-12 h-12 md:w-16 md:h-16 rounded-full bg-primary text-white shadow-sm md:shadow-none flex items-center justify-center mb-4 md:mb-6 transition-all duration-500">
                            <Phone className="w-5 h-5 md:w-6 md:h-6" />
                        </div>
                        <h3 className="text-base md:text-xl font-medium font-playfair-custom text-gray-900 mb-2 md:mb-4">
                            Phone Support
                        </h3>
                        <div className="space-y-1.5 md:space-y-3">
                            <Link
                                href="tel:04842996169"
                                className="block text-gray-600 hover:text-(--primary) transition-colors text-sm md:text-lg"
                            >
                                0484 299 6169
                            </Link>
                            <Link
                                href="tel:+919539708899"
                                className="block text-gray-600 hover:text-(--primary) transition-colors text-sm md:text-lg"
                            >
                                +91 95397 08899
                            </Link>
                            <Link
                                href="tel:+919605943208"
                                className="block text-gray-600 hover:text-(--primary) transition-colors text-sm md:text-lg"
                            >
                                +91 96059 43208
                            </Link>
                        </div>
                    </div>

                    {/* Email Column */}
                    <div className="bg-background p-5 md:p-0 rounded-2xl md:rounded-none flex flex-col items-center text-center group transition-colors">
                        <div className="w-12 h-12 md:w-16 md:h-16 rounded-full bg-primary text-white shadow-sm md:shadow-none flex items-center justify-center mb-4 md:mb-6 transition-all duration-500">
                            <Mail className="w-5 h-5 md:w-6 md:h-6" />
                        </div>
                        <h3 className="text-base md:text-xl font-medium font-playfair-custom text-gray-900 mb-2 md:mb-4">
                            Email
                        </h3>
                        <p className="text-gray-500 mb-3 md:mb-4 font-light text-xs md:text-base">
                            For general inquiries and support
                        </p>
                        <Link
                            href="mailto:support@glanzcostumes.com"
                            className="text-sm md:text-lg text-gray-900 border-b border-gray-200 hover:border-(--primary) pb-0.5 md:pb-1 transition-all"
                        >
                            support@glanzcostumes.com
                        </Link>
                    </div>

                    {/* Hours Column */}
                    <div className="bg-background p-5 md:p-0 rounded-2xl md:rounded-none flex flex-col items-center text-center group transition-colors">
                        <div className="w-12 h-12 md:w-16 md:h-16 rounded-full bg-primary text-white shadow-sm md:shadow-none flex items-center justify-center mb-4 md:mb-6 transition-all duration-500">
                            <Clock className="w-5 h-5 md:w-6 md:h-6" />
                        </div>
                        <h3 className="text-base md:text-xl font-medium font-playfair-custom text-gray-900 mb-2 md:mb-4">
                            Opening Hours
                        </h3>
                        <div className="space-y-1.5 md:space-y-2 text-gray-600 text-xs md:text-base">
                            <p>Mon - Fri: 10:00 AM - 08:00 PM</p>
                            <p>Saturday: 10:00 AM - 07:00 PM</p>
                            <p className="text-gray-400">Sunday: Closed</p>
                        </div>
                    </div>
                </div>

                {/* Locations Section - Split Layout */}
                <div className="mb-10 md:mb-24">
                    <div className="flex flex-col md:flex-row justify-between items-center md:items-end mb-6 md:mb-12 px-2 border-b border-gray-100 pb-4 md:pb-6 text-center md:text-left">
                        <div className="w-full md:w-auto">
                            <span className="text-(--primary) text-[10px] md:text-sm font-bold tracking-widest uppercase mb-1.5 md:mb-2 block">
                                Visit Us
                            </span>
                            <h2 className="text-xl md:text-4xl font-playfair-custom text-gray-900">Our Boutiques</h2>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 md:gap-10">
                        {/* Main Store */}
                        <div className="group">
                            <div className="h-48 md:h-[400px] bg-gray-100 rounded-lg md:rounded-sm overflow-hidden mb-4 md:mb-8 relative shadow-inner">
                                <iframe
                                    src="https://www.google.com/maps/embed?pb=!1m14!1m8!1m3!1d1965.8!2d76.2890625!3d9.9688506!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3b0872b7ba44ab6d%3A0x8dac398ec16d978d!2sGlanz%20Costumes!5e0!3m2!1sen!2sin!4v1768367165019!5m2!1sen!2sin"
                                    width="100%"
                                    height="100%"
                                    style={{ border: 0 }}
                                    allowFullScreen
                                    loading="lazy"
                                    referrerPolicy="no-referrer-when-downgrade"
                                    title="Glanz Costumes Main Store"
                                    className="filter grayscale-0 opacity-100 md:grayscale md:opacity-90 md:group-hover:grayscale-0 md:group-hover:opacity-100 transition-all duration-700"
                                />
                            </div>
                            <div className="px-2">
                                <div className="flex justify-between items-start mb-2 md:mb-4">
                                    <h3 className="text-lg md:text-2xl font-playfair-custom text-gray-900">
                                        Panampilly Nagar
                                    </h3>
                                    <span className="bg-gray-900 text-white text-[10px] uppercase tracking-wider px-2 py-1">
                                        Main Store
                                    </span>
                                </div>
                                <address className="not-italic text-gray-500 font-light leading-relaxed mb-3 md:mb-6 block text-xs md:text-base">
                                    South star estate, 2nd floor,
                                    <br />
                                    Parambithara Rd, Panampilly Nagar,
                                    <br />
                                    Kochi, Kerala 682036
                                </address>
                                <Link
                                    href="https://maps.app.goo.gl/JzyC5urBCoUMtYHh8"
                                    target="_blank"
                                    className="inline-flex items-center text-(--primary) hover:text-gray-900 transition-colors uppercase text-[10px] md:text-xs font-bold tracking-widest group-hover:translate-x-1 duration-300"
                                >
                                    Get Directions <ArrowRight className="w-3 h-3 md:w-4 md:h-4 ml-2" />
                                </Link>
                            </div>
                        </div>

                        {/* Second Location */}
                        <div className="group">
                            <div className="h-48 md:h-[400px] bg-gray-50 rounded-lg md:rounded-sm overflow-hidden mb-4 md:mb-8 flex items-center justify-center relative border border-gray-100 md:border-none">
                                <MapPin className="w-8 h-8 md:w-12 md:h-12 text-gray-200" />
                                <div className="absolute inset-0 bg-black/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                            </div>
                            <div className="px-2">
                                <div className="flex justify-between items-start mb-2 md:mb-4">
                                    <h3 className="text-lg md:text-2xl font-playfair-custom text-gray-900">Thampanoor</h3>
                                    <span className="bg-gray-100 text-gray-600 text-[10px] uppercase tracking-wider px-2 py-1">
                                        Branch
                                    </span>
                                </div>
                                <address className="not-italic text-gray-500 font-light leading-relaxed mb-3 md:mb-6 block text-xs md:text-base">
                                    Canny Towerss, Kovil Road,
                                    <br />
                                    Near PTC Tower, Thampanoor,
                                    <br />
                                    Thiruvanathapuram, Kerala 695014
                                </address>
                                <span className="inline-flex items-center text-gray-400 cursor-not-allowed uppercase text-[10px] md:text-xs font-bold tracking-widest">
                                    Map Coming Soon
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* FAQ Section */}
                <div className="max-w-3xl mx-auto border-t border-gray-100 pt-8 md:pt-16">
                    <h2 className="text-xl md:text-3xl font-playfair-custom text-gray-900 mb-6 md:mb-10 text-center">
                        Frequently Asked
                    </h2>
                    <div className="space-y-5 md:space-y-8">
                        <div>
                            <h3 className="text-sm md:text-lg font-medium text-gray-900 mb-1.5 md:mb-2">
                                How can I track my order?
                            </h3>
                            <p className="text-gray-500 font-light leading-relaxed text-xs md:text-base">
                                Once your order is dispatched, you will receive a tracking number in order page. You can use
                                this number to track your shipment on the courier partner&apos;s portal.
                            </p>
                        </div>
                        <div>
                            <h3 className="text-sm md:text-lg font-medium text-gray-900 mb-1.5 md:mb-2">
                                Do you offer custom costumes?
                            </h3>
                            <p className="text-gray-500 font-light leading-relaxed text-xs md:text-base">
                                Yes, we offer customization services. Please visit our store or contact our support team
                                with your specific requirements.
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
