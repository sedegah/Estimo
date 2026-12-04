"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { AppIcon, type AppIconName } from "@/components/ui/app-icon";
import { AppSearch } from "@/components/layout/app-search";
import { AppUser } from "@/components/layout/app-user";
import { CurrencySelect } from "@/components/currency/currency-select";
import { EstimoLogo } from "@/components/layout/estimo-logo";

const NAV: { href: string; label: string; short: string; icon: AppIconName }[] = [
  { href: "/dashboard", label: "Dashboard", short: "Home", icon: "home" },
  { href: "/estimates", label: "Estimates", short: "Estimates", icon: "list" },
  { href: "/projects", label: "Saved Projects", short: "Saved", icon: "folder" },
  { href: "/dashboard/catalogue", label: "Price Catalogue", short: "Prices", icon: "shop" },
  { href: "/help", label: "Help", short: "Help", icon: "help" },
  { href: "/settings", label: "Settings", short: "Settings", icon: "gear" },
];

const isActive = (pathname: string, href: string) =>
  href === "/dashboard" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="app-shell">
      <aside className="app-rail">
        <div className="app-rail-top">
          <Link href="/" className="app-rail-brand" aria-label="ESTIMO home">
            <EstimoLogo variant="dark" height={30} />
            <small>Electrical Estimating for Ghana</small>
          </Link>

          <Link className="app-new" href="/new-estimate">
            <AppIcon name="plus" size={18} />
            <span>New Estimate</span>
          </Link>
        </div>

        <nav className="app-rail-nav" aria-label="Workspace">
          {NAV.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <Link key={item.href} href={item.href} className={active ? "app-rail-link is-active" : "app-rail-link"}>
                <span className="app-nav-icon">
                  <AppIcon name={item.icon} />
                </span>
                <span className="app-nav-label">{item.label}</span>
                <span className="app-nav-short">{item.short}</span>
              </Link>
            );
          })}
        </nav>

        <div className="app-rail-photo" aria-hidden="true">
          <img src="/brand/estimo-rail-banner.png" alt="" width={466} height={568} loading="lazy" />
        </div>

        <div className="app-rail-footer">
          <div className="app-rail-currency">
            <CurrencySelect />
          </div>
        </div>
      </aside>

      <div className="app-main">
        <header className="app-topbar">
          <AppSearch />
          <div className="app-topbar-actions">
            <Link
              className={isActive(pathname, "/settings") ? "app-top-settings is-active" : "app-top-settings"}
              href="/settings"
              aria-label="Settings"
              title="Settings"
            >
              <AppIcon name="gear" size={19} />
            </Link>
            <Link className="app-bell" href="/estimates" aria-label="Recent estimates" title="Recent estimates">
              <AppIcon name="bell" size={20} />
            </Link>
            <AppUser />
          </div>
        </header>

        <main className="app-content">{children}</main>
      </div>
    </div>
  );
}
