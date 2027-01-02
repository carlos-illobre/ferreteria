// CU-10 RF-VE-18: the unit a product of the sheet is sold by now, in the device's catalog; null: units.
import { computed } from "@preact/signals";
import { deviceRows } from "@domain/DeviceCatalog/deviceCatalog";
import type { SaleUnit } from "@shared/sell/types";

// Few of them have one.
const units = computed(
  () => new Map(deviceRows.value.flatMap(({ id, unit }) => (unit === null ? [] : [[id, unit] as const]))),
);

export const soldUnitNow = (productId: string | null): SaleUnit | null =>
  units.value.get(productId ?? "") ?? null;
