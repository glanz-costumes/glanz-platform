/**
 * Super Admin Login Page
 */

"use client";

import * as React from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@glanz/supabase-client";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [isLoading, setIsLoading] = React.useState(false);
  const [showPassword, setShowPassword] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      setIsLoading(true);
      setError(null);

      const supabase = createBrowserClient();

      // Sign in
      const { data: authData, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) {
        setError(signInError.message || "Invalid email or password");
        return;
      }

      if (!authData?.user) {
        setError("Authentication failed");
        return;
      }

      // Check user role
      const { data: userData, error: userError } = await supabase
        .from("users")
        .select("id, role")
        .eq("id", authData.user.id)
        .single();

      if (userError || !userData) {
        // First-time admin - create user record
        if (email === "info@glanzcostumes.com") {
          await supabase.from("users").insert({
            id: authData.user.id,
            email: email,
            role: "admin",
            full_name: "Super Admin",
          });
        } else {
          await supabase.auth.signOut();
          setError("Access denied. Contact administrator.");
          return;
        }
      } else if (userData.role !== "admin") {
        await supabase.auth.signOut();
        setError("Access denied. Super Admin only.");
        return;
      }

      // Redirect to dashboard
      window.location.href = "/dashboard";
    } catch (err: any) {
      setError(err.message || "An error occurred");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div 
      className="min-h-screen flex items-center justify-center px-4"
      style={{ background: "var(--admin-bg)" }}
    >
      <div 
        className="w-full max-w-md p-8 rounded-2xl"
        style={{ 
          background: "var(--admin-bg-card)",
          boxShadow: "var(--admin-shadow-lg)"
        }}
      >
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center mb-4">
            <Image
              src="https://dekelkpmdmskcewkwmqb.supabase.co/storage/v1/object/public/logo/glanzlogo.png"
              alt="Glanz Logo"
              width={64}
              height={64}
              className="object-contain"
              priority
            />
          </div>
          <h1 
            className="text-2xl font-bold"
            style={{ color: "var(--admin-text)" }}
          >
            Super Admin
          </h1>
          <p style={{ color: "var(--admin-text-muted)" }}>
            Sign in to access platform controls
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label 
              htmlFor="email" 
              className="block text-sm font-medium mb-1.5"
              style={{ color: "var(--admin-text)" }}
            >
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isLoading}
              placeholder="Enter your email"
              className="w-full px-4 py-2.5 rounded-lg border outline-none"
              style={{ borderColor: "var(--admin-border)" }}
            />
          </div>

          <div>
            <label 
              htmlFor="password" 
              className="block text-sm font-medium mb-1.5"
              style={{ color: "var(--admin-text)" }}
            >
              Password
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isLoading}
                placeholder="Enter your password"
                className="w-full px-4 py-2.5 pr-12 rounded-lg border outline-none"
                style={{ borderColor: "var(--admin-border)" }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                disabled={isLoading}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded hover:bg-gray-100 transition-colors"
                style={{ color: "var(--admin-text-muted)" }}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.29 3.29m0 0A9.97 9.97 0 015.12 5.12m1.17 1.17L3 3m0 0l18 18M5.12 5.12l1.17 1.17m0 0L12 12m-5.71-5.71L12 12m0 0l5.71 5.71M12 12l5.71 5.71M12 12l-5.71-5.71" />
                  </svg>
                ) : (
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          {error && (
            <div 
              className="p-3 rounded-lg text-sm"
              style={{ 
                background: "var(--admin-error-light)",
                color: "var(--admin-error-dark)"
              }}
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 rounded-lg font-medium text-white disabled:opacity-60"
            style={{ background: "var(--admin-secondary)" }}
          >
            {isLoading ? "Signing in..." : "Sign In"}
          </button>
        </form>
      </div>
    </div>
  );
}
