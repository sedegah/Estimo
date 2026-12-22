"use client";

import { ClerkProvider, useClerk } from "@clerk/nextjs";
import { useEffect, useState } from "react";
import { LoadingScreen } from "@/app/loading-screen";

/**
 * Wraps the admin console in its production Clerk instance (admin.estimo.live).
 * Any visit on the raw workers.dev host is redirected to admin.estimo.live so
 * production Clerk always runs on its verified origin.
 */
export function AdminClerkProvider({
  adminKey,
  children,
}: {
  adminKey: string;
  children: React.ReactNode;
}) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const host = window.location.hostname;
    if (host.endsWith(".workers.dev")) {
      const target = new URL(window.location.href);
      target.hostname = "admin.estimo.live";
      window.location.replace(target.toString());
      return;
    }
    setReady(true);
  }, []);

  if (!ready) return <LoadingScreen />;
  return (
    <ClerkProvider publishableKey={adminKey}>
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
      try {
        if (window.sessionStorage.getItem("estimo-admin-signing-out") === "1") return;
      } catch {}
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
