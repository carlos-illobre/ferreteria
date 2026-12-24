// CU-15 RF-CO-04 RNF-06
import type { JSX } from "preact";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { List, ListItem } from "@modules/ui-kit/client/ui/index";
import type { SupplierInvoice } from "@shared/invoices/types";
import { dueText } from "../dueText";
import { useInvoices } from "../useInvoices";
import { InvoiceTile } from "./InvoiceTile";

// One row per invoice; tapping one to be paid opens it, to mark it paid (RNF-06).
export const InvoicesPhoneList = ({ shown }: { shown: SupplierInvoice[] }): JSX.Element => {
  const invoices = useInvoices();
  const { today } = invoices.data;
  return (
    <List>
      {shown.map((invoice) => {
        const state = invoices.stateOf(invoice);
        return (
          <ListItem
            key={invoice.id}
            viewItem={invoice.id}
            lead={<InvoiceTile state={state} isPhone />}
            end={<span class={`${text.row} ${text.num}`}>{formatMoney(invoice.total)}</span>}
            onClick={() => state !== "paid" && (invoices.opened.value = { id: invoice.id, hasIcon: false })}
          >
            <span class={text.row}>{invoice.supplier}</span>
            <span class={text.quieter}>{dueText(invoice, today)}</span>
          </ListItem>
        );
      })}
    </List>
  );
};
