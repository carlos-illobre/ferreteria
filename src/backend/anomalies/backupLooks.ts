// CU-03, CU-20, RF-CF-13, ADR-0048 §11.10: how the anomalies of the copies show, for whoever holds backups.view: a
// copy that failed, changes left uncopied, a size that jumped, a copy gone from Drive and Drive cut by Google; those
// of the restore test, in backupTestLooks. All only marked reviewed.
import { countText } from "@modules/es-ar/shared/countText";
import { shopClock } from "@backend/app/shopClock";
import { whenText } from "@backend/app/whenText";
import type { AnomalyData, AnomalyDetail, AnomalyType } from "@shared/anomalies/types";
import { backupAnomalyKinds as kinds } from "@shared/backup/backupAnomalyKinds";
import { driveName } from "@shared/backup/driveSlots";
import { sizeText } from "@shared/backup/sizeText";
import {
  capital,
  copyName,
  inSentence,
  reasonFact,
  sinceText,
  toCopies,
  type Stopped,
} from "./backupLookWords";
import { compare, parsed, reviewOnly, type Look } from "./anomalyLook";

const copyAt = (at: string): string => `Copia de las ${shopClock(new Date(at))}`;

// Without the folder or the connection, no copy is made and Drive's may not be there to say they are.
const withoutDrive = new Set(["notConnected", "folderMissing", "wrongFolder"]);

const failedNote = ({ reason, room }: Stopped): string => {
  if (room)
    return `No se pudo armar la copia: quedaba menos del ${room.neededPercent} % libre en el servidor. Las copias anteriores siguen en Google Drive.`;
  const rest = withoutDrive.has(reason)
    ? "Hasta que se arregle, no se hacen copias."
    : "Las copias anteriores siguen en Google Drive.";
  return `${reasonFact({ reason, room })}. ${rest}`;
};

const backupCopyFailed: Look = ({ subject, data, now }) => {
  const facts = parsed(kinds.backupCopyFailed.data, data);
  const title = kinds.backupCopyFailed.title;
  if (!facts) return reviewOnly({ ...toCopies, title, what: subject });
  const why = facts.room ? "poco espacio en el servidor" : inSentence(reasonFact(facts));
  const lastGood = facts.lastGoodAt ? whenText(new Date(facts.lastGoodAt), now) : "Todavía no hay ninguna";
  return reviewOnly(
    { ...toCopies, title, what: `${copyAt(facts.startedAt)} · ${why}` },
    {
      type: "facts",
      note: failedNote(facts),
      facts: [
        ["Motivo", reasonFact(facts)],
        ["Última copia buena", lastGood],
      ],
    },
  );
};

const backupUncopied: Look = ({ subject, data, now }) => {
  const facts = parsed(kinds.backupUncopied.data, data);
  const title = kinds.backupUncopied.title;
  if (!facts) return reviewOnly({ ...toCopies, title, what: subject });
  const alert = countText(facts.alertHours, "hora");
  const passed = facts.alertHours === 1 ? "pasada la primera hora" : `pasadas las ${alert}`;
  return reviewOnly(
    {
      ...toCopies,
      title: `${title} hace ${countText(facts.hours, "hora")}`,
      what: `Desde ${sinceText(facts.lastGoodAt, now)}`,
    },
    {
      type: "facts",
      note: `Hubo ventas y cambios que todavía no están en ninguna copia. El aviso salta ${passed}.`,
      facts: [
        ["Última copia buena", whenText(new Date(facts.lastGoodAt), now)],
        ["Aviso a las", alert],
      ],
    },
  );
};

const jumpDetail = (facts: AnomalyData<"backupSizeJump">): AnomalyDetail => {
  const isSmaller = facts.bytes < facts.beforeBytes;
  const why = isSmaller
    ? "Achicó {} %. Puede ser que se hayan borrado muchos datos, o un ataque que los cifró. Revisalo antes de que se borren las copias viejas."
    : "Creció {} %. Puede ser que se hayan cargado muchos datos de una vez. Revisá que sea lo que esperabas.";
  return compare(
    ["Copia anterior", sizeText(facts.beforeBytes)],
    ["Esta copia", sizeText(facts.bytes)],
    why.replace("{}", String(facts.percent)),
  );
};

const backupSizeJump: Look = ({ subject, data }) => {
  const facts = parsed(kinds.backupSizeJump.data, data);
  if (!facts) return reviewOnly({ ...toCopies, title: kinds.backupSizeJump.title, what: subject });
  const title = `Una copia ${facts.bytes < facts.beforeBytes ? "achicó" : "creció"} mucho`;
  return reviewOnly({ ...toCopies, title, what: copyAt(facts.startedAt) }, jumpDetail(facts));
};

const backupCopyMissing: Look = ({ subject, data, now }) => {
  const facts = parsed(kinds.backupCopyMissing.data, data);
  const title = kinds.backupCopyMissing.title;
  if (!facts) return reviewOnly({ ...toCopies, title, what: subject });
  const name = copyName(facts, now);
  const { drive = 1 } = facts;
  return reviewOnly(
    { ...toCopies, title, what: `Copia ${name}` },
    {
      type: "facts",
      note: "La aplicación no la sacó: alguien la borró en Google Drive, o usó el acceso de la aplicación para hacerlo.",
      facts: [
        ["Copia", capital(name)],
        ...(drive > 1 ? [["Dónde", driveName(drive)] as [string, string]] : []),
        ["Se vio que faltaba", whenText(new Date(facts.seenAt), now)],
      ],
    },
  );
};

const backupDriveCut: Look = ({ data }) => {
  const drive = parsed(kinds.backupDriveCut.data, data)?.drive ?? 1;
  const title = `Google desconectó ${drive === 1 ? "Drive" : driveName(drive)}`;
  return reviewOnly({ ...toCopies, title, what: "Ahí no se guardan copias hasta conectarlo de nuevo" });
};

// RF-CF-31: the copies are safe in another Drive.
const backupDriveMissed: Look = ({ subject, data, now }) => {
  const facts = parsed(kinds.backupDriveMissed.data, data);
  if (!facts) return reviewOnly({ ...toCopies, title: kinds.backupDriveMissed.title, what: subject });
  const { drive = 1, startedAt, reason, lastGoodAt } = facts;
  const why = reasonFact({ reason, room: null });
  return reviewOnly(
    {
      ...toCopies,
      title: `Las copias no llegan a ${driveName(drive)}`,
      what: `Desde la ${inSentence(copyAt(startedAt))} · ${inSentence(why)}`,
    },
    {
      type: "facts",
      note: `${why}. Las copias se siguen guardando en otro Google Drive, y ahí se vuelve a intentar con cada una.`,
      facts: [
        ["Google Drive", String(drive)],
        ["La última que llegó", lastGoodAt ? whenText(new Date(lastGoodAt), now) : "Ninguna todavía"],
      ],
    },
  );
};

export const backupLooks = {
  backupCopyFailed,
  backupUncopied,
  backupSizeJump,
  backupCopyMissing,
  backupDriveCut,
  backupDriveMissed,
} satisfies Partial<Record<AnomalyType, Look>>;
