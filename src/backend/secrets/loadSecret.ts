// POST /api/secrets/save (RF-CF-16, ADR-0049 §3): loading or replacing a secret. It is tested first (§3.5): refused,
// nothing is kept and the answer says why. Passed, its file is written by a rename (§3.2) and dated now («Cargada el
// <fecha>»), and everyone with secrets.manage gets the notice of who loaded or replaced which one (§3.4). The value
// never comes back (§3.1): the answer is the screen as it is now.
import { utimes } from "node:fs/promises";
import { join } from "node:path";
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { auditSummary } from "@backend/app/audit";
import { openNotice } from "@backend/app/openNotice";
import { personName } from "@backend/app/personName";
import { readSecret, secretsDirOf, writeSecret } from "@backend/app/secretFiles";
import { secretCatalog, type SecretId } from "@shared/secrets/secretCatalog";
import type { SaveSecret, SaveSecretAnswer, SecretRefusal } from "@shared/secrets/types";
import { secretTests } from "./secretTests";
import { secretFileOf, secretsOf } from "./secretsOf";

// RF-AU-10: why the audit says a key was refused.
const refusalCodes: Record<SecretRefusal, string> = {
  rejected: "secret_rejected",
  noAccess: "secret_no_access",
  unreachable: "secret_unreachable",
  needsRepo: "secret_needs_repo",
};

const targetsOf = (id: SecretId) => [{ kind: "secret", id, name: secretCatalog[id].name }];

// Written and dated by the application's clock, the day the screen shows.
const keep = async (c: Context<AppEnv>, { secret, value }: SaveSecret): Promise<boolean> => {
  const dir = secretsDirOf(c.var.filesDir);
  const file = secretFileOf(secret);
  const wasThere = (await readSecret(dir, file, process.env)) !== undefined;
  await writeSecret(dir, file, value);
  const now = c.var.clock();
  await utimes(join(dir, file), now, now);
  return wasThere;
};

export const loadSecret = async (c: Context<AppEnv>, sent: SaveSecret): Promise<SaveSecretAnswer> => {
  const targets = targetsOf(sent.secret);
  const refusal = await secretTests[sent.secret](c, sent.value);
  if (refusal) {
    auditSummary({ targets, rejected: refusalCodes[refusal] });
    return { isSaved: false, refusal };
  }
  auditSummary({ targets });
  const wasThere = await keep(c, sent);
  const { db, session } = c.var;
  const params = { who: await personName(db, session.userId), secret: sent.secret };
  const kind = wasThere ? "secretReplaced" : "secretLoaded";
  await openNotice(db, { kind, params, now: c.var.clock() });
  return { isSaved: true, data: await secretsOf(c) };
};
