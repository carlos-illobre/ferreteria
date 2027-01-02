// RF-LP-02 RF-LP-21, ADR-0067 §7: a supplier's sheet sent from Planillas and its questions answered. They are
// answered through the server, as their screen does (listDoubts.spec.ts goes through it); each step is waited for by its state.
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

const goingOn = /la estamos procesando|Se importa en|Importando la lista/;

const shownAsk = async (page: Page): Promise<string | null> => {
  const ended = page.getByText("Lista importada");
  const heading = page.getByRole("heading", { level: 2 }).first();
  await expect(heading.or(ended).first()).toBeVisible();
  return (await ended.isVisible()) ? null : await heading.textContent();
};

const touchOption = async (page: Page, ask: string, words: string): Promise<void> => {
  const answered = page.waitForResponse((response) => response.url().endsWith("/api/lists/answer"));
  const options = page.getByRole("group", { name: ask }).getByRole("button");
  await options.filter({ hasText: words }).first().click();
  expect((await answered).status()).toBe(200);
  await expect(page.locator("[aria-busy=true]")).toHaveCount(0);
};

// The same through the screen: each question read on it, and its option touched, until there is none left.
export const answerOnScreen = async (page: Page, answers: Record<string, string>): Promise<string[]> => {
  const asked: string[] = [];
  for (let ask = await shownAsk(page); ask !== null; ask = await shownAsk(page)) {
    const said = ask;
    const words = Object.entries(answers).find(([one]) => said.includes(one))?.[1];
    if (words) {
      asked.push(said);
      await touchOption(page, said, words);
      continue;
    }
    // The AI works between two questions; after the last one, it waits a little to be imported.
    expect(said).toMatch(goingOn);
    await expect(page.getByRole("heading", { level: 2, name: goingOn })).toHaveCount(0, { timeout: 30_000 });
  }
  return asked;
};

// ERPA's sample, whatever the list in force is: the same server serves every spec.
export const importErpa = async (page: Page, file: SheetFile): Promise<void> => {
  const answer = await sendSheet(page, file);
  if (answer.kind === "received")
    await answerSheet(page, answer.path.sheetId, {
      ...{ "Cuánto cuesta": "«ListaPrecio»", "incluyen IVA": "sin IVA", "de cada unidad": "De cada unidad" },
      ...{ "ya no los vende": "Sí", "Casi todos los precios bajan": "Sí", "IVA tiene": "No" },
      // The seed's products say no pack, and some go by a shorter name.
      ...{ "trae otra cantidad": "Sí", "sigue siendo el mismo": "Sí", "otro código": "No" },
      ...{ "El precio pasó": "Sí, vale", "estos textos": "ya están calculados así" },
    });
  await page.goto("/lists");
  await page.getByText("Importaciones anteriores").waitFor();
};
