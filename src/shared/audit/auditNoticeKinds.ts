// Avisos por permiso of Actividad (RF-AU-15, ADR-0050 §7, ADR-0047 §9, ADR-0056 §2): the years the activity is kept
// lowered, for everyone who holds audit.manage, above «Quién puede entrar» in Administración, so a change nobody
// expected can be undone before anything is deleted. Joined with the other areas' in @shared/notices/noticeKinds.
import * as v from "valibot";
import { declareNoticeKind } from "@modules/notices/shared/declareNoticeKind";
import type { NoticePlace } from "@shared/notices/types";

const shown = { permission: "audit.manage", place: "users" } as const satisfies {
  permission: string;
  place: NoticePlace;
};

const years = v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(100));

export const auditNoticeKinds = {
  auditKeepingLowered: declareNoticeKind({
    ...shown,
    // since: the day it applies, in words («27 de diciembre»).
    params: v.object({ before: years, after: years, since: v.pipe(v.string(), v.maxLength(40)) }),
    text: ({ before, after, since }) =>
      `Se cambió cuánto se guarda la actividad: de ${before} a ${after} años, rige desde el ${since}.`,
  }),
};
