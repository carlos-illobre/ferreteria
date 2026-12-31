// CU-14 CU-09 RF-CC-01 ADR-0026: a customer added in Clientes or from the sale in progress, against the backend (ADR-0028). A
// logo goes up first, shrunk to WebP; the customer then names it. Mocks mode puts mocks/newCustomerApi.ts in its place.
import { http } from "@lib/http/http";
import { dataImage } from "@lib/image/dataImage";
import { imageSizes } from "@lib/image/imageSizes";
import { shrinkImage } from "@lib/image/shrinkImage";
import type { CustomerFields, CustomerSent, CustomerSummary } from "@shared/customers/types";

// ADR-0026 §1, §3: a logo just picked (a data: address) is shrunk; one already on the server goes up again, so
// «Deshacer» brings back a logo whose file was deleted (the same content keeps its name).
const logoFileOf = async (logoUrl: string | null): Promise<string | null> => {
  if (logoUrl === null) return null;
  const logo = logoUrl.startsWith("data:")
    ? await shrinkImage(dataImage(logoUrl), imageSizes.logo)
    : await (await fetch(logoUrl)).blob();
  return (await http.upload<{ file: string }>("/api/customers/logo", logo)).file;
};

export const customerSentOf = async ({ logoUrl, ...fields }: CustomerFields): Promise<CustomerSent> => ({
  ...fields,
  logo: await logoFileOf(logoUrl),
});

// RF-CC-01: «Reintentar» sends it again with the same key.
export const saveCustomer = async (fields: CustomerFields, key: string): Promise<CustomerSummary> =>
  http.post("/api/customers/add", await customerSentOf(fields), key);

// RNF-08: «Deshacer» of a new customer.
export const deleteCustomer = (customerId: string, key: string): Promise<unknown> =>
  http.post("/api/customers/remove", { customerId }, key);
