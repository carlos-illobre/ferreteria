// RF-LP-02 RF-LP-21, ADR-0067 §7: a supplier's sheet sent from Planillas and its questions answered. Their screen is not built yet: they are
// answered through the server, as that screen will; each step is waited for by its state.
import { expect, type Page } from "@playwright/test";
import { apiVersion } from "../../src/shared/api-version";

// What these tests use of it (src/shared/lists/sheetPathTypes.ts).
interface Question {
  id: string;
  ask: string;
  options: { id: string; text: string; note: string | null }[];
}
interface SheetPath {
  sheetId: string;
  step:
    | { kind: "question"; question: Question }
    | { kind: "queued" | "processing" | "importing" | "older" | "noKey" | "failed" | "imported" };
}
type ImportAnswer = { kind: "imported" | "same" } | { kind: "received"; path: SheetPath };

export type SheetFile = string | { name: string; mimeType: string; buffer: Buffer };

// On Planillas already.
export const sendSheet = async (page: Page, file: SheetFile): Promise<ImportAnswer> => {
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: /^(Elegir|Importar) archivo$/ }).click();
  const imported = page.waitForResponse((response) => response.url().endsWith("/api/lists/import"));
  await (await chooser).setFiles(file);
  return (await (await imported).json()) as ImportAnswer;
};

const pathOf = async (page: Page, sheetId: string): Promise<SheetPath> =>
  (await (await page.request.get(`/api/lists/path/${sheetId}`)).json()) as SheetPath;

// The step it stops at: the AI's work goes on by itself, and so does the import, some seconds after the last answer.
export const settledStep = async (page: Page, sheetId: string): Promise<SheetPath["step"]> => {
  let path: SheetPath | undefined;
  await expect
    .poll(async () => (path = await pathOf(page, sheetId)).step.kind, { timeout: 30_000 })
    .not.toMatch(/^(queued|processing|importing)$/);
  return (path as SheetPath).step;
};

// One nobody can read: until the AI said so, its row says another thing.
export const sendUnreadable = async (page: Page, file: SheetFile): Promise<void> => {
  const answer = await sendSheet(page, file);
  if (answer.kind !== "received") throw new Error(`It was ${answer.kind}.`);
  expect((await settledStep(page, answer.path.sheetId)).kind).toBe("failed");
};

const optionFor = (
  { ask, options }: Question,
  answers: Record<string, string>,
): Question["options"][number] | undefined => {
  const known = Object.entries(answers).find(([words]) => ask.includes(words));
  return known && options.find(({ text, note }) => `${text} ${note}`.includes(known[1]));
};

// Each question, by its words, with the words of the option to choose; returns the ones asked.
export const answerSheet = async (
  page: Page,
  sheetId: string,
  answers: Record<string, string>,
): Promise<string[]> => {
  const asked: string[] = [];
  for (let step = await settledStep(page, sheetId); step.kind === "question";) {
    const { id, ask, options } = step.question;
    asked.push(ask);
    const option = optionFor(step.question, answers);
    expect(option, `${ask} ${JSON.stringify(options)}`).toBeDefined();
    const response = await page.request.post("/api/lists/answer", {
      data: { sheetId, questionId: id, answer: { kind: "option", id: option?.id } },
      headers: {
        Origin: new URL(page.url()).origin,
        "Idempotency-Key": crypto.randomUUID(),
        "X-Api-Version": String(apiVersion),
      },
    });
    expect(response.status()).toBe(200);
    step = await settledStep(page, sheetId);
  }
  return asked;
};

// ERPA's sample, whatever the list in force is: the same server serves every spec.
export const importErpa = async (page: Page, file: SheetFile): Promise<void> => {
  const answer = await sendSheet(page, file);
  if (answer.kind !== "received") return;
  await answerSheet(page, answer.path.sheetId, {
    ...{ "Cuánto cuesta": "«ListaPrecio»", "incluyen IVA": "sin IVA", "de cada unidad": "De cada unidad" },
    ...{ "ya no los vende": "Sí", "Casi todos los precios bajan": "Sí", "IVA tiene": "No" },
    // The seed's products say no pack, and some go by a shorter name.
    ...{ "trae otra cantidad": "Sí", "sigue siendo el mismo": "Sí", "otro código": "No" },
  });
  await page.reload();
};
