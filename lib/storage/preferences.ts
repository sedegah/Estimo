/** Local workspace preferences: company profile, estimate defaults and display choices. */

export type Appearance = "light" | "dark" | "system";

export type NotificationPreferences = {
  priceUpdates: boolean;
  estimateActivity: boolean;
  productUpdates: boolean;
};

export type Preferences = {
  currency: "GHS" | "USD" | "GBP" | "EUR";
  unit: "metric" | "imperial";
  companyName: string;
  companyPhone: string;
  companyEmail: string;
  /** Small data URL of the uploaded logo, if any. */
  companyLogo: string;
  wasteAllowance: number;
  defaultSpec: "economy" | "standard" | "premium";
  dbLocation: string;
  dbMounting: "flush" | "surface";
  dbWay: string;
  dbWayStep: string;
  notifications: NotificationPreferences;
  language: string;
  appearance: Appearance;
  dateFormat: string;
};

const STORAGE_KEY = "estimo_preferences_v1";

export const PREFERENCES_EVENT = "estimo-preferences-change";

export const DEFAULT_PREFERENCES: Preferences = {
  currency: "GHS",
  unit: "metric",
  companyName: "",
  companyPhone: "",
  companyEmail: "",
  companyLogo: "",
  wasteAllowance: 7.5,
  defaultSpec: "standard",
  dbLocation: "corridor",
  dbMounting: "flush",
  dbWay: "8 way",
  dbWayStep: "4 ways (8, 12, 16, 20, …)",
  notifications: { priceUpdates: true, estimateActivity: true, productUpdates: false },
  language: "English",
  appearance: "light",
  dateFormat: "DD/MM/YYYY",
};

export function readPreferences(): Preferences {
  if (typeof window === "undefined") return DEFAULT_PREFERENCES;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<Preferences>;
    return {
      ...DEFAULT_PREFERENCES,
      ...parsed,
      notifications: { ...DEFAULT_PREFERENCES.notifications, ...(parsed.notifications ?? {}) },
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function savePreferences(next: Preferences): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event(PREFERENCES_EVENT));
}
