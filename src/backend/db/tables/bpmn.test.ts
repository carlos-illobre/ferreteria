// The tables of the bpmn module (ADR-0051 §5, ADR-0022 §6) against the database the app's migrator leaves.
import { expect, it } from "vitest";
import type { BpmnTables } from "@modules/bpmn/server/tables";
import { columnKinds, type ColumnKinds } from "../columnKinds";

const expected: ColumnKinds<BpmnTables> = {
  bpmn_diagram: {
    id: "text",
    name: "text",
    name_key: "text",
    description: "text",
    xml: "text",
    xml_bytes: "integer",
    xml_sha256: "text",
    elements: "integer",
    version: "integer",
    created_at: "text",
    updated_at: "text",
    updated_by: "text",
  },
  bpmn_diagram_version: {
    diagram_id: "text",
    version: "integer",
    xml: "text",
    xml_bytes: "integer",
    saved_at: "text",
    saved_by: "text",
  },
};

it("ADR-0022 §6: the tables of process diagrams match the database the migrations leave", async () => {
  expect(await columnKinds(Object.keys(expected))).toEqual(expected);
});
