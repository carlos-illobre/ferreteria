// CU-14 RF-CC-01..07 ADR-0026: Clientes and Cliente against the backend (ADR-0028); mocks/api.ts has the same
// exports. A logo goes up first, shrunk to WebP; the customer then names it.
import { http } from "@lib/http/http";
import { dataImage } from "@lib/image/dataImage";
import { imageSizes } from "@lib/image/imageSizes";
import { shrinkImage } from "@lib/image/shrinkImage";
import type {
  AccountPaymentMethod,
  CustomerAccount,
  CustomerData,
  CustomerFields,
  CustomerSent,
  CustomersData,
  CustomerSummary,
} from "@shared/customers/types";

export const getCustomersData = (): Promise<CustomersData> => http.get("/api/customers/customers");

// null when there is no such customer.
export const getCustomerData = (id: string): Promise<CustomerData | null> =>
  http.get(`/api/customers/customer/${encodeURIComponent(id)}`);

// ADR-0026 §1, §3: a logo just picked (a data: address) is shrunk; one already on the server goes up again, so
// «Deshacer» brings back a logo whose file was deleted (the same content keeps its name).
const logoFileOf = async (logoUrl: string | null): Promise<string | null> => {
  if (logoUrl === null) return null;
  const logo = logoUrl.startsWith("data:")
    ? await shrinkImage(dataImage(logoUrl), imageSizes.logo)
    : await (await fetch(logoUrl)).blob();
  return (await http.upload<{ file: string }>("/api/customers/logo", logo)).file;
};

const sentOf = async ({ logoUrl, ...fields }: CustomerFields): Promise<CustomerSent> => ({
  ...fields,
  logo: await logoFileOf(logoUrl),
});

// RF-CC-01: «Reintentar» sends it again with the same key.
export const saveCustomer = async (fields: CustomerFields, key: string): Promise<CustomerSummary> =>
  http.post("/api/customers/add", await sentOf(fields), key);

// RNF-08: «Deshacer» of a new customer.
export const deleteCustomer = (customerId: string, key: string): Promise<unknown> =>
  http.post("/api/customers/remove", { customerId }, key);

// RF-CC-01: its details, or the ones before («Deshacer»).
export const saveCustomerDetails = async (
  customerId: string,
  fields: CustomerFields,
): Promise<CustomerAccount> => http.post("/api/customers/save", { customerId, ...(await sentOf(fields)) });

// RF-CC-06.
export const saveBlocked = (customerId: string, isBlocked: boolean): Promise<CustomerAccount> =>
  http.post("/api/customers/block", { customerId, isBlocked });

// RF-CC-03, RF-CC-05, ADR-0027 §3: sent 5 s after «Cobrar»; «Reintentar» sends it again with the same key.
export const savePayment = (
  customerId: string,
  pay: { amount: number; method: AccountPaymentMethod },
  key: string,
): Promise<CustomerAccount> => http.post("/api/customers/charge", { customerId, ...pay }, key);
