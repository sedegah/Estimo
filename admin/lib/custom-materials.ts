export interface CustomMaterial {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  unitCostGhs: number | null;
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

const UNIT_LABEL: Record<string, string> = {
  "No.": "pcs",
  length: "lengths",
  m: "m",
  set: "sets",
  bag: "bags",
  roll: "rolls",
  strip: "strips",
  box: "boxes",
  coil: "coils",
  pack: "packs",
  pair: "pairs",
  lot: "lots",
};

export function formatUnit(unit: string): string {
  return UNIT_LABEL[unit] ?? unit;
}

export function customMaterialAmount(
  item: Pick<CustomMaterial, "quantity" | "unitCostGhs">,
): number | null {
  if (item.unitCostGhs === null) return null;
  if (!Number.isFinite(item.quantity) || !Number.isFinite(item.unitCostGhs)) return null;
  return Math.round(Math.max(0, item.quantity) * Math.max(0, item.unitCostGhs) * 100) / 100;
}

export interface SearchableCatalogueItem {
  id: string;
  name: string;
  unit: string;
  category: string;
  spec?: string;
  keywords?: string[] | string | null;
  price_ghs?: number | null;
}

/**
 * Searches the catalogue as the user types, matching every space-separated term against
 * the material name, category, spec, and keywords. Priced items come first, then name
 * matches, then alphabetical order.
 */
export function searchCatalogueSuggestions<T extends SearchableCatalogueItem>(
  materials: readonly T[],
  query: string,
  limit = 8,
): T[] {
  const terms = query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
  if (!terms.length) return [];

  const scored: { item: T; score: number; priced: number }[] = [];
  for (const item of materials) {
    const nameLower = item.name.toLowerCase();
    const kwList = Array.isArray(item.keywords)
      ? item.keywords
      : typeof item.keywords === "string"
        ? [item.keywords]
        : [];
    const haystack = [
      nameLower,
      (item.category ?? "").toLowerCase(),
      (item.spec ?? "").toLowerCase(),
      ...kwList.map((kw) => kw.toLowerCase()),
    ].join(" ");
    if (!terms.every((term) => haystack.includes(term))) continue;

    let score = 0;
    if (nameLower.startsWith(terms[0]!)) score += 4;
    for (const term of terms) {
      if (nameLower.includes(term)) score += 2;
    }
    scored.push({ item, score, priced: typeof item.price_ghs === "number" ? 1 : 0 });
  }

  scored.sort(
    (a, b) => b.priced - a.priced || b.score - a.score || a.item.name.localeCompare(b.item.name),
  );
  return scored.slice(0, limit).map((entry) => entry.item);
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
