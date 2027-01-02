// Avisos por permiso of Copias de seguridad (ADR-0048 §11.10, RF-CF-13, ADR-0047 §9, ADR-0056 §2): the kinds of notice
// this area leaves, for everyone who holds backups.view, shown at the place «backups», joined with the other areas'
// in @shared/notices/noticeKinds. Their parameters are plain text, never an email nor a datum of the business.
import * as v from "valibot";
import { declareNoticeKind } from "@modules/notices/shared/declareNoticeKind";
import type { NoticePlace } from "@shared/notices/types";
import { backupEnvironments } from "./backupEnvironment";
import { driveName, driveSlots } from "./driveSlots";

const shown = { permission: "backups.view", place: "backups" } as const satisfies {
  permission: string;
  place: NoticePlace;
};

// A short plain text: a person's name, a setting's name or its value as the screen writes it («2 horas»).
const plain = v.pipe(
  v.string(),
  v.maxLength(100),
  v.check((text) => !text.includes("@"), "never an email"),
);
// RF-CF-31: which Drive; an older notice has none, and it was the first.
const driveOf = v.object({ who: plain, drive: v.optional(v.picklist(driveSlots)) });
// The shop's hours in words: up to seven runs of days («lunes a viernes de 9 a 17, sábado de 9 a 13…»).
const hoursText = v.pipe(v.string(), v.maxLength(200));
const year = v.pipe(v.number(), v.integer(), v.minValue(2000), v.maxValue(9999));
const days = v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(1000));
// Optional: a notice of an older version has none.
const changeCount = v.optional(v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(1_000_000)));

const accessText = (changes: number): string => {
  if (changes === 0) return "";
  if (changes === 1)
    return " Un cambio de roles o permisos hecho después de la copia quedó como estaba en ella: revisalo en Administración.";
  return ` ${changes} cambios de roles o permisos hechos después de la copia quedaron como estaban en ella: revisalos en Administración.`;
};

export const backupNoticeKinds = {
  // ADR-0048 §7: an annual copy is deleted within the notice days of the settings.
  backupAnnualSoon: declareNoticeKind({
    ...shown,
    params: v.object({ year, days }),
    text: ({ year, days }) =>
      `Dentro de ${days} días se borra la copia anual de ${year}. Si la necesitás, guardala a mano.`,
  }),
  // ADR-0048 §11.6: a new monthly or annual copy to copy by hand to the safekeeping folder.
  backupSafekeep: declareNoticeKind({
    ...shown,
    params: v.object({ kind: v.picklist(["mensual", "anual"]), environment: v.picklist(backupEnvironments) }),
    text: ({ kind, environment }) => `Hay una copia ${kind} nueva: copiala a resguardo-${environment}.`,
  }),
  // ADR-0048 §8: a setting changed, with who and the value before and after.
  backupSettingChanged: declareNoticeKind({
    ...shown,
    params: v.object({ who: plain, setting: plain, before: plain, after: plain }),
    text: ({ who, setting, before, after }) => `${who} cambió «${setting}» de ${before} a ${after}.`,
  }),
  // ADR-0048 §6, RF-CF-04: the copies follow the shop's hours, so its change is told here too.
  backupShopHoursChanged: declareNoticeKind({
    ...shown,
    params: v.object({ who: plain, before: hoursText, after: hoursText }),
    text: ({ who, before, after }) => `${who} cambió el horario del local de ${before} a ${after}.`,
  }),
  // ADR-0048 §3: Drive connected or disconnected by a person (Google cutting it is an anomaly instead).
  backupDriveConnected: declareNoticeKind({
    ...shown,
    params: driveOf,
    text: ({ who, drive = 1 }) => `${who} conectó ${driveName(drive)} para las copias.`,
  }),
  backupDriveDisconnected: declareNoticeKind({
    ...shown,
    params: driveOf,
    text: ({ who, drive = 1 }) =>
      `${who} desconectó ${driveName(drive)}: ahí no se guardan más copias. Las que están quedan.`,
  }),
  // ADR-0048 §11.9, §12: a restore made from the server's terminal, told when the app starts again, with how many
  // changes of roles and permissions made after the copy it left as the copy has them.
  backupRestored: declareNoticeKind({
    ...shown,
    params: v.object({ name: v.pipe(v.string(), v.maxLength(200)), changes: changeCount }),
    text: ({ name, changes = 0 }) =>
      `Se restauró la copia ${name} desde la terminal del servidor.${accessText(changes)}`,
  }),
};
