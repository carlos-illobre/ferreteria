// The tables of the access module (ADR-0047 §2, §7) against the database the app's migrator leaves.
import { expect, it } from "vitest";
import type { AccessTables } from "@modules/access/server/tables";
import { columnKinds, type ColumnKinds } from "../columnKinds";

const expected: ColumnKinds<AccessTables> = {
  role: {
    id: "text",
    name: "text",
    name_key: "text",
    description: "text",
    version: "integer",
    created_at: "text",
  },
  role_permission: { role_id: "text", permission: "text" },
  user_role: { user_id: "text", role_id: "text" },
};

it("ADR-0022 §6: the tables of roles and permissions match the database the migrations leave", async () => {
  expect(await columnKinds(Object.keys(expected))).toEqual(expected);
});
