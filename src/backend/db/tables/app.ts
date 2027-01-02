// Tables of the common backend: who may enter (ADR-0031 §1; their sessions are the sign-in module's, ADR-0053 §5),
// the record of the daily tasks (ADR-0037), the hourly metrics (ADR-0024 §2) and the server's starts and stops
// (ADR-0024 §3); the saved answers of the actions are the request-guard module's (ADR-0054 §2). Units in the
// column names (ADR-0023).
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
  // One row: the database's identifier and the file it was given to (ADR-0029 §4, app/databaseId.ts).
  database_id: {
    id: string;
    file_ref: string;
  };
  daily_run: {
    day: string;
    started_at: string;
  };
  // One row («clock», RNF-33, app/sureNow.ts): the server's clock and the machine's start and seconds when it was written,
  // and the seconds the clock had gone without a jump.
  sure_clock: {
    id: string;
    seen_at: string;
    boot_id: string;
    uptime_s: number;
    steady_s: number;
    // When it last jumped; null: never, as far as this database knows.
    jumped_at: string | null;
  };
  // One row per key of a service whose day of expiry is known (RF-CF-27, app/secretExpiry.ts), never the key.
  secret_expiry: {
    id: string;
    expires_at: string;
    // Its case in Anomalías: the same key loaded again is another one.
    case_id: string;
  };
  // One row («chain»): the last check of the activity's whole chain, and how many entries matched (RF-AU-13); the head
  // that check saw and the cut the app's own deletion left (S4 SRV-5), null until known.
  audit_chain_check: {
    id: string;
    checked_at: string;
    checked: number;
    head_seq: number | null;
    head_hash: string | null;
    cut_seq: number | null;
    cut_hash: string | null;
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
}
