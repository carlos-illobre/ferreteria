// RF-PN-05, CU-22 step 4: writing names. They keep what checkModel accepts (RNF-30, RF-PN-19), and an event's or a
// gateway's name goes under its shape (ADR-0051 §3).
import { describe, expect, it } from "vitest";
import type { BpmnModel } from "../shared/types";
import { expectValid, pooledProcess } from "./editorFixtures";
import { rename } from "./rename";

const textOf = (model: BpmnModel, id: string): string | undefined =>
  [
    ...model.nodes,
    ...model.flows,
    ...model.participants,
    ...model.participants.flatMap(({ lanes }) => lanes),
  ].find((each) => each.id === id)?.name ?? model.annotations.find((note) => note.id === id)?.text;

describe("rename (RF-PN-05)", () => {
  it.each([
    { what: "a task", id: "Task" },
    { what: "a flow", id: "Flow_a" },
    { what: "the participant", id: "Pool" },
    { what: "a lane", id: "Lane_b" },
    { what: "an annotation", id: "Note" },
  ])("writes the name of $what, sharing the rest", ({ id }) => {
    const model = pooledProcess();
    const renamed = rename(model, id, "  Cobrar  ");
    expect(textOf(renamed, id)).toBe("Cobrar");
    expect(Object.values(renamed).filter((part, at) => part !== Object.values(model)[at])).toHaveLength(1);
    expectValid(renamed);
  });

  it("puts an event's name under it, in the box its lines take, and a task's inside", () => {
    const model = pooledProcess();
    const end = rename(model, "End", "Vendido al cliente final");
    expect(end.nodes.find(({ id }) => id === "End")?.label).toEqual({
      x: 355,
      y: 123,
      width: 91,
      height: 28,
    });
    expect(rename(model, "Task", "Cobrar").nodes.find(({ id }) => id === "Task")?.label).toBeNull();
    expect(rename(end, "End", " ").nodes.find(({ id }) => id === "End")?.label).toBeNull();
  });

  it.each([
    { what: "characters XML forbids", text: "Co\u0000brar\uFFFF", name: "Cobrar" },
    { what: "more than 200 letters", text: "a".repeat(250), name: "a".repeat(200) },
    { what: "a letter cut in half at 200", text: `${"a".repeat(199)}😀`, name: "a".repeat(199) },
  ])("drops $what", ({ text, name }) => {
    const renamed = rename(pooledProcess(), "Task", text);
    expect(textOf(renamed, "Task")).toBe(name);
    expectValid(renamed);
  });

  it("keeps an annotation up to 1000 letters", () => {
    const renamed = rename(pooledProcess(), "Note", "b".repeat(1200));
    expect(textOf(renamed, "Note")).toHaveLength(1000);
    expectValid(renamed);
  });

  it("gives the same model for an id that is none", () => {
    const model = pooledProcess();
    expect(rename(model, "Nobody", "Cobrar")).toBe(model);
  });
});
