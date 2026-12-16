// The tables of Ingreso against the database the migrations leave (ADR-0022 §6).
import { expect, it } from "vitest";
import { columnKinds, type ColumnKinds } from "../columnKinds";
import type { LoginTables } from "./login";

const expected: ColumnKinds<LoginTables> = {
  passkey: {
    id: "text",
    user_id: "text",
    public_key: "text",
    counter: "integer",
    transports: "text",
    created_at: "text",
  },
  login_code: {
    id: "text",
    secret_hash: "text",
    user_id: "text null",
    expires_at: "text",
    created_at: "text",
  },
};

it("ADR-0022 §6: tables of Ingreso match the database the migrations leave", async () => {
  expect(await columnKinds(Object.keys(expected))).toEqual(expected);
});
