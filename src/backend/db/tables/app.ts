// Tables of the common backend: who may enter and their sessions (ADR-0031 §1–2), saved answers of the
// actions (ADR-0028 §6) and the record of the daily tasks (ADR-0037). Units in the column names (ADR-0023).
export interface AppTables {
  authorized_user: {
    id: string;
    email: string;
    created_at: string;
  };
  // The cookie token is never stored, only its hash. A computer's session is never locked: there
  // unlocked_until equals expires_at (RF-US-05, RF-US-09).
  session: {
    token_hash: string;
    user_id: string;
    device: "phone" | "computer";
    expires_at: string;
    unlocked_until: string;
    created_at: string;
  };
  // status and body stay null while the first request with the key is still running.
  idempotency: {
    user_id: string;
    key: string;
    status: number | null;
    body: string | null;
    created_at: string;
  };
  daily_run: {
    day: string;
    started_at: string;
  };
}
