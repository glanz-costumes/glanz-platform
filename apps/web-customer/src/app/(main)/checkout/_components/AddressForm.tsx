"use client";

import * as React from "react";
import { AddressForm as AddressFormType } from "./types";
import { toast } from "sonner";

interface AddressFormProps {
    formData: AddressFormType;
    isSaving: boolean;
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
    onSubmit: (e: React.FormEvent) => void;
    onCancel: () => void;
    setFormData: React.Dispatch<React.SetStateAction<AddressFormType>>;
}

export function AddressForm({
    formData,
    isSaving,
    onChange,
    onSubmit,
    onCancel,
    setFormData,
}: AddressFormProps) {
    // Pincode Autofill Logic
    React.useEffect(() => {
        const fetchPincodeDetails = async (pin: string) => {
            if (pin.length !== 6) return;
            try {
                const response = await fetch(`https://api.postalpincode.in/pincode/${pin}`);
                const data = await response.json();

                if (data?.[0]?.Status === "Success") {
                    const details = data[0].PostOffice[0];
                    setFormData((prev) => ({
                        ...prev,
                        city: details.District || details.Taluk || "",
                        state: details.State || "",
                    }));
                }
            } catch (err) {
                console.error("Pincode fetch error:", err);
            }
        };

        fetchPincodeDetails(formData.pincode);
    }, [formData.pincode, setFormData]);

    return (
        <div className="max-w-3xl mx-auto">
            <form onSubmit={onSubmit} className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-6">
                    <div className="space-y-2">
                        <label className="text-xs font-black uppercase tracking-widest text-gray-400 flex items-center gap-2">
                            Full Name <span className="text-red-500">*</span>
                        </label>
                        <input
                            required
                            name="full_name"
                            value={formData.full_name}
                            onChange={onChange}
                            className="w-full px-5 py-3.5 bg-neutral-50 border border-neutral-100 rounded-2xl text-base sm:text-sm font-bold focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                            placeholder="John Doe"
                        />
                    </div>
                    <div className="space-y-2">
                        <label className="text-xs font-black uppercase tracking-widest text-gray-400 flex items-center gap-2">
                            Phone Number <span className="text-red-500">*</span>
                        </label>
                        <input
                            required
                            name="phone"
                            type="tel"
                            maxLength={10}
                            value={formData.phone}
                            onChange={onChange}
                            className="w-full px-5 py-3.5 bg-neutral-50 border border-neutral-100 rounded-2xl text-base sm:text-sm font-bold focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                            placeholder="9876543210"
                        />
                    </div>
                    <div className="space-y-2">
                        <label className="text-xs font-black uppercase tracking-widest text-gray-400 flex items-center gap-2">
                            Pincode <span className="text-red-500">*</span>
                        </label>
                        <input
                            required
                            name="pincode"
                            type="text"
                            inputMode="numeric"
                            maxLength={6}
                            value={formData.pincode}
                            onChange={onChange}
                            className="w-full px-5 py-3.5 bg-neutral-50 border border-neutral-100 rounded-2xl text-base sm:text-sm font-bold focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                            placeholder="600001"
                        />
                    </div>
                    <div className="space-y-2">
                        <label className="text-xs font-black uppercase tracking-widest text-gray-400">
                            Address Type
                        </label>
                        <div className="grid grid-cols-3 gap-3">
                            {(["home", "work", "other"] as const).map((t) => (
                                <button
                                    key={t}
                                    type="button"
                                    onClick={() => setFormData(p => ({ ...p, type: t }))}
                                    className={`py-3 text-[10px] font-black uppercase tracking-widest rounded-xl border-2 transition-all ${
                                        formData.type === t
                                            ? "border-primary bg-primary text-white"
                                            : "border-gray-100 text-gray-400 bg-neutral-50"
                                    }`}
                                >
                                    {t}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="space-y-2">
                    <label className="text-xs font-black uppercase tracking-widest text-gray-400 flex items-center gap-2">
                        Address Line 1 <span className="text-red-500">*</span>
                    </label>
                    <textarea
                        required
                        name="address_line1"
                        value={formData.address_line1}
                        onChange={onChange}
                        rows={2}
                        className="w-full px-5 py-3.5 bg-neutral-50 border border-neutral-100 rounded-2xl text-base sm:text-sm font-bold focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                        placeholder="Door No, Street Name, Area"
                    />
                </div>

                <div className="grid grid-cols-2 gap-5 sm:gap-6">
                    <div className="space-y-2">
                        <label className="text-xs font-black uppercase tracking-widest text-gray-400">City</label>
                        <input
                            name="city"
                            value={formData.city}
                            onChange={onChange}
                            className="w-full px-5 py-3.5 bg-neutral-50 border border-neutral-100 rounded-2xl text-base sm:text-sm font-bold focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                        />
                    </div>
                    <div className="space-y-2">
                        <label className="text-xs font-black uppercase tracking-widest text-gray-400">State</label>
                        <input
                            name="state"
                            value={formData.state}
                            onChange={onChange}
                            className="w-full px-5 py-3.5 bg-neutral-50 border border-neutral-100 rounded-2xl text-base sm:text-sm font-bold focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                        />
                    </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-4 pt-4">
                    <button
                        type="submit"
                        disabled={isSaving}
                        className="flex-1 bg-primary text-white py-4 rounded-2xl font-black text-xs uppercase tracking-[0.2em] shadow-lg shadow-primary/20 hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50"
                    >
                        {isSaving ? "Saving..." : "Save & Continue"}
                    </button>
                    <button
                        type="button"
                        onClick={onCancel}
                        className="flex-1 bg-neutral-100 text-gray-500 py-4 rounded-2xl font-black text-xs uppercase tracking-[0.2em] hover:bg-neutral-200 transition-all"
                    >
                        Cancel
                    </button>
                </div>
            </form>
        </div>
    );
}
