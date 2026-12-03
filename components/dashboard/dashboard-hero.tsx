"use client";

import { useUser } from "@clerk/nextjs";
import { useEffect, useState } from "react";
import { clerkEnabled } from "@/lib/env";

/**
 * The greeting is the only place the dashboard touches Clerk. It is split out so a build
 * without keys never mounts a Clerk hook (same guard the header uses).
 */
export function DashboardHero({ totalValue }: { totalValue: string }) {
  if (!clerkEnabled) return <Hero name="" totalValue={totalValue} />;
  return <ClerkHero totalValue={totalValue} />;
}

function ClerkHero({ totalValue }: { totalValue: string }) {
  const { isLoaded, isSignedIn, user } = useUser();
  const name = isLoaded && isSignedIn ? user.firstName?.trim() || user.username?.trim() || "" : "";
  return <Hero name={name} totalValue={totalValue} />;
}

function Hero({ name, totalValue }: { name: string; totalValue: string }) {
  const [greeting, setGreeting] = useState("Welcome back");

  // computed after mount so the server and the browser never disagree on the hour
  useEffect(() => {
    const hour = new Date().getHours();
    setGreeting(hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening");
  }, []);

  return (
    <header className="dash-hero">
      <div>
        <p className="dash-eyebrow">Dashboard</p>
        <h1>
          {greeting}
          {name ? `, ${name}` : ""}
        </h1>
        <p className="dash-sub">
          Estimate electrical works, check material prices and manage your projects in one place.
        </p>
        <span className="dash-bar" aria-hidden="true" />
      </div>
      <div className="dash-hero-value">
        <span>Total project value</span>
        <strong>{totalValue}</strong>
      </div>
    </header>
  );
}
