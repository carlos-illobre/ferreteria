// ADR-0067 §8: trying the guide with a real model over a sheet (`pnpm try:recipe`): here the provider is an invented fetch.
import { afterEach, expect, it, vi } from "vitest";
import { recipeWith } from "../recipe/recipeFixtures";
import { csvOf } from "../testLists";
import { tryRecipe } from "./tryRecipe";

afterEach(() => void vi.unstubAllGlobals());

const answered = (output: unknown): Response => {
  const events = [
    { type: "message_start", message: { usage: { input_tokens: 1000, output_tokens: 1 } } },
    { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } },
    { type: "content_block_delta", index: 0, delta: { type: "text_delta", text: JSON.stringify(output) } },
    { type: "content_block_stop", index: 0 },
    { type: "message_delta", delta: { stop_reason: "end_turn" }, usage: { output_tokens: 500 } },
    { type: "message_stop" },
  ];
  const body = events.map((event) => `event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`).join("");
  return new Response(body, { status: 200, headers: { "Content-Type": "text/event-stream" } });
};

const trial = {
  bytes: csvOf([
    ["Código", "Detalle", "Precio"],
    ["A1", "Martillo", 100],
  ]),
  ...{ kind: "csv" as const, fileName: "lista.csv", key: "made-up-key", model: "claude-opus-5-6" as const },
};

it(
  "ADR-0067 §8: it says what the two recipes read, what they do not agree on and what it cost",
  { timeout: 30_000 },
  async () => {
    const receta = JSON.stringify(recipeWith());
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => answered({ receta, preguntas: [], noSePuede: null })),
    );
    const result = await tryRecipe(trial);
    expect(result).toMatchObject({ productCount: 1, differenceCount: 0 });
    expect(result.recipes.map(({ kind }) => kind)).toEqual(["written", "written"]);
    expect(result.costUsd).toBeGreaterThan(0);
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => answered({ receta: "", preguntas: [], noSePuede: "Es una foto." })),
    );
    expect(await tryRecipe(trial)).toMatchObject({ productCount: null, differenceCount: null });
  },
);
