// CU-10 RF-VE-05 RF-VE-08 RF-VE-12
import type { JSX } from "preact";
import { formatMoney } from "@lib/format/formatMoney";
import { List, ListItem, Tile } from "@lib/ui/index";
import { paymentLook } from "@domain/PaymentPill/paymentLook";
import type { DaySale } from "@shared/sales/types";
import { methodNames } from "../methodNames";
import { useSales } from "../useSales";
import text from "./salesText.module.css";

// «18:42 · Efectivo», «Efectivo · Anulada», «Efectivo · En papel».
const detailOf = (sale: DaySale): string =>
  [sale.time, methodNames[sale.paymentMethod], sale.voidNote && "Anulada", !sale.time && "En papel"]
    .filter(Boolean)
    .join(" · ");

// The day's sales as a list; a tap opens the sale (sales.html renderPhone).
export const PhoneSaleList = (): JSX.Element => {
  const { shown, listKey, layer } = useSales();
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
          <span class={text.quieter}>{detailOf(sale)}</span>
        </ListItem>
      ))}
    </List>
  );
};
