// The tables of Configuración against the database the migrations leave (ADR-0022 §6).
import { expect, it } from "vitest";
import { columnKinds, type ColumnKinds } from "../columnKinds";
import type { SettingsTables } from "./settings";

const expected: ColumnKinds<SettingsTables> = {
  user_preference: {
    user_id: "text",
    is_motion_on: "integer",
    palette: "text",
    color_mode: "text null",
    updated_at: "text",
    is_large_text: "integer null",
  },
  user_charge_ask: { user_id: "text", is_on: "integer", updated_at: "text" },
  user_offline: { user_id: "text", is_on_computer: "integer", updated_at: "text" },
  user_shortcut: { user_id: "text", action: "text", keys: "text null", updated_at: "text" },
};

it("ADR-0022 §6: the tables of Configuración match the database the migrations leave", async () => {
  expect(await columnKinds(Object.keys(expected))).toEqual(expected);
});
