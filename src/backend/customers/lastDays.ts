// RF-CC-02, RF-CC-06: the last day each customer bought, on account or not, and the last one it paid to its account. One
// customer's, or every customer's.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";

type Db = Kysely<Database>;

export interface LastDays {
  bought: Map<string, string>;
  paid: Map<string, string>;
}

const boughtOf = (db: Db, customerId: string | null) =>
  db
    .selectFrom("sale")
    .select((eb) => ["customer_id", eb.fn.max("day").as("day")])
    .where("voided_at", "is", null)
    .where("customer_id", "is not", null)
    .$if(customerId !== null, (query) => query.where("customer_id", "=", customerId))
    .groupBy("customer_id")
    .$narrowType<{ customer_id: string }>()
    .execute();

const paidOf = (db: Db, customerId: string | null) =>
  db
    .selectFrom("account_payment")
    .select((eb) => ["customer_id", eb.fn.max("day").as("day")])
    .$if(customerId !== null, (query) => query.where("customer_id", "=", customerId))
    .groupBy("customer_id")
    .execute();

const byCustomer = (rows: { customer_id: string; day: string }[]): Map<string, string> =>
  new Map(rows.map(({ customer_id, day }) => [customer_id, day]));

export const lastDays = async (db: Db, customerId: string | null): Promise<LastDays> => {
  const [bought, paid] = await Promise.all([boughtOf(db, customerId), paidOf(db, customerId)]);
  return { bought: byCustomer(bought), paid: byCustomer(paid) };
};
