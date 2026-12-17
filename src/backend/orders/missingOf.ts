// CU-12, RF-CO-06: what a partly received order still waits for, long («Falta 1 de 6: Llave ajustable») and short
// for the lists («Falta 1 de 6»).
import type { Order, OrderLine } from "@shared/orders/types";

const amount = (value: number): string => String(Math.round(value * 1000) / 1000).replace(".", ",");
const lacks = (count: number): string => (count === 1 ? "Falta" : "Faltan");

export const missingOf = (lines: OrderLine[]): Order["missing"] => {
  const missing = lines.filter(({ quantity, received }) => (received ?? 0) < quantity);
  const [only] = missing;
  if (!only) return null;
  if (missing.length > 1) {
    const text = `Faltan ${missing.length} productos`;
    return { text, short: text };
  }
  const count = only.quantity - (only.received ?? 0);
  const short = `${lacks(count)} ${amount(count)} de ${amount(only.quantity)}`;
  return { text: `${short}: ${only.name}`, short };
};
