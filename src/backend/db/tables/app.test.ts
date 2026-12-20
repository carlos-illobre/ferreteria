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
  session: {
    token_hash: "text",
    user_id: "text",
    device: "text",
    expires_at: "text",
    unlocked_until: "text",
    created_at: "text",
    confirmed_until: "text null",
  },
  idempotency: {
    user_id: "text",
    key: "text",
    request: "text null",
    status: "integer null",
    body: "text null",
    created_at: "text",
  },
  daily_run: { day: "text", started_at: "text" },
  metric_hour: {
    name: "text",
    hour: "text",
    count: "integer",
    sum: "integer",
    max: "integer",
    buckets: "text",
  },
  server_run: { id: "text", started_at: "text", last_request_at: "text", stopped_at: "text null" },
  permission_notice: { id: "text", kind: "text", params: "text", created_at: "text" },
};

it("ADR-0022 §6: the app tables match the database the migrations leave", async () => {
  expect(await columnKinds(Object.keys(expected))).toEqual(expected);
});
