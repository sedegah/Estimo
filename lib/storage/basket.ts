/**
 * Browser-local estimate basket.
 *
 * The basket is guest state: it lives in localStorage so the estimate survives a
 * reload without a backend. Components subscribe to BASKET_EVENT for updates.
 */
import type { BasketItem } from "@/lib/types";
import type { PriceEntry } from "@/lib/quantity-engine/catalogue";

const STORAGE_KEY = "estimo_guest_estimate_v1";

export const BASKET_EVENT = "estimo-basket-change";

export function hydrateBasketPrices(
  items: BasketItem[],
  prices: Record<string, PriceEntry>,
  allowances: Record<string, number> = {},
): { items: BasketItem[]; changed: boolean } {
  let changed = false;
  const next = items.map((item) => {
    const live = prices[item.materialId];
    if (live) {
      if (
        item.priceGhs !== live.price ||
        item.brandName !== (live.brand ?? item.brandName) ||
        item.supplierName !== (live.source ?? item.supplierName) ||
        item.verifiedAt !== (live.updatedAt ?? item.verifiedAt)
      ) {
        changed = true;
        return {
          ...item,
          priceGhs: live.price,
          brandName: live.brand ?? item.brandName,
          supplierName: live.source ?? item.supplierName,
          verifiedAt: live.updatedAt ?? item.verifiedAt,
        };
      }
      return item;
    }
    if (item.priceGhs == null && allowances[item.materialId] !== undefined) {
      changed = true;
      return {
        ...item,
        priceGhs: allowances[item.materialId],
        brandName: item.brandName ?? "ESTIMO allowance",
        supplierName: item.supplierName ?? "allowance",
      };
    }
    return item;
  });
  return { items: next, changed };
}

export function readBasket(): BasketItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as BasketItem[]) : [];
  } catch {
    return [];
  }
}

export function writeBasket(items: BasketItem[]): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event(BASKET_EVENT));
}

export function basketUnitCount(items: BasketItem[]): number {
  return items.reduce((sum, item) => sum + item.quantity, 0);
}

/** How many distinct materials sit in the basket (the badge count, not units). */
export function basketMaterialCount(items: BasketItem[]): number {
  return items.length;
}
