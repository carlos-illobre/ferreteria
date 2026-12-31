// CU-14 RF-CC-01..07 ADR-0026: Clientes and Cliente against the backend (ADR-0028); mocks/api.ts has the same
// exports. A new customer: domain/NewCustomer.
import { http } from "@lib/http/http";
import { customerSentOf } from "@domain/NewCustomer/newCustomerApi";
import type {
  AccountPaymentMethod,
  CustomerAccount,
  CustomerData,
  CustomerFields,
  CustomersData,
} from "@shared/customers/types";

export const getCustomersData = (): Promise<CustomersData> => http.get("/api/customers/customers");

// null when there is no such customer.
export const getCustomerData = (id: string): Promise<CustomerData | null> =>
  http.get(`/api/customers/customer/${encodeURIComponent(id)}`);

// RF-CC-01: its details, or the ones before («Deshacer»).
export const saveCustomerDetails = async (
  customerId: string,
  fields: CustomerFields,
  key: string,
): Promise<CustomerAccount> =>
  http.post("/api/customers/save", { customerId, ...(await customerSentOf(fields)) }, key);

// RF-CC-06, K-2: «Reintentar» sends it with the same key: done already, it is not done again over what somebody changed since.
export const saveBlocked = (customerId: string, isBlocked: boolean, key: string): Promise<CustomerAccount> =>
  http.post("/api/customers/block", { customerId, isBlocked }, key);

// RF-CC-03, RF-CC-05, ADR-0027 §3: sent 5 s after «Cobrar»; «Reintentar» sends it again with the same key.
export const savePayment = (
  customerId: string,
  pay: { amount: number; method: AccountPaymentMethod },
  key: string,
): Promise<CustomerAccount> => http.post("/api/customers/charge", { customerId, ...pay }, key);
