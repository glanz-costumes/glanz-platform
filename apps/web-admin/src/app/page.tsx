/**
 * Root page - redirects to login or dashboard
 */

import { redirect } from "next/navigation";

export default function RootPage() {
  // Redirect to login page
  redirect("/login");
}
