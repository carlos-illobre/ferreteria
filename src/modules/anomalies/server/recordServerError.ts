// An unexpected error of the server (ADR-0052 §4, RF-AN-05, RF-AN-06): the host calls it, next to its own log, for
// every failure that is not an expected refusal while it answers a request, and for those of its tasks. One anomaly
// per signature that counts, without a user. It keeps where (the route as declared, or the task), the name, the
// message through redactText, up to 8 own frames (relative to the server's folder) and the version: never the body,
// the query, the headers, the session nor an email. It never throws: if the database is what fails, only the host's
// log remains. Call it outside the request's transaction, once that rolled back.
import type { Kysely } from "kysely";
import { serverSignature } from "../shared/errorSignature";
import { genericKindIds } from "../shared/genericKinds";
import { redactText } from "../shared/redactText";
import { stackFrames, type StackFrame } from "../shared/stackFrames";
import type { AnomalySetup } from "./anomalySetup";
import { errorKey } from "./errorKey";
import { openAnomaly } from "./openAnomaly";
import type { AnomalyTables } from "./tables";

export interface ServerErrorEvent {
  // The declared route (POST /api/sell/charge) or the task, never the address with its ids.
  where: string;
  error: unknown;
  version: string;
  status: number;
  now: Date;
}

const isOwn = ({ file }: StackFrame): boolean => !file.includes("node_modules") && !file.startsWith("node:");

const relative = (file: string): string => {
  const path = file.replace(/^file:\/\//, "");
  const folder = `${process.cwd()}/`;
  return path.startsWith(folder) ? path.slice(folder.length) : path.slice(path.lastIndexOf("/") + 1);
};

const detailsOf = ({ where, error, version, status }: ServerErrorEvent) => {
  // Something thrown that is not an Error has no stack of its own.
  const failure = error instanceof Error ? error : { name: typeof error, message: String(error), stack: "" };
  const frames = stackFrames(failure.stack)
    .filter(isOwn)
    .slice(0, 8)
    .map(({ file, fn }) => ({ file: relative(file).slice(0, 120), fn: fn.slice(0, 80) }));
  const name = failure.name.slice(0, 60);
  const message = redactText(failure.message, 300);
  return { where, name, message, frames, version, status };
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
    await openAnomaly(db, setup, {
      kind,
      key: errorKey(signature),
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
