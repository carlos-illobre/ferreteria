// RF-VE-18: how much what the list says brings, as it is written: more than zero, in thousandths at most, as the server keeps it.
// null: it is not one (yet).
import { parseDecimal } from "@modules/es-ar/shared/parseDecimal";
import { saleContentMost } from "./saleContentMost";

const written = /^\d+([.,]\d{0,3})?$/;

export const typedContent = (text: string): number | null => {
  const value = written.test(text.trim()) ? (parseDecimal(text) as number) : 0;
  return value > 0 && value <= saleContentMost ? value : null;
};
