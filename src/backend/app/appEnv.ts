// What every request handler finds in its context (ADR-0028): the database, the clock, the folder of the
// stored files (ADR-0026 §6), where to record a metric (ADR-0024 §2) and, on the routes of routes.ts, who is
// asking (ADR-0031 §2). And how the request arrived (ADR-0043 §3): through the proxy's socket, which only the shared
// Caddy can open, or over TCP (development, tests) from that peer address; startServer sets it per connection.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import type { Clock } from "./clock";

export type Peer = { via: "socket" } | { via: "tcp"; address: string | undefined };

export interface AppEnv {
  Bindings: { peer?: Peer };
  Variables: {
    db: Kysely<Database>;
    clock: Clock;
    filesDir: string;
    // The body this request may still send (ADR-0043 §5): 100 KB unless saveFile raises it.
    maxBodyBytes: number;
    // A sample of an RNF-20 indicator for the hour in course (catalog.bytes on each import, time.photoRead).
    recordMetric: (name: string, value: number) => void;
    session: { userId: string; email: string; device: Database["session"]["device"] };
  };
}
