"use client";

import { ClerkProvider, useClerk } from "@clerk/nextjs";
import { useEffect, useState } from "react";
import { LoadingScreen } from "@/app/loading-screen";

/**
 * The console has two doors:
 * - admin.estimo.live uses the admin application's own production Clerk instance,
 *   separate from the customer website;
 * - admin.estimo.live?legacy=1 (and old Electron shells still on workers.dev) keeps
 *   the old Admin Clerk instance, so existing admin logins keep working.
 */
export function AdminClerkProvider({
  adminKey,
  legacyKey,
  children,
}: {
  adminKey: string;
  legacyKey: string;
  children: React.ReactNode;
}) {
  const [publishableKey, setPublishableKey] = useState<string | null>(null);

  useEffect(() => {
    const host = window.location.hostname;
    const inDesktopShell = /Electron/i.test(navigator.userAgent);

    // Old installed desktop builds only allow navigation inside their original
    // workers.dev URL. Keep those on the legacy login instead of opening Chrome.
    if (host.endsWith(".workers.dev")) {
      if (inDesktopShell) {
        setPublishableKey(legacyKey || adminKey);
        return;
      }
      const target = new URL(window.location.href);
      target.hostname = "admin.estimo.live";
      target.searchParams.delete("legacy");
      window.location.replace(target.toString());
      return;
    }

    const legacy = new URLSearchParams(window.location.search).get("legacy") === "1";
    setPublishableKey(legacy && legacyKey ? legacyKey : adminKey);
  }, [adminKey, legacyKey]);

  if (!publishableKey) return <LoadingScreen />;
  return (
    <ClerkProvider publishableKey={publishableKey}>
      <AdminSessionRecovery />
      {children}
    </ClerkProvider>
  );
}

/**
 * Clerk sometimes creates a client session after the sign-in code is entered but
 * leaves it inactive until the next full load (the screen then looks stuck on the
 * loader). Activate it through a one-time reload keyed to that session rather than
 * making the user press refresh.
 */
function AdminSessionRecovery() {
  const clerk = useClerk();

  useEffect(() => {
    const KEY = "estimo-admin-session-recovery";
    const check = () => {
      if (!clerk.loaded) return;
      if (clerk.user) {
        try {
          window.sessionStorage.removeItem(KEY);
        } catch {}
        return;
      }
      const pending = clerk.client?.sessions ?? [];
      if (pending.length === 0 || clerk.session) return;
      const id = pending[0]?.id;
      if (!id) return;
      try {
        if (window.sessionStorage.getItem(KEY) === id) return;
        window.sessionStorage.setItem(KEY, id);
      } catch {}
      window.location.reload();
    };
    const timer = window.setInterval(check, 400);
    check();
    return () => window.clearInterval(timer);
  }, [clerk]);
  return null;
}
