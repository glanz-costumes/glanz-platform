"use client";

import * as React from "react";
import { Check, Plus } from "lucide-react";
import { Address, AddressForm as AddressFormType } from "./types";
import { AddressForm } from "./AddressForm";

interface AddressStepProps {
    currentStep: number;
    addresses: Address[];
    selectedAddressId: string | null;
    showAddressForm: boolean;
    formData: AddressFormType;
    isSavingAddress: boolean;
    onSelectAddress: (id: string) => void;
    onShowForm: () => void;
    onHideForm: () => void;
    onFormChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
    onFormSubmit: (e: React.FormEvent) => void;
    setFormData: React.Dispatch<React.SetStateAction<AddressFormType>>;
    onGoToStep: (step: number) => void;
}

export function AddressStep({
    currentStep,
    addresses,
    selectedAddressId,
    showAddressForm,
    formData,
    isSavingAddress,
    onSelectAddress,
    onShowForm,
    onHideForm,
    onFormChange,
    onFormSubmit,
    setFormData,
    onGoToStep,
}: AddressStepProps) {
    const isActive = currentStep === 1;
    const selectedAddress = addresses.find((a) => a.id === selectedAddressId);

    if (!isActive) {
        return (
            <div className="bg-white shadow-lg rounded-[2rem] overflow-hidden border border-gray-100">
                <div className="p-4 sm:p-5 flex items-start justify-between gap-2">
                    <div className="flex gap-3 sm:gap-4">
                        <div className="bg-gray-100 text-primary font-bold px-2 py-0.5 h-6 text-xs flex items-center justify-center rounded-lg">
                            1
                        </div>
                        <div>
                            <div className="flex items-center gap-3 mb-1">
                                <h3 className="text-gray-500 font-bold text-sm sm:text-base uppercase tracking-wide">
                                    Delivery Address
                                </h3>
                                <Check className="w-4 h-4 text-primary" />
                            </div>
                            {selectedAddress && (
                                <div className="text-xs sm:text-sm text-gray-900 font-medium">
                                    {selectedAddress.full_name} | {selectedAddress.city}, {selectedAddress.pincode}
                                </div>
                            )}
                        </div>
                    </div>
                    <button
                        onClick={() => onGoToStep(1)}
                        className="text-primary font-bold text-[10px] sm:text-xs border border-primary/20 px-3 sm:px-5 py-1.5 sm:py-2 transition-all uppercase rounded-full shrink-0 hover:bg-primary/5"
                    >
                        Change
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="bg-white shadow-lg rounded-[2rem] overflow-hidden border border-gray-100">
            <div className="p-4 sm:p-5 bg-primary text-white flex items-center gap-3 sm:gap-4">
                <span className="bg-white text-primary font-bold px-2 py-0.5 text-xs rounded-lg">1</span>
                <h3 className="font-bold text-sm sm:text-base uppercase tracking-wide">Delivery Address</h3>
            </div>

            <div className="p-5 sm:p-8">
                {!showAddressForm ? (
                    <div className="space-y-4 sm:space-y-5">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {addresses.map((addr) => (
                                <label
                                    key={addr.id}
                                    className={`relative p-5 sm:p-6 border-2 rounded-[1.5rem] cursor-pointer transition-all group ${
                                        selectedAddressId === addr.id
                                            ? "border-primary bg-primary/5 ring-1 ring-primary"
                                            : "border-gray-100 hover:border-gray-200"
                                    }`}
                                >
                                    <input
                                        type="radio"
                                        name="address"
                                        value={addr.id}
                                        checked={selectedAddressId === addr.id}
                                        onChange={() => onSelectAddress(addr.id)}
                                        className="sr-only"
                                    />
                                    <div className="flex justify-between items-start mb-3 sm:mb-4">
                                        <span className="bg-gray-100 text-gray-600 px-2.5 py-1 text-[10px] font-black uppercase tracking-widest rounded-md group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                                            {addr.type}
                                        </span>
                                        {selectedAddressId === addr.id && (
                                            <div className="bg-primary text-white p-1 rounded-full animate-in zoom-in-50 duration-300">
                                                <Check className="w-3 h-3" />
                                            </div>
                                        )}
                                    </div>
                                    <p className="font-black text-gray-900 text-base sm:text-lg mb-1">{addr.full_name}</p>
                                    <p className="text-gray-500 text-xs sm:text-sm leading-relaxed line-clamp-2 italic mb-3">
                                        {addr.address_line1}, {addr.address_line2 && `${addr.address_line2}, `}
                                        {addr.city}, {addr.state} - {addr.pincode}
                                    </p>
                                    <p className="font-bold text-gray-900 text-xs sm:text-sm flex items-center gap-2">
                                        <span className="text-primary opacity-50">#</span> {addr.phone}
                                    </p>
                                </label>
                            ))}
                            <button
                                onClick={onShowForm}
                                className="flex flex-col items-center justify-center p-8 border-2 border-dashed border-gray-200 rounded-[1.5rem] text-gray-400 hover:border-primary hover:text-primary hover:bg-primary/5 transition-all group"
                            >
                                <div className="w-12 h-12 rounded-full bg-gray-50 flex items-center justify-center mb-3 group-hover:bg-primary/10 transition-colors">
                                    <Plus className="w-6 h-6" />
                                </div>
                                <span className="font-black text-xs sm:text-sm uppercase tracking-widest">Add New Address</span>
                            </button>
                        </div>
                    </div>
                ) : (
                    <AddressForm
                        formData={formData}
                        isSaving={isSavingAddress}
                        onChange={onFormChange}
                        onSubmit={onFormSubmit}
                        onCancel={onHideForm}
                        setFormData={setFormData}
                    />
                )}
            </div>
        </div>
    );
}
