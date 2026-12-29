// RF-SC-12 (CU-25): what the list of what is kept on this device says of its sales.
import { countText } from "@modules/es-ar/shared/countText";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { paymentMethodNames } from "@shared/sell/paymentMethodNames";
import { shopTime } from "@shared/shopHours/shopTime";
import { closedAccountTexts } from "./closedAccountTexts";
import type { KeptHere, KeptSale } from "./keptHere";
import { unreadableTexts } from "./unreadableTexts";

export const keptListTexts = {
  subtitle: ({ sales, unreadable, closedAccount }: KeptHere): string => {
    const total = sales.reduce((sum, sale) => sum + sale.total, 0);
    return [
      ...(sales.length > 0 ? [countText(sales.length, "venta"), formatMoney(total)] : []),
      ...(unreadable.length > 0 ? [unreadableTexts(unreadable.length).count] : []),
      ...(closedAccount.length > 0 ? [closedAccountTexts(closedAccount.length).count] : []),
    ].join(" · ");
  },
  name: ({ at }: KeptSale): string => `Venta de las ${shopTime.clockOf(new Date(at))}`,
  detail: ({ products, paymentMethod }: KeptSale): string =>
    `${countText(products, "producto")} · ${paymentMethodNames[paymentMethod]}`,
};
