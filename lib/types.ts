/** Domain types shared across the ESTIMO app. */

import type { SpecialLoadInstance } from "@/lib/quantity-engine/special-loads";
import type { CustomMaterial, MaterialOverride } from "@/lib/custom-materials";

export type CatalogueMaterial = {
  id: string;
  code: string;
  name: string;
  purpose: string;
  spec: string;
  tier: string;
  relevance: string;
  keywords: string[];
  categoryCode: string;
  category: string;
  unitCode: string;
  unit: string;
};

/** A material line held in the browser estimate basket. */
export type BasketItem = {
  materialId: string;
  name: string;
  category: string;
  unit: string;
  /** Which estimate the line belongs to, so several can share the basket. */
  groupId?: string;
  groupName?: string;
  quantity: number;
  priceGhs: number | null;
  brandName: string | null;
  supplierName: string | null;
  verifiedAt: string | null;
};

export type SavedEstimateItem = {
  name: string;
  quantity: number;
  unit: string;
  /** Unit price at the time it was added, when one was published. */
  priceGhs?: number | null;
};

/** The take-off behind a saved estimate, so it can be reopened as it was. */
export type SavedQuantities = {
  templateId: string;
  specLevel: string;
  ruleSet: string;
  spaces: {
    id: string;
    space_name: string;
    room_type: string;
    length_m: number;
    width_m: number;
    height_m: number;
    quantity?: number;
    workstations?: number;
    checkout_counters?: number;
    machine_count?: number;
  }[];
  overrides?: { space_id: string; point_type: string; value: number; source: string }[];
  specialLoads?: string[];
  /** The configured loads behind those keys, so a reopened estimate keeps its sizing. */
  specialLoadInstances?: SpecialLoadInstance[];
  /** Customer-added materials that are not in the built-in catalogue. */
  customMaterials?: CustomMaterial[];
  /** Catalogue material IDs removed by the user from the itemized Materials table. */
  excludedMaterials?: string[];
  /** User-adjusted quantities and units keyed by catalogue material ID. */
  materialOverrides?: Record<string, MaterialOverride>;
};

export type SavedEstimate = {
  id: string;
  /** Short code a person can read out or type, e.g. EST-7K3M9Q, unique in this browser. */
  code?: string;
  name: string;
  kind: "quick" | "materials";
  createdAt: string;
  /** Last time this project was saved; the saved list is ordered by it. */
  updatedAt?: string;
  /** Last time it was opened or downloaded; an estimate unused for 40 days is cleared. */
  lastAccessedAt?: string;
  detail: string;
  totalGhs: number | null;
  items?: SavedEstimateItem[];
  /** Editable selection, so a saved estimate can be reopened and adjusted. */
  template?: string;
  counts?: Record<string, number>;
  quality?: string;
  quantities?: SavedQuantities;
};
