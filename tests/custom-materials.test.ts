import test from "node:test";
import assert from "node:assert/strict";

import {
  customMaterialAmount,
  customMaterialsToEstimateLines,
  customMaterialsTotal,
  parseCustomMaterials,
  searchCatalogueSuggestions,
  type SearchableCatalogueItem,
} from "../lib/custom-materials.ts";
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
