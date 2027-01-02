// Tests only: a supplier's sheet of a format nobody knows, on its way with the scripted AI (inventedWriter): each step is waited for by its
// state.
import { expect, vi } from "vitest";
import type { AnswerSheet, SheetPath, SheetQuestion, SheetStep } from "@shared/lists/sheetPathTypes";
import type { ImportAnswer } from "@shared/lists/types";
import { csvOf, postJson, type ListsApp } from "../testLists";

type Cell = string | number;

// Twenty products with two columns of prices: «Gremio» is the one paid.
export const unknownRows = (change: (price: number) => number = (price) => price): Cell[][] => [
  ["Distribuidora del Sur - lista mayorista"],
  ["Código", "Detalle", "Lista", "Gremio"],
  ...Array.from({ length: 20 }, (_, at): Cell[] => [
    ...[`T${at}`, `Tornillo ${at} mm`, Math.round(change(200 + at) * 130) / 100, change(200 + at)],
  ]),
];

// Of a sheet that was not imported at once.
export const pathOf = (answer: ImportAnswer): SheetPath => {
  expect(answer.kind).toBe("received");
  return (answer as Extract<ImportAnswer, { kind: "received" }>).path;
};

export const sendSheet = async (
  app: ListsApp,
  rows: Cell[][],
  fileName = "Lista Sur.csv",
): Promise<SheetPath> => {
  const { file } = (await (await app.upload(csvOf(rows))).json()) as { file: string };
  const response = await app.request("/api/lists/import", postJson({ file, fileName }));
  const answer = (await response.json()) as ImportAnswer;
  return pathOf(answer);
};

export const pathNow = async (app: ListsApp, sheetId: string, product = 0): Promise<SheetPath> =>
  (await app.request(`/api/lists/path/${sheetId}?product=${product}`)).json() as Promise<SheetPath>;

// The background work goes on by itself.
export const until = async <Kind extends SheetStep["kind"]>(
  app: ListsApp,
  sheetId: string,
  kind: Kind,
): Promise<Extract<SheetStep, { kind: Kind }>> => {
  let step: SheetStep | undefined;
  await vi.waitFor(
    async () => {
      ({ step } = await pathNow(app, sheetId));
      expect(step.kind).toBe(kind);
    },
    { timeout: 20_000, interval: 50 },
  );
  return step as Extract<SheetStep, { kind: Kind }>;
};

export const questionOf = async (app: ListsApp, sheetId: string): Promise<SheetQuestion> =>
  (await until(app, sheetId, "question")).question;

export const sayAs = (app: ListsApp, sent: AnswerSheet): Promise<Response> =>
  app.request("/api/lists/answer", postJson(sent));

// Answers the question it has now.
export const say = async (
  app: ListsApp,
  sheetId: string,
  answer: AnswerSheet["answer"] | string,
): Promise<SheetPath> => {
  const { id: questionId, options } = await questionOf(app, sheetId);
  const option = options.find(({ text, note }) => `${text} ${note ?? ""}`.includes(String(answer)));
  const said = typeof answer === "string" ? { kind: "option" as const, id: String(option?.id) } : answer;
  const response = await sayAs(app, { sheetId, questionId, answer: said });
  expect(response.status).toBe(200);
  return response.json() as Promise<SheetPath>;
};

// From the supplier on, as somebody who knows the sheet.
export const sayAll = async (app: ListsApp, sheetId: string, price = "«Gremio»"): Promise<SheetPath> => {
  for (let times = 0; times < 3; times += 1) await say(app, sheetId, price);
  await say(app, sheetId, "sin IVA");
  // The texts outside its products; not when they are the ones of the list in force.
  if ((await questionOf(app, sheetId)).ask.includes("estos textos"))
    await say(app, sheetId, "ya están calculados así");
  // The other column of prices, which nobody reads.
  return say(app, sheetId, "ninguna");
};
