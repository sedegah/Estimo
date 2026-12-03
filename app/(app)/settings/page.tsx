"use client";

import { useEffect, useRef, useState } from "react";
import { AppIcon } from "@/components/ui/app-icon";
import { useCurrency } from "@/components/currency/currency-provider";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { clerkEnabled } from "@/lib/env";
import type { CurrencyCode } from "@/lib/currency";
import { chooseAppearance } from "@/lib/theme";
import {
  DEFAULT_PREFERENCES,
  readPreferences,
  savePreferences,
  type Preferences,
} from "@/lib/storage/preferences";

const DB_LOCATIONS = [
  { value: "corridor", label: "Corridor (near entry)" },
  { value: "living", label: "Living area" },
  { value: "kitchen", label: "Kitchen" },
  { value: "outside", label: "Outside / service wall" },
];
const DB_WAYS = ["6 way", "8 way", "12 way", "18 way", "24 way"];
const DB_STEPS = ["4 ways (8, 12, 16, 20, …)", "6 ways (8, 14, 20, …)", "No step"];
const DATE_FORMATS = ["DD/MM/YYYY", "MM/DD/YYYY", "YYYY-MM-DD"];

export default function SettingsPage() {
  const { currency, setCurrency } = useCurrency();
  const [prefs, setPrefs] = useState<Preferences>(DEFAULT_PREFERENCES);
  const [draftCurrency, setDraftCurrency] = useState<CurrencyCode>("GHS");
  const [saved, setSaved] = useState(false);
  const logoInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const stored = readPreferences();
    setPrefs(stored);
    setDraftCurrency(currency);
  }, [currency]);

  const update = <K extends keyof Preferences>(key: K, value: Preferences[K]) =>
    setPrefs((current) => ({ ...current, [key]: value }));

  const updateNotification = (key: keyof Preferences["notifications"], value: boolean) =>
    setPrefs((current) => ({
      ...current,
      notifications: { ...current.notifications, [key]: value },
    }));

  const save = () => {
    savePreferences({ ...prefs, currency: draftCurrency });
    setCurrency(draftCurrency);
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2500);
  };

  const reset = () => {
    setPrefs(DEFAULT_PREFERENCES);
    setDraftCurrency("GHS");
    chooseAppearance("light");
    setSaved(false);
  };

  const pickAppearance = (appearance: Preferences["appearance"]) => {
    const next = { ...prefs, appearance };
    setPrefs(next);
    savePreferences(next);
    chooseAppearance(appearance);
  };

  const uploadLogo = (file: File | undefined) => {
    if (!file) return;
    if (file.size > 250_000) {
      window.alert("Please choose an image under 250 KB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => update("companyLogo", typeof reader.result === "string" ? reader.result : "");
    reader.readAsDataURL(file);
  };

  return (
    <div className="set-page">
      <header className="set-head">
        <div>
          <p className="set-eyebrow">Your account</p>
          <h1>Settings</h1>
          <p>Manage your company details, estimate defaults and account preferences.</p>
          <span className="set-bar" aria-hidden="true" />
        </div>
        <div className="set-head-actions">
          {clerkEnabled ? <SignOutButton className="set-btn set-btn-quiet" /> : null}
          <button className="set-btn set-btn-gold" type="button" onClick={save}>
            {saved ? "Saved" : "Save Changes"}
          </button>
        </div>
      </header>

      <div className="set-grid">
        <div className="set-col">
          <section className="set-card">
            <h2>
              <AppIcon name="office" size={18} /> Company Profile
            </h2>
            <p className="set-note">Your business details appear on estimates and PDF reports.</p>
            <div className="set-company">
              <div className="set-logo">
                {prefs.companyLogo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={prefs.companyLogo} alt="Company logo" />
                ) : (
                  <span>
                    <AppIcon name="bolt" size={26} />
                    <small>Your logo</small>
                  </span>
                )}
                <button type="button" onClick={() => logoInput.current?.click()}>
                  {prefs.companyLogo ? "Change" : "Upload"}
                </button>
                <input
                  ref={logoInput}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  hidden
                  onChange={(event) => uploadLogo(event.target.files?.[0])}
                />
                {prefs.companyLogo ? (
                  <button type="button" className="set-logo-remove" onClick={() => update("companyLogo", "")}>
                    Remove
                  </button>
                ) : null}
              </div>
              <div className="set-fields">
                <label className="set-field">
                  <span>
                    Company Name <em>*</em>
                  </span>
                  <input
                    value={prefs.companyName}
                    onChange={(event) => update("companyName", event.target.value)}
                    placeholder="e.g. Elistra Electric Ltd"
                  />
                </label>
                <div className="set-field-row">
                  <label className="set-field">
                    <span>Phone</span>
                    <input
                      value={prefs.companyPhone}
                      onChange={(event) => update("companyPhone", event.target.value)}
                      placeholder="+233 …"
                    />
                  </label>
                  <label className="set-field">
                    <span>Email</span>
                    <input
                      type="email"
                      value={prefs.companyEmail}
                      onChange={(event) => update("companyEmail", event.target.value)}
                      placeholder="you@company.com"
                    />
                  </label>
                </div>
              </div>
            </div>
          </section>

          <section className="set-card">
            <h2>
              <AppIcon name="list" size={18} /> Distribution Board Defaults
            </h2>
            <p className="set-note">Define default settings for distribution boards and circuiting.</p>
            <div className="set-field-grid">
              <label className="set-field">
                <span>Default DB Location</span>
                <select value={prefs.dbLocation} onChange={(event) => update("dbLocation", event.target.value)}>
                  {DB_LOCATIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="set-field">
                <span>DB Mounting</span>
                <select
                  value={prefs.dbMounting}
                  onChange={(event) => update("dbMounting", event.target.value as Preferences["dbMounting"])}
                >
                  <option value="flush">Flush</option>
                  <option value="surface">Surface</option>
                </select>
              </label>
              <label className="set-field">
                <span>Typical DB Way (Single Floor)</span>
                <select value={prefs.dbWay} onChange={(event) => update("dbWay", event.target.value)}>
                  {DB_WAYS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>
              <label className="set-field">
                <span>DB Way Step (larger projects)</span>
                <select value={prefs.dbWayStep} onChange={(event) => update("dbWayStep", event.target.value)}>
                  {DB_STEPS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </section>

          <section className="set-card">
            <h2>
              <AppIcon name="gear" size={18} /> Account Preferences
            </h2>
            <p className="set-note">Personalise your ESTIMO experience.</p>
            <div className="set-field-grid">
              <label className="set-field">
                <span>Language</span>
                <select value={prefs.language} onChange={(event) => update("language", event.target.value)}>
                  <option>English</option>
                </select>
              </label>
              <div className="set-field">
                <span>Appearance</span>
                <div className="set-segment" role="group" aria-label="Appearance">
                  <button
                    type="button"
                    className={prefs.appearance === "light" ? "is-on" : ""}
                    onClick={() => pickAppearance("light")}
                  >
                    ☀ Light
                  </button>
                  <button
                    type="button"
                    className={prefs.appearance === "dark" ? "is-on" : ""}
                    onClick={() => pickAppearance("dark")}
                  >
                    ☾ Dark
                  </button>
                  <button
                    type="button"
                    className={prefs.appearance === "system" ? "is-on" : ""}
                    onClick={() => pickAppearance("system")}
                  >
                    ▭ System
                  </button>
                </div>
                <small className="set-hint">System follows your device setting.</small>
              </div>
              <label className="set-field">
                <span>Date Format</span>
                <select value={prefs.dateFormat} onChange={(event) => update("dateFormat", event.target.value)}>
                  {DATE_FORMATS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </section>
        </div>

        <div className="set-col">
          <section className="set-card">
            <h2>
              <AppIcon name="coins" size={18} /> Estimate Defaults
            </h2>
            <p className="set-note">Set your default options for new estimates.</p>
            <div className="set-field-grid one">
              <label className="set-field">
                <span>
                  <AppIcon name="coins" size={15} /> Currency
                </span>
                <select value={draftCurrency} onChange={(event) => setDraftCurrency(event.target.value as CurrencyCode)}>
                  <option value="GHS">GHS — Ghana Cedis</option>
                  <option value="USD">USD — US Dollar</option>
                  <option value="GBP">GBP — Pound Sterling</option>
                  <option value="EUR">EUR — Euro</option>
                </select>
              </label>
              <label className="set-field">
                <span>
                  <AppIcon name="folder" size={15} /> Waste Allowance (Materials)
                </span>
                <div className="set-suffix">
                  <input
                    type="number"
                    min={0}
                    max={30}
                    step={0.5}
                    value={prefs.wasteAllowance}
                    onChange={(event) => update("wasteAllowance", Number(event.target.value))}
                  />
                  <b>%</b>
                </div>
              </label>
              <label className="set-field">
                <span>
                  <AppIcon name="list" size={15} /> Standard Specification
                </span>
                <select
                  value={prefs.defaultSpec}
                  onChange={(event) => update("defaultSpec", event.target.value as Preferences["defaultSpec"])}
                >
                  <option value="economy">Economy</option>
                  <option value="standard">Standard</option>
                  <option value="premium">Premium</option>
                </select>
              </label>
            </div>
          </section>

          <section className="set-card">
            <h2>
              <AppIcon name="bell" size={18} /> Notifications
            </h2>
            <p className="set-note">Choose what you want to be notified about.</p>
            <div className="set-toggles">
              {(
                [
                  ["priceUpdates", "Price updates", "Market and catalogue price changes"],
                  ["estimateActivity", "Estimate activity", "Saved, shared or exported estimates"],
                  ["productUpdates", "Product and feature updates", "New tools and improvements"],
                ] as const
              ).map(([key, label, note]) => (
                <label className="set-toggle" key={key}>
                  <span>
                    <b>{label}</b>
                    <small>{note}</small>
                  </span>
                  <input
                    type="checkbox"
                    checked={prefs.notifications[key]}
                    onChange={(event) => updateNotification(key, event.target.checked)}
                    aria-label={label}
                  />
                </label>
              ))}
            </div>
          </section>

          <section className="set-about">
            <AppIcon name="help" size={20} />
            <div>
              <h3>About These Settings</h3>
              <p>
                These defaults are stored on this device and applied to new estimates. You can still
                adjust them for any specific project while estimating.
              </p>
            </div>
          </section>

          <div className="set-footer-actions">
            <button className="set-btn set-btn-quiet" type="button" onClick={reset}>
              Reset to Defaults
            </button>
            <button className="set-btn set-btn-gold" type="button" onClick={save}>
              {saved ? "Saved" : "Save Changes"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
