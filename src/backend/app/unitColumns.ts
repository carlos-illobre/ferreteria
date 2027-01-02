// RF-VE-18: the unit of what is sold or moved, as its row keeps it. As the list says, nothing: whatever the product is sold by
// later, it was that.
import type { SoldBy } from "@shared/sell/types";
import type { UnitColumns } from "./unitOfRow";

export const unitColumns = ({ unit = null, content = null }: SoldBy): UnitColumns =>
  content === null
    ? { unit: null, unit_content_milli: null }
    : { unit, unit_content_milli: Math.round(content * 1000) };
