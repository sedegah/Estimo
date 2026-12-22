import type { Metadata } from "next";
import { RouteLoading } from "./route-loading";
import { AdminClerkProvider } from "@/components/admin-clerk-provider";
import "../styles/fonts.css";
import "../styles/admin.css";

export const metadata: Metadata = {
  title: "ESTIMO Admin",
  icons: {
    icon: [
      { url: "/brand/estimo-favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/brand/estimo-favicon-16.png", sizes: "16x16", type: "image/png" },
    ],
    apple: [{ url: "/brand/estimo-favicon-180.png", sizes: "180x180", type: "image/png" }],
    shortcut: "/brand/estimo-favicon-32.png",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // The admin app has its own production Clerk instance (admin.estimo.live), separate
  // from the customer website. The legacy Admin Clerk key remains only as an escape
  // hatch so older admin accounts keep working until they are migrated.
  const publishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  const legacyKey = process.env.NEXT_PUBLIC_CLERK_LEGACY_PUBLISHABLE_KEY;
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700;800&family=Fraunces:opsz,wght@9..144,500;9..144,600&display=swap"
        />
      </head>
      <body style={{ margin: 0 }}>
        {publishableKey ? (
          <AdminClerkProvider adminKey={publishableKey} legacyKey={legacyKey ?? ""}>
            <RouteLoading />
            {children}
          </AdminClerkProvider>
        ) : (
          <p style={{ fontFamily: "system-ui, sans-serif", padding: 32 }}>
            Admin needs NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY (the Admin Clerk app key) in its environment.
          </p>
        )}
      </body>
    </html>
  );
}
