// Avisos por permiso of the business Gmail (ADR-0049 §3.4, ADR-0056 §2, ADR-0062 §2): its keys loaded, connected or disconnected, for everyone who holds
// secrets.manage, over the keys. Who did it, by name; never the mailbox.
import * as v from "valibot";
import { declareNoticeKind } from "@modules/notices/shared/declareNoticeKind";
import type { NoticePlace } from "@shared/notices/types";

const shown = {
  permission: "secrets.manage",
  place: "secrets",
  params: v.object({
    who: v.pipe(
      v.string(),
      v.maxLength(100),
      v.check((text) => !text.includes("@"), "never an email"),
    ),
  }),
} as const satisfies { permission: string; place: NoticePlace; params: v.GenericSchema };

export const mailNoticeKinds = {
  mailClientSaved: declareNoticeKind({
    ...shown,
    text: ({ who }) => `${who} cargó las claves de Google del correo del negocio.`,
  }),
  mailConnected: declareNoticeKind({ ...shown, text: ({ who }) => `${who} conectó el Gmail del negocio.` }),
  mailDisconnected: declareNoticeKind({
    ...shown,
    text: ({ who }) => `${who} desconectó el Gmail del negocio.`,
  }),
};
