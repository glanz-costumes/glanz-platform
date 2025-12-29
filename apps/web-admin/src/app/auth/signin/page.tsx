/**
 * Admin Sign In Page
 * 
 * Superadmin login with credentials:
 * Email: info@glanzcostumes.com
 * Password: admin123
 */

"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Form, TextField } from "@glanz/ui";
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@glanz/ui";
import { createBrowserClient, signIn } from "@glanz/supabase-client";
import { z } from "zod";
import { UserRole } from "@glanz/contracts";

const signInSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

export default function SignInPage() {
  const router = useRouter();
  const supabase = createBrowserClient();
  const [error, setError] = React.useState<string | null>(null);
  const [isLoading, setIsLoading] = React.useState(false);

  const handleSubmit = async (data: z.infer<typeof signInSchema>) => {
    try {
      setIsLoading(true);
      setError(null);

      // Sign in with Supabase Auth
      const { data: authData, error: signInError } = await signIn(supabase, {
        email: data.email,
        password: data.password,
      });

      if (signInError) {
        setError(signInError.message || "Invalid email or password");
        return;
      }

      if (!authData?.user) {
        setError("Authentication failed");
        return;
      }

      // Check if user exists in public.users table and has ADMIN role
      const { data: userData, error: userError } = await supabase
        .from("users")
        .select("id, role, email")
        .eq("id", authData.user.id)
        .single();

      if (userError || !userData) {
        // User doesn't exist in public.users - create admin user
        if (data.email === "info@glanzcostumes.com") {
          const { error: insertError } = await supabase
            .from("users")
            .insert({
              id: authData.user.id,
              email: data.email,
              role: UserRole.ADMIN,
              full_name: "Super Admin",
            });

          if (insertError) {
            console.error("Failed to create admin user:", insertError);
            setError("Failed to set up admin account. Please contact support.");
            return;
          }
        } else {
          setError("Access denied. Admin access required.");
          return;
        }
      } else {
        // Check if user has ADMIN role
        if (userData.role !== UserRole.ADMIN) {
          setError("Access denied. Admin access required.");
          // Sign out if not admin
          await supabase.auth.signOut();
          return;
        }
      }

      // Success - redirect to dashboard
      router.push("/dashboard");
      router.refresh();
    } catch (err: any) {
      setError(err.message || "Failed to sign in");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-primary-600">
            <span className="text-white font-bold text-lg">G</span>
          </div>
          <CardTitle className="text-2xl">Glanz Admin</CardTitle>
          <CardDescription>
            Sign in to access the admin panel
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form schema={signInSchema} onSubmit={handleSubmit}>
            {(methods) => (
              <div className="space-y-4">
                <TextField
                  name="email"
                  label="Email"
                  type="email"
                  required
                  placeholder="info@glanzcostumes.com"
                  disabled={isLoading}
                />
                <TextField
                  name="password"
                  label="Password"
                  type="password"
                  required
                  placeholder="••••••••"
                  disabled={isLoading}
                />
                {error && (
                  <div className="rounded-md bg-error-50 p-3 text-sm text-error-600">
                    {error}
                  </div>
                )}
                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading ? "Signing in..." : "Sign In"}
                </Button>
                <div className="text-center text-xs text-gray-500">
                  <p>Default credentials:</p>
                  <p className="font-mono">info@glanzcostumes.com / admin123</p>
                </div>
              </div>
            )}
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
