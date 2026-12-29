// Avisos por permiso of the secrets (ADR-0049 §3.4, ADR-0047 §9, ADR-0056 §2): a secret loaded, replaced or deleted,
// for everyone who holds secrets.manage, not only who did it, shown at the place «secrets» and joined with the other
// areas' in @shared/notices/noticeKinds. Their parameters are who did it (a name, never an email) and which secret, by
// its id: a notice has no field a value could go in. The GitHub project of the requests changed (S3 SRV-2) tells
// which one it is now: it is no secret. One that is about to expire, or did (RF-CF-27), goes at a place of its own, with
// how to renew it.
import * as v from "valibot";
import { dayMonthYear } from "@modules/es-ar/shared/dayMonthYear";
import { declareNoticeKind } from "@modules/notices/shared/declareNoticeKind";
import type { NoticePlace } from "@shared/notices/types";
import { issuesRepoSchema } from "../admin/schemas";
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

const expiry = {
  permission: "secrets.manage",
  place: "secretsExpiry",
  params: v.object({ secret: v.picklist(secretIds), day: v.pipe(v.string(), v.isoDate()) }),
} as const satisfies { permission: string; place: NoticePlace; params: unknown };

// «La clave de … de …», at the start of a sentence.
const capital = (words: string): string => words.charAt(0).toUpperCase() + words.slice(1);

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
  secretExpiring: declareNoticeKind({
    ...expiry,
    text: ({ secret, day }) =>
      `${capital(secretCatalog[secret].name)} vence el ${dayMonthYear(day)}. Después ${secretCatalog[secret].stops}: renovala antes.`,
  }),
  secretExpired: declareNoticeKind({
    ...expiry,
    text: ({ secret, day }) =>
      `${capital(secretCatalog[secret].name)} venció el ${dayMonthYear(day)}: ${secretCatalog[secret].stops}. Hay que cargar una nueva.`,
  }),
  issuesRepoChanged: declareNoticeKind({
    ...shown,
    params: v.object({ who, repo: issuesRepoSchema }),
    text: ({ who, repo }) => `${who} cambió el proyecto de GitHub de los pedidos de lectores a ${repo}.`,
  }),
};
