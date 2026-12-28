// RF-TE-26, RF-TE-35, ADR-0058 §5: the list sent replaces the one the user had. Only the rows that differ are written,
// so the audit says which keys changed.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { forUpdate } from "@backend/db/dialect";
import type { Shortcuts } from "@shared/settings/types";
import { shortcutsOf } from "./shortcutsOf";

type Choice = Shortcuts["choices"][number];

export const saveShortcuts = async (c: Context<AppEnv>, shortcuts: Shortcuts): Promise<Shortcuts> => {
  const { userId } = c.var.session;
  const now = c.var.clock().toISOString();
  await c.var.db.transaction().execute(async (trx) => {
    // Two computers saving at once go one after the other; the last one stays.
    await forUpdate(trx.selectFrom("authorized_user").select("id").where("id", "=", userId)).execute();
    const before = await shortcutsOf(trx, userId);
    const isKept = ({ action }: Choice): boolean => shortcuts.choices.some((one) => one.action === action);
    const gone = before.filter((one) => !isKept(one)).map(({ action }) => action);
    const changed = shortcuts.choices.filter(
      ({ action, keys }) => !before.some((one) => one.action === action && one.keys === keys),
    );
    if (gone.length)
      await trx
        .deleteFrom("user_shortcut")
        .where("user_id", "=", userId)
        .where("action", "in", gone)
        .execute();
    for (const { action, keys } of changed)
      await trx
        .insertInto("user_shortcut")
        .values({ user_id: userId, action, keys, updated_at: now })
        .onConflict((conflict) =>
          conflict.columns(["user_id", "action"]).doUpdateSet({ keys, updated_at: now }),
        )
        .execute();
  });
  return shortcuts;
};
