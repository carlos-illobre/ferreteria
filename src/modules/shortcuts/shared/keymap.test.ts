// RF-TE-25, RF-TE-26, RF-TE-28: the keys each person ends up with, and changing them (ADR-0058 §1).
import { describe, expect, it } from "vitest";
import { resolveKeymap } from "./keymap";
import { clashOf, swapKeys } from "./swapKeys";
import type { Choice, ShortcutPlace } from "./types";

// An invented notes app; «find» in two screens has the same key.
const tableWith = (find: string): ShortcutPlace[] => [
  {
    id: "app",
    name: "Everywhere",
    actions: [
      { id: "app.menu", name: "Menu", keys: "Alt+0" },
      { id: "app.hide", name: "Hide", keys: "Alt+I" },
    ],
  },
  {
    id: "notes",
    name: "Notes",
    actions: [
      { id: "notes.find", name: "Find", keys: find },
      { id: "notes.add", name: "Add", keys: "Alt+N" },
      { id: "notes.print", name: "Print", keys: null },
    ],
  },
  {
    id: "tasks",
    name: "Tasks",
    actions: [
      { id: "tasks.find", name: "Find", keys: "Alt+B" },
      { id: "tasks.done", name: "Done", keys: "Alt+K" },
    ],
  },
];
const table = tableWith("Alt+B");
const factory = {
  "app.menu": "Alt+0",
  "app.hide": "Alt+I",
  "notes.find": "Alt+B",
  "notes.add": "Alt+N",
  "notes.print": null,
  "tasks.find": "Alt+B",
  "tasks.done": "Alt+K",
};
const choice = (action: string, keys: string | null): Choice => ({ action, keys });

describe("resolveKeymap", () => {
  it("RF-TE-28: who changed nothing has the table's keys, also when the table changes", () => {
    expect(resolveKeymap(table, [])).toEqual(factory);
    expect(resolveKeymap(tableWith("Alt+M"), [])["notes.find"]).toBe("Alt+M");
  });

  it("RF-TE-28: who chose a key keeps it when the table changes", () => {
    const keymap = resolveKeymap(tableWith("Alt+M"), [choice("notes.find", "Alt+K")]);
    expect(keymap["notes.find"]).toBe("Alt+K");
  });

  it("RF-TE-28: a new key of the table that clashes with the person's: theirs wins, the other has none", () => {
    const keymap = resolveKeymap(tableWith("Alt+J"), [choice("notes.add", "Alt+J")]);
    expect(keymap).toMatchObject({ "notes.add": "Alt+J", "notes.find": null });
  });

  it("RF-TE-26: an action may be left without a key", () => {
    expect(resolveKeymap(table, [choice("notes.add", null)])["notes.add"]).toBeNull();
  });

  it("RF-TE-25: a key repeats in different screens, but one of the whole app in none", () => {
    expect(resolveKeymap(table, [choice("notes.add", "Alt+K")])["tasks.done"]).toBe("Alt+K");
    const everywhere = resolveKeymap(table, [choice("app.menu", "Alt+B")]);
    expect(everywhere).toMatchObject({ "app.menu": "Alt+B", "notes.find": null, "tasks.find": null });
    expect(resolveKeymap(table, [choice("tasks.done", "Alt+0")])["app.menu"]).toBeNull();
  });

  it("two choices with one key in a screen: the first of the table has it", () => {
    const choices = [choice("notes.add", "Alt+Q"), choice("notes.find", "Alt+Q")];
    expect(resolveKeymap(table, choices)).toMatchObject({ "notes.find": "Alt+Q", "notes.add": null });
  });

  it("ADR-0058 §5: a choice for an action that no longer exists is ignored", () => {
    expect(resolveKeymap(table, [choice("gone.thing", "Alt+N")])).toEqual(factory);
  });
});

describe("clashOf", () => {
  const namesOf = (asked: Choice, choices: Choice[] = []): string[] =>
    clashOf(table, choices, asked).map(({ id }) => id);

  it("RF-TE-26: who already has that key in the screen or in the whole app", () => {
    expect(namesOf(choice("notes.add", "Alt+B"))).toEqual(["notes.find"]);
    expect(namesOf(choice("notes.add", "Alt+I"))).toEqual(["app.hide"]);
    expect(namesOf(choice("app.menu", "Alt+B"))).toEqual(["notes.find", "tasks.find"]);
  });

  it("RF-TE-25: another screen's does not clash, nor its own, nor having none", () => {
    expect(namesOf(choice("notes.add", "Alt+K"))).toEqual([]);
    expect(namesOf(choice("notes.add", "Alt+N"))).toEqual([]);
    expect(namesOf(choice("notes.add", null))).toEqual([]);
    expect(namesOf(choice("gone.thing", "Alt+B"))).toEqual([]);
  });

  it("RF-TE-26: it looks at the person's keys, not the table's", () => {
    const choices = [choice("notes.find", "Alt+J")];
    expect(namesOf(choice("notes.add", "Alt+B"), choices)).toEqual([]);
    expect(namesOf(choice("notes.add", "Alt+J"), choices)).toEqual(["notes.find"]);
  });
});

describe("swapKeys", () => {
  it("RF-TE-26: a free key is just taken; the table's own key is no choice", () => {
    const taken = swapKeys(table, [], choice("notes.add", "Alt+Y"));
    expect(taken).toEqual([choice("notes.add", "Alt+Y")]);
    expect(swapKeys(table, taken, choice("notes.add", "Alt+N"))).toEqual([]);
  });

  it("RF-TE-26: a key of another action: they change places, and back", () => {
    const swapped = swapKeys(table, [], choice("notes.add", "Alt+B"));
    expect(resolveKeymap(table, swapped)).toEqual({
      ...factory,
      "notes.add": "Alt+B",
      "notes.find": "Alt+N",
    });
    expect(swapKeys(table, swapped, choice("notes.add", "Alt+N"))).toEqual([]);
  });

  it("RF-TE-25: a key for the whole app leaves its own to every screen that had it", () => {
    const swapped = swapKeys(table, [], choice("app.hide", "Alt+B"));
    expect(resolveKeymap(table, swapped)).toMatchObject({
      "app.hide": "Alt+B",
      "notes.find": "Alt+I",
      "tasks.find": "Alt+I",
    });
  });

  it("an action without a key has none to give", () => {
    const swapped = swapKeys(table, [], choice("notes.print", "Alt+N"));
    expect(resolveKeymap(table, swapped)).toMatchObject({ "notes.print": "Alt+N", "notes.add": null });
  });

  it("RF-TE-25: the key it leaves is not given where it would clash with a third one", () => {
    const choices = [choice("notes.add", "Alt+K")];
    const swapped = swapKeys(table, choices, choice("notes.add", "Alt+I"));
    // Alt+K is also «Done» in Tasks: the whole app cannot have it.
    expect(resolveKeymap(table, swapped)).toEqual({ ...factory, "notes.add": "Alt+I", "app.hide": null });
  });
});
