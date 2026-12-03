import type { ReactNode, SVGProps } from "react";

/** The small line-icon set shared by the app shell and the dashboard. */
export type AppIconName =
  | "home"
  | "list"
  | "folder"
  | "shop"
  | "chart"
  | "gear"
  | "search"
  | "bell"
  | "plus"
  | "chevron"
  | "arrow"
  | "help"
  | "bed"
  | "villa"
  | "kiosk"
  | "office"
  | "factory"
  | "coins"
  | "cart"
  | "trend"
  | "doc"
  | "bolt"
  | "signout";

const PATHS: Record<AppIconName, ReactNode> = {
  home: <path d="M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6" />,
  list: (
    <>
      <rect x="4" y="3" width="16" height="18" rx="2" />
      <path d="M8 8h1M12 8h4M8 12h1M12 12h4M8 16h1M12 16h4" />
    </>
  ),
  folder: <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />,
  shop: <path d="M4 4h16l1 5a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0l1-5ZM5 12v8h14v-8M9 20v-5h6v5" />,
  chart: <path d="M4 20V4M4 20h17M9 20v-8M14 20V8M19 20v-5" />,
  gear: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2l2 3 3.5-.5.5 3.5 3 2-2 3 1 3.5-3.5 1L15 21l-3-2-3 2-1.5-3.5L4 16.5l1-3.5-2-3 3-2 .5-3.5L10 4z" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-4-4" />
    </>
  ),
  bell: <path d="M6 17V11a6 6 0 1 1 12 0v6l2 2H4zM10 21h4" />,
  plus: <path d="M12 5v14M5 12h14" />,
  chevron: <path d="M6 9l6 6 6-6" />,
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  help: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.5a2.5 2.5 0 1 1 5 .5c0 1.5-2.5 2-2.5 3.5M12 17h.01" />
    </>
  ),
  bed: <path d="M3 18V8M3 14h18v4M21 14v-3a3 3 0 0 0-3-3h-7v6M6 11h3" />,
  villa: <path d="M2 11l6-5 4 3 4-3 6 5M4 10v10h16V10M10 20v-5h4v5" />,
  kiosk: <path d="M4 8l1-4h14l1 4v2H4zM5 10v10h14V10M9 20v-6h6v6" />,
  office: <path d="M5 21V3h9v18M14 9h5v12M3 21h18M8 7h2M8 11h2M8 15h2" />,
  factory: <path d="M3 20V9l5 3V9l5 3V6h3v14zM3 20h18M7 16h2M12 16h2" />,
  coins: (
    <>
      <ellipse cx="9" cy="7" rx="6" ry="3" />
      <path d="M3 7v5c0 1.7 2.7 3 6 3s6-1.3 6-3V7M3 12v5c0 1.7 2.7 3 6 3 2 0 3.8-.5 4.8-1.2M15 11c3 0 6 1 6 2.5v5c0 1.5-3 2.5-6 2.5" />
    </>
  ),
  cart: <path d="M2 3h3l2.5 12h11L21 7H6M9 20h.01M17 20h.01" />,
  trend: <path d="M3 17l6-6 4 4 8-8M15 7h6v6" />,
  doc: <path d="M6 3h8l4 4v14H6zM9 12h6M9 16h6M9 8h2" />,
  bolt: <path d="M14 1 4 14h6l-3 9 11-14h-6z" />,
  signout: <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5M15 12H3" />,
};

export function AppIcon({
  name,
  size = 20,
  ...props
}: { name: AppIconName; size?: number } & Omit<SVGProps<SVGSVGElement>, "name">) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {PATHS[name]}
    </svg>
  );
}
