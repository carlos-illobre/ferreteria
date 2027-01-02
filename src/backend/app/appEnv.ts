// What every request handler finds in its context (ADR-0028): the database, the clock, the folder of the
// stored files (ADR-0026 §6), where to record a metric (ADR-0024 §2) and, on the routes of routes.ts, who is
// asking (ADR-0031 §2) and what they may do (ADR-0047 §3). And how the request arrived (ADR-0043 §3): through the
// web server's socket, which nobody else can open, or over TCP from that peer address, and which proxies are trusted (ADR-0068 §4);
// startServer sets it per connection.
import type { Kysely } from "kysely";
import type { PermissionId } from "@modules/access/shared/types";
import type { AuditReason } from "@modules/audit/shared/types";
import type { RequestGuardEnv } from "@modules/request-guard/server/bodyLimit";
import type { LiveBindings } from "@modules/request-guard/server/liveAnswer";
import type { SignedInSession } from "@modules/signin/server/signinSetup";
import type { Database } from "@backend/db/schema";
import type { Clock } from "./clock";
import type { IsTrustedProxy } from "./trustedProxies";

export type Peer = { via: "socket" } | { via: "tcp"; address: string | undefined };

export interface AppEnv {
  // tell: whoever asked sees the answer being made (request-guard's liveAnswer).
  Bindings: { peer?: Peer; isTrustedProxy?: IsTrustedProxy } & LiveBindings;
  // With the request-guard module's (ADR-0054 §2): the body this request may still send (ADR-0043 §5), 100 KB
  // unless saveFile raises it.
  Variables: RequestGuardEnv["Variables"] & {
    db: Kysely<Database>;
    clock: Clock;
    filesDir: string;
    // A sample of an RNF-20 indicator for the hour in course (catalog.bytes on each import, time.photoRead).
    recordMetric: (name: string, value: number) => void;
    // When the action was done, as the server knows it, for the audit (RF-SC-19); without it, the device's Acted-At.
    actedAt?: string;
    // Without a session, somebody ends what another one allowed before with theirs (an employee's phone, ADR-0063 §1): why that one could, for the audit, which writes it in
    // their name without the address, which is not theirs.
    allowedBefore?: readonly AuditReason[];
    // The sign-in module's (ADR-0053 §2); isConfirmed: the session proved who acts a moment ago, so it may make
    // changes of power (RF-US-29).
    session: SignedInSession;
    // What the user may do on this request, read by the route's allow guard (ADR-0047 §3, RF-US-24); on an action,
    // without the permissions that wait for a confirmation (§8).
    permissions: ReadonlySet<PermissionId>;
    // Also those that wait: only to tell what the user may know of (viewerOf), never to let an action through.
    heldPermissions: ReadonlySet<PermissionId>;
  };
}
