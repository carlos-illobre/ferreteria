// An unexpected error of the server (ADR-0052 §4, RF-AN-05, RF-AN-06): the host calls it, next to its own log, for
// every failure that is not an expected refusal while it answers a request, and for those of its tasks. One anomaly
// per signature that counts, without a user. It keeps where (the route as declared, or the task), the name, the
// message through redactText, up to 8 own frames (relative to the server's folder) and the version: never the body,
// the query, the headers, the session nor an email. It never throws: if the database is what fails, only the host's
// log remains. Past the limit of writes an hour of one error it writes nothing. Call it outside the request's
// transaction, once that rolled back.
import type { Kysely } from "kysely";
import { serverSignature } from "../shared/errorSignature";
import { genericKindIds } from "../shared/genericKinds";
import { redactText } from "../shared/redactText";
import { stackFrames, type StackFrame } from "../shared/stackFrames";
import type { AnomalySetup } from "./anomalySetup";
import { errorKey } from "./errorKey";
import { openAnomaly } from "./openAnomaly";
import type { ReportLimiter } from "./reportLimiter";
import type { AnomalyTables } from "./tables";

export interface ServerErrorEvent {
  // The declared route (POST /api/sell/charge) or the task, never the address with its ids.
  where: string;
  error: unknown;
  version: string;
  // What the request was answered; 0 when nobody waited for an answer (a task).
  status: number;
  limiter: ReportLimiter;
  now: Date;
}

const isOwn = ({ file }: StackFrame): boolean => !file.includes("node_modules") && !file.startsWith("node:");

const relative = (file: string): string => {
  const path = file.replace(/^file:\/\//, "");
  const folder = `${process.cwd()}/`;
  return path.startsWith(folder) ? path.slice(folder.length) : path.slice(path.lastIndexOf("/") + 1);
};

// The stack starts with the message, which may bring lines that look like frames: they are read only after it.
const stackAfterMessage = ({ stack = "", message }: Error): string => {
  const at = stack.indexOf(message);
  return at < 0 ? "" : stack.slice(at + message.length);
};

const detailsOf = ({ where, error, version, status }: ServerErrorEvent) => {
  // Something thrown that is not an Error has no stack of its own.
  const failure = error instanceof Error ? error : { name: typeof error, message: String(error), stack: "" };
  const frames = stackFrames(stackAfterMessage(failure))
    .filter(isOwn)
    .slice(0, 8)
    .map(({ file, fn }) => ({ file: relative(file).slice(0, 120), fn: fn.slice(0, 80) }));
  const name = redactText(failure.name, 60);
  const message = redactText(failure.message, 300);
  return { where, name, message, frames, version: version.slice(0, 40), status };
};

export const recordServerError = async (
  db: Kysely<AnomalyTables>,
  setup: AnomalySetup,
  event: ServerErrorEvent,
): Promise<void> => {
  try {
    const kind = setup.kinds.get(genericKindIds.serverError);
    if (!kind) return;
    const data = detailsOf(event);
    const signature = serverSignature(
      data.where,
      data.name,
      data.frames.map(({ fn }) => fn),
    );
    const key = errorKey(signature);
    if (event.limiter.take(key, event.now) > setup.limits.recordsPerCaseHour) return;
    await openAnomaly(db, setup, {
      kind,
      key,
      data,
      subject: data.where,
      originId: null,
      userId: null,
      now: event.now,
    });
  } catch {
    // Only the host's own log remains (a full disk, a locked database).
  }
};
