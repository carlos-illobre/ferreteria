// GET /api/reports/now, /year and /reports (CU-16, RF-RE-01, ADR-0041 §3): the year apart and the rest, and both together
// for a screen opened before they were apart.
import { expect, it } from "vitest";
import { withToday } from "./todayFixtures";

it("RF-RE-01: the two halves are the whole", async () => {
  const app = await withToday();
  const read = async (path: string) => (await (await app.request(`/api/reports/${path}`)).json()) as object;
  const [now, year] = [(await read("now")) as { periods: object }, await read("year")];
  expect(year).toMatchObject({ stretchName: "Por mes" });
  expect(await read("reports")).toEqual({ ...now, periods: { ...now.periods, year } });
});
