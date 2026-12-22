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
    // Old desktop builds still open the workers.dev address. Send them to the new
    // front door with the legacy login selected, so their existing admin account
    // keeps working without reinstalling.
    if (window.location.hostname.endsWith(".workers.dev")) {
      const target = new URL(window.location.href);
      target.hostname = "admin.estimo.live";
      target.searchParams.set("legacy", "1");
      window.location.replace(target.toString());
      return;
    }
    const legacy = new URLSearchParams(window.location.search).get("legacy") === "1";
    const useProduction = window.location.hostname === "admin.estimo.live" && !legacy && Boolean(prodKey);
    setPublishableKey(useProduction ? prodKey : adminKey);
  }, [adminKey, prodKey]);

  if (!publishableKey) return <LoadingScreen />;
  return <ClerkProvider publishableKey={publishableKey}>{children}</ClerkProvider>;
}
