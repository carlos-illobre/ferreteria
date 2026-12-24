// Tests only (ADR-0046, RF-AN-05): a report as a screen sends it, and the route's answers.
import type { ScreenErrorReport } from "@modules/anomalies/shared/screenErrorSchema";
import { postJson } from "@backend/app/postJson";
import type { TestApp } from "@backend/app/testApp";

export const reportOf = (change: Partial<ScreenErrorReport> = {}): ScreenErrorReport => ({
  name: "TypeError",
  message: "Cannot read properties of null (reading 'focus')",
  screen: "/customer/:id",
  frames: [{ file: "/assets/sell-4f2a.js", fn: "Pe", line: 1, column: 20431 }],
  version: "Ab12Cd34",
  cause: "error",
  ...change,
});

export const send = async (app: TestApp, body: unknown, headers = {}): Promise<[number, unknown]> => {
  const response = await app.request("/api/anomalies/screenError", postJson(body, headers));
  return [response.status, await response.json()];
};
export const kept = [200, { kept: true }];
export const notKept = [200, { kept: false }];

// Letters only, as many as asked: each one another error.
export const nameOf = (index: number): string =>
  `E${String.fromCharCode(97 + (index % 26), 97 + Math.floor(index / 26))}`;
