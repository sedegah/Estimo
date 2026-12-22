"use client";

import { ClerkProvider } from "@clerk/nextjs";
import { useEffect, useState } from "react";
import { LoadingScreen } from "@/app/loading-screen";

/**
 * The console has two doors:
 * - admin.estimo.live uses the production Estimo Clerk instance, so staff can use
 *   their normal Estimo account;
 * - the original workers.dev console (and admin.estimo.live?legacy=1) keeps the
 *   separate Admin Clerk instance, so every existing admin login keeps working.
 */
export function AdminClerkProvider({
  adminKey,
  prodKey,
  children,
}: {
  adminKey: string;
  prodKey: string;
  children: React.ReactNode;
}) {
  const [publishableKey, setPublishableKey] = useState<string | null>(null);

  useEffect(() => {
    const legacy = new URLSearchParams(window.location.search).get("legacy") === "1";
    const useProduction = window.location.hostname === "admin.estimo.live" && !legacy && Boolean(prodKey);
    setPublishableKey(useProduction ? prodKey : adminKey);
  }, [adminKey, prodKey]);

  if (!publishableKey) return <LoadingScreen />;
  return <ClerkProvider publishableKey={publishableKey}>{children}</ClerkProvider>;
}
