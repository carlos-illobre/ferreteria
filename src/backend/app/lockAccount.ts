// S11 SRV-2 (RF-US-31): first in the transaction that saves something of the person's own that goes with their account
// (forgetSettings). The account's row stays locked, so removing it waits, and two saves of the person go one after the
// other; one that arrives once it was taken away is refused as any request of that account (401 account_removed).
import type { Transaction } from "kysely";
import { forUpdate } from "@backend/db/dialect";
import type { Database } from "@backend/db/schema";
import { SigninError } from "@modules/signin/server/signinError";

export const lockAccount = async (trx: Transaction<Database>, userId: string): Promise<void> => {
  const account = await forUpdate(
    trx.selectFrom("authorized_user").select("id").where("id", "=", userId).where("removed_at", "is", null),
  ).executeTakeFirst();
  if (!account) throw new SigninError(401, "account_removed", "This account no longer has access.");
};
