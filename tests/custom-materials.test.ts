import test from "node:test";
import assert from "node:assert/strict";

import {
  applyMaterialOverrides,
  customMaterialAmount,
  customMaterialsToEstimateLines,
  customMaterialsTotal,
  parseCustomMaterials,
  parseExcludedMaterials,
  parseMaterialOverrides,
  partitionExcludedLines,
  searchCatalogueSuggestions,
  type SearchableCatalogueItem,
} from "../lib/custom-materials.ts";
import { hydrateBasketPrices } from "../lib/storage/basket.ts";
import { ALLOWANCE_PRICES_GHS } from "../lib/quantity-engine/catalogue.ts";
import { pricedTotal } from "../lib/estimate-total.ts";

test("custom materials calculate amount, total, and integrate into estimate lines", () => {
  const parsed = parseCustomMaterials([
    { id: "c1", name: "12kVA Voltage Regulator", quantity: 1, unit: "No.", unitCostGhs: 1450 },
    { id: "c2", name: "Cable Tray 100mm", quantity: 4, unit: "length", unitCostGhs: 112.5 },
    { id: "bad1", name: "  ", quantity: 1, unit: "No.", unitCostGhs: 10 },
    { id: "bad2", name: "Negative qty", quantity: 0, unit: "No.", unitCostGhs: 10 },
    { id: "bad3", name: "Negative price", quantity: 2, unit: "No.", unitCostGhs: -5 },
  ]);

  assert.equal(parsed.length, 2);
  assert.equal(customMaterialAmount(parsed[0]!), 1450);
  assert.equal(customMaterialAmount(parsed[1]!), 450);
  assert.equal(customMaterialsTotal(parsed), 1900);

  const lines = customMaterialsToEstimateLines(parsed);
  assert.equal(
    pricedTotal([{ name: "Socket", quantity: 2, unit: "No.", priceGhs: 50 }, ...lines]),
    2000,
  );
});

test("searchCatalogueSuggestions matches multi-word queries and ranks name matches first", () => {
  const items: SearchableCatalogueItem[] = [
    { id: "1", name: "16A Single-Pole MCB", unit: "No.", category: "Circuit Protection", keywords: ["breaker"] },
    { id: "2", name: "4-Core 6mm² SWA Armoured Cable", unit: "m", category: "Cables & Wires", keywords: ["armoured"] },
    { id: "3", name: "20mm PVC Conduit", unit: "length", category: "Conduit & Accessories", spec: "3m heavy gauge" },
  ];

  assert.deepEqual(
    searchCatalogueSuggestions(items, "swa 6mm").map((i) => i.id),
    ["2"],
  );
  assert.deepEqual(
    searchCatalogueSuggestions(items, "breaker").map((i) => i.id),
    ["1"],
  );
  assert.deepEqual(searchCatalogueSuggestions(items, "   "), []);
});

test("searchCatalogueSuggestions ranks priced matches first without adding non-matches", () => {
  const items: SearchableCatalogueItem[] = [
    { id: "unpriced", name: "SWA Cable 4mm", unit: "m", category: "Cables & Wires" },
    { id: "priced", name: "SWA Cable 6mm", unit: "m", category: "Cables & Wires" },
    { id: "other", name: "16A MCB", unit: "No.", category: "Circuit Protection" },
  ];
  const priced = new Set(["priced"]);
  const hasPrice = (item: SearchableCatalogueItem) => priced.has(item.id);

  assert.deepEqual(
    searchCatalogueSuggestions(items, "swa cable", { hasPrice }).map((item) => item.id),
    ["priced", "unpriced"],
  );
  // a priced item that does not match must not be pulled in ahead of a matching one
  assert.deepEqual(
    searchCatalogueSuggestions(items, "mcb", { hasPrice }).map((item) => item.id),
    ["other"],
  );
});

test("hydrateBasketPrices fills missing or updated prices from live catalogue and allowances", () => {
  const { items, changed } = hydrateBasketPrices(
    [
      {
        materialId: "mat-sws-soc-13a-2g",
        name: "13A Double Socket",
        category: "Switches & Sockets",
        unit: "No.",
        quantity: 2,
        priceGhs: null,
        brandName: null,
        supplierName: null,
        verifiedAt: null,
      },
      {
        materialId: "mat-fan-ceiling-56",
        name: "56in Ceiling Fan",
        category: "General Accessories",
        unit: "No.",
        quantity: 1,
        priceGhs: null,
        brandName: null,
        supplierName: null,
        verifiedAt: null,
      },
    ],
    {
      "mat-sws-soc-13a-2g": { price: 50, brand: "UNO", source: "live", updatedAt: "2026-01-01" },
    },
    ALLOWANCE_PRICES_GHS,
  );
  assert.equal(changed, true);
  assert.equal(items[0]?.priceGhs, 50);
  assert.equal(items[0]?.brandName, "UNO");
  assert.equal(items[1]?.priceGhs, 480);
});

test("parseExcludedMaterials and partitionExcludedLines filter removed catalogue items cleanly", () => {
  const excluded = parseExcludedMaterials([
    "mat-sws-sw-1g1w",
    "  mat-sws-sw-1g1w ",
    "",
    123,
    null,
    "mat-acc-box-1g-35",
  ]);
  assert.deepEqual(excluded, ["mat-sws-sw-1g1w", "mat-acc-box-1g-35"]);
  assert.deepEqual(parseExcludedMaterials("not-an-array"), []);

  const allLines = [
    { catalogueId: "mat-sws-sw-1g1w", name: "1-Gang 1-Way Light Switch", amount: 96 },
    { catalogueId: "mat-acc-box-1g-35", name: "1-Gang 35mm Flush Box", amount: 594 },
    { catalogueId: "mat-lgt-down-12w", name: "12W LED Downlight", amount: 325 },
  ];
  const { active, removed } = partitionExcludedLines(allLines, excluded);
  assert.deepEqual(active.map((line) => line.catalogueId), ["mat-lgt-down-12w"]);
  assert.deepEqual(removed.map((line) => line.catalogueId), ["mat-sws-sw-1g1w", "mat-acc-box-1g-35"]);

  const unchanged = partitionExcludedLines(allLines, []);
  assert.equal(unchanged.active.length, 3);
  assert.equal(unchanged.removed.length, 0);
});

test("parseMaterialOverrides and applyMaterialOverrides update quantity, unit, and amount", () => {
  const overrides = parseMaterialOverrides({
    "mat-sws-sw-1g1w": { quantity: 10, unit: "box" },
    "mat-cab-sc-cu-2p5": { quantity: 3.5 },
    "mat-bad": { quantity: -2, unit: "  " },
    "": { quantity: 5 },
  });

  assert.deepEqual(overrides, {
    "mat-sws-sw-1g1w": { quantity: 10, unit: "box" },
    "mat-cab-sc-cu-2p5": { quantity: 3.5 },
  });
  assert.deepEqual(parseMaterialOverrides(["not-an-object"]), {});

  const lines = [
    {
      catalogueId: "mat-sws-sw-1g1w",
      quantity: 6,
      purchaseQuantity: 6,
      catalogueUnit: "No.",
      unitPrice: 16,
      amount: 96,
    },
    {
      catalogueId: "mat-cab-sc-cu-2p5",
      quantity: 348,
      purchaseQuantity: 348,
      catalogueUnit: "m",
      unitPrice: 6,
      amount: 2088,
    },
    {
      catalogueId: "mat-lgt-down-12w",
      quantity: 5,
      purchaseQuantity: 5,
      catalogueUnit: "No.",
      unitPrice: null,
      amount: null,
    },
  ];

  const updated = applyMaterialOverrides(lines, overrides);
  assert.equal(updated[0]?.quantity, 10);
  assert.equal(updated[0]?.purchaseQuantity, 10);
  assert.equal(updated[0]?.catalogueUnit, "box");
  assert.equal(updated[0]?.amount, 160);
  assert.equal(updated[0]?.overridden, true);

  assert.equal(updated[1]?.quantity, 3.5);
  assert.equal(updated[1]?.catalogueUnit, "m");
  assert.equal(updated[1]?.amount, 21);
  assert.equal(updated[1]?.overridden, true);

  assert.equal(updated[2]?.quantity, 5);
  assert.equal(updated[2]?.overridden, undefined);
});
