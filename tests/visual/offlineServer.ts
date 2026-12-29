// Visual tests (CU-25): the little the offline build asks a real server even in mocks mode: the key of this sign-in, what Vender
// prices with, and what it sends. The network is cut by not answering.
import type { Page, Route } from "@playwright/test";

const key = { id: "sample-key", secret: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA", last: 0 };
const settings = {
  ...{ markups: [300, 200, 100, 50, 25], roundMultiple: 1000, manualPriceThreshold: 30 },
  ...{ unitSteps: { m: 0.5, kg: 0.1, l: 0.5 }, supplierDiscounts: {} },
};
// The server's time: the fixed clock of open.ts.
const now = "Fri, 11 Dec 2026 13:00:00 GMT";
const sell = { customers: [], paymentMethods: [], settings, manualPrices: {} };

export type Answer = object | null;

export interface OfflineServer {
  // The network is cut, or back.
  cut: (isCut: boolean) => Promise<void>;
  // What each sending is answered, in order; the last one goes on. null: it never answers.
  answers: Answer[];
}

export const recorded = (total: number, doneAt: string): Answer => ({
  result: "recorded",
  answer: { saleId: crypto.randomUUID(), total, doneAt },
});

export const offlineServer = async (page: Page): Promise<OfflineServer> => {
  let isCut = false;
  const server: OfflineServer = {
    answers: [recorded(95_000, "2026-12-11T13:00:00.000Z")],
    cut: async (isNow) => {
      isCut = isNow;
      await page.evaluate((name) => dispatchEvent(new Event(name)), isNow ? "offline" : "online");
    },
  };
  const answer = (route: Route, body: object): Promise<void> =>
    route.fulfill({ json: body, headers: { Date: now } });
  const orCut =
    (body: object) =>
    (route: Route): Promise<void> =>
      isCut ? route.abort() : answer(route, body);
  await page.route("**/api/offline/key", orCut(key));
  await page.route("**/api/offline/close", orCut({}));
  await page.route("**/api/sell/sell", orCut(sell));
  await page.route("**/api/offline/send", async (route) => {
    if (isCut) return route.abort();
    const next = server.answers.length > 1 ? server.answers.shift() : server.answers[0];
    if (next) await answer(route, next);
  });
  return server;
};
