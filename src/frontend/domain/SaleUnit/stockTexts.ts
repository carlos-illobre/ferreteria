// RF-VE-18: «Estaba mal cargado: 4 kg → 100 kg», «Ahora trae otra cantidad: el stock queda en 4 kg», with the minimum if there is one.
import { formatDecimal } from "@modules/es-ar/shared/formatDecimal";
import type { Product } from "@shared/sell/types";
import { unitLabel } from "../StockLabel/unitLabel";

type Kept = Pick<Product, "stock" | "isCounted" | "minStock" | "unit">;

const said = (quantity: number, product: Kept): string => `${formatDecimal(quantity)} ${unitLabel(product)}`;
const stockOf = ({ isCounted, stock }: Kept): number => (isCounted ? Number(stock) : 0);

export const stockTexts = {
  hasSome: (product: Kept): boolean => stockOf(product) !== 0 || Boolean(product.minStock),
  corrected: (before: Kept, after: Kept): string => {
    const pairs = [
      ...(stockOf(before) ? [`${said(stockOf(before), before)} → ${said(stockOf(after), after)}`] : []),
      ...(before.minStock
        ? [`mínimo ${said(before.minStock, before)} → ${said(Number(after.minStock), after)}`]
        : []),
    ];
    return `Estaba mal cargado: ${pairs.join(", ")}`;
  },
  kept: (product: Kept): string => {
    const parts = [
      ...(stockOf(product) ? [`el stock queda en ${said(stockOf(product), product)}`] : []),
      ...(product.minStock ? [`el mínimo queda en ${said(product.minStock, product)}`] : []),
    ];
    return `Ahora trae otra cantidad: ${parts.join(" y ")}`;
  },
};
