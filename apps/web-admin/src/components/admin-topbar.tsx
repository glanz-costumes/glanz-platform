/**
 * Admin Topbar
 */

"use client";

import * as React from "react";
import { Topbar, TopbarLeft, TopbarRight, TopbarTitle } from "@glanz/ui";
import { Button } from "@glanz/ui";
import { LogOut, User } from "lucide-react";
import { createBrowserClient, signOut } from "@glanz/supabase-client";
import { useRouter } from "next/navigation";

export function AdminTopbar({ title }: { title?: string }) {
  const router = useRouter();
  const supabase = createBrowserClient();

  const handleSignOut = async () => {
    await signOut(supabase);
    router.push("/auth/signin");
  };

  return (
    <Topbar>
      <TopbarLeft>
        {title && <TopbarTitle>{title}</TopbarTitle>}
      </TopbarLeft>
      <TopbarRight>
        <Button variant="ghost" size="icon" aria-label="Profile">
          <User className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={handleSignOut}
          aria-label="Sign out"
        >
          <LogOut className="h-4 w-4" />
        </Button>
      </TopbarRight>
    </Topbar>
  );
}

