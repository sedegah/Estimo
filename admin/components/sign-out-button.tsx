"use client";

import { useClerk } from "@clerk/nextjs";
import { useState } from "react";

/** Shared with AdminSessionRecovery so an in-progress sign-out is never mistaken for a stuck session. */
export const SIGNING_OUT_KEY = "estimo-admin-signing-out";

export function SignOutButton({
  className,
  children = "Sign out",
}: {
  className?: string;
  children?: React.ReactNode;
}) {
  const clerk = useClerk();
  const [busy, setBusy] = useState(false);

  const handle = async () => {
    if (busy) return;
    setBusy(true);
    try {
      window.sessionStorage.setItem(SIGNING_OUT_KEY, "1");
    } catch {}

    const timeout = new Promise((resolve) => window.setTimeout(resolve, 4000));
    try {
      // Clerk's signOut() has been stalling in production; removing the active
      // sessions through the client API revokes them on the server and updates
      // the client state immediately. Fall back to signOut() if there is none.
      const sessions = clerk.client?.sessions ?? [];
      if (sessions.length) {
        await Promise.race([Promise.allSettled(sessions.map((session) => session.remove())), timeout]);
      } else {
        await Promise.race([clerk.signOut(), timeout]);
      }
    } catch {}
    try {
      window.sessionStorage.removeItem(SIGNING_OUT_KEY);
    } catch {}
    window.location.replace("/");
  };

  return (
    <button className={className} type="button" onClick={() => void handle()} disabled={busy}>
      {busy ? "Signing out…" : children}
    </button>
  );
}
