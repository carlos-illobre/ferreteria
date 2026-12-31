// Tests only (ADR-0034 §9, ADR-0046): a photo of a notebook page seen while it is read, with a provider invented: what the screen
// would get, and what stays noted and spent.
import type { Selectable } from "kysely";
import type { Database } from "@backend/db/schema";
import type { AiChoice } from "./aiInUse";
import { chooseAi } from "./aiFixtures";
import { inventedDocuments } from "./mocks/inventedDocuments";
import { testReading, webpPhoto, type ReadingApp } from "./testReading";

const [first, , last] = inventedDocuments.notebook.lines;
// Two lines: one whole and one to cut.
export const page = { ...inventedDocuments.notebook, lines: [first, last] };

export const appWith = async (choice: AiChoice | null): Promise<ReadingApp> => {
  const app = await testReading();
  if (choice) await chooseAi(app, choice);
  return app;
};

export interface Seen {
  told: { stage: string; element?: unknown; count?: number }[];
  answer: { status: number; body: Record<string, unknown> };
}

const look = async (response: Response): Promise<Seen> => {
  const events = (await response.text())
    .split("\n\n")
    .filter(Boolean)
    .map(
      (event) =>
        JSON.parse(event.replace("data: ", "")) as {
          told?: Seen["told"][number];
          answer?: { status: number; body: string };
        },
    );
  // The last one always is.
  const { status, body } = events.pop()?.answer as { status: number; body: string };
  return {
    told: events.map(({ told }) => told as Seen["told"][number]),
    answer: { status, body: JSON.parse(body) as Record<string, unknown> },
  };
};

export const see = async (app: ReadingApp, init: Parameters<ReadingApp["read"]>[1] = {}): Promise<Seen> =>
  look(await app.read(webpPhoto(1), { kind: "notebook", isLive: true, ...init }));

type Attempted = Pick<
  Selectable<Database["ai_attempt"]>,
  "outcome" | "input_tokens" | "output_tokens" | "cost_usd_e6"
>;

export const attempts = (app: ReadingApp): Promise<Attempted[]> =>
  app.db
    .selectFrom("ai_attempt")
    .select(["outcome", "input_tokens", "output_tokens", "cost_usd_e6"])
    .orderBy("is_automatic")
    .execute();
export const spent = async (app: ReadingApp): Promise<number[]> =>
  (await app.db.selectFrom("ai_reading").select("cost_usd_e6").execute()).map((row) => row.cost_usd_e6);

export const beginning = [{ stage: "received" }, { stage: "looking" }];
export const lineAt = (at: number): Seen["told"][number] => ({
  stage: "element",
  element: page.lines[at],
  count: at + 1,
});
