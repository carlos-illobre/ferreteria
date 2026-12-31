// RF-VE-08: what is given back to the customer, in words: «$ 5.000 en efectivo y $ 7.000 por Mercado Pago».
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { sumBy } from "../arrays/sumBy";
import { accountPaymentMethods } from "../customers/schemas";
import type { PaidPart } from "./types";

const byMeans = { cash: "en efectivo", mp: "por Mercado Pago", transfer: "por transferencia" } as const;

export const givenBackText = (parts: Pick<PaidPart, "method" | "amount">[]): string => {
  const said = accountPaymentMethods.flatMap((method) => {
    const amount = sumBy(
      parts.filter((part) => part.method === method),
      (part) => part.amount,
    );
    return amount > 0 ? [`${formatMoney(amount)} ${byMeans[method]}`] : [];
  });
  return [said.slice(0, -1).join(", "), said.at(-1)].filter(Boolean).join(" y ");
};

// RF-VE-08: said of a paper sale voided on a later day whose money did not move.
export const notGivenBack = "No se devolvió la plata.";
