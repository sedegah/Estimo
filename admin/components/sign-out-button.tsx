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
  const { signOut } = useClerk();
  const [busy, setBusy] = useState(false);

  const handle = async () => {
    if (busy) return;
    setBusy(true);
    try {
      window.sessionStorage.setItem(SIGNING_OUT_KEY, "1");
    } catch {}
    try {
      // Never leave the button spinning forever if Clerk's sign-out request stalls.
      await Promise.race([
        signOut(),
        new Promise((resolve) => window.setTimeout(resolve, 4000)),
      ]);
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
