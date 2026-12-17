// The invented data of Administración (CU-01 RF-US-01) for `pnpm dev:full` and the end-to-end tests: when the
// second and third common users were last seen; the first one is the session's. The parameters keep their
// initial values.
import type { Kysely } from "kysely";
import type { Database } from "../schema";
import { commonIds } from "./commonIds";

const hoursBefore = (clock: Date, hours: number): string =>
  new Date(clock.getTime() - hours * 60 * 60 * 1000).toISOString();

export const seed = async (db: Kysely<Database>, clock: Date): Promise<void> => {
  const [, second, third] = commonIds.users;
  await db
    .updateTable("authorized_user")
    .set({ last_seen_at: hoursBefore(clock, 20) })
    .where("id", "=", second)
    .execute();
  await db
    .updateTable("authorized_user")
    .set({ last_seen_at: hoursBefore(clock, 3) })
    .where("id", "=", third)
    .execute();
};
