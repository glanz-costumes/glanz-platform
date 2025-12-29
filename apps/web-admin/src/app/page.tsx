/**
 * Root page - redirects to dashboard or sign in
 */

import { redirect } from "next/navigation";

export default function HomePage() {
  // Redirect to dashboard - the (dashboard) route group handles this
  redirect("/dashboard");
}
