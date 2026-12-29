// CU-14: one customer's account after an action changed it, and the answer when there is no such customer.
import type { Kysely } from "kysely";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { Database } from "@backend/db/schema";
import type { CustomerAccount, CustomerData } from "@shared/customers/types";
import { customerScreen } from "./customerScreen";

export const customerNotFound = (): ApiError =>
  new ApiError(404, "customer_not_found", "The customer does not exist.");

// The caller already knows the customer exists.
export const readAccount = async (db: Kysely<Database>, now: Date, id: string): Promise<CustomerAccount> =>
  ((await customerScreen(db, now, id)) as CustomerData).account;
