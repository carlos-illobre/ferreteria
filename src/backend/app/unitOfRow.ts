// RF-VE-18, ADR-0023 §8: the unit a row (a product, a line sold, a movement) is in, and how much of it what the list says brings;
// null: as the list says.
import type { SaleUnit } from "@shared/sell/types";

export interface OwnUnit {
  unit: SaleUnit | null;
  content: number | null;
}
export interface UnitColumns {
  unit: SaleUnit | null;
  unit_content_milli: number | null;
}

export const unitOfRow = ({ unit, unit_content_milli: milli }: UnitColumns): OwnUnit => ({
  unit,
  content: milli === null ? null : milli / 1000,
});
