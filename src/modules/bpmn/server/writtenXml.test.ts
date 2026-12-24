// What a save stores is read again before it is kept (S6 SRV-4, RF-PN-19): a drawing that writeBpmn would write in a
// way the reader refuses is never stored, so a diagram can always be opened again.
import { describe, expect, it, vi } from "vitest";
import { defaultBpmnLimits } from "../shared/bpmnLimits";
import { goodFiles } from "../shared/fileFixtures";
import { writtenXml } from "./writtenXml";

vi.mock("../shared/writeBpmn", () => ({ writeBpmn: () => "<bpmn:definitions/>" }));

describe("writtenXml", () => {
  it("S6 SRV-4 RF-PN-19: what would be written and cannot be read again is refused, not stored", async () => {
    const writing = writtenXml(
      { limits: defaultBpmnLimits, exporter: "Pruebas" },
      goodFiles["task.bpmn"] ?? "",
    );
    await expect(writing).rejects.toMatchObject({ status: 400 });
  });
});
