"use client";

import Link from "next/link";
import { useUser } from "@clerk/nextjs";
import { clerkEnabled } from "@/lib/env";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { AppIcon } from "@/components/ui/app-icon";

/**
 * The account control in the app header. Clerk hooks only exist inside a
 * ClerkProvider, so the signed-in branch is its own component and is never mounted
 * in a build without keys.
 */
export function AppUser() {
  if (!clerkEnabled) return <GuestUser />;
  return <ClerkUser />;
}

function clerkDisplayName(firstName?: string | null, lastName?: string | null, username?: string | null) {
  const first = firstName?.trim() || username?.trim() || "";
  const last = lastName?.trim() || "";
  return { first, full: [first, last].filter(Boolean).join(" ") };
}

function ClerkUser() {
  const { isLoaded, isSignedIn, user } = useUser();

  if (!isLoaded) {
    return <span className="app-user app-user-loading" aria-hidden="true" />;
  }

  if (!isSignedIn || !user) return <GuestUser />;

  const { first, full } = clerkDisplayName(user.firstName, user.lastName, user.username);
  const display = full || user.primaryEmailAddress?.emailAddress?.split("@")[0] || "Account";
  const initials = (first[0] ?? display[0] ?? "A").toUpperCase() + (user.lastName?.[0] ?? "").toUpperCase();
  const email = user.primaryEmailAddress?.emailAddress;

  return (
    <details className="app-user-menu">
      <summary className="app-user" aria-label={`Account menu for ${display}`}>
        <span className="app-avatar">
          {user.imageUrl ? (
            // Clerk serves a small, already-cropped avatar.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={user.imageUrl} alt="" width={38} height={38} />
          ) : (
            initials
          )}
        </span>
        <span className="app-user-name">{display}</span>
        <AppIcon name="chevron" size={14} className="app-user-chevron" />
      </summary>
      <div className="app-user-popover">
        {email ? <span className="app-user-popover-name">{email}</span> : null}
        <Link className="app-user-link" href="/settings">
          Settings
        </Link>
        <SignOutButton className="app-user-signout" />
      </div>
    </details>
  );
}

function GuestUser() {
  const body = (
    <>
      <span className="app-avatar is-guest">G</span>
      <span className="app-user-name">Guest</span>
    </>
  );

  // Without Clerk keys there is no sign-in page to send a guest to; the header simply
  // names the local workspace.
  if (!clerkEnabled) return <span className="app-user app-user-guest">{body}</span>;
  return (
    <Link className="app-user app-user-guest" href="/signin">
      {body}
    </Link>
  );
}
