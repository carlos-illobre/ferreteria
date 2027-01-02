// CU-10 RF-VE-05 RF-VE-08 RF-VE-12
import type { JSX } from "preact";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { List, ListItem, Tile } from "@modules/ui-kit/client/ui/index";
import { paymentLook } from "@domain/PaymentPill/paymentLook";
import type { DaySale } from "@shared/sales/types";
import { useSales } from "../useSales";
import text from "@modules/ui-kit/client/theme/text.module.css";

// «18:42 · Efectivo», «Efectivo · Anulada», «Efectivo · En papel»; RF-VE-20: with who sold, when more than one did.
const detailOf = (sale: DaySale, hasSellers: boolean): string =>
  [
    ...[sale.time, paymentLook[sale.paymentMethod].name, hasSellers && sale.seller?.name],
    ...[sale.voidNote && "Anulada", !sale.time && "En papel"],
  ]
    .filter(Boolean)
    .join(" · ");

// The day's sales as a list; a tap opens the sale.
export const PhoneSaleList = (): JSX.Element => {
  const { shown, listKey, layer, sellers } = useSales();
  return (
    <List key={listKey.value}>
      {shown.value.map((sale) => (
        <ListItem
          key={sale.id}
          lead={<Tile icon={paymentLook[sale.paymentMethod].icon} tone={sale.voidNote ? "muted" : "brand"} />}
          end={
            <span class={`${text.row} ${text.num} ${sale.voidNote ? text.strike : ""}`}>
              {formatMoney(sale.total)}
            </span>
          }
          onClick={() => (layer.value = { kind: "sale", saleId: sale.id })}
        >
          <span class={text.row}>{sale.summary}</span>
          <span class={text.quieter}>{detailOf(sale, sellers.value.length > 0)}</span>
        </ListItem>
      ))}
    </List>
  );
};
