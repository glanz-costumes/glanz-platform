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
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Separator } from "@glanz/ui";
import { createBrowserClient, signIn } from "@glanz/supabase-client";
import { z } from "zod";
import { UserRole } from "@glanz/contracts";
import { AlertCircle } from "lucide-react";

const signInSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

export default function SignInPage() {
  const router = useRouter();
  const [error, setError] = React.useState<string | null>(null);
  const [isLoading, setIsLoading] = React.useState(false);

  const handleSubmit = async (data: z.infer<typeof signInSchema>) => {
    try {
      setIsLoading(true);
      setError(null);

      const supabase = createBrowserClient();

      // Sign in with Supabase Auth
      const { data: authData, error: signInError } = await signIn(
        supabase,
        data.email,
        data.password
      );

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
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100 px-4 py-12">
      <Card className="w-full max-w-md shadow-lg">
        <CardHeader className="space-y-1 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary-600 shadow-md">
            <span className="text-white font-bold text-2xl">G</span>
          </div>
          <CardTitle className="text-3xl font-bold tracking-tight">Welcome back</CardTitle>
          <CardDescription className="text-base">
            Sign in to your admin account
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form schema={signInSchema} onSubmit={handleSubmit}>
            {(methods) => (
              <div className="space-y-6">
                <div className="space-y-4">
                  <TextField
                    name="email"
                    label="Email"
                    type="email"
                    required
                    placeholder="name@example.com"
                    disabled={isLoading}
                    autoComplete="email"
                  />
                  <TextField
                    name="password"
                    label="Password"
                    type="password"
                    required
                    placeholder="Enter your password"
                    disabled={isLoading}
                    autoComplete="current-password"
                  />
                </div>

                {error && (
                  <div className="rounded-lg border border-error-200 bg-error-50 p-4">
                    <div className="flex items-start gap-3">
                      <AlertCircle className="h-5 w-5 text-error-600 mt-0.5 flex-shrink-0" />
                      <div className="flex-1">
                        <p className="text-sm font-medium text-error-900">Authentication failed</p>
                        <p className="mt-1 text-sm text-error-700">{error}</p>
                      </div>
                    </div>
                  </div>
                )}

                <Button 
                  type="submit" 
                  className="w-full" 
                  size="lg"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <>
                      <svg
                        className="mr-2 h-4 w-4 animate-spin"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        />
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        />
                      </svg>
                      Signing in...
                    </>
                  ) : (
                    "Sign in"
                  )}
                </Button>

                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <Separator />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-white px-2 text-gray-500">Development credentials</span>
                  </div>
                </div>

                <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-gray-700">Email:</span>
                      <code className="rounded bg-white px-2 py-1 font-mono text-xs text-gray-900">
                        info@glanzcostumes.com
                      </code>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-gray-700">Password:</span>
                      <code className="rounded bg-white px-2 py-1 font-mono text-xs text-gray-900">
                        admin123
                      </code>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
