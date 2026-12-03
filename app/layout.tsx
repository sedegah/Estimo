import type { Metadata } from "next";
import { clerkEnabled } from "@/lib/env";
import { hasSessionCookie } from "@/lib/auth-cookie";
import "../styles/fonts.css";
import "../styles/globals.css";
import "../styles/home.css";
import "../styles/pages.css";
import "../styles/auth.css";
import "../styles/shell.css";
import "../styles/dashboard.css";
import "../styles/new-estimate.css";
import "../styles/settings.css";
import "../styles/help.css";
import "../styles/dark.css";
import "../styles/brand.css";
import "../styles/footer.css";
import "../styles/legal.css";
import "../styles/cookie-notice.css";
import "../styles/quantities.css";

import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { CookieNotice } from "@/components/layout/cookie-notice";
import { ClerkBoundary } from "@/components/layout/clerk-boundary";
import { CurrencyProvider } from "@/components/currency/currency-provider";
import { ThemeWatcher } from "@/components/theme/theme-watcher";

export const metadata: Metadata = {
  title: "ESTIMO - Estimate Smarter. Build Better.",
  description: "Ghana-focused electrical estimating and material intelligence.",
  // Static files from the brand pack, so no metadata image route is involved.
  icons: {
    icon: [
      { url: "/brand/estimo-favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/brand/estimo-favicon-16.png", sizes: "16x16", type: "image/png" },
    ],
    apple: [{ url: "/brand/estimo-favicon-180.png", sizes: "180x180", type: "image/png" }],
    shortcut: "/brand/estimo-favicon-32.png",
  },
};

/**
 * Clerk is mounted by the layouts that need it (the app shell and the auth pages).
 * Public pages only read the session cookie, so visitors who are not signed in do
 * not download Clerk's runtime at all.
 */
export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const signedIn = clerkEnabled && (await hasSessionCookie());

  return (
    <html lang="en">
      <body>
        <script
          dangerouslySetInnerHTML={{
            __html:
              '(function(){try{var p=JSON.parse(localStorage.getItem("estimo_preferences_v1")||"{}");var a=p.appearance||"light";var d=a==="dark"||(a==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.dataset.theme=d?"dark":"light";document.documentElement.style.colorScheme=d?"dark":"light";}catch(e){}})();',
          }}
        />
        <ThemeWatcher />
        <link
          rel="preload"
          href="/fonts/bricolage-grotesque-latin.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <link
          rel="preload"
          href="/fonts/bricolage-grotesque-latin-ext.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <ClerkBoundary enabled={signedIn}>
        <CurrencyProvider>
        <div className="shell">
          <SiteHeader signedIn={signedIn} />
          {children}
          <SiteFooter year={new Date().getFullYear()} />
          <CookieNotice />
        </div>
        </CurrencyProvider>
      </ClerkBoundary>
      </body>
    </html>
  );
}