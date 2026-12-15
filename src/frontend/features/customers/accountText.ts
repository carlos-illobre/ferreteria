import { formatDecimal } from "@lib/format/formatDecimal";
import { formatMoney } from "@lib/format/formatMoney";
import type {
  AccountLine,
  AccountPaymentMethod,
  CustomerAccount,
  CustomerFields,
  CustomerSummary,
} from "@shared/customers/types";
import type { Product } from "@shared/sell/types";

// The names of the ways a customer pays the account (docs/ux/maqueta customer.html payBody).
export const methodNames: Record<AccountPaymentMethod, string> = {
  cash: "Efectivo",
  mp: "Mercado Pago",
  transfer: "Transferencia",
};

// «25 m», «4 un.» (docs/ux/maqueta customer.html qty).
export const quantityText = (line: AccountLine, product: Product): string =>
  `${formatDecimal(line.quantity)} ${product.unit ?? "un."}`;

// «7 productos de 4 compras · la más vieja del 14/11», or that nothing is owed.
export const debtNote = (account: CustomerAccount, purchases: { date: string }[]): string =>
  account.lines.length
    ? `${account.lines.length} productos de ${purchases.length} compras · la más vieja del ${purchases[0]?.date ?? ""}`
    : "No debe nada";

// «Factura A · CUIT 30-12345678-9», or «Factura B · Consumidor final».
export const invoiceText = ({ customer }: CustomerAccount): string =>
  customer.invoiceType === "A"
    ? `Factura A${customer.cuit ? ` · CUIT ${customer.cuit}` : ""}`
    : "Factura B · Consumidor final";

// What the lines cost the day they were taken.
export const takenTotal = (account: CustomerAccount): number =>
  account.lines.reduce((sum, line) => sum + line.takenPrice * line.quantity, 0);

// «28/11 · Transferencia» of the last payment, or that there was none.
export const lastPaymentText = (account: CustomerAccount): string => {
  const last = account.payments[0];
  return last ? `${last.date} · ${methodNames[last.method]}` : "Todavía no pagó";
};

export const lastPaymentAmount = (account: CustomerAccount): string =>
  account.payments[0] ? formatMoney(account.payments[0].amount) : "—";

// What the customer's form edits of a customer.
export const fieldsOf = (customer: CustomerSummary): CustomerFields => ({
  name: customer.name,
  description: customer.description,
  logoUrl: customer.logoUrl,
  invoiceType: customer.invoiceType,
  cuit: customer.cuit,
  canUseAccount: customer.canUseAccount,
});
