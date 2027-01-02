// RF-VE-18: the unit something was sold in, for what goes to a screen: only when a person had chosen it. As the list says, nothing.
import type { SoldBy } from "@shared/sell/types";
import { type UnitColumns, unitOfRow } from "./unitOfRow";

export const chosenUnit = (row: UnitColumns): SoldBy =>
  row.unit_content_milli === null ? {} : unitOfRow(row);
