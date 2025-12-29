/**
 * Admin Sign In Page
 */

"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Form, TextField } from "@glanz/ui";
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@glanz/ui";
import { createBrowserClient, signIn } from "@glanz/supabase-client";
import { z } from "zod";

const signInSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export default function SignInPage() {
  const router = useRouter();
  const supabase = createBrowserClient();
  const [error, setError] = React.useState<string | null>(null);

  const handleSubmit = async (data: z.infer<typeof signInSchema>) => {
    try {
      setError(null);
      const { error: signInError } = await signIn(supabase, {
        email: data.email,
        password: data.password,
      });

      if (signInError) {
        setError(signInError.message);
        return;
      }

      router.push("/");
      router.refresh();
    } catch (err: any) {
      setError(err.message || "Failed to sign in");
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">Admin Sign In</CardTitle>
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
                  placeholder="admin@glanz.com"
                />
                <TextField
                  name="password"
                  label="Password"
                  type="password"
                  required
                  placeholder="••••••••"
                />
                {error && (
                  <div className="rounded-md bg-error-50 p-3 text-sm text-error-600">
                    {error}
                  </div>
                )}
                <Button type="submit" className="w-full">
                  Sign In
                </Button>
              </div>
            )}
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}

