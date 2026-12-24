// RF-AN-07: the security numbers of the screen-error reports as they start, before the host passes its own.
import { expect, it } from "vitest";
import { defaultErrorLimits } from "./defaultErrorLimits";

it("RF-AN-07: 20 reports per account and hour, 50 new screen errors a day, 4 KB per report, 60 writes of one case an hour", () => {
  expect(defaultErrorLimits).toEqual({
    reportsPerAccountHour: 20,
    newScreenErrorsPerDay: 50,
    newScreenErrorsPerAccountDay: 10,
    reportBytes: 4096,
    recordsPerCaseHour: 60,
    recordsPerAccountHour: 600,
  });
});
