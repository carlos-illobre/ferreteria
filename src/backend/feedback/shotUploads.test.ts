// RF-EM-07, RF-US-19: a capture is named only by the account that uploaded it, for a day.
import type { Context } from "hono";
import { expect, it } from "vitest";
import type { AppEnv } from "@backend/app/appEnv";
import { shotUploads } from "./shotUploads";

const asked = (userId: string, at: string): Context<AppEnv> =>
  ({ var: { session: { userId }, clock: () => new Date(at) } }) as unknown as Context<AppEnv>;

it("RF-EM-07: uploaded by this account, for a day, counted from the last time", () => {
  const monday = asked("one", "2026-12-14T15:00:00.000Z");
  const tuesday = asked("one", "2026-12-15T14:00:00.000Z");
  const later = asked("one", "2026-12-15T16:00:00.000Z");
  expect(shotUploads.note(monday, "a.webp")).toBe("a.webp");
  shotUploads.note(monday, "b.webp");
  shotUploads.note(tuesday, "b.webp");
  expect(() => shotUploads.mustBeOwn(tuesday, ["a.webp", "b.webp"])).not.toThrow();
  expect(() => shotUploads.mustBeOwn(asked("other", "2026-12-15T14:00:00.000Z"), ["a.webp"])).toThrow();
  shotUploads.note(later, "c.webp");
  expect(() => shotUploads.mustBeOwn(later, ["b.webp", "c.webp"])).not.toThrow();
  expect(() => shotUploads.mustBeOwn(later, ["a.webp"])).toThrow("Upload the capture first.");
});
