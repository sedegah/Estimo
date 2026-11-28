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
];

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
