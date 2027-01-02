// Every write of Procesos (ADR-0051 §5, §7; ADR-0022 §5): the module's operation in one transaction of Ferrebress,
// with the numbers of RF-PN-13 (the versions kept read from «Parámetros» inside it, the rest from the security
// file), who acts and when. Once it commits, the open screens of whoever may see Procesos hear processesChanged
// (ADR-0030), never before, with the name of who did it (RF-PN-08: «<nombre> borró este diagrama.»), as the list
// says who changed each one.
import type { Context } from "hono";
import type { Kysely, Transaction } from "kysely";
import type { AppEnv } from "@backend/app/appEnv";
import { events } from "@backend/app/events";
import { readParams } from "@backend/app/readParams";
import type { BpmnWrite } from "@modules/bpmn/server/bpmnWrite";
import type { BpmnTables } from "@modules/bpmn/server/tables";
import { processLimits, versionsKeptParam } from "@shared/processes/processLimits";
import { fromE4 } from "@shared/units/fromE4";
import { peopleNames } from "@backend/app/peopleNames";

// The name each file written records as its exporter.
const exporter = "Ferrebress";

export const processWrite = async <T>(
  c: Context<AppEnv>,
  operation: (write: BpmnWrite) => Promise<T & { id: string }>,
): Promise<T & { id: string }> => {
  const { db, clock, session } = c.var;
  const done = await db.transaction().execute(async (trx) => {
    const params = await readParams(trx);
    const limits = processLimits(fromE4(params[versionsKeptParam]));
    const write: BpmnWrite = {
      db: trx as unknown as Transaction<BpmnTables>,
      limits,
      exporter,
      userId: session.userId,
      now: clock().toISOString(),
    };
    return operation(write);
  });
  const nameOf = await peopleNames(db, [session.userId]);
  await events.sendAll("processesChanged", { id: done.id, by: nameOf(session.userId) });
  return done;
};

// The module's reads take the database as their own tables.
export const bpmnDb = (c: Context<AppEnv>): Kysely<BpmnTables> => c.var.db as unknown as Kysely<BpmnTables>;
