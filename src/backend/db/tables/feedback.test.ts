// The tables of Sugerencias against the database the migrations leave (ADR-0022 §6).
import { expect, it } from "vitest";
import { columnKinds, type ColumnKinds } from "../columnKinds";
import type { FeedbackTables } from "./feedback";

const expected: ColumnKinds<FeedbackTables> = {
  feedback_report: {
    id: "text",
    kind: "text",
    state: "text",
    message: "text",
    from_title: "text",
    from_path: "text null",
    user_id: "text",
    created_at: "text",
  },
  feedback_shot: { report_id: "text", position: "integer", name: "text", file_hash: "text" },
  feedback_comment: {
    id: "text",
    report_id: "text",
    user_id: "text",
    text: "text",
    created_at: "text",
    edited_at: "text null",
    turn: "integer",
  },
  feedback_edit: {
    report_id: "text",
    version: "integer",
    original_kind: "text",
    original_message: "text",
    user_id: "text",
    edited_at: "text",
    turn: "integer",
  },
  feedback_seen: { report_id: "text", user_id: "text", turn: "integer" },
};

it("ADR-0022 §6: the tables of Sugerencias match the database the migrations leave", async () => {
  expect(await columnKinds(Object.keys(expected))).toEqual(expected);
});
