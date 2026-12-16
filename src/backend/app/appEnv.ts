// What every request handler finds in its context (ADR-0028): the database, the clock, the folder of the
// stored files (ADR-0026 §6) and, on the routes of routes.ts, who is asking (ADR-0031 §2).
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import type { Clock } from "./clock";

export interface AppEnv {
  Variables: {
    db: Kysely<Database>;
    clock: Clock;
    filesDir: string;
    // The body this request may still send (ADR-0043 §5): 100 KB unless saveFile raises it.
    maxBodyBytes: number;
    session: { userId: string; email: string; device: Database["session"]["device"] };
  };
}
