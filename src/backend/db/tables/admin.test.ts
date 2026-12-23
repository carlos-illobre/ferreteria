// The tables of Administración against the database the migrations leave (ADR-0022 §6, ADR-0049 §4).
import { expect, it } from "vitest";
import { columnKinds, type ColumnKinds } from "../columnKinds";
import type { AdminTables } from "./admin";

const expected: ColumnKinds<AdminTables> = {
  public_setting: { id: "text", value: "text", updated_at: "text" },
};

it("ADR-0022 §6: the tables of Administración match the database the migrations leave", async () => {
  expect(await columnKinds(Object.keys(expected))).toEqual(expected);
});
