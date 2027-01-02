// CU-20, RF-CF-13, ADR-0048 §11.10: the words the copies' anomalies share: why one stopped, a copy by its
// kind and day, an instant within a sentence («ayer, 16:00», «el lunes, 11:30») and the way to «Copias de seguridad».
import { dayMonth } from "@modules/es-ar/shared/dayMonth";
import { dayMonthYear } from "@modules/es-ar/shared/dayMonthYear";
import type { AnomalyData } from "@shared/anomalies/types";
import { backupReasons } from "@shared/backup/backupReasons";
import { copyKindNames } from "@shared/backup/copyKindNames";
import { businessDay } from "@backend/app/businessDay";
import { whenText } from "@backend/app/whenText";

export const toCopies = { kind: "backup", alt: "Ver las copias", origin: "/backups" } as const;

export type Stopped = Pick<AnomalyData<"backupCopyFailed">, "reason" | "room">;

// «No se pudo llegar a Google Drive», as a fact: without the full stop.
export const reasonFact = ({ reason, room }: Stopped): string =>
  room
    ? `Poco espacio libre en el servidor (${room.freePercent} %)`
    : backupReasons[reason].text({}).replace(/\.$/, "");

// Within a sentence; only a name keeps its capital.
export const inSentence = (text: string): string =>
  text.startsWith("Google") ? text : `${text.charAt(0).toLowerCase()}${text.slice(1)}`;

// «ayer, 16:00»; any other day takes its article: «el lunes, 11:30», «el 08/12, 09:12».
export const sinceText = (at: string, now: Date): string => {
  const when = whenText(new Date(at), now);
  return /^(Hoy|Ayer),/.test(when) ? inSentence(when) : `el ${inSentence(when)}`;
};

export const capital = (text: string): string => `${text.charAt(0).toUpperCase()}${text.slice(1)}`;

// «diaria del 08/12»; the oldest one kept may be of another year: «anual del 31/12/2025» (RF-CF-18).
export const copyName = (
  { copyKind, copyAt }: Pick<AnomalyData<"backupCopyMissing">, "copyKind" | "copyAt">,
  now: Date,
): string => {
  const day = businessDay(new Date(copyAt));
  const isThisYear = day.slice(0, 4) === businessDay(now).slice(0, 4);
  return `${copyKindNames[copyKind].one} del ${isThisYear ? dayMonth(day) : dayMonthYear(day)}`;
};
