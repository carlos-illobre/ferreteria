// What every request handler finds in its context (ADR-0028): the database, the clock and, on the routes
// of routes.ts, who is asking (ADR-0031 §2).
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import type { Clock } from "./clock";

export interface AppEnv {
  Variables: {
    db: Kysely<Database>;
    clock: Clock;
    session: { userId: string; email: string; device: Database["session"]["device"] };
  };
}
