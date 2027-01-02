// CU-03, CU-20, RF-CF-18, ADR-0048 §10 and §11.10: how the anomalies of the restore test show: a copy that would not be
// restored, a test that stopped before saying so, and one slower than the setting.
import { countText } from "@modules/es-ar/shared/countText";
import type { AnomalyData, AnomalyDetail, AnomalyType } from "@shared/anomalies/types";
import { backupAnomalyKinds as kinds, type badCopyReasons } from "@shared/backup/backupAnomalyKinds";
import { parsed, reviewOnly, type Look } from "./anomalyLook";
import { capital, copyName, reasonFact, sinceText, toCopies } from "./backupLookWords";

const downloaded = "La copia que se bajó de Google Drive";

// Why the copy would not be restored, in the note and as a fact.
const badCopyWords: Record<(typeof badCopyReasons)[number], [note: string, fact: string]> = {
  testDownloadChanged: [`${downloaded} no es igual a la que se subió`, "No coincide con la que se subió"],
  testDamaged: [`${downloaded} no pasó la revisión`, "No pasó la revisión"],
  testRowsChanged: [
    `${downloaded} no tiene los datos que tenía al hacerla`,
    "No tiene los datos que tenía al hacerla",
  ],
  testNotUpToDate: [
    `${downloaded} no se pudo poner al día con la versión de hoy`,
    "No se pudo poner al día con la versión de hoy",
  ],
  testFilesMissing: [
    "En Google Drive faltan archivos que esa copia necesita",
    "Le faltan fotos, documentos o planillas",
  ],
  testBaseMissing: [
    "Esa copia es incremental y la completa que necesita ya no está en Google Drive como se copió",
    "Le falta su copia completa",
  ],
};

// «Prueba de hoy», «Prueba del domingo», «Prueba del 08/12».
const testOf = (startedAt: string, now: Date): string => {
  const [day] = sinceText(startedAt, now).split(",") as [string];
  return `Prueba de ${day}`.replace("de el ", "del ");
};

const failedDetail = (facts: AnomalyData<"backupTestFailed">, now: Date): AnomalyDetail => {
  if (!facts.isCopyBad)
    return {
      type: "facts",
      note: "La prueba no se pudo terminar: no se sabe si las copias se podrían restaurar. La próxima vuelve a probar.",
      facts: [["Motivo", reasonFact(facts)]],
    };
  const [note, fact] = badCopyWords[facts.reason];
  return {
    type: "facts",
    note: `${note}: no se podría restaurar.`,
    facts: [
      ["Copia probada", capital(copyName(facts, now))],
      ["Motivo", fact],
    ],
  };
};

const backupTestFailed: Look = ({ subject, data, now }) => {
  const facts = parsed(kinds.backupTestFailed.data, data);
  const title = kinds.backupTestFailed.title;
  if (!facts) return reviewOnly({ ...toCopies, title, what: subject });
  return reviewOnly({ ...toCopies, title, what: testOf(facts.startedAt, now) }, failedDetail(facts, now));
};

const backupTestSlow: Look = ({ subject, data, now }) => {
  const facts = parsed(kinds.backupTestSlow.data, data);
  const title = kinds.backupTestSlow.title;
  if (!facts) return reviewOnly({ ...toCopies, title, what: subject });
  return reviewOnly(
    { ...toCopies, title, what: testOf(facts.startedAt, now) },
    {
      type: "facts",
      note: "Bajar y comprobar las copias tardó más de lo previsto: restaurar una de verdad también tardaría.",
      facts: [
        ["Tardó", countText(facts.minutes, "minuto")],
        ["Aviso a los", countText(facts.alertMinutes, "minuto")],
      ],
    },
  );
};

export const backupTestLooks = { backupTestFailed, backupTestSlow } satisfies Partial<
  Record<AnomalyType, Look>
>;
