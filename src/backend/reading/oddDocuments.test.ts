// ADR-0034 §3, RNF-30: an answer with texts or lines past what a paper has is cut, never lost: it was paid.
import { expect, it, vi } from "vitest";
import * as v from "valibot";
import { testApp } from "@backend/app/testApp";
import { readingLimits } from "@shared/reading/readingLimits";
import type { DocumentKind } from "@shared/reading/types";
import { documentSchemas } from "./documentSchemas";
import { inventedDocuments } from "./mocks/inventedDocuments";
import { reader } from "./reader";
import { webpPhoto } from "./testReading";

const long = "a".repeat(50_000);
const kept = new Set(["date", "dueDate", "day", "paidOn", "paymentMethod"]);

const isObject = (value: unknown): value is object => value !== null && typeof value === "object";

const endlessText = (value: string, name: string): string => (kept.has(name) ? value : long);

// The same document with every text endless and its lines repeated a thousand times.
const endless = (value: unknown, name = ""): unknown => {
  if (typeof value === "string") return endlessText(value, name);
  if (Array.isArray(value)) return Array.from({ length: 1000 }, () => endless(value[0]));
  if (!isObject(value)) return value;
  return Object.fromEntries(Object.entries(value).map(([key, one]) => [key, endless(one, key)]));
};

const longest = (value: unknown): number => {
  if (typeof value === "string") return value.length;
  if (!isObject(value)) return 0;
  return Math.max(0, ...Object.values(value).map(longest));
};

it.each(Object.keys(documentSchemas) as DocumentKind[])("RNF-30: a %s without end is cut", (kind) => {
  const read = v.parse(documentSchemas[kind], endless(inventedDocuments[kind]));
  expect(longest(read)).toBeLessThanOrEqual(500);
  if ("lines" in read) expect(read.lines).toHaveLength(readingLimits.lines);
});

it("RF-VE-05: a product of 1200 words is searched by the first ones, and the page comes back", async () => {
  const app = await testApp();
  const line = { ...inventedDocuments.notebook.lines[0], product: "a ".repeat(1200) };
  vi.spyOn(reader, "read").mockResolvedValueOnce({ output: { day: null, lines: [line] }, costUsdE6: 1000 });
  const response = await app.request("/api/sales/readNotebook", {
    method: "POST",
    body: webpPhoto(1),
    headers: { "Content-Type": "image/webp" },
  });
  expect(response.status).toBe(200);
});
