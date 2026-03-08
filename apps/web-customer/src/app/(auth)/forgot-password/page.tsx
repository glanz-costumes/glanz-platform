"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function ForgotPasswordPage() {
    const router = useRouter();

    useEffect(() => {
        router.push("/login?view=forgot");
    }, [router]);

    return (
        <div className="min-h-screen flex items-center justify-center bg-(--background)">
            <div className="animate-pulse flex flex-col items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-(--primary)/20" />
                <p className="text-gray-500 font-medium">Redirecting to secure login...</p>
            </div>
        </div>
    );
}
