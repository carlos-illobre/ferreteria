// RF-CO-05: a chain of discounts as it is written, «10+5+3», and as a screen reader says it, «10, 5 y 3».
import { formatDecimal } from "@modules/es-ar/shared/formatDecimal";
import { formatPercent } from "@modules/es-ar/shared/formatPercent";
import { chainE2, type DiscountChain } from "./discountChain";

const stepsOf = (chain: DiscountChain): string[] => chain.map((step) => formatDecimal(step / 100));

export const chainText = (chain: DiscountChain): string => stepsOf(chain).join("+") || "0";

// The single percentage it is worth: «17,07 %».
export const chainPercent = (chain: DiscountChain): string => formatPercent(chainE2(chain) / 100);

// «10, 5 y 3. Descuento real 17,07 por ciento»; one alone says nothing else.
export const chainSaid = (chain: DiscountChain): string => {
  const steps = stepsOf(chain);
  const last = steps.at(-1) ?? "0";
  if (steps.length < 2) return `${last} por ciento`;
  return `${steps.slice(0, -1).join(", ")} y ${last}. Descuento real ${chainPercent(chain).replace(" %", " por ciento")}`;
};
