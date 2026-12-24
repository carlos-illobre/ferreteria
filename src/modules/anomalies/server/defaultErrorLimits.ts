// The security numbers of RF-AN-07 as they start: 20 screen-error reports per account and hour, 50 new screen errors
// a day (10 of one account) and 4 KB per report; and 60 writes an hour of one server error or of one account's suspicious requests. A host may pass others, from its own configuration.
import type { ErrorLimits } from "./anomalySetup";

export const defaultErrorLimits: ErrorLimits = {
  reportsPerAccountHour: 20,
  newScreenErrorsPerDay: 50,
  newScreenErrorsPerAccountDay: 10,
  reportBytes: 4 * 1024,
  recordsPerCaseHour: 60,
  recordsPerAccountHour: 600,
};
