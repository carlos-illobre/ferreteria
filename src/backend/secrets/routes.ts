// Claves de servicios, with a session (P-23, RF-CF-16, ADR-0049 §3; permisos.md secrets.manage, exclusive and with
// confirm, RF-US-29): the state of each secret (never its value, but the ending of a photo key) and its notices; loading or replacing one, tested
// first; deleting one; and the GitHub project of the requests, which decides where the GitHub key's power goes
// (S3 SRV-2), tested with the key in use; and so the AI models (ADR-0034 §1, ADR-0067 §9). «prepare» only asks to confirm who acts before the value leaves the
// device: the request layer keeps an action that waits for the confirmation in the tab, and a value must never be
// kept there (§3.1, «Lo que se pierde»). It changes nothing, so it has no audit of its own: the save it prepares has.
import { Hono } from "hono";
import { validBody } from "@modules/request-guard/server/validBody";
import {
  deleteSecretSchema,
  saveAiModelSchema,
  saveIssuesRepoSchema,
  saveRecipeModelSchema,
  saveSecretSchema,
} from "@shared/secrets/schemas";
import { securityLimits } from "@shared/security/securityLimits";
import { allow } from "@backend/app/access";
import { accountCap } from "@backend/app/accountCap";
import type { AppEnv } from "@backend/app/appEnv";
import { audit } from "@backend/app/audit";
import { loadSecret } from "./loadSecret";
import { removeSecret } from "./removeSecret";
import { saveAiModel } from "./saveAiModel";
import { saveRecipeModel } from "./saveRecipeModel";
import { saveIssuesRepo } from "./saveIssuesRepo";
import { secretsScreenOf } from "./secretsScreenOf";

// RNF-30: each of these tries a key with its service.
const keyTests = { perHour: securityLimits.keyTestsPerAccountHour };

export const routes = new Hono<AppEnv>()
  .get("/secrets", allow("secrets.manage"), async (c) => c.json(await secretsScreenOf(c)))
  .post("/prepare", allow("secrets.manage"), (c) => c.json({ isReady: true }))
  .post("/save", allow("secrets.manage"), audit("secrets.saved"), accountCap(keyTests), async (c) =>
    c.json(await loadSecret(c, await validBody(c, saveSecretSchema))),
  )
  .post("/delete", allow("secrets.manage"), audit("secrets.deleted"), async (c) =>
    c.json(await removeSecret(c, await validBody(c, deleteSecretSchema))),
  )
  .post(
    "/repo",
    allow("secrets.manage"),
    audit("secrets.repoSaved", { edits: ["public_setting"] }),
    accountCap(keyTests),
    async (c) => c.json(await saveIssuesRepo(c, await validBody(c, saveIssuesRepoSchema))),
  )
  .post(
    "/model",
    allow("secrets.manage"),
    audit("secrets.modelSaved", { edits: ["public_setting"] }),
    accountCap(keyTests),
    async (c) => c.json(await saveAiModel(c, await validBody(c, saveAiModelSchema))),
  )
  .post(
    "/recipeModel",
    allow("secrets.manage"),
    audit("secrets.recipeModelSaved", { edits: ["public_setting"] }),
    accountCap(keyTests),
    async (c) => c.json(await saveRecipeModel(c, await validBody(c, saveRecipeModelSchema))),
  );
