"use client";

import { useEffect } from "react";
import { THEME_EVENT, applyAppearance, applyStoredAppearance } from "@/lib/theme";
import { readPreferences } from "@/lib/storage/preferences";

/**
 * Keeps the document theme in step with the saved preference. System mode also listens
 * to the OS so a device switching to dark at sunset changes the app with it.
 */
export function ThemeWatcher() {
  useEffect(() => {
    applyStoredAppearance();

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onSystemChange = () => {
      if (readPreferences().appearance === "system") applyStoredAppearance();
    };
    const onPreferenceChange = () => applyStoredAppearance();

    media.addEventListener("change", onSystemChange);
    window.addEventListener(THEME_EVENT, onPreferenceChange);
    window.addEventListener("storage", onPreferenceChange);

    return () => {
      media.removeEventListener("change", onSystemChange);
      window.removeEventListener(THEME_EVENT, onPreferenceChange);
      window.removeEventListener("storage", onPreferenceChange);
    };
  }, []);

  return null;
}
