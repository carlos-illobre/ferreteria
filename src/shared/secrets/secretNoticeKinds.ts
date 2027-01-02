// Avisos por permiso of the secrets (ADR-0049 §3.4, ADR-0047 §9, ADR-0056 §2): a secret loaded, replaced or deleted,
// for everyone who holds secrets.manage, not only who did it, shown at the place «secrets» and joined with the other
// areas' in @shared/notices/noticeKinds. Their parameters are who did it (a name, never an email) and which secret, by
// its id: a notice has no field a value could go in. The GitHub project of the requests changed (S3 SRV-2) tells
// which one it is now: it is no secret; and so does the AI model (ADR-0034 §1).
import * as v from "valibot";
import { declareNoticeKind } from "@modules/notices/shared/declareNoticeKind";
import type { NoticePlace } from "@shared/notices/types";
import { issuesRepoSchema } from "../admin/schemas";
import { aiModelSchema, recipeModelSchema } from "../reading/aiChoiceSchemas";
import { recipeModels } from "../reading/recipeModels";
import { aiModels } from "../reading/aiModels";
import { secretCatalog, secretIds } from "./secretCatalog";

const shown = { permission: "secrets.manage", place: "secrets" } as const satisfies {
  permission: string;
  place: NoticePlace;
};

const who = v.pipe(
  v.string(),
  v.maxLength(100),
  v.check((text) => !text.includes("@"), "never an email"),
);

const params = v.object({ who, secret: v.picklist(secretIds) });

export const secretNoticeKinds = {
  secretLoaded: declareNoticeKind({
    ...shown,
    params,
    text: ({ who, secret }) => `${who} cargó ${secretCatalog[secret].name}.`,
  }),
  secretReplaced: declareNoticeKind({
    ...shown,
    params,
    text: ({ who, secret }) => `${who} reemplazó ${secretCatalog[secret].name}.`,
  }),
  secretDeleted: declareNoticeKind({
    ...shown,
    params,
    text: ({ who, secret }) => `${who} borró ${secretCatalog[secret].name}.`,
  }),
  issuesRepoChanged: declareNoticeKind({
    ...shown,
    params: v.object({ who, repo: issuesRepoSchema }),
    text: ({ who, repo }) => `${who} cambió el proyecto de GitHub de los pedidos de lectores a ${repo}.`,
  }),
  aiModelChanged: declareNoticeKind({
    ...shown,
    params: v.object({ who, model: aiModelSchema }),
    text: ({ who, model }) => `${who} eligió ${aiModels[model].name} para leer las fotos.`,
  }),
  recipeModelChanged: declareNoticeKind({
    ...shown,
    params: v.object({ who, model: recipeModelSchema }),
    text: ({ who, model }) =>
      `${who} eligió ${recipeModels[model].name} para las listas de proveedores nuevas.`,
  }),
};
