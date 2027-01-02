// RF-RE-06: under what one person sold: how many sales, their average and the profit.
import { countText } from "@modules/es-ar/shared/countText";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import type { SellerSales } from "@shared/reports/types";

export const sellerFigures = ({ amount, count, profit }: SellerSales): string =>
  [
    countText(count, "venta"),
    `promedio ${formatMoney(Math.round(amount / count))}`,
    `ganancia ${formatMoney(profit)}`,
  ].join(" · ");
