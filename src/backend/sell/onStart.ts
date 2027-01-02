// RF-VE-19: who charged the sales written before it was kept (or by the version before, while both ran), when Actividad says it for
// certain; the rest stay without a name. The log is only read (RF-AU-13). At each start, once the server listens, since nothing
// waits for it: a sale that already says it is never touched.
import type { ExpressionBuilder, Kysely } from "kysely";
import type { AfterListen, StartContext } from "@backend/app/featureModules";
import type { Database } from "@backend/db/schema";

// Who acted charged it: here, or without internet (what was kept only goes out with whoever made it, RF-SC-20).
const charged = ["sell.charged", "sell.chargedOffline"];
// «Registrar igual»: who acted decided; who made it is the person it is about (RF-SC-16).
const decided = ["anomalies.saleRecorded"];
// Who acted loaded it from paper, which does not say who sold (RF-VE-05).
const loaded = ["sales.paperSaved"];

// Done, about this sale, and with somebody the app knows.
const entryOf = (eb: ExpressionBuilder<Database, "sale">, types: string[]) =>
  eb
    .selectFrom("audit_target as about")
    .innerJoin("audit_entry as entry", "entry.id", "about.entry_id")
    .where("about.kind", "=", "sale")
    .whereRef("about.target_id", "=", "sale.id")
    .where("entry.outcome", "=", "done")
    .where("entry.type", "in", types)
    .limit(1);

const whoActed = (eb: ExpressionBuilder<Database, "sale">, types: string[]) =>
  entryOf(eb, types).innerJoin("authorized_user as person", "person.id", "entry.user_id").select("person.id");

const whoItIsAbout = (eb: ExpressionBuilder<Database, "sale">) =>
  entryOf(eb, decided)
    .innerJoin("audit_target as maker", (join) =>
      join.onRef("maker.entry_id", "=", "entry.id").on("maker.kind", "=", "person"),
    )
    .innerJoin("authorized_user as person", "person.id", "maker.target_id")
    .select("person.id");

const fillSellers = async (db: Kysely<Database>): Promise<void> => {
  await db
    .updateTable("sale")
    .set((eb) => ({ charged_by: eb.fn.coalesce(whoActed(eb, charged), whoItIsAbout(eb)) }))
    .where("charged_by", "is", null)
    .where("is_paper", "=", 0)
    .execute();
  await db
    .updateTable("sale")
    .set((eb) => ({ loaded_by: whoActed(eb, loaded) }))
    .where("loaded_by", "is", null)
    .where("is_paper", "=", 1)
    .execute();
};

export const onStart =
  async ({ db }: StartContext): Promise<AfterListen> =>
  () =>
    fillSellers(db);
