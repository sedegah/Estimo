import type { SavedEstimateItem } from "./types";

export interface CustomMaterial {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  unitCostGhs: number;
}

export const CUSTOM_MATERIAL_UNITS: { value: string; label: string }[] = [
  { value: "No.", label: "pcs" },
  { value: "m", label: "m" },
  { value: "length", label: "lengths" },
  { value: "set", label: "sets" },
  { value: "roll", label: "rolls" },
  { value: "box", label: "boxes" },
  { value: "coil", label: "coils" },
  { value: "pack", label: "packs" },
  { value: "pair", label: "pairs" },
  { value: "lot", label: "lots" },
  { value: "strip", label: "strips" },
  { value: "bag", label: "bags" },
];

export interface MaterialOverride {
  quantity?: number;
  unit?: string;
}

export function customMaterialAmount(item: Pick<CustomMaterial, "quantity" | "unitCostGhs">): number {
  if (!Number.isFinite(item.quantity) || !Number.isFinite(item.unitCostGhs)) return 0;
  return Math.round(Math.max(0, item.quantity) * Math.max(0, item.unitCostGhs) * 100) / 100;
}

export function customMaterialsTotal(items: CustomMaterial[]): number {
  return Math.round(items.reduce((sum, item) => sum + customMaterialAmount(item), 0) * 100) / 100;
}

export function customMaterialsToEstimateLines(items: CustomMaterial[]): SavedEstimateItem[] {
  return items.map((item) => ({
    name: item.name,
    quantity: item.quantity,
    unit: item.unit,
    priceGhs: item.unitCostGhs,
  }));
}

export interface SearchableCatalogueItem {
  id: string;
  name: string;
  unit: string;
  category: string;
  spec?: string;
  keywords?: string[];
}

export interface SuggestionOptions {
  limit?: number;
  /** Marks items that already carry a live price, so they are offered first. */
  hasPrice?: (item: SearchableCatalogueItem) => boolean;
}

/**
 * Searches the catalogue as the user types, matching every space-separated term against
 * the material name, category, spec, and keywords. Among matches, priced items come
 * first, then prefix/name matches, then alphabetical order.
 */
export function searchCatalogueSuggestions(
  materials: SearchableCatalogueItem[],
  query: string,
  options: SuggestionOptions = {},
): SearchableCatalogueItem[] {
  const { limit = 8, hasPrice } = options;
  const terms = query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
  if (!terms.length) return [];

  const scored: { item: SearchableCatalogueItem; score: number; priced: number }[] = [];
  for (const item of materials) {
    const nameLower = item.name.toLowerCase();
    const haystack = [
      nameLower,
      item.category.toLowerCase(),
      (item.spec ?? "").toLowerCase(),
      ...(item.keywords ?? []).map((kw) => kw.toLowerCase()),
    ].join(" ");
    if (!terms.every((term) => haystack.includes(term))) continue;

    let score = 0;
    if (nameLower.startsWith(terms[0]!)) score += 4;
    for (const term of terms) {
      if (nameLower.includes(term)) score += 2;
    }
    scored.push({ item, score, priced: hasPrice?.(item) ? 1 : 0 });
  }

  scored.sort(
    (a, b) => b.priced - a.priced || b.score - a.score || a.item.name.localeCompare(b.item.name),
  );
  return scored.slice(0, limit).map((entry) => entry.item);
}

export function parseCustomMaterials(raw: unknown): CustomMaterial[] {
  if (!Array.isArray(raw)) return [];
  const valid: CustomMaterial[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const item = entry as Record<string, unknown>;
    const name = typeof item.name === "string" ? item.name.trim() : "";
    const quantity = typeof item.quantity === "number" && Number.isFinite(item.quantity) ? item.quantity : NaN;
    const unitCostGhs =
      typeof item.unitCostGhs === "number" && Number.isFinite(item.unitCostGhs) ? item.unitCostGhs : NaN;
    if (!name || !(quantity > 0) || unitCostGhs < 0 || Number.isNaN(unitCostGhs)) continue;
    valid.push({
      id: typeof item.id === "string" && item.id ? item.id : `custom-${valid.length + 1}`,
      name,
      quantity: Math.round(quantity * 100) / 100,
      unit: typeof item.unit === "string" && item.unit.trim() ? item.unit.trim() : "No.",
      unitCostGhs: Math.round(unitCostGhs * 100) / 100,
    });
  }
  return valid;
}

/** Normalizes a persisted list of excluded catalogue material IDs into unique non-empty strings. */
export function parseExcludedMaterials(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const valid: string[] = [];
  for (const entry of raw) {
    if (typeof entry !== "string") continue;
    const id = entry.trim();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    valid.push(id);
  }
  return valid;
}

/** Splits priced catalogue lines into active lines and lines removed by the user. */
export function partitionExcludedLines<T extends { catalogueId: string }>(
  lines: readonly T[],
  excludedIds: readonly string[],
): { active: T[]; removed: T[] } {
  if (!excludedIds.length) return { active: [...lines], removed: [] };
  const excluded = new Set(excludedIds);
  const active: T[] = [];
  const removed: T[] = [];
  for (const line of lines) {
    if (excluded.has(line.catalogueId)) removed.push(line);
    else active.push(line);
  }
  return { active, removed };
}

/** Normalizes persisted per-material quantity/unit overrides keyed by catalogue ID. */
export function parseMaterialOverrides(raw: unknown): Record<string, MaterialOverride> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const valid: Record<string, MaterialOverride> = {};
  for (const [key, entry] of Object.entries(raw as Record<string, unknown>)) {
    const id = key.trim();
    if (!id || !entry || typeof entry !== "object") continue;
    const obj = entry as Record<string, unknown>;
    const override: MaterialOverride = {};
    if (typeof obj.quantity === "number" && Number.isFinite(obj.quantity) && obj.quantity > 0) {
      override.quantity = Math.round(obj.quantity * 100) / 100;
    }
    if (typeof obj.unit === "string" && obj.unit.trim()) {
      override.unit = obj.unit.trim();
    }
    if (override.quantity !== undefined || override.unit !== undefined) {
      valid[id] = override;
    }
  }
  return valid;
}

/** Applies user quantity and unit overrides to priced engine lines and recalculates amounts. */
export function applyMaterialOverrides<
  T extends {
    catalogueId: string;
    quantity: number;
    purchaseQuantity: number;
    catalogueUnit: string;
    unitPrice: number | null;
    amount: number | null;
  },
>(
  lines: readonly T[],
  overrides: Record<string, MaterialOverride>,
): (T & { overridden?: boolean })[] {
  return lines.map((line) => {
    const override = overrides[line.catalogueId];
    if (!override) return line;
    const nextQty = override.quantity !== undefined ? override.quantity : line.purchaseQuantity;
    const nextUnit = override.unit !== undefined ? override.unit : line.catalogueUnit;
    const overridden = nextQty !== line.purchaseQuantity || nextUnit !== line.catalogueUnit;
    if (!overridden) return line;
    const nextAmount =
      line.unitPrice !== null ? Math.round(line.unitPrice * nextQty * 100) / 100 : null;
    return {
      ...line,
      quantity: nextQty,
      purchaseQuantity: nextQty,
      catalogueUnit: nextUnit,
      amount: nextAmount,
      overridden: true,
    };
  });
}
