// The store of Reportes (CU-16, RF-RE-01; ADR-0046 «Stores del frontend»): the four periods come at once and
// changing the period shows its numbers without asking again; the chart card and the detail start closed.
import { h, type ComponentChildren } from "preact";
import { describe, expect, it } from "vitest";
import { runHook } from "@modules/ui-kit/client/store/runHook";
import * as api from "./api";
import { createReports } from "./createReports";
import { ReportsContext } from "./ReportsContext";
import { useReports } from "./useReports";

describe("the store of Reportes", () => {
  it("RF-RE-01: the month first; each period shows its own numbers", async () => {
    const data = await api.getReportsData();
    const store = createReports(data);
    expect([store.period.value, store.view.value, store.detail.value]).toEqual(["month", "chart", null]);
    expect(store.report.value).toBe(data.periods.month);
    store.period.value = "day";
    expect(store.report.value).toBe(data.periods.day);
  });

  it("CU-16: every piece of the screen reads the same store", async () => {
    const store = createReports(await api.getReportsData());
    const around = (inner: ComponentChildren) => h(ReportsContext.Provider, { value: store }, inner);
    expect(runHook(useReports, around)).toBe(store);
  });
});
