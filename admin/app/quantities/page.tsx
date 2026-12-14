"use client";

import Link from "next/link";
import { ConsoleRail } from "@/components/console-rail";
import { useEffect, useMemo, useState } from "react";
import { useUser } from "@clerk/nextjs";
import { AuthScreen } from "../auth-screen";
import { LoadingScreen } from "../loading-screen";
import { listCatalogue, type CatalogueItem } from "@/lib/api";
import { calculate, listTemplates, PROJECT_TYPES, RULE_SET, SPEC_LEVELS, getTemplateSpaces } from "@/lib/quantity-engine";
import specialLoadRows from "@/lib/data/quantity-engine/special_loads.json";
import { CONFIDENCE_NOTE, priceQuantities } from "@/lib/quantity-engine/catalogue";
import type { PriceEntry, CatalogueMaterialInfo } from "@/lib/quantity-engine/catalogue";
import type { SpaceInput, SpecLevel } from "@/lib/quantity-engine/types";
import {
  CUSTOM_MATERIAL_UNITS,
  customMaterialAmount,
  formatUnit,
  partitionExcludedLines,
  searchCatalogueSuggestions,
  type CustomMaterial,
} from "@/lib/custom-materials";

const money = (value: number | null) =>
  value === null ? "Pending" : `GHS ${value.toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function highlightMatches(text: string, query: string) {
  const terms = [...new Set(query.trim().toLowerCase().split(/\s+/).filter(Boolean))];
  if (!terms.length) return text;
  const escaped = terms.map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  return text
    .split(new RegExp(`(${escaped.join("|")})`, "gi"))
    .map((part, index) => (terms.includes(part.toLowerCase()) ? <mark key={index}>{part}</mark> : part));
}

export default function AdminQuantitiesPage() {
  const { isLoaded, isSignedIn } = useUser();
  const templates = useMemo(() => listTemplates(), []);
  const first = templates.find((template) => template.projectType === "two_bedroom") ?? templates[0];

  const [projectType, setProjectType] = useState(first.projectType);
  const [templateId, setTemplateId] = useState(first.id);
  const [specLevel, setSpecLevel] = useState<SpecLevel>("standard");
  const [spaces, setSpaces] = useState<SpaceInput[]>(() => getTemplateSpaces(first.id));
  const [items, setItems] = useState<CatalogueItem[] | null>(null);
  const [loads, setLoads] = useState<string[]>(() =>
    (specialLoadRows as { load_key: string; default_enabled: boolean }[]).filter((row) => row.default_enabled).map((row) => row.load_key),
  );
  const [excludedMaterials, setExcludedMaterials] = useState<string[]>([]);
  const [customMaterials, setCustomMaterials] = useState<CustomMaterial[]>([]);
  const [customName, setCustomName] = useState("");
  const [customQty, setCustomQty] = useState("1");
  const [customUnit, setCustomUnit] = useState("No.");
  const [customUnitCost, setCustomUnitCost] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeSuggestion, setActiveSuggestion] = useState(0);

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    void listCatalogue().then((rows) => setItems(rows ?? []));
  }, [isLoaded, isSignedIn]);

  const templatesForType = templates.filter((template) => template.projectType === projectType);

  const result = useMemo(
    () => calculate({ templateId, specLevel, spaces, projectType, specialLoads: loads }),
    [templateId, specLevel, spaces, projectType, loads],
  );

  const catalogueMap = useMemo(() => {
    const map = new Map<string, CatalogueMaterialInfo>();
    for (const item of items ?? []) map.set(item.id, { id: item.id, name: item.name, unit: item.unit });
    return map;
  }, [items]);

  const prices = useMemo(() => {
    const map: Record<string, PriceEntry> = {};
    for (const item of items ?? []) {
      if (typeof item.price_ghs !== "number") continue;
      map[item.id] = { price: item.price_ghs, brand: null, source: "catalogue", updatedAt: null };
    }
    return map;
  }, [items]);

  const allLines = useMemo(
    () => priceQuantities(result.materialQuantities, prices, catalogueMap),
    [result.materialQuantities, prices, catalogueMap],
  );

  const { active: lines, removed: removedLines } = useMemo(
    () => partitionExcludedLines(allLines, excludedMaterials),
    [allLines, excludedMaterials],
  );

  const suggestions = useMemo(
    () => searchCatalogueSuggestions(items ?? [], customName),
    [items, customName],
  );
  const suggestionOpen = showSuggestions && customName.trim().length > 0 && suggestions.length > 0;

  const pickSuggestion = (item: CatalogueItem) => {
    setCustomName(item.name);
    setCustomUnit(item.unit || "No.");
    setCustomUnitCost(typeof item.price_ghs === "number" ? String(item.price_ghs) : "");
    setShowSuggestions(false);
    setActiveSuggestion(0);
  };

  const removeMaterial = (catalogueId: string) => {
    setExcludedMaterials((current) => (current.includes(catalogueId) ? current : [...current, catalogueId]));
  };

  const restoreMaterial = (catalogueId: string) => {
    setExcludedMaterials((current) => current.filter((id) => id !== catalogueId));
  };

  const restoreAllMaterials = () => {
    setExcludedMaterials([]);
  };

  const customTotal = customMaterials.reduce((sum, item) => sum + (customMaterialAmount(item) ?? 0), 0);
  const total = Math.round((lines.reduce((sum, line) => sum + (line.amount ?? 0), 0) + customTotal) * 100) / 100;
  const priced =
    lines.filter((line) => line.amount !== null).length +
    customMaterials.filter((item) => item.unitCostGhs !== null).length;
  const totalMaterialsCount = lines.length + customMaterials.length;

  const pickType = (key: string) => {
    setProjectType(key);
    const next = templates.find((template) => template.projectType === key);
    if (next) {
      setTemplateId(next.id);
      setSpaces(getTemplateSpaces(next.id));
      setExcludedMaterials([]);
    }
  };

  const pickTemplate = (id: string) => {
    setTemplateId(id);
    setSpaces(getTemplateSpaces(id));
    setExcludedMaterials([]);
  };

  const update = (id: string, patch: Partial<SpaceInput>) => {
    setSpaces((current) => current.map((space) => (space.id === id ? { ...space, ...patch } : space)));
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
          <Link className="btn btn-outline-light btn-sm" href="/">Back to console</Link>
        </div>
      </header>

      <div className="body">
        <ConsoleRail active="Quantities" />

        <main className="main">
          <header className="head">
            <div>
              <h1>Material quantities</h1>
              <p>Run the quantity engine on a template, adjust the spaces, and price the take-off against the catalogue.</p>
            </div>
            <div className="head-actions">
              <span className="aq-ruleset">{RULE_SET}</span>
            </div>
          </header>

          <section className="aq-controls">
            <label className="aq-field">
              <span>Project</span>
              <select value={projectType} onChange={(event) => pickType(event.target.value)}>
                {PROJECT_TYPES.map((type) => (
                  <option key={type.key} value={type.key}>{type.label}</option>
                ))}
              </select>
            </label>
            <label className="aq-field">
              <span>Template</span>
              <select value={templateId} onChange={(event) => pickTemplate(event.target.value)}>
                {templatesForType.map((template) => (
                  <option key={template.id} value={template.id}>
                    {template.name} · {template.sizeClass}
                  </option>
                ))}
              </select>
            </label>
            <div className="aq-field">
              <span>Specification</span>
              <div className="aq-specs">
                {SPEC_LEVELS.map((spec) => (
                  <button key={spec.key} type="button" className={specLevel === spec.key ? "is-active" : ""} onClick={() => setSpecLevel(spec.key)}>
                    {spec.label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          <section className="aq-summary">
            <div><span>Floor area</span><strong>{result.totals.floor_area_m2} m²</strong></div>
            <div><span>Light points</span><strong>{result.totals.lighting_points}</strong></div>
            <div><span>Double sockets</span><strong>{result.totals.double_sockets}</strong></div>
            <div><span>Final circuits</span><strong>{result.totals.total_final_circuits}</strong></div>
            <div><span>Special loads</span><strong>{loads.length}</strong></div>
            <div><span>Board</span><strong>{result.totals.recommended_db_ways ? `${result.totals.recommended_db_ways} way` : "Engineered"}</strong></div>
            <div><span>Conduit</span><strong>{result.totals.total_containment_m} m</strong></div>
          </section>

          {result.warnings.length ? (
            <ul className="aq-warnings">
              {result.warnings.map((warning) => <li key={warning}>{warning}</li>)}
            </ul>
          ) : null}

          <section className="panel" style={{ marginTop: 16 }}>
            <div className="panel-head"><h2>Special loads</h2></div>
            <div className="aq-loads">
              {(specialLoadRows as { load_key: string; space_context: string; default_enabled: boolean }[]).map((load) => {
                const active = loads.includes(load.load_key);
                return (
                  <button
                    key={load.load_key}
                    type="button"
                    className={active ? "aq-load is-active" : "aq-load"}
                    aria-pressed={active}
                    onClick={() => setLoads((current) => (current.includes(load.load_key) ? current.filter((key) => key !== load.load_key) : [...current, load.load_key]))}
                  >
                    {load.load_key.replace(/_/g, " ")}
                  </button>
                );
              })}
            </div>
          </section>

          <section className="panel" style={{ marginTop: 16 }}>
            <div className="panel-head"><h2>Spaces</h2></div>
            <div style={{ overflowX: "auto" }}>
              <table className="table">
                <thead>
                  <tr><th>Space</th><th>Room type</th><th>L</th><th>W</th><th>H</th><th>Qty</th><th>Area</th><th>Points</th></tr>
                </thead>
                <tbody>
                  {result.spaces.map((space) => {
                    const source = spaces.find((entry) => entry.id === space.space_id);
                    if (!source) return null;
                    return (
                      <tr key={space.space_id}>
                        <td>{space.space_name}</td>
                        <td className="cell-muted">{space.room_type.replace(/_/g, " ")}</td>
                        <td><input className="aq-input" type="number" min={1} step={0.1} value={source.length_m} onChange={(event) => update(space.space_id, { length_m: Math.max(1, Number(event.target.value) || 1) })} /></td>
                        <td><input className="aq-input" type="number" min={1} step={0.1} value={source.width_m} onChange={(event) => update(space.space_id, { width_m: Math.max(1, Number(event.target.value) || 1) })} /></td>
                        <td><input className="aq-input" type="number" min={2} step={0.1} value={source.height_m} onChange={(event) => update(space.space_id, { height_m: Math.max(2, Number(event.target.value) || 2) })} /></td>
                        <td><input className="aq-input" type="number" min={1} step={1} value={source.quantity ?? 1} onChange={(event) => update(space.space_id, { quantity: Math.max(1, Math.round(Number(event.target.value) || 1)) })} /></td>
                        <td className="cell-muted">{Math.round(space.area_m2 * 10) / 10} m²</td>
                        <td className="cell-muted">{space.lighting_points}L · {space.double_sockets}S · {space.switch_positions}Sw</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <section className={suggestionOpen ? "panel is-suggesting" : "panel"} style={{ marginTop: 16 }}>
            <div className="panel-head"><h2>Materials</h2></div>
            <div style={{ overflowX: "auto" }}>
              <table className="table">
                <thead>
                  <tr>
                    <th>Material</th>
                    <th>Quantity</th>
                    <th>Engineering</th>
                    <th>Unit price</th>
                    <th>Amount</th>
                    <th className="aq-col-actions" aria-label="Remove" />
                  </tr>
                </thead>
                <tbody>
                  {lines.map((line) => (
                    <tr key={line.catalogueId}>
                      <td>{line.catalogueName}</td>
                      <td className="cell-muted">{line.quantity} {formatUnit(line.catalogueUnit)}</td>
                      <td className="cell-muted">{line.engineeringQuantity} {line.catalogueUnit === "length" ? "m" : formatUnit(line.catalogueUnit)}</td>
                      <td className="cell-muted">{line.unitPrice === null ? "Pending" : money(line.unitPrice)}</td>
                      <td>{line.amount === null ? "—" : money(line.amount)}</td>
                      <td className="aq-col-actions">
                        <button
                          type="button"
                          className="aq-icon-btn is-danger"
                          aria-label={`Remove ${line.catalogueName}`}
                          title={`Remove ${line.catalogueName}`}
                          onClick={() => removeMaterial(line.catalogueId)}
                        >
                          ×
                        </button>
                      </td>
                    </tr>
                  ))}
                  {customMaterials.map((item) => {
                    const amount = customMaterialAmount(item);
                    return (
                      <tr key={item.id}>
                        <td>
                          <div className="aq-mat-cell">
                            <span>{item.name}</span>
                            <span className="aq-mat-badge">added</span>
                          </div>
                        </td>
                        <td>
                          <input
                            className="aq-input"
                            type="number"
                            min={0.01}
                            step="any"
                            aria-label={`${item.name} quantity`}
                            value={item.quantity}
                            onChange={(event) => {
                              const next = Number(event.target.value);
                              if (!Number.isFinite(next) || next <= 0) return;
                              setCustomMaterials((current) =>
                                current.map((entry) => (entry.id === item.id ? { ...entry, quantity: next } : entry)),
                              );
                            }}
                          />
                          <span className="aq-inline-unit">{formatUnit(item.unit)}</span>
                        </td>
                        <td className="cell-muted">—</td>
                        <td>
                          <input
                            className="aq-input aq-input-price"
                            type="number"
                            min={0}
                            step="0.01"
                            placeholder="Pending"
                            aria-label={`${item.name} unit price`}
                            value={item.unitCostGhs ?? ""}
                            onChange={(event) => {
                              const raw = event.target.value;
                              if (raw.trim() === "") {
                                setCustomMaterials((current) =>
                                  current.map((entry) => (entry.id === item.id ? { ...entry, unitCostGhs: null } : entry)),
                                );
                                return;
                              }
                              const next = Number(raw);
                              if (!Number.isFinite(next) || next < 0) return;
                              setCustomMaterials((current) =>
                                current.map((entry) => (entry.id === item.id ? { ...entry, unitCostGhs: next } : entry)),
                              );
                            }}
                          />
                        </td>
                        <td>{amount === null ? "—" : money(amount)}</td>
                        <td className="aq-col-actions">
                          <button
                            type="button"
                            className="aq-icon-btn is-danger"
                            aria-label={`Remove ${item.name}`}
                            title={`Remove ${item.name}`}
                            onClick={() => setCustomMaterials((current) => current.filter((entry) => entry.id !== item.id))}
                          >
                            ×
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {totalMaterialsCount === 0 ? (
                    <tr>
                      <td colSpan={6} className="cell-muted">
                        No materials in this list. Restore a removed material below or add a material.
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>

            {removedLines.length ? (
              <div className="aq-removed">
                <span>Removed from list:</span>
                <div className="aq-removed-list">
                  {removedLines.map((line) => (
                    <button
                      key={line.catalogueId}
                      type="button"
                      className="aq-removed-chip"
                      onClick={() => restoreMaterial(line.catalogueId)}
                    >
                      + {line.catalogueName}
                    </button>
                  ))}
                  {removedLines.length > 1 ? (
                    <button type="button" className="aq-removed-reset" onClick={restoreAllMaterials}>
                      Restore all
                    </button>
                  ) : null}
                </div>
              </div>
            ) : null}

            <form
              className="aq-add-form"
              onSubmit={(event) => {
                event.preventDefault();
                const trimmed = customName.trim();
                const qty = Number(customQty);
                const hasCost = customUnitCost.trim() !== "";
                const cost = hasCost ? Number(customUnitCost) : null;
                if (!trimmed || !Number.isFinite(qty) || qty <= 0) return;
                if (cost !== null && (!Number.isFinite(cost) || cost < 0)) return;
                const id = `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
                setCustomMaterials((current) => [
                  ...current,
                  {
                    id,
                    name: trimmed,
                    quantity: Math.round(qty * 100) / 100,
                    unit: customUnit,
                    unitCostGhs: cost === null ? null : Math.round(cost * 100) / 100,
                  },
                ]);
                setCustomName("");
                setCustomQty("1");
                setCustomUnitCost("");
                setShowSuggestions(false);
              }}
            >
              <div className="aq-add-fields">
                <label className="is-grow aq-suggest-wrap">
                  <span>Search catalogue or add material</span>
                  <input
                    type="text"
                    role="combobox"
                    aria-expanded={suggestionOpen}
                    aria-autocomplete="list"
                    aria-activedescendant={
                      suggestionOpen ? `aq-suggest-${suggestions[activeSuggestion]?.id ?? ""}` : undefined
                    }
                    placeholder="Type to search catalogue or enter a material name…"
                    value={customName}
                    onFocus={() => setShowSuggestions(true)}
                    onBlur={() => setShowSuggestions(false)}
                    onChange={(event) => {
                      setCustomName(event.target.value);
                      setShowSuggestions(true);
                      setActiveSuggestion(0);
                    }}
                    onKeyDown={(event) => {
                      if (!showSuggestions || !suggestions.length) return;
                      if (event.key === "ArrowDown") {
                        event.preventDefault();
                        setActiveSuggestion((idx) => (idx + 1) % suggestions.length);
                      } else if (event.key === "ArrowUp") {
                        event.preventDefault();
                        setActiveSuggestion((idx) => (idx - 1 + suggestions.length) % suggestions.length);
                      } else if (event.key === "Enter") {
                        const picked = suggestions[activeSuggestion];
                        if (picked) {
                          event.preventDefault();
                          pickSuggestion(picked);
                        }
                      } else if (event.key === "Escape") {
                        setShowSuggestions(false);
                      }
                    }}
                  />
                  {suggestionOpen ? (
                    <ul className="aq-suggest-list" role="listbox">
                      {suggestions.map((item, idx) => {
                        const hasPrice = typeof item.price_ghs === "number";
                        return (
                          <li
                            key={item.id}
                            id={`aq-suggest-${item.id}`}
                            role="option"
                            aria-selected={idx === activeSuggestion}
                            className={idx === activeSuggestion ? "aq-suggest-item is-active" : "aq-suggest-item"}
                            onMouseDown={(event) => {
                              event.preventDefault();
                              pickSuggestion(item);
                            }}
                            onMouseEnter={() => setActiveSuggestion(idx)}
                          >
                            <span className="aq-suggest-main">
                              <strong>{highlightMatches(item.name, customName)}</strong>
                              <span className="aq-suggest-meta">
                                <span>{item.category}</span>
                                <span aria-hidden="true">·</span>
                                <span>{formatUnit(item.unit)}</span>
                              </span>
                            </span>
                            <span className={`aq-suggest-price ${hasPrice ? "is-priced" : "is-unpriced"}`}>
                              {hasPrice ? money(item.price_ghs) : "Enter price"}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  ) : null}
                </label>
                <label className="is-sm">
                  <span>Quantity</span>
                  <input
                    type="number"
                    min={0.01}
                    step="any"
                    value={customQty}
                    onChange={(event) => setCustomQty(event.target.value)}
                  />
                </label>
                <label className="is-sm">
                  <span>Unit</span>
                  <select value={customUnit} onChange={(event) => setCustomUnit(event.target.value)}>
                    {CUSTOM_MATERIAL_UNITS.map((option) => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                    {!CUSTOM_MATERIAL_UNITS.some((option) => option.value === customUnit) ? (
                      <option value={customUnit}>{formatUnit(customUnit)}</option>
                    ) : null}
                  </select>
                </label>
                <label className="is-sm">
                  <span>Unit price (GHS)</span>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    placeholder="Optional"
                    value={customUnitCost}
                    onChange={(event) => setCustomUnitCost(event.target.value)}
                  />
                </label>
                <div className="aq-add-preview">
                  <span>Amount</span>
                  <strong>
                    {customUnitCost.trim() === ""
                      ? "—"
                      : money(
                          customMaterialAmount({
                            quantity: Number(customQty) || 0,
                            unitCostGhs: Number(customUnitCost) || 0,
                          }),
                        )}
                  </strong>
                </div>
                <button
                  className="btn btn-sm"
                  type="submit"
                  disabled={
                    !customName.trim() ||
                    !(Number(customQty) > 0) ||
                    (customUnitCost.trim() !== "" && !(Number(customUnitCost) >= 0))
                  }
                >
                  + Add material
                </button>
              </div>
            </form>

            <div className="aq-total">
              <span>{priced} of {totalMaterialsCount} materials priced</span>
              <strong>{money(total)}</strong>
            </div>
          </section>

          <p className="form-note" style={{ marginTop: 14 }}>
            {CONFIDENCE_NOTE} Rule set {RULE_SET}. Quantities update as the spaces change; prices come from the
            catalogue price list.
          </p>
        </main>
      </div>
    </div>
  );
}
