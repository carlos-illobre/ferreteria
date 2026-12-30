// CU-09 RF-VE-15: what the window that asks before charging shows: how it is paid, the invoice, the customer and what the sale
// has in it; a quantity that is not one, by its product.
import { countText } from "@modules/es-ar/shared/countText";
import { formatDecimal } from "@modules/es-ar/shared/formatDecimal";
import { unitLabel } from "@domain/StockLabel/unitLabel";
import { sumBy } from "@shared/arrays/sumBy";
import type { SaleLine } from "@shared/sell/types";
import type { Sell } from "../createSell";

const counted = { many: "unidades", hasThousands: true };

// «3 productos · 14 unidades»: the units only when they are not as many as the products. A metre or a kilo is no unit.
const howMany = (sell: Sell, lines: SaleLine[]): string => {
  const products = countText(lines.length, "producto");
  const whole = lines.filter((line) => sell.productOf(line).unit === null);
  const units = sumBy(whole, ({ quantity }) => quantity);
  return units > whole.length ? `${products} · ${countText(units, "unidad", counted)}` : products;
};

export const chargeFacts = (sell: Sell): [string, string][] => {
  const lines = sell.lines.value;
  return [
    ["Cómo paga", sell.payment.value.name],
    ["Factura", sell.invoice.value],
    ["Cliente", sell.customer.value?.name ?? "De mostrador"],
    ["Lleva", howMany(sell, lines)],
    ...lines
      .filter(({ quantity }) => quantity > 1)
      .map((line): [string, string] => {
        const product = sell.productOf(line);
        return [product.name, `${formatDecimal(line.quantity)} ${unitLabel(product)}`];
      }),
  ];
};
