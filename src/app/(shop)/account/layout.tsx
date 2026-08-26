"use client";

import { useRequireAuth } from "@/hooks/useRequireAuth";
import { AccountNav } from "@/components/account/AccountNav";

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  const loggedIn = useRequireAuth();
  if (!loggedIn) return null;

  return (
    <div className="mx-auto w-full max-w-[1100px] px-4 py-6 sm:px-8">
      <h1 className="mb-5 text-xl font-extrabold sm:text-2xl">My Account</h1>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[250px_1fr]">
        <AccountNav />
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
