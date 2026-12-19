// RF-GE-10, ADR-0034 §1: the kept examples for the AI test as Anomalías shows them to be checked: by kind
// («Remito 1» to «Comprobante 4»), each with its photo and what was confirmed, in words.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import type { ShownExample } from "@shared/anomalies/types";
import type { DocumentKind } from "@shared/reading/types";
import { exampleFacts } from "./exampleFacts";

const kindNames: Record<DocumentKind, string> = {
  deliveryNote: "Remito",
  invoice: "Factura",
  notebook: "Hoja del cuaderno",
  receipt: "Comprobante",
};

const kinds = Object.keys(kindNames) as DocumentKind[];

// The answer was written by keepExample in its kind's schema.
const factsOf = (kind: DocumentKind, answer: string): [string, string][] =>
  (exampleFacts[kind] as (read: unknown) => [string, string][])(JSON.parse(answer));

export const shownExamples = async (db: Kysely<Database>): Promise<ShownExample[]> => {
  const rows = await db
    .selectFrom("ai_example")
    .select(["id", "kind", "answer"])
    .where("answer", "is not", null)
    .$narrowType<{ answer: string }>()
    .orderBy("created_at")
    .orderBy("id")
    .execute();
  return kinds.flatMap((kind) =>
    rows
      .filter((row) => row.kind === kind)
      .map(({ id, answer }, at) => ({
        id,
        photo: `/api/reading/example/${id}`,
        title: `${kindNames[kind]} ${at + 1}`,
        facts: factsOf(kind, answer),
      })),
  );
};
