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
