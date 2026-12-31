// The tables of the reading with AI against the database the migrations leave (ADR-0022 §6).
import { expect, it } from "vitest";
import { columnKinds, type ColumnKinds } from "../columnKinds";
import type { ReadingTables } from "./reading";

const expected: ColumnKinds<ReadingTables> = {
  ai_reading: {
    id: "text",
    kind: "text",
    file_hash: "text null",
    bytes: "integer",
    duration_ms: "integer",
    cost_usd_e6: "integer",
    is_corrected: "integer",
    created_at: "text",
    day: "text",
  },
  ai_attempt: {
    ...{
      id: "text",
      photo_key: "text",
      provider: "text",
      model: "text",
      plan: "text",
      kind: "text",
      outcome: "text",
    },
    ...{ is_automatic: "integer", duration_ms: "integer", input_tokens: "integer", output_tokens: "integer" },
    ...{ cost_usd_e6: "integer", ended: "text null", created_at: "text" },
  },
  ai_example: { id: "text", kind: "text", answer: "text null", created_at: "text" },
};

it("ADR-0022 §6: the tables of the reading with AI match the database the migrations leave", async () => {
  expect(await columnKinds(Object.keys(expected))).toEqual(expected);
});
