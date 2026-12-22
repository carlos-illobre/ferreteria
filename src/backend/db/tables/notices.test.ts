// The table of the notices module (ADR-0056 §2, ADR-0047 §9) against the database the app's migrator leaves.
import { expect, it } from "vitest";
import type { NoticesTables } from "@modules/notices/server/tables";
import { columnKinds, type ColumnKinds } from "../columnKinds";

const expected: ColumnKinds<NoticesTables> = {
  permission_notice: { id: "text", kind: "text", params: "text", created_at: "text" },
};

it("ADR-0022 §6: the table of the notices by permission matches the database the migrations leave", async () => {
  expect(await columnKinds(Object.keys(expected))).toEqual(expected);
});
