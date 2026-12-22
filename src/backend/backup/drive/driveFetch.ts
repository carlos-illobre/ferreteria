// One request to Google for the copies (ADR-0048 §9): with a time limit, and tried again with a growing wait on a
// network error or a 5xx (also a 429, which Google answers the same way), as many times as backupDriveTries says
// («reintenta tres veces»: it counts the tries after the first); after that, Drive is unreachable and the copy
// fails. Waiting is a timer (RNF-28), the only way to space the retries: nothing else happens meanwhile that a retry
// could hang from.
import type { BackupSettingValues } from "@shared/backup/backupSettings";
import { DriveError, driveErrorOf } from "./driveError";

export type DriveSettings = Pick<
  BackupSettingValues,
  "backupDriveTries" | "backupRetrySeconds" | "backupDriveTimeoutSeconds" | "backupUploadPartMebibytes"
>;

export interface DriveDeps {
  fetch: typeof fetch;
  settings: DriveSettings;
  // Tests pass one that does not wait.
  wait?: (ms: number) => Promise<void>;
}

export interface DriveCall {
  url: string;
  init: RequestInit;
  // What to send when trying again, if not the same (a part of an upload asks first how much Google kept).
  retryInit?: RequestInit | undefined;
  // The statuses that are the answer asked for.
  ok: readonly number[];
}

const pause = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

const isRetryable = (status: number): boolean => status >= 500 || status === 429;

// null: no answer (no network, or no answer in time).
const answerOf = (deps: DriveDeps, url: string, init: RequestInit): Promise<Response | null> =>
  deps
    .fetch(url, { ...init, signal: AbortSignal.timeout(deps.settings.backupDriveTimeoutSeconds * 1000) })
    .catch(() => null);

const initOf = (call: DriveCall, retry: number): RequestInit => (retry > 0 && call.retryInit) || call.init;

const waitOf = (deps: DriveDeps): ((ms: number) => Promise<void>) => deps.wait ?? pause;

const answered = async (deps: DriveDeps, call: DriveCall, retry: number): Promise<Response> => {
  const response = await answerOf(deps, call.url, initOf(call, retry));
  if (response && !isRetryable(response.status)) return response;
  if (retry >= deps.settings.backupDriveTries)
    throw new DriveError("unreachable", response && response.status);
  await waitOf(deps)(deps.settings.backupRetrySeconds * 1000 * 2 ** retry);
  return answered(deps, call, retry + 1);
};

// The answer asked for; any other is the DriveError of its reason.
export const driveFetch = async (deps: DriveDeps, call: DriveCall): Promise<Response> => {
  const response = await answered(deps, call, 0);
  if (call.ok.includes(response.status)) return response;
  throw await driveErrorOf(response);
};
