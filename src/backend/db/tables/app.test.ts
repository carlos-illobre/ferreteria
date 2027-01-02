// The common backend tables against the database the migrations leave (ADR-0022 §6).
import { expect, it } from "vitest";
import { columnKinds, type ColumnKinds } from "../columnKinds";
import type { AppTables } from "./app";

const expected: ColumnKinds<AppTables> = {
  authorized_user: {
    id: "text",
    email: "text",
    name: "text null",
    created_at: "text",
    last_seen_at: "text null",
    removed_at: "text null",
  },
  database_id: { id: "text", file_ref: "text" },
  daily_run: { day: "text", started_at: "text" },
  sure_clock: {
    id: "text",
    seen_at: "text",
    boot_id: "text",
    uptime_s: "integer",
    steady_s: "integer",
    jumped_at: "text null",
  },
  secret_expiry: { id: "text", expires_at: "text", case_id: "text" },
  audit_chain_check: {
    id: "text",
    checked_at: "text",
    checked: "integer",
    head_seq: "integer null",
    head_hash: "text null",
    cut_seq: "integer null",
    cut_hash: "text null",
  },
  metric_hour: {
    name: "text",
    hour: "text",
    count: "integer",
    sum: "integer",
    max: "integer",
    buckets: "text",
  },
  server_run: { id: "text", started_at: "text", last_request_at: "text", stopped_at: "text null" },
};

it("ADR-0022 §6: the app tables match the database the migrations leave", async () => {
  expect(await columnKinds(Object.keys(expected))).toEqual(expected);
});
