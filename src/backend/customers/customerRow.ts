// CU-14, RF-CC-01, RF-VE-03: what the customer table keeps of the fields the seller typed: the CUIT only with
// invoice A.
import type { Database } from "@backend/db/schema";
import type { CustomerSent } from "@shared/customers/types";

export type CustomerColumns = Pick<
  Database["customer"],
  "name" | "description" | "logo_hash" | "invoice_type" | "cuit" | "can_use_account"
>;

export const customerRow = (customer: CustomerSent, logoHash: string | null): CustomerColumns => ({
  name: customer.name,
  description: customer.description,
  logo_hash: logoHash,
  invoice_type: customer.invoiceType,
  cuit: customer.invoiceType === "A" ? customer.cuit : null,
  can_use_account: customer.canUseAccount ? 1 : 0,
});
