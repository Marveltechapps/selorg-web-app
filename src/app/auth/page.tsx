import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthClient } from "./AuthClient";

export const metadata: Metadata = {
  title: "Log in or sign up",
};

export default function AuthPage() {
  return (
    <Suspense>
      <AuthClient />
    </Suspense>
  );
}
