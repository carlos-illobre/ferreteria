// The table of the request-guard module (ADR-0054 §2) against the database the app's migrator leaves.
import { expect, it } from "vitest";
import type { IdempotencyTables } from "@modules/request-guard/server/tables";
import { columnKinds, type ColumnKinds } from "../columnKinds";

const expected: ColumnKinds<IdempotencyTables> = {
  idempotency: {
    user_id: "text",
    key: "text",
    request: "text null",
    status: "integer null",
    body: "text null",
    created_at: "text",
  },
};

it("ADR-0022 §6: the table of the saved answers of the actions matches the database the migrations leave", async () => {
  expect(await columnKinds(Object.keys(expected))).toEqual(expected);
});
