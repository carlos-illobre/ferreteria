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
import type { SaveSecret, SaveSecretAnswer, SecretRefusal } from "@shared/secrets/types";
import { changeWithNotice } from "./changeWithNotice";
import { secretLock } from "./secretLock";
import { secretTests } from "./secretTests";
import { secretShown, secretsOf } from "./secretsOf";

// RF-AU-10: why the audit says a key was refused.
const refusalCodes: Record<SecretRefusal, string> = {
  rejected: "secret_rejected",
  wrongKind: "secret_wrong_kind",
  noAccess: "secret_no_access",
  unreachable: "secret_unreachable",
  needsRepo: "secret_needs_repo",
};

const targetsOf = (id: SecretId) => [{ kind: "secret", id, name: secretCatalog[id].name }];

// A secret the server already had, also only in its env, is replaced.
const keep = async (c: Context<AppEnv>, { secret, value }: SaveSecret): Promise<void> => {
  const wasThere = (await secretShown(c.var.filesDir, secret)).state !== "missing";
  const who = await personName(c.var.db, c.var.session.userId);
  await changeWithNotice(c, { secret, value, kind: wasThere ? "secretReplaced" : "secretLoaded", who });
};

export const loadSecret = async (c: Context<AppEnv>, sent: SaveSecret): Promise<SaveSecretAnswer> => {
  const targets = targetsOf(sent.secret);
  const refusal = await secretTests[sent.secret](c, sent.value);
  if (refusal) {
    auditSummary({ targets, rejected: refusalCodes[refusal] });
    return { isSaved: false, refusal };
  }
  auditSummary({ targets });
  await secretLock(sent.secret, () => keep(c, sent));
  return { isSaved: true, data: await secretsOf(c) };
};
