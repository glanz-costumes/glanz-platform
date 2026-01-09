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
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isLoading}
              placeholder="Enter your password"
              className="w-full px-4 py-2.5 rounded-lg border outline-none"
              style={{ borderColor: "var(--admin-border)" }}
            />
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
