// RF-VE-12: what a sale took, in one line: the first product with its quantity («Disco de corte Norton 115 mm ·
// 10 un.», «Cable unipolar 2,5 mm² · 25 m») and how many more («· y 1 más»). One unit of a product sold by the
// unit says only its name.
import type { DaySaleItem } from "@shared/sales/types";

const quantityText = ({ quantity, unit }: DaySaleItem): string =>
  quantity === 1 && unit === null ? "" : ` · ${String(quantity).replace(".", ",")} ${unit ?? "un."}`;

export const saleSummary = (items: DaySaleItem[]): string => {
  const [first, ...rest] = items;
  if (!first) return "";
  return `${first.name}${quantityText(first)}${rest.length ? ` · y ${rest.length} más` : ""}`;
};
