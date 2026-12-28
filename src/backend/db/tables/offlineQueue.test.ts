// The tables of the offline-queue module (ADR-0060 §3, §5) against the database the app's migrator leaves.
import { expect, it } from "vitest";
import type { OfflineQueueTables } from "@modules/offline-queue/server/tables";
import { columnKinds, type ColumnKinds } from "../columnKinds";

const expected: ColumnKinds<OfflineQueueTables> = {
  offline_key: {
    ...{ id: "text", user_id: "text", sign_in: "text", secret: "text", created_at: "text" },
    ...{ last_done_at: "text null", closed_at: "text null" },
  },
  offline_entry: {
    ...{ key_id: "text", position: "integer", operation_id: "text null", print: "text" },
    ...{ result: "text", answer: "text", arrived_at: "text" },
  },
  offline_review: {
    ...{ id: "text", user_id: "text", operation: "text", done_at: "text", is_exact: "integer" },
    ...{ reasons: "text", arrived_at: "text", decided_at: "text null", decision: "text null" },
  },
};

it("ADR-0022 §6: the tables of what is done without internet match the database the migrations leave", async () => {
  expect(await columnKinds(Object.keys(expected))).toEqual(expected);
});
