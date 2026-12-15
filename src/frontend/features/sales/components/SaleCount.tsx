import type { JSX } from "preact";
import { countText } from "@lib/format/countText";
import { useSales } from "../useSales";

// «8 ventas · 1 anulada» (sales.html renderDesk #count); nothing without sales.
export const SaleCount = (): JSX.Element | null => {
  const { sales } = useSales().day.value;
  if (!sales.length) return null;
  const voided = sales.filter((sale) => sale.voidNote).length;
  const live = countText(sales.length - voided, "venta");
  return <>{voided ? `${live} · ${countText(voided, "anulada")}` : live}</>;
};
