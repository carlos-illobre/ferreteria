// ADR-0049 §4: at start, a public setting the database does not have yet is copied once from the server's env
// (CONTACT_EMAIL, GITHUB_ISSUES_REPO), so a new install is ready without opening the app; from then on the database
// rules and env changes nothing. An empty setting copies nothing; one that breaks its rule, neither, logged as an
// error without the value.
import * as v from "valibot";
import type { StartContext } from "@backend/app/featureModules";
import { publicSettings, type PublicSettingId } from "@shared/admin/publicSettings";

type StartedId = {
  [K in PublicSettingId]: (typeof publicSettings)[K]["env"] extends string ? K : never;
}[PublicSettingId];

// Those that start from the env.
const startedIds = (Object.keys(publicSettings) as PublicSettingId[]).filter(
  (id): id is StartedId => publicSettings[id].env !== null,
);

// The env value to copy, or null.
const envValue = (id: StartedId): string | null => {
  const { env, schema } = publicSettings[id];
  const parsed = v.safeParse(schema, process.env[env] ?? "");
  if (!parsed.success) console.error(`Datos públicos: ${env} no es válido; no se copió.`);
  return parsed.success && parsed.output !== "" ? parsed.output : null;
};

export const onStart = async ({ db, clock }: StartContext): Promise<void> => {
  for (const id of startedIds) {
    const value = envValue(id);
    if (value === null) continue;
    await db
      .insertInto("public_setting")
      .values({ id, value, updated_at: clock().toISOString() })
      .onConflict((conflict) => conflict.column("id").doNothing())
      .execute();
  }
};
