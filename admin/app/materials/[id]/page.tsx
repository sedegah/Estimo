"use client";

import { useUser } from "@clerk/nextjs";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ConsoleRail } from "@/components/console-rail";
import {
  listCatalogue,
  materialImageUrl,
  setPrice,
  updateItem,
  uploadMaterialImage,
  type CatalogueItem,
} from "@/lib/api";
import { AuthScreen } from "../../auth-screen";
import { LoadingScreen } from "../../loading-screen";

const UNITS = ["No.", "m", "length", "roll", "set", "strip", "lot", "bag", "coil", "box", "pack", "pair"];
const TIERS = ["All", "Value / Standard", "Standard", "Standard / Premium", "Premium"];
const RELEVANCE = ["High", "Medium", "Low"];

type Draft = {
  name: string;
  code: string;
  category: string;
  unit: string;
  spec: string;
  tier: string;
  relevance: string;
  keywords: string;
  price: string;
  brand: string;
};

const keywordList = (value: CatalogueItem["keywords"]): string => {
  if (Array.isArray(value)) return value.join(", ");
  if (typeof value === "string" && value.trim()) {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed.join(", ") : value;
    } catch {
      return value;
    }
  }
  return "";
};

export default function EditMaterialPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { isLoaded, isSignedIn } = useUser();
  const fileRef = useRef<HTMLInputElement>(null);

  const [item, setItem] = useState<CatalogueItem | null>(null);
  const [categories, setCategories] = useState<string[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [imageKey, setImageKey] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [dragging, setDragging] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    void listCatalogue().then((items) => {
      const found = (items ?? []).find((entry) => entry.id === id) ?? null;
      setItem(found);
      setImageKey(found?.image_key ?? null);
      setCategories(Array.from(new Set((items ?? []).map((entry) => entry.category).filter(Boolean))).sort());
      if (found) {
        setDraft({
          name: found.name ?? "",
          code: found.code ?? "",
          category: found.category ?? "",
          unit: found.unit ?? "No.",
          spec: found.spec ?? "",
          tier: found.tier ?? "All",
          relevance: found.relevance ?? "Medium",
          keywords: keywordList(found.keywords),
          price: found.price_ghs == null ? "" : String(found.price_ghs),
          brand: "",
        });
      }
    });
  }, [id, isLoaded, isSignedIn]);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  const categoryOptions = useMemo(() => {
    const all = [...categories];
    if (draft?.category && !all.includes(draft.category)) all.push(draft.category);
    return all.sort((a, b) => a.localeCompare(b));
  }, [categories, draft?.category]);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((current) => (current ? { ...current, [key]: value } : current));

  const chooseFile = (next: File | null) => {
    if (next && !next.type.startsWith("image/")) {
      setError("Choose a JPG, PNG, WebP or AVIF image.");
      return;
    }
    if (next && next.size > 5 * 1024 * 1024) {
      setError("Images must be 5 MB or smaller.");
      return;
    }
    if (preview) URL.revokeObjectURL(preview);
    setFile(next);
    setPreview(next ? URL.createObjectURL(next) : "");
    setError("");
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!draft || !item) return;
    if (!draft.name.trim()) {
      setError("A material name is required.");
      return;
    }
    const price = draft.price.trim() === "" ? null : Number(draft.price);
    if (price !== null && (!Number.isFinite(price) || price < 0)) {
      setError("The price must be a positive number, or left empty.");
      return;
    }

    setSaving(true);
    setError("");
    setSaved("");
    try {
      const keywords = draft.keywords
        .split(",")
        .map((keyword) => keyword.trim())
        .filter(Boolean);

      const updated = await updateItem(item.id, {
        name: draft.name.trim(),
        code: draft.code.trim(),
        category: draft.category,
        unit: draft.unit,
        spec: draft.spec.trim(),
        tier: draft.tier,
        relevance: draft.relevance,
        keywords,
      });
      if (!updated.ok) {
        setError(updated.error ?? "The material could not be saved.");
        return;
      }

      if (price !== null && price !== item.price_ghs) {
        const priced = await setPrice(item.id, price, draft.brand.trim() || undefined);
        if (!priced.ok) {
          setError(priced.error ?? "The details saved, but the price could not be updated.");
          return;
        }
      }

      let nextImageKey = imageKey;
      if (file) {
        const uploaded = await uploadMaterialImage(item.id, file);
        if (!uploaded.ok || !uploaded.imageKey) {
          setError(uploaded.error ?? "The details saved, but the photo could not be uploaded.");
          return;
        }
        nextImageKey = uploaded.imageKey;
        setImageKey(uploaded.imageKey);
        chooseFile(null);
      }

      setItem({ ...item, ...draft, price_ghs: price ?? item.price_ghs, image_key: nextImageKey });
      const refreshed = await listCatalogue();
      const fresh = (refreshed ?? []).find((entry) => entry.id === item.id);
      if (fresh) {
        setItem(fresh);
        setDraft((current) => (current ? { ...current, price: fresh.price_ghs == null ? "" : String(fresh.price_ghs) } : current));
      }
      setSaved("Material saved. The catalogue and app now use the new details and photo.");
    } finally {
      setSaving(false);
    }
  };

  if (!isLoaded) return <LoadingScreen />;
  if (!isSignedIn) return <AuthScreen />;

  return (
    <div className="shell">
      <header className="topbar">
        <div className="brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="brand-logo" src="/brand/estimo-logo-horizontal-dark.png" alt="ESTIMO" />
          <span className="brand-role">admin</span>
        </div>
        <div className="topbar-right">
          <Link className="btn btn-outline-light btn-sm" href="/?tab=materials">
            Back to materials
          </Link>
        </div>
      </header>

      <div className="body">
        <ConsoleRail active="Materials" />

        <main className="main">
          <Link className="back-link" href="/?tab=materials">
            ← Back to materials
          </Link>
          <header className="head">
            <div>
              <h1>{draft?.name || "Edit material"}</h1>
              <p>{item ? `${item.code || "No code"} · ${item.category || "Uncategorised"}` : "Edit the catalogue record and its photo."}</p>
            </div>
          </header>

          {!draft ? (
            <section className="card">
              <p className="form-note">{item === null ? "This material could not be found." : "Loading material…"}</p>
            </section>
          ) : (
            <form className="form-grid" onSubmit={submit}>
              <div className="stack">
                <section className="panel">
                  <div className="panel-head"><h2>Basics</h2></div>
                  <div className="panel-body">
                    <label className="field">
                      <span>Name *</span>
                      <input value={draft.name} onChange={(event) => set("name", event.target.value)} required />
                    </label>
                    <div className="field-row">
                      <label className="field">
                        <span>Code</span>
                        <input value={draft.code} onChange={(event) => set("code", event.target.value)} />
                      </label>
                      <label className="field">
                        <span>Category</span>
                        <select value={draft.category} onChange={(event) => set("category", event.target.value)}>
                          <option value="">Choose a category</option>
                          {categoryOptions.map((category) => (
                            <option key={category} value={category}>{category}</option>
                          ))}
                        </select>
                      </label>
                    </div>
                  </div>
                </section>

                <section className="panel">
                  <div className="panel-head"><h2>Specification and search</h2></div>
                  <div className="panel-body">
                    <label className="field">
                      <span>Specification</span>
                      <textarea rows={3} value={draft.spec} onChange={(event) => set("spec", event.target.value)} />
                    </label>
                    <label className="field">
                      <span>Search keywords</span>
                      <input value={draft.keywords} onChange={(event) => set("keywords", event.target.value)} />
                      <small>Separate with commas. These drive the catalogue search.</small>
                    </label>
                  </div>
                </section>

                <section className="panel">
                  <div className="panel-head"><h2>Estimating settings</h2></div>
                  <div className="panel-body">
                    <div className="field-row">
                      <label className="field">
                        <span>Base unit</span>
                        <select value={draft.unit} onChange={(event) => set("unit", event.target.value)}>
                          {UNITS.map((unit) => <option key={unit} value={unit}>{unit}</option>)}
                        </select>
                      </label>
                      <label className="field">
                        <span>Quality tier</span>
                        <select value={draft.tier} onChange={(event) => set("tier", event.target.value)}>
                          {TIERS.map((tier) => <option key={tier} value={tier}>{tier}</option>)}
                        </select>
                      </label>
                      <label className="field">
                        <span>Quick-build relevance</span>
                        <select value={draft.relevance} onChange={(event) => set("relevance", event.target.value)}>
                          {RELEVANCE.map((level) => <option key={level} value={level}>{level}</option>)}
                        </select>
                      </label>
                    </div>
                  </div>
                </section>
              </div>

              <div className="stack">
                <section className="panel">
                  <div className="panel-head"><h2>Photo</h2></div>
                  <div className="panel-body">
                    <button
                      className={["dropzone", preview || imageKey ? "has-photo" : "", dragging ? "is-dragging" : ""].filter(Boolean).join(" ")}
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
                      onDragLeave={() => setDragging(false)}
                      onDrop={(event) => {
                        event.preventDefault();
                        setDragging(false);
                        chooseFile(event.dataTransfer.files?.[0] ?? null);
                      }}
                    >
                      {preview ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={preview} alt="New material photo preview" />
                      ) : imageKey ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={materialImageUrl(imageKey)} alt="Current material photo" />
                      ) : (
                        <>
                          <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <rect x="3" y="4" width="18" height="14" rx="2.5" />
                            <path d="m4.5 16 4.2-4.2a2 2 0 0 1 2.8 0l2.1 2.1M14 12.5l1.6-1.6a2 2 0 0 1 2.8 0L21 13.5" />
                          </svg>
                          <strong>Add a photo</strong>
                          <span>JPG, PNG, WebP or AVIF, up to 5 MB</span>
                        </>
                      )}
                    </button>
                    <input
                      ref={fileRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      hidden
                      onChange={(event) => chooseFile(event.target.files?.[0] ?? null)}
                    />
                    <div className="form-actions">
                      <button className="btn btn-sm" type="button" onClick={() => fileRef.current?.click()}>
                        {imageKey || preview ? "Replace photo" : "Choose photo"}
                      </button>
                      {file ? (
                        <button className="btn btn-ghost btn-sm" type="button" onClick={() => chooseFile(null)}>
                          Undo
                        </button>
                      ) : null}
                      {file ? <span className="form-note">{file.name}</span> : null}
                    </div>
                    <p className="form-note">Saving replaces the old photo everywhere: catalogue cards, material page and estimates.</p>
                  </div>
                </section>

                <section className="panel">
                  <div className="panel-head"><h2>Price</h2></div>
                  <div className="panel-body">
                    <label className="field">
                      <span>Price</span>
                      <div className="money-input">
                        <span>GHS</span>
                        <input
                          inputMode="decimal"
                          value={draft.price}
                          onChange={(event) => set("price", event.target.value.replace(/[^0-9.]/g, ""))}
                          placeholder="0.00"
                        />
                      </div>
                    </label>
                    <label className="field">
                      <span>Brand</span>
                      <input value={draft.brand} onChange={(event) => set("brand", event.target.value)} placeholder="Optional" />
                    </label>
                    <p className="form-note">Changes the live catalogue price; estimates re-price when reopened.</p>
                  </div>
                </section>

                <section className="panel">
                  <div className="panel-head"><h2>Save</h2></div>
                  <div className="panel-body">
                    {error ? <p className="form-error">{error}</p> : null}
                    {saved ? <p className="form-success">{saved}</p> : null}
                    <div className="form-actions">
                      <button className="btn btn-amber" type="submit" disabled={saving}>
                        {saving ? "Saving…" : "Save changes"}
                      </button>
                      <button className="btn" type="button" onClick={() => router.push("/?tab=materials")}>
                        Back to materials
                      </button>
                    </div>
                  </div>
                </section>
              </div>
            </form>
          )}
        </main>
      </div>
    </div>
  );
}
