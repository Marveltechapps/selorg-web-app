"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

/** Redirects to /auth?redirect=<current path> when the viewer isn't logged in. */
export function useRequireAuth(): boolean {
  const { auth } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!auth.loggedIn) {
      router.replace(`/auth?redirect=${encodeURIComponent(pathname)}`);
    }
  }, [auth.loggedIn, pathname, router]);

  return auth.loggedIn;
}
