// The module's tables, as Kysely types (ADR-0053 §5), and the shape of its migrations. user_id is the host's user
// id, without a foreign key: the users table belongs to each application.
import type { Expression, Kysely } from "kysely";

export interface SigninTables {
  // The cookie token is never stored, only its hash. A computer's session is never locked: there unlocked_until
  // equals expires_at (RF-US-05, RF-US-09).
  session: {
    token_hash: string;
    user_id: string;
    device: "phone" | "computer";
    expires_at: string;
    unlocked_until: string;
    created_at: string;
    // RF-US-29: changes of power are allowed until then, in this session only; null: never confirmed.
    confirmed_until: string | null;
    // ADR-0050 §4: what names the session in the audit (an id of the host's, set when it starts; it opens nothing);
    // null only on a session older than the column. How it last confirmed who acts; null: never confirmed.
    ref: string | null;
    confirmed_with: "fingerprint" | "google" | null;
  };
  // The phone's passkeys (ADR-0031 §3): only the public key; the fingerprint never leaves the phone.
  passkey: {
    // The credential id, base64url.
    id: string;
    user_id: string;
    public_key: string;
    // The signature counter WebAuthn checks.
    counter: number;
    // The transports the authenticator declared, as a JSON array.
    transports: string;
    created_at: string;
  };
}

// A migration of the module: the host's migrator passes how its engine ends a CREATE TABLE (SQLite: STRICT;
// PostgreSQL: nothing), so the module writes no engine-specific SQL.
export interface SigninMigration {
  up: (db: Kysely<unknown>, tableEnd: Expression<unknown>) => Promise<void>;
}
