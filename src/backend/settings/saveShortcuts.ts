// RF-TE-26, RF-TE-35, ADR-0058 §5: the list sent replaces the one the user had. Only the rows that differ are written,
// so the audit says which keys changed; a changed one is taken away and added, so it says of which action.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { forUpdate } from "@backend/db/dialect";
import type { Shortcuts } from "@shared/settings/types";
import { shortcutsOf } from "./shortcutsOf";

type Choices = Shortcuts["choices"];

// Those of `one` that `other` does not have the same.
const differing = (one: Choices, other: Choices): Choices =>
  one.filter(({ action, keys }) => !other.some((same) => same.action === action && same.keys === keys));

export const saveShortcuts = async (c: Context<AppEnv>, shortcuts: Shortcuts): Promise<Shortcuts> => {
  const { userId } = c.var.session;
  const now = c.var.clock().toISOString();
  await c.var.db.transaction().execute(async (trx) => {
    // Two computers saving at once go one after the other; the last one stays.
    await forUpdate(trx.selectFrom("authorized_user").select("id").where("id", "=", userId)).execute();
    const before = await shortcutsOf(trx, userId);
    const gone = differing(before, shortcuts.choices).map(({ action }) => action);
    const added = differing(shortcuts.choices, before);
    if (gone.length)
      await trx
        .deleteFrom("user_shortcut")
        .where("user_id", "=", userId)
        .where("action", "in", gone)
        .execute();
    if (added.length)
      await trx
        .insertInto("user_shortcut")
        .values(added.map((choice) => ({ user_id: userId, ...choice, updated_at: now })))
        .execute();
  });
  return shortcuts;
};
