// RF-GE-10, ADR-0034 §1, ADR-0052 §2: the kept examples for the AI test as Administración shows them to be checked:
// by kind («Remitos»), the kinds with none left out, each one («Remito 1») with its photo and what was confirmed, in
// words.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import type { DocumentKind, ExampleGroup } from "@shared/reading/types";
import { exampleFacts } from "./exampleFacts";

// Each kind's name, for one and for the group.
const kindNames: Record<DocumentKind, [one: string, group: string]> = {
  deliveryNote: ["Remito", "Remitos"],
  invoice: ["Factura", "Facturas"],
  notebook: ["Hoja del cuaderno", "Hojas del cuaderno"],
  receipt: ["Comprobante", "Comprobantes"],
};

const kinds = Object.keys(kindNames) as DocumentKind[];

// The answer was written by keepExample in its kind's schema.
const factsOf = (kind: DocumentKind, answer: string): [string, string][] =>
  (exampleFacts[kind] as (read: unknown) => [string, string][])(JSON.parse(answer));

export const shownExamples = async (db: Kysely<Database>): Promise<ExampleGroup[]> => {
  const rows = await db
    .selectFrom("ai_example")
    .select(["id", "kind", "answer"])
    .where("answer", "is not", null)
    .$narrowType<{ answer: string }>()
    .orderBy("created_at")
    .orderBy("id")
    .execute();
  return kinds
    .map((kind) => ({
      name: kindNames[kind][1],
      examples: rows
        .filter((row) => row.kind === kind)
        .map(({ id, answer }, at) => ({
          id,
          photo: `/api/reading/example/${id}`,
          title: `${kindNames[kind][0]} ${at + 1}`,
          facts: factsOf(kind, answer),
        })),
    }))
    .filter(({ examples }) => examples.length > 0);
};
