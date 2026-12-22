import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { RouteLoading } from "./route-loading";
import "../styles/fonts.css";
import "../styles/admin.css";

export const metadata: Metadata = { title: "ESTIMO Admin" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // The console runs on a workers.dev host, so it signs in with its own Admin Clerk
  // instance. Production pk_live_ keys are restricted to the estimo.live domain and
  // would leave this screen loading forever.
  const publishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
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
          <ClerkProvider publishableKey={publishableKey}>
            <RouteLoading />
            {children}
          </ClerkProvider>
        ) : (
          <p style={{ fontFamily: "system-ui, sans-serif", padding: 32 }}>
            Admin needs NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY (the Admin Clerk app key) in its environment.
          </p>
        )}
      </body>
    </html>
  );
}
