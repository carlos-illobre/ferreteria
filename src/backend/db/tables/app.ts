// Tables of the common backend: who may enter and their sessions (ADR-0031 §1–2), saved answers of the
// actions (ADR-0028 §6), the record of the daily tasks (ADR-0037), the hourly metrics (ADR-0024 §2), the
// server's starts and stops (ADR-0024 §3) and the notices by permission (ADR-0047 §9). Units in the column names
// (ADR-0023).
export interface AppTables {
  // A removed user keeps its row, so what it did still says who (ADR-0023 §6); it can no longer sign in.
  authorized_user: {
    id: string;
    email: string;
    // Its Google profile's name, from the last sign-in with Google (RF-US-28); null until then.
    name: string | null;
    created_at: string;
    // «Hoy, 09:02» in Administración; null: never signed in.
    last_seen_at: string | null;
    removed_at: string | null;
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
    // RF-US-29: changes of power are allowed until then, in this session only; null: never confirmed.
    confirmed_until: string | null;
  };
  // status and body stay null while the first request with the key is still running. request is the method and
  // path the key was used for («POST /api/sell/sell»); null only in answers saved before it was kept.
  idempotency: {
    user_id: string;
    key: string;
    request: string | null;
    status: number | null;
    body: string | null;
    created_at: string;
  };
  daily_run: {
    day: string;
    started_at: string;
  };
  // One row per indicator and hour, written with the first request of the next one (ADR-0024 §2). Units by
  // indicator (RNF-20): milliseconds, bytes or a count; the CPU ones in microseconds and storage.used in
  // hundredths of a percent of the disk. time.server is one name per route: «time.server GET /api/sell/sell».
  metric_hour: {
    name: string;
    // The hour in UTC, «2026-12-16T15».
    hour: string;
    count: number;
    sum: number;
    max: number;
    // The fixed buckets of the histogram, as a JSON array of counts.
    buckets: string;
  };
  // A run without stopped_at that is not the last one crashed (ADR-0024 §3).
  server_run: {
    id: string;
    started_at: string;
    // Kept to the minute, so a crash is measured from it.
    last_request_at: string;
    stopped_at: string | null;
  };
  // Avisos por permiso: who sees it and where comes from its kind (@shared/notices/noticeKinds); it shows until it
  // is noticeDays old.
  permission_notice: {
    id: string;
    kind: string;
    // The kind's plain-text parameters, as JSON; never an email.
    params: string;
    created_at: string;
  };
}
