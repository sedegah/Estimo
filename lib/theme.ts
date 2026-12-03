/** Appearance: light, dark, or follow the operating system. */

import { readPreferences, type Appearance } from "@/lib/storage/preferences";

export type Theme = "light" | "dark";

export const THEME_EVENT = "estimo-theme-change";

export function resolveTheme(appearance: Appearance): Theme {
  if (appearance === "dark") return "dark";
  if (appearance === "system") {
    if (typeof window === "undefined") return "light";
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  return "light";
}

/** Applies the theme to the document; safe to call on the server (no-op). */
export function applyAppearance(appearance: Appearance): void {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.theme = resolveTheme(appearance);
  document.documentElement.style.colorScheme = resolveTheme(appearance);
}

export function applyStoredAppearance(): void {
  if (typeof window === "undefined") return;
  applyAppearance(readPreferences().appearance);
}

/** Settings calls this after the person picks an appearance. */
export function chooseAppearance(appearance: Appearance): void {
  applyAppearance(appearance);
  if (typeof window !== "undefined") window.dispatchEvent(new Event(THEME_EVENT));
}
