// RF-TE-35, RNF-30: what a host's route accepts of a person's choices (ADR-0058 §5).
import { safeParse } from "valibot";
import { describe, expect, it } from "vitest";
import { choicesSchema, maxChoices } from "./choicesSchema";
import type { Choice } from "./types";

const many = (count: number): Choice[] =>
  Array.from({ length: count }, (_, i) => ({ action: `notes.a${i}`, keys: null }));

describe("choicesSchema", () => {
  it("RF-TE-35: a key, none, and the same key written in another way", () => {
    const sent = [
      { action: "price-history.find", keys: "Alt+Y" },
      { action: "app.menu", keys: null },
      { action: "notes.add", keys: "alt+k" },
    ];
    expect(safeParse(choicesSchema, sent)).toMatchObject({
      success: true,
      output: [sent[0], sent[1], { action: "notes.add", keys: "Alt+K" }],
    });
  });

  it("RNF-30: as many choices as maxChoices", () => {
    expect(safeParse(choicesSchema, many(maxChoices)).success).toBe(true);
    expect(safeParse(choicesSchema, many(maxChoices + 1)).success).toBe(false);
  });

  it.each<[string, unknown]>([
    ["a browser's key", [{ action: "notes.add", keys: "Alt+D" }]],
    ["a key without Alt", [{ action: "notes.add", keys: "K" }]],
    ["a very long key", [{ action: "notes.add", keys: `Alt+${"K".repeat(50)}` }]],
    ["an id without a place", [{ action: "add", keys: "Alt+K" }]],
    ["an id with something else", [{ action: "notes.<b>", keys: "Alt+K" }]],
    ["an id of 61 letters", [{ action: `notes.${"a".repeat(55)}`, keys: "Alt+K" }]],
    [
      "an action twice",
      [
        { action: "notes.add", keys: "Alt+K" },
        { action: "notes.add", keys: null },
      ],
    ],
    ["no keys", [{ action: "notes.add" }]],
    ["not a list", {}],
  ])("RNF-30: %s is refused", (_, sent) => {
    expect(safeParse(choicesSchema, sent).success).toBe(false);
  });
});
