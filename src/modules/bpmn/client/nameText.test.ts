// RF-PN-05: the text box starts with the element's name, or the annotation's text.
import { describe, expect, it } from "vitest";
import { pooledProcess } from "./editorFixtures";
import { nameText } from "./nameText";
import { rename } from "./rename";

const model = rename(rename(pooledProcess(), "Task", "Cobrar"), "Flow_a", "Sí");

describe("nameText (RF-PN-05)", () => {
  it.each([
    { id: "Task", text: "Cobrar" },
    { id: "Flow_a", text: "Sí" },
    { id: "Pool", text: "Local" },
    { id: "Lane_b", text: "Depósito" },
    { id: "Note", text: "Revisar" },
    { id: "Link", text: null },
  ])("of $id", ({ id, text }) => {
    expect(nameText(model, id)).toBe(text);
  });
});
