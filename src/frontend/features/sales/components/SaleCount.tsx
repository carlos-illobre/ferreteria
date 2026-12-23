// CU-10
// «8 ventas · 1 anulada»; nothing without sales.
import type { JSX } from "preact";
import { countText } from "@modules/es-ar/shared/countText";
import { useSales } from "../useSales";

export const SaleCount = (): JSX.Element | null => {
  const { sales } = useSales().day.value;
  if (!sales.length) return null;
  const voided = sales.filter((sale) => sale.voidNote).length;
  const live = countText(sales.length - voided, "venta");
  return <>{voided ? `${live} · ${countText(voided, "anulada")}` : live}</>;
};
