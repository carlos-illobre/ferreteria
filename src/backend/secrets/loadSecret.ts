// POST /api/secrets/save (RF-CF-16, ADR-0049 §3): loading or replacing a secret. It is tested first (§3.5): refused,
// nothing is kept and the answer says why. Passed, its file is written by a rename (§3.2) and dated now («Cargada el
// <fecha>»), together with the notice to everyone with secrets.manage of who loaded or replaced which one (§3.4,
// S3 SRV-1), one change of the secret at a time (S3 SRV-13). The value never comes back (§3.1): the answer is the
// screen as it is now.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { auditSummary } from "@backend/app/audit";
import { personName } from "@backend/app/personName";
import { secretCatalog, type SecretId } from "@shared/secrets/secretCatalog";
import type { SaveSecret, SaveSecretAnswer } from "@shared/secrets/types";
import { changeWithNotice } from "./changeWithNotice";
import { secretLock } from "./secretLock";
import { secretRefusalCodes } from "./secretRefusalCodes";
import { secretTests } from "./secretTests";
import { secretShown, secretsOf } from "./secretsOf";

const targetsOf = (id: SecretId) => [{ kind: "secret", id, name: secretCatalog[id].name }];

// A secret the server already had, also only in its env, is replaced.
const keep = async (
  c: Context<AppEnv>,
  { secret, value }: SaveSecret,
  expiresAt: string | null,
): Promise<void> => {
  const wasThere = (await secretShown(c.var.filesDir, secret)).state !== "missing";
  const who = await personName(c.var.db, c.var.session.userId);
  await changeWithNotice(c, {
    secret,
    value,
    expiresAt,
    kind: wasThere ? "secretReplaced" : "secretLoaded",
    who,
  });
};

export const loadSecret = async (c: Context<AppEnv>, sent: SaveSecret): Promise<SaveSecretAnswer> => {
  const targets = targetsOf(sent.secret);
  // RF-CF-27: when it expires, told while it is tested and kept only with it.
  const told: { expiresAt: string | null } = { expiresAt: null };
  const refusal = await secretTests[sent.secret](c, sent.value, async (at) => void (told.expiresAt = at));
  if (refusal) {
    auditSummary({ targets, rejected: secretRefusalCodes[refusal] });
    return { isSaved: false, refusal };
  }
  auditSummary({ targets });
  await secretLock(sent.secret, () => keep(c, sent, told.expiresAt));
  return { isSaved: true, data: await secretsOf(c) };
};
