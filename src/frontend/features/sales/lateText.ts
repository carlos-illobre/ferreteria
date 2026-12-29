// CU-25 (RF-VE-09): «Llegaron después 2 ventas por $ 18.000: $ 8.000 en efectivo y $ 10.000 en Mercado Pago.», on the closed cash.
import { countText } from "@modules/es-ar/shared/countText";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { sumBy } from "@shared/arrays/sumBy";
import type { LateSales } from "@shared/sales/types";
import { methodPlace } from "./methodPlace";

const eachOf = (amounts: LateSales["amounts"]): string => {
  const each = amounts.map(
    ({ paymentMethod, amount }) => `${formatMoney(amount)} ${methodPlace[paymentMethod]}`,
  );
  return `: ${each.slice(0, -1).join(", ")} y ${each.at(-1)}`;
};

export const lateText = ({ count, amounts }: LateSales): string => {
  const total = formatMoney(sumBy(amounts, ({ amount }) => amount));
  const [only, ...others] = amounts;
  const where = others.length > 0 ? eachOf(amounts) : only ? ` ${methodPlace[only.paymentMethod]}` : "";
  return `${count === 1 ? "Llegó" : "Llegaron"} después ${countText(count, "venta")} por ${total}${where}.`;
};
