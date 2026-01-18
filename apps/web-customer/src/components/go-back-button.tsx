"use client";

import { useRouter } from "next/navigation";

interface GoBackButtonProps {
    className?: string;
    children?: React.ReactNode;
}

export function GoBackButton({ className, children }: GoBackButtonProps) {
    const router = useRouter();

    return (
        <button onClick={() => router.back()} className={className} type="button">
            {children || "Back to previous page"}
        </button>
    );
}
