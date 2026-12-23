// RF-PN-05, RF-PN-16: over the chosen element the editor shows its text box while its name is written, otherwise its
// buttons (with a lane's handle); nothing during a drag or with nothing chosen.
import { describe, expect, it } from "vitest";
import { openCanvas } from "./canvasFixtures";
import { chosenTools } from "./chosenTools";
import { pooledProcess } from "./editorFixtures";

const model = pooledProcess();
const tools = (patch: Parameters<typeof openCanvas>[1]) => chosenTools(model, openCanvas(model, patch));

describe("chosenTools (RF-PN-16)", () => {
  it("shows the buttons of a node", () => {
    expect(tools({ selected: ["Task"] })).toEqual({
      kind: "pad",
      id: "Task",
      box: { x: 200, y: 60, width: 100, height: 80 },
      actions: ["task", "exclusive", "end", "connect", "rename", "remove"],
      lane: null,
    });
  });

  it("adds a lane's handle", () => {
    expect(tools({ selected: ["Lane_a"] })).toMatchObject({ lane: { x: 30, y: 0, width: 570, height: 150 } });
  });

  it("shows the text box with the text it starts from", () => {
    expect(tools({ selected: ["Task"], naming: "Note" })).toEqual({
      kind: "name",
      id: "Note",
      box: { x: 450, y: 180, width: 100, height: 40 },
      text: "Revisar",
    });
    expect(tools({ naming: "Link" })).toBeNull();
  });

  it("shows nothing during a drag, with nothing chosen, or for what is not there", () => {
    expect(
      tools({
        selected: ["Task"],
        drag: { kind: "pan", from: { x: 0, y: 0 }, start: { x: 0, y: 0, scale: 1 } },
      }),
    ).toBeNull();
    expect(tools({})).toBeNull();
    expect(tools({ selected: ["Gone"] })).toBeNull();
  });
});
