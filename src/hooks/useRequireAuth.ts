"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { getToken } from "@/services/session";

/** Redirects to /auth?redirect=<current path> when the viewer isn't signed in with a real session. */
export function useRequireAuth(): boolean {
  const { auth, authReady } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [hasToken, setHasToken] = useState(false);

  useEffect(() => {
    setHasToken(Boolean(getToken()));
  }, [auth.loggedIn, authReady]);

  const allowed = authReady && auth.loggedIn && hasToken;

  useEffect(() => {
    if (!authReady) return;
    if (!auth.loggedIn || !getToken()) {
      router.replace(`/auth?redirect=${encodeURIComponent(pathname)}`);
    }
  }, [auth.loggedIn, authReady, pathname, router]);

  return allowed;
}
