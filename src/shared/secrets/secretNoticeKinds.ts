// Avisos por permiso of the secrets (ADR-0049 §3.4, ADR-0047 §9, ADR-0056 §2): a secret loaded, replaced or deleted,
// for everyone who holds secrets.manage, not only who did it, shown at the place «secrets» and joined with the other
// areas' in @shared/notices/noticeKinds. Their parameters are who did it (a name, never an email) and which secret, by
// its id: a notice has no field a value could go in.
import * as v from "valibot";
import { declareNoticeKind } from "@modules/notices/shared/declareNoticeKind";
import type { NoticePlace } from "@shared/notices/types";
import { secretCatalog, secretIds } from "./secretCatalog";

const shown = { permission: "secrets.manage", place: "secrets" } as const satisfies {
  permission: string;
  place: NoticePlace;
};

const params = v.object({
  who: v.pipe(
    v.string(),
    v.maxLength(100),
    v.check((text) => !text.includes("@"), "never an email"),
  ),
  secret: v.picklist(secretIds),
});

export const secretNoticeKinds = {
  secretLoaded: declareNoticeKind({
    ...shown,
    params,
    text: ({ who, secret }) => `${who} cargó «${secretCatalog[secret].name}».`,
  }),
  secretReplaced: declareNoticeKind({
    ...shown,
    params,
    text: ({ who, secret }) => `${who} reemplazó «${secretCatalog[secret].name}».`,
  }),
  secretDeleted: declareNoticeKind({
    ...shown,
    params,
    text: ({ who, secret }) => `${who} borró «${secretCatalog[secret].name}».`,
  }),
};
