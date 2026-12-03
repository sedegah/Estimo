"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { AppIcon, type AppIconName } from "@/components/ui/app-icon";
import { CATALOGUE_MATERIALS } from "@/lib/data/catalogue";
import {
  PROJECT_TYPES,
  defaultCounts,
  projectType,
  type FittingQuality,
} from "@/lib/estimate-model";
import {
  PROJECT_TYPE_FOR_CODE,
  TEMPLATE_FOR_CODE,
  defaultPlanAdditions,
  fetchLivePrices,
  liveEstimate,
  qualityForSpecLevel,
  specLevelForQuality,
} from "@/lib/estimate-live";
import { formatGhs } from "@/lib/format";
import { calculateProject, parametersFromRows, rulesByKey } from "@/lib/quantity-engine/engine";
import { getTemplateSpaces, listTemplates } from "@/lib/quantity-engine";
import {
  SPECIAL_LOAD_DEFINITIONS,
  newSpecialLoadInstance,
  type SpecialLoadInstance,
} from "@/lib/quantity-engine/special-loads";
import { saveEstimate } from "@/lib/storage/saved-estimates";
import { clearPlanDraft } from "@/lib/storage/draft";
import { readPreferences } from "@/lib/storage/preferences";
import { pushCreate } from "@/lib/api/estimates";
import type { PriceEntry } from "@/lib/quantity-engine/catalogue";
import type {
  AssemblyItemRow,
  AssemblyRow,
  PointOverride,
  RoomRuleRow,
  SpaceInput,
  SpecLevel,
} from "@/lib/quantity-engine/types";
import globalParameters from "@/lib/data/quantity-engine/global_parameters.json";
import roomRules from "@/lib/data/quantity-engine/room_rules.json";
import circuitRules from "@/lib/data/quantity-engine/circuit_rules.json";
import assemblies from "@/lib/data/quantity-engine/assemblies.json";
import assemblyItems from "@/lib/data/quantity-engine/assembly_items.json";

const STEPS = ["Project Details", "Spaces & Points", "Special Loads", "Estimate & Materials"];

const SPECS: { value: SpecLevel; label: string; note: string }[] = [
  { value: "economy", label: "Economy", note: "Budget fittings" },
  { value: "standard", label: "Standard", note: "Everyday quality" },
  { value: "premium", label: "Premium", note: "Higher-end finishes" },
];

const DB_LOCATIONS = [
  { value: "corridor", label: "Corridor (near entry)" },
  { value: "living", label: "Living area" },
  { value: "kitchen", label: "Kitchen" },
  { value: "outside", label: "Outside / service wall" },
];

const LOAD_KEYS = [
  "refrigerator",
  "freezer",
  "microwave",
  "electric_cooker",
  "washing_machine",
  "water_heater",
  "air_conditioner",
  "water_pump",
  "ev_charger",
];

const ROOM_ICON: Record<string, AppIconName> = {
  bedroom: "bed",
  living_room: "home",
  kitchen: "home",
  bathroom: "home",
  wc: "home",
  store: "folder",
  shop_floor: "shop",
  open_office: "office",
  private_office: "office",
  meeting_room: "office",
  reception: "office",
  workshop: "factory",
  server_room: "office",
  porch_veranda: "home",
  corridor: "home",
  dining_room: "home",
};

type Points = { lights: number; sockets: number; fans: number; switches: number; area: number };

const ZERO_POINTS: Points = { lights: 0, sockets: 0, fans: 0, switches: 0, area: 0 };

function calculator(templateId: string, projectTypeKey: string, spec: SpecLevel) {
  const params = parametersFromRows(globalParameters as unknown as never);
  const rules = rulesByKey(roomRules as unknown as RoomRuleRow[]);

  return (space: SpaceInput, overrides: PointOverride[]): Points => {
    try {
      const result = calculateProject({
        spaces: [space],
        specLevel: spec,
        projectType: projectTypeKey,
        templateId,
        params,
        rules,
        circuitRules: circuitRules as unknown as never,
        assemblies: assemblies as unknown as AssemblyRow[],
        assemblyItems: assemblyItems as unknown as AssemblyItemRow[],
        specialLoads: [],
        overrides: overrides.filter((entry) => entry.space_id === space.id),
      });
      return {
        lights: result.totals.lighting_points,
        sockets: result.totals.double_sockets,
        fans: result.totals.fan_points,
        switches: result.totals.switch_positions,
        area: Number((space.length_m * space.width_m).toFixed(2)),
      };
    } catch {
      return { ...ZERO_POINTS, area: Number((space.length_m * space.width_m).toFixed(2)) };
    }
  };
}

function NewEstimateContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialCode = searchParams.get("template") ?? "";
  const initialType = initialCode && PROJECT_TYPES[initialCode] ? initialCode : "";

  const [step, setStep] = useState(1);
  const [typeCode, setTypeCode] = useState(initialType);
  const [templateId, setTemplateId] = useState("");
  const [spec, setSpec] = useState<SpecLevel>("standard");
  const [dbLocation, setDbLocation] = useState("corridor");
  const [spaces, setSpaces] = useState<SpaceInput[]>([]);
  const [overrides, setOverrides] = useState<PointOverride[]>([]);
  const [instances, setInstances] = useState<SpecialLoadInstance[]>([]);
  const [prices, setPrices] = useState<Record<string, PriceEntry> | null>(null);
  const [saved, setSaved] = useState(false);

  const type = typeCode ? projectType(typeCode) : null;
  const templates = useMemo(
    () => (type ? listTemplates(PROJECT_TYPE_FOR_CODE[type.code]) : []),
    [type],
  );

  useEffect(() => {
    if (!templates.length) {
      setTemplateId("");
      return;
    }
    if (!templates.some((template) => template.id === templateId)) {
      const preferred = type ? TEMPLATE_FOR_CODE[type.code] : "";
      setTemplateId(templates.some((template) => template.id === preferred) ? preferred : templates[0].id);
    }
  }, [templates, templateId, type]);

  useEffect(() => {
    if (!templateId || !type) {
      setSpaces([]);
      return;
    }
    // exactly what the itemized screen seeds: the template's rooms plus the rulebook's
    // default loads and point overrides, so the two screens start from one plan
    const base = getTemplateSpaces(templateId);
    const defaults = defaultPlanAdditions({
      projectType: PROJECT_TYPE_FOR_CODE[type.code],
      templateId,
      spaces: base,
    });
    setSpaces(base);
    setOverrides(defaults.overrides);
    setInstances(defaults.instances);
  }, [templateId, type]);

  useEffect(() => {
    const stored = readPreferences();
    setSpec(stored.defaultSpec);
    setDbLocation(stored.dbLocation);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchLivePrices().then((next) => {
      if (!cancelled) setPrices(next);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const pointsFor = useMemo(() => {
    if (!templateId || !type) return () => ZERO_POINTS;
    return calculator(templateId, PROJECT_TYPE_FOR_CODE[type.code], spec);
  }, [templateId, type, spec]);

  const rows = useMemo(
    () => spaces.map((space) => ({ space, points: pointsFor(space, overrides) })),
    [spaces, overrides, pointsFor],
  );

  const totals = useMemo(
    () =>
      rows.reduce(
        (sum, row) => ({
          lights: sum.lights + row.points.lights,
          sockets: sum.sockets + row.points.sockets,
          fans: sum.fans + row.points.fans,
          switches: sum.switches + row.points.switches,
          area: sum.area + row.points.area,
        }),
        { lights: 0, sockets: 0, fans: 0, switches: 0, area: 0 },
      ),
    [rows],
  );

  const estimate = useMemo(() => {
    if (!type || !templateId || !prices) return null;
    try {
      return liveEstimate({
        templateId,
        specLevel: spec,
        spaces,
        prices,
        overrides,
        specialLoadInstances: instances,
      });
    } catch {
      return null;
    }
  }, [type, templateId, prices, spec, spaces, overrides, instances]);

  const setSpaceField = (id: string, field: "length_m" | "width_m", value: number) => {
    setSpaces((current) =>
      current.map((space) =>
        space.id === id ? { ...space, [field]: Math.max(1, Math.min(50, value)) } : space,
      ),
    );
  };

  const adjustPoint = (space: SpaceInput, point: "lighting" | "double_sockets", delta: number) => {
    const key = point === "lighting" ? "lights" : "sockets";
    const current = pointsFor(space, overrides)[key];
    const value = Math.max(0, Math.min(99, current + delta));
    setOverrides((existing) => {
      const index = existing.findIndex(
        (entry) => entry.space_id === space.id && entry.point_type === point,
      );
      if (index === -1) {
        return [...existing, { space_id: space.id, point_type: point, value, source: "user_override" }];
      }
      const next = [...existing];
      next[index] = { ...next[index], value };
      return next;
    });
  };

  const addSpace = () => {
    setSpaces((current) => [
      ...current,
      {
        id: `space-${Date.now()}`,
        space_name: `Space ${current.length + 1}`,
        room_type: "living_room",
        length_m: 4,
        width_m: 4,
        height_m: 3,
        quantity: 1,
      } as SpaceInput,
    ]);
  };

  const removeSpace = (id: string) => {
    setSpaces((current) => current.filter((space) => space.id !== id));
    setOverrides((current) => current.filter((entry) => entry.space_id !== id));
  };

  const reset = () => {
    if (templateId && type) {
      const base = getTemplateSpaces(templateId);
      const defaults = defaultPlanAdditions({
        projectType: PROJECT_TYPE_FOR_CODE[type.code],
        templateId,
        spaces: base,
      });
      setSpaces(base);
      setOverrides(defaults.overrides);
      setInstances(defaults.instances);
    }
    setStep(1);
  };

  const writeDraft = () => {
    if (!type) return;
    try {
      localStorage.setItem(
        "estimo_estimate_draft_v1",
        JSON.stringify({
          template: type.code,
          templateId,
          specLevel: spec,
          spaces,
          overrides,
          specialLoadInstances: instances,
        }),
      );
    } catch {}
  };

  const goToItemized = () => {
    if (!type) return;
    writeDraft();
    router.push(`/itemized?template=${encodeURIComponent(type.code)}&quality=${qualityForSpecLevel(spec)}&id=${encodeURIComponent(templateId)}`);
  };

  const save = () => {
    if (!type || !estimate) return;
    const quality: FittingQuality = qualityForSpecLevel(spec);
    const entry = saveEstimate({
      name: `${type.label} estimate`,
      kind: "quick",
      detail: `${type.label} · ${SPECS.find((entry) => entry.value === spec)?.label ?? "Standard"} fittings`,
      template: type.code,
      counts: defaultCounts(type.code),
      quality,
      totalGhs: estimate.total,
      quantities: {
        templateId,
        specLevel: spec,
        ruleSet: "ESTIMO-GH-QTY-v1.0",
        spaces,
        overrides,
        specialLoads: instances.map((instance) => instance.load_key),
        specialLoadInstances: instances,
      },
    });
    void pushCreate(entry);
    clearPlanDraft();
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2500);
  };

  const canContinue = Boolean(type && templateId && spaces.length && rows.length);
  const selectedLoads = LOAD_KEYS.map((key) => SPECIAL_LOAD_DEFINITIONS.find((load) => load.key === key)).filter(
    (load): load is (typeof SPECIAL_LOAD_DEFINITIONS)[number] => Boolean(load),
  );

  return (
    <div className="ne-page">
      <header className="ne-head">
        <p className="ne-eyebrow">New Estimate</p>
        <h1>New Electrical Estimate</h1>
        <p>Set up your project details, spaces and load requirements to generate a complete electrical estimate.</p>
        <span className="ne-bar" aria-hidden="true" />
      </header>

      <nav className="ne-steps" aria-label="Estimate steps">
        {STEPS.map((label, index) => {
          const number = index + 1;
          const state = step === number ? "is-active" : step > number ? "is-done" : "";
          return (
            <div className={`ne-step ${state}`} key={label}>
              <span className="ne-step-num">{step > number ? "✓" : number}</span>
              <span>{label}</span>
              {index < STEPS.length - 1 ? <span className="ne-step-line" aria-hidden="true" /> : null}
            </div>
          );
        })}
      </nav>

      {step === 1 ? (
        <>
          <section className="ne-card ne-section">
            <h2>Project Details</h2>
            <div className="ne-form-grid">
              <label className="ne-field">
                <span>Project Type</span>
                <select value={typeCode} onChange={(event) => setTypeCode(event.target.value)}>
                  <option value="">Choose a project type</option>
                  {Object.values(PROJECT_TYPES).map((option) => (
                    <option key={option.code} value={option.code}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="ne-field">
                <span>Template</span>
                <select
                  value={templateId}
                  onChange={(event) => setTemplateId(event.target.value)}
                  disabled={!templates.length}
                >
                  {templates.map((template) => (
                    <option key={template.id} value={template.id}>
                      {template.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="ne-field">
                <span>Specification</span>
                <select value={spec} onChange={(event) => setSpec(event.target.value as SpecLevel)}>
                  {SPECS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label} — {option.note}
                    </option>
                  ))}
                </select>
              </label>
              <label className="ne-field">
                <span>Distribution Board Location</span>
                <select value={dbLocation} onChange={(event) => setDbLocation(event.target.value)}>
                  {DB_LOCATIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </section>

          <section className="ne-card ne-section">
            <div className="ne-section-head">
              <div>
                <h2>Quick Space Setup</h2>
                <p>Define the main spaces and their basic dimensions to configure points and circuits.</p>
              </div>
              <button className="ne-btn ne-btn-quiet" type="button" onClick={addSpace} disabled={!templateId}>
                <AppIcon name="plus" size={15} /> Add Space
              </button>
            </div>

            {rows.length ? (
              <div className="ne-table-wrap">
                <table className="ne-table">
                  <thead>
                    <tr>
                      <th scope="col">#</th>
                      <th scope="col">Space</th>
                      <th scope="col">Length (m)</th>
                      <th scope="col">Width (m)</th>
                      <th scope="col">Area (m²)</th>
                      <th scope="col">Light Points</th>
                      <th scope="col">Socket Outlets</th>
                      <th scope="col">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map(({ space, points }, index) => (
                      <tr key={space.id}>
                        <td>{index + 1}</td>
                        <td className="ne-space-cell">
                          <AppIcon name={ROOM_ICON[space.room_type] ?? "home"} size={16} />
                          <input
                            className="ne-name-input"
                            value={space.space_name}
                            aria-label={`Name of space ${index + 1}`}
                            onChange={(event) =>
                              setSpaces((current) =>
                                current.map((entry) =>
                                  entry.id === space.id ? { ...entry, space_name: event.target.value } : entry,
                                ),
                              )
                            }
                          />
                        </td>
                        <td>
                          <input
                            className="ne-num-input"
                            type="number"
                            min={1}
                            max={50}
                            step={0.1}
                            value={space.length_m}
                            aria-label={`Length of ${space.space_name}`}
                            onChange={(event) => setSpaceField(space.id, "length_m", Number(event.target.value))}
                          />
                        </td>
                        <td>
                          <input
                            className="ne-num-input"
                            type="number"
                            min={1}
                            max={50}
                            step={0.1}
                            value={space.width_m}
                            aria-label={`Width of ${space.space_name}`}
                            onChange={(event) => setSpaceField(space.id, "width_m", Number(event.target.value))}
                          />
                        </td>
                        <td className="ne-area">{points.area.toFixed(2)}</td>
                        <td>
                          <span className="ne-stepper">
                            <button type="button" aria-label={`Fewer light points in ${space.space_name}`} onClick={() => adjustPoint(space, "lighting", -1)}>−</button>
                            <b>{points.lights}</b>
                            <button type="button" aria-label={`More light points in ${space.space_name}`} onClick={() => adjustPoint(space, "lighting", 1)}>+</button>
                          </span>
                        </td>
                        <td>
                          <span className="ne-stepper">
                            <button type="button" aria-label={`Fewer sockets in ${space.space_name}`} onClick={() => adjustPoint(space, "double_sockets", -1)}>−</button>
                            <b>{points.sockets}</b>
                            <button type="button" aria-label={`More sockets in ${space.space_name}`} onClick={() => adjustPoint(space, "double_sockets", 1)}>+</button>
                          </span>
                        </td>
                        <td>
                          <button className="ne-icon-btn" type="button" aria-label={`Remove ${space.space_name}`} onClick={() => removeSpace(space.id)}>
                            ×
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td colSpan={4}>Total</td>
                      <td className="ne-area">{totals.area.toFixed(2)}</td>
                      <td>{totals.lights}</td>
                      <td>{totals.sockets}</td>
                      <td />
                    </tr>
                  </tfoot>
                </table>
              </div>
            ) : (
              <p className="ne-empty">Choose a project type to load its rooms. You can change every dimension afterwards.</p>
            )}
          </section>

          <div className="ne-actions">
            <button className="ne-btn ne-btn-quiet" type="button" onClick={reset} disabled={!templateId}>
              <AppIcon name="list" size={15} /> Reset
            </button>
            <div className="ne-actions-right">
              <button className="ne-btn ne-btn-quiet" type="button" onClick={writeDraft} disabled={!type}>
                Save Draft
              </button>
              <button className="ne-btn ne-btn-gold" type="button" onClick={() => setStep(2)} disabled={!canContinue}>
                Continue to Spaces &amp; Points <AppIcon name="arrow" size={15} />
              </button>
            </div>
          </div>
        </>
      ) : null}

      {step === 2 ? (
        <>
          <div className="ne-grid">
            <div className="ne-stack">
              {rows.map(({ space, points }) => (
                <section className="ne-card ne-room" key={space.id}>
                  <div className="ne-room-head">
                    <span className="ne-room-icon">
                      <AppIcon name={ROOM_ICON[space.room_type] ?? "home"} size={22} />
                    </span>
                    <div>
                      <strong>{space.space_name}</strong>
                      <small>{space.room_type.replace(/_/g, " ")}</small>
                    </div>
                  </div>
                  <div className="ne-dims">
                    <label>
                      <span>L</span>
                      <input type="number" min={1} max={50} step={0.1} value={space.length_m} onChange={(event) => setSpaceField(space.id, "length_m", Number(event.target.value))} />
                    </label>
                    <label>
                      <span>W</span>
                      <input type="number" min={1} max={50} step={0.1} value={space.width_m} onChange={(event) => setSpaceField(space.id, "width_m", Number(event.target.value))} />
                    </label>
                    <label>
                      <span>H</span>
                      <input type="number" min={1} max={20} step={0.1} value={space.height_m} onChange={(event) => setSpaces((current) => current.map((entry) => entry.id === space.id ? { ...entry, height_m: Math.max(1, Number(event.target.value)) } : entry))} />
                    </label>
                    <span className="ne-room-area">Area: {points.area.toFixed(1)} m²</span>
                  </div>
                  <div className="ne-points">
                    <span><AppIcon name="bolt" size={15} /> {points.lights} <small>Lights</small></span>
                    <span><AppIcon name="shop" size={15} /> {points.sockets} <small>Sockets</small></span>
                    <span><AppIcon name="trend" size={15} /> {points.fans} <small>Fans</small></span>
                    <span><AppIcon name="list" size={15} /> {points.switches} <small>Switches</small></span>
                  </div>
                  <button className="ne-icon-btn ne-room-remove" type="button" aria-label={`Remove ${space.space_name}`} onClick={() => removeSpace(space.id)}>
                    ×
                  </button>
                </section>
              ))}
              <button className="ne-add-space" type="button" onClick={addSpace}>
                <AppIcon name="plus" size={16} /> Add Space
              </button>
            </div>

            <aside className="ne-stack">
              <section className="ne-card ne-panel ne-info">
                <AppIcon name="list" size={20} />
                <div>
                  <h3>Automatic Point Calculation</h3>
                  <p>ESTIMO calculates light points, socket outlets, fans and switches from your room dimensions and configuration.</p>
                </div>
              </section>
              <section className="ne-card ne-panel">
                <h3><AppIcon name="chart" size={18} /> At a Glance</h3>
                <div className="ne-row"><span>Total Spaces</span><b>{spaces.length}</b></div>
                <div className="ne-row"><span>Light Points</span><b>{totals.lights}</b></div>
                <div className="ne-row"><span>Socket Outlets</span><b>{totals.sockets}</b></div>
                <div className="ne-row"><span>Fans</span><b>{totals.fans}</b></div>
                <div className="ne-row"><span>Switches</span><b>{totals.switches}</b></div>
                <div className="ne-row ne-row-total"><span>Total Area</span><b>{totals.area.toFixed(1)} m²</b></div>
              </section>
            </aside>
          </div>

          <div className="ne-actions">
            <button className="ne-btn ne-btn-quiet" type="button" onClick={() => setStep(1)}>
              ← Back
            </button>
            <div className="ne-actions-right">
              <button className="ne-btn ne-btn-quiet" type="button" onClick={writeDraft}>
                Save Draft
              </button>
              <button className="ne-btn ne-btn-gold" type="button" onClick={() => setStep(3)} disabled={!rows.length}>
                Next: Special Loads <AppIcon name="arrow" size={15} />
              </button>
            </div>
          </div>
        </>
      ) : null}

      {step === 3 ? (
        <>
          <section className="ne-card ne-section">
            <h2>Special Loads</h2>
            <p className="ne-sub">Add high-draw appliances that need their own circuit. Leave them off if the estimate is materials only.</p>
            <div className="ne-loads">
              {selectedLoads.map((load) => (
                <label className="ne-load" key={load.key}>
                  <input
                    type="checkbox"
                    checked={instances.some((instance) => instance.load_key === load.key)}
                    onChange={(event) =>
                      setInstances((current) =>
                        event.target.checked
                          ? [...current.filter((instance) => instance.load_key !== load.key), newSpecialLoadInstance(load.key)]
                          : current.filter((instance) => instance.load_key !== load.key),
                      )
                    }
                  />
                  <span>
                    <b>{load.name}</b>
                    <small>{load.tagline}</small>
                  </span>
                </label>
              ))}
            </div>
          </section>
          <div className="ne-actions">
            <button className="ne-btn ne-btn-quiet" type="button" onClick={() => setStep(2)}>
              ← Back
            </button>
            <div className="ne-actions-right">
              <button className="ne-btn ne-btn-gold" type="button" onClick={() => setStep(4)}>
                Next: Estimate &amp; Materials <AppIcon name="arrow" size={15} />
              </button>
            </div>
          </div>
        </>
      ) : null}

      {step === 4 ? (
        <>
          <div className="ne-grid">
            <section className="ne-card ne-section">
              <h2>Estimate &amp; Materials</h2>
              {estimate ? (
                <>
                  <div className="ne-total">
                    <span>Estimated total</span>
                    <b>{formatGhs(estimate.total, 2)}</b>
                    <small>
                      {type?.label} · {SPECS.find((entry) => entry.value === spec)?.label} ·{" "}
                      {spaces.length} spaces · {CatalogueCount()}
                    </small>
                  </div>
                  <div className="ne-lines">
                    {estimate.lines.slice(0, 8).map((line) => (
                      <div className="ne-line" key={`${line.catalogueId}-${line.materialKey}`}>
                        <span>{line.catalogueName}</span>
                        <span>{line.quantity} {line.catalogueUnit}</span>
                        <b>{line.amount == null ? "Pending" : formatGhs(line.amount, 2)}</b>
                      </div>
                    ))}
                  </div>
                  <p className="ne-sub">
                    Open the itemized bill to edit materials, add custom lines or download the PDF.
                  </p>
                </>
              ) : (
                <p className="ne-empty">Prices are loading — the estimate will appear here.</p>
              )}
            </section>

            <aside className="ne-stack">
              <section className="ne-card ne-panel">
                <h3><AppIcon name="doc" size={18} /> Summary</h3>
                <div className="ne-row"><span>Project Type</span><b>{type?.label ?? "—"}</b></div>
                <div className="ne-row"><span>Spaces</span><b>{spaces.length}</b></div>
                <div className="ne-row"><span>Light Points</span><b>{totals.lights}</b></div>
                <div className="ne-row"><span>Socket Outlets</span><b>{totals.sockets}</b></div>
                <div className="ne-row"><span>Special Loads</span><b>{new Set(instances.map((instance) => instance.load_key)).size}</b></div>
                <div className="ne-row"><span>DB Location</span><b>{DB_LOCATIONS.find((entry) => entry.value === dbLocation)?.label ?? "Corridor"}</b></div>
              </section>
            </aside>
          </div>

          <div className="ne-actions">
            <button className="ne-btn ne-btn-quiet" type="button" onClick={() => setStep(3)}>
              ← Back
            </button>
            <div className="ne-actions-right">
              <button className="ne-btn ne-btn-quiet" type="button" onClick={save} disabled={!estimate}>
                {saved ? "Saved" : "Save Estimate"}
              </button>
              <button className="ne-btn ne-btn-gold" type="button" onClick={goToItemized} disabled={!estimate}>
                Open Itemized Bill <AppIcon name="arrow" size={15} />
              </button>
            </div>
          </div>

          {saved ? (
            <p className="ne-saved">
              Saved to your projects. <Link href="/projects">View saved projects</Link> · <Link href="/dashboard">Back to dashboard</Link>
            </p>
          ) : null}
        </>
      ) : null}
    </div>
  );
}

function CatalogueCount() {
  return `${CATALOGUE_MATERIALS.length} catalogue items`;
}

export default function NewEstimatePage() {
  return (
    <Suspense fallback={null}>
      <NewEstimateContent />
    </Suspense>
  );
}
