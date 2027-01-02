// CU-14: how a customer's account says its quantities and what is owed.
import { formatDecimal } from "@modules/es-ar/shared/formatDecimal";
import { countText } from "@modules/es-ar/shared/countText";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { paymentLook } from "@domain/PaymentPill/paymentLook";
import { unitLabel } from "@domain/StockLabel/unitLabel";
import { accountDebt } from "@shared/customers/accountDebt";
import { soldUnitOf } from "@shared/sell/soldUnitOf";
import { sumBy } from "@shared/arrays/sumBy";
import type {
  AccountLine,
  AccountProduct,
  CustomerAccount,
  CustomerFields,
  CustomerSummary,
} from "@shared/customers/types";

// «25 m», «4 un.»: in the unit it was sold in (RF-VE-18).
export const quantityText = (line: AccountLine, product: Pick<AccountProduct, "unit" | "content">): string =>
  `${formatDecimal(line.quantity)} ${unitLabel({ unit: soldUnitOf(line, product) })}`;

// «7 productos de 4 compras · la más vieja del 14/11», or that nothing is owed.
// The purchases come from the lines: without lines there are none.
export const debtNote = (account: CustomerAccount, purchases: { date: string }[]): string => {
  const [oldest] = purchases;
  return oldest
    ? `${countText(account.lines.length, "producto")} de ${countText(purchases.length, "compra")} · la más vieja del ${oldest.date}`
    : "No debe nada";
};

// «Factura A · CUIT 30-12345678-9», or «Factura B · Consumidor final».
export const invoiceText = ({ customer }: CustomerAccount): string =>
  customer.invoiceType === "A"
    ? `Factura A${customer.cuit ? ` · CUIT ${customer.cuit}` : ""}`
    : "Factura B · Consumidor final";

// What the lines cost the day they were taken.
export const takenTotal = (account: CustomerAccount): number =>
  sumBy(account.lines, (line) => line.takenPrice * line.quantity);

// RF-CC-04: what those lines cost more or less today, whatever was paid of them (RF-CC-05); to the peso.
export const riseText = (account: CustomerAccount, products: AccountProduct[]): string => {
  if (!account.lines.length) return "—";
  const rise = Math.round(accountDebt({ ...account, paidInPart: {} }, products) - takenTotal(account));
  if (rise === 0) return "El precio no cambió";
  return `${rise > 0 ? "Subió" : "Bajó"} ${formatMoney(Math.abs(rise))} por la lista nueva`;
};

// «28/11 · Transferencia» of the last payment, or that there was none.
export const lastPaymentText = (account: CustomerAccount): string => {
  const last = account.payments[0];
  return last ? `${last.date} · ${paymentLook[last.method].name}` : "Todavía no pagó";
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
