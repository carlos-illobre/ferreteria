// RF-GE-09, ADR-0034 §5 and §9: the route that reads a notebook page, seen from the browser while the AI, invented and slow
// (server.mjs), writes it: each stage and each line come in their time and the answer last; cut or silent halfway it says so; a
// page that leaves gets the same reading later, paid once; and a client that does not ask to see it gets the answer of always.
// On the installation without the invented reader, as aiModel.spec.ts, which runs before and wants it with nothing chosen.
import { expect, test, type Page } from "@playwright/test";
import { apiVersion } from "../../src/shared/api-version";
import { e2eConfirmedToken, e2ePreproductionPort } from "./e2eSession";
import { signedIn } from "./signedIn";

test.use({ baseURL: `http://localhost:${e2ePreproductionPort}` });
test.describe.configure({ mode: "serial" });

const route = "/api/sales/readNotebook";

const post = async (page: Page, path: string, body: unknown): Promise<void> => {
  const status = await page.evaluate(
    async ({ to, sent, version }) => {
      const headers = {
        ...{ "Content-Type": "application/json", "X-Api-Version": version },
        "Idempotency-Key": crypto.randomUUID(),
      };
      return (await fetch(to, { method: "POST", headers, body: JSON.stringify(sent) })).status;
    },
    { to: path, sent: body, version: String(apiVersion) },
  );
  expect(status).toBe(200);
};

const withKey = async (page: Page, value: string): Promise<void> => {
  await signedIn(page, "/sales", e2eConfirmedToken);
  await post(page, "/api/secrets/save", { secret: "photoGeminiKey", value });
  await post(page, "/api/secrets/model", { model: "gemini-3.5-flash-lite" });
};

interface SeenEvent {
  // Milliseconds since the photo went.
  at: number;
  told?: { stage: string; count?: number };
  answer?: { status: number; body: string };
}
interface Seen {
  type: string | null;
  events: SeenEvent[];
  text: string;
}

// What comes of a made-up photo, with when; whoever leaves after some milliseconds gets nothing.
const chunksOf = (page: Page, id: string, { accept, ms }: { accept: string; ms: number }) =>
  page.evaluate(
    async ({ to, headers, leavesAfter }) => {
      const photo = new TextEncoder().encode("RIFF0000WEBP and nothing else");
      const started = performance.now();
      const signal = AbortSignal.timeout(leavesAfter);
      const response = await fetch(to, { method: "POST", headers, body: photo, signal });
      const chunks: { at: number; text: string }[] = [];
      const text = (response.body as ReadableStream<BufferSource>).pipeThrough(new TextDecoderStream());
      await text.pipeTo(
        new WritableStream({
          write: (piece) => void chunks.push({ at: performance.now() - started, text: piece }),
        }),
      );
      return { type: response.headers.get("Content-Type"), chunks };
    },
    {
      ...{ to: route, leavesAfter: ms },
      headers: {
        ...{ Accept: accept, "Content-Type": "image/webp" },
        ...{ "X-Api-Version": String(apiVersion), "Idempotency-Key": id },
      },
    },
  );

const read = async (page: Page, id: string, { isLive = true, ms = 60_000 } = {}): Promise<Seen> => {
  const { type, chunks } = await chunksOf(page, id, { accept: isLive ? "text/event-stream" : "*/*", ms });
  const events = chunks.flatMap(({ at, text }) =>
    [...text.matchAll(/^data: (.*)$/gm)].map(([, data]) => ({ at, ...JSON.parse(String(data)) })),
  );
  return { type, events, text: chunks.map(({ text }) => text).join("") };
};

const stagesOf = ({ events }: Seen): string[] =>
  events.flatMap(({ told }) => (told ? [`${told.stage}${told.count ?? ""}`] : []));
const answerOf = ({ events }: Seen): { status: number; body: unknown } => {
  const { status, body } = events.at(-1)?.answer ?? { status: 0, body: "null" };
  return { status, body: JSON.parse(body) };
};

test("ADR-0034 §9: cada venta llega apenas la IA la termina, y al final la lectura entera", async ({
  page,
}) => {
  await withKey(page, "clave-despacio");
  const seen = await read(page, "lectura-entera");
  expect(stagesOf(seen)).toEqual(["received", "looking", "element1", "element2", "element3"]);
  expect(answerOf(seen)).toMatchObject({ status: 200, body: { document: { day: "2026-12-15" } } });
  const [, looking, first, second] = seen.events.map(({ at }) => at) as [number, number, number, number];
  expect(first - looking).toBeGreaterThan(1500);
  expect(second - first).toBeGreaterThan(900);
  // A client from before asks the same photo, already read: the same answer, without events.
  const again = await read(page, "lectura-entera", { isLive: false });
  expect(again.type).toContain("application/json");
  expect(JSON.parse(again.text)).toEqual(answerOf(seen).body);
});

test("ADR-0034 §9: una aplicación de antes, que no pide verla, recibe la respuesta de siempre", async ({
  page,
}) => {
  await withKey(page, "clave-rapida");
  const seen = await read(page, "lectura-de-antes", { isLive: false });
  expect(seen.events).toEqual([]);
  expect(JSON.parse(seen.text)).toMatchObject({ document: { day: "2026-12-15" }, spend: "ok" });
});

for (const [how, key] of [
  ["se corta", "clave-cortada"],
  ["se queda callada", "clave-muda"],
] as const)
  test(`RF-GE-09: si la IA ${how} a la mitad, dice que está incompleta`, async ({ page }) => {
    await withKey(page, key);
    const seen = await read(page, key);
    expect(stagesOf(seen)).toEqual(["received", "looking", "element1", "element2"]);
    expect(answerOf(seen)).toMatchObject({ status: 502, body: { code: "reading_incomplete" } });
  });

test("ADR-0034 §5: quien se fue en la mitad recibe después la misma lectura, pagada una vez", async ({
  page,
}) => {
  await withKey(page, "clave-despacio");
  const before = await page.request.get("/api/secrets/secrets").then((answer) => answer.json());
  await expect(read(page, "lectura-dejada", { ms: 2000 })).rejects.toThrow();
  await expect
    .poll(async () => (await read(page, "lectura-dejada")).text, { timeout: 15_000 })
    .toContain('"document":{');
  const after = await page.request.get("/api/secrets/secrets").then((answer) => answer.json());
  expect(after.ai.figures.month.attempts - before.ai.figures.month.attempts).toBe(1);
  await post(page, "/api/secrets/delete", { secret: "photoGeminiKey" });
});
