// CU-15 RF-CO-04
import type { JSX } from "preact";
import { Tile } from "@modules/ui-kit/client/ui/index";
import type { InvoiceState } from "@shared/invoices/types";

// Red when overdue; on the phone list, grey when paid (the desktop row fades instead).
export const InvoiceTile = ({ state, isPhone }: { state: InvoiceState; isPhone: boolean }): JSX.Element => {
  if (state === "late") return <Tile icon="receipt-text" tone="danger" />;
  return <Tile icon="receipt-text" tone={isPhone && state === "paid" ? "muted" : "brand"} />;
};
