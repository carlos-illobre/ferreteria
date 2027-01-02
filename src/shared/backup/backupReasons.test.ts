// CU-20 «ver el estado», RF-CF-12, RF-CF-13: why a copy or a test failed, and each alert, in plain words.
import * as v from "valibot";
import { expect, it } from "vitest";
import { backupReasons, type BackupReason } from "./backupReasons";

const copy = { copy: "La copia anual de 2027" };

const texts: [BackupReason, object, string][] = [
  ["unreachable", {}, "No se pudo llegar a Google Drive."],
  ["accessCut", {}, "Google cortó el acceso a Drive."],
  ["notConnected", {}, "Google Drive no está conectado."],
  ["driveFull", {}, "No hay lugar en Google Drive."],
  ["driveRefused", {}, "Google Drive no aceptó la copia."],
  ["folderMissing", {}, "No se encuentra la carpeta de Drive de este sistema."],
  ["wrongFolder", {}, "La carpeta de Drive no es la de este sistema."],
  ["noSpace", {}, "No hay lugar en el servidor para armar la copia."],
  ["badDatabase", {}, "La base no pasó la revisión."],
  ["uploadChanged", {}, "La copia no llegó igual a Google Drive."],
  ["accountOut", {}, "Su cuenta ya no es de un SuperAdministrador: no se le mandan copias."],
  ["driveMissed", { drive: 2 }, "Las copias no están llegando a Google Drive 2."],
  ["driveMissed", {}, "Las copias no están llegando a Google Drive."],
  ["copyMissing", { name: "x", drive: 3 }, "Falta en Google Drive 3 la copia x, y el sistema no la sacó."],
  ["copyFailed", {}, "La copia no se pudo terminar."],
  ["recoverWentBack", {}, "El sistema no arrancó con esa copia: quedó como estaba antes."],
  ["fileUnreadable", {}, "El servidor no puede leer alguno de los archivos."],
  ["interrupted", {}, "El servidor se apagó antes de que terminara."],
  ["testDownloadChanged", copy, "La copia anual de 2027 no bajó igual de Google Drive."],
  ["testDamaged", copy, "La copia anual de 2027 no pasó la revisión."],
  ["testRowsChanged", copy, "La copia anual de 2027 no tiene las filas que tenía al copiarla."],
  ["testNotUpToDate", copy, "La copia anual de 2027 no se pudo poner al día con la versión de hoy."],
  [
    "testFilesMissing",
    { ...copy, count: 3 },
    "La copia anual de 2027 necesita 3 archivos que no están en Google Drive.",
  ],
  ["testFilesUnchecked", {}, "No se miraron los archivos de las copias: todavía faltan subir algunos."],
  [
    "testBaseMissing",
    copy,
    "La copia anual de 2027 es incremental y su copia completa ya no está en Google Drive como se copió.",
  ],
  [
    "incrementalsLost",
    { count: 3, drive: 2 },
    "3 copias incrementales de Google Drive 2 ya no sirven: su copia completa falta o cambió.",
  ],
  ["fullAgain", {}, "Se hizo completa: la anterior completa falta o cambió en Google Drive."],
  ["testFailed", {}, "La prueba de restauración no se pudo terminar."],
  ["testSlow", { minutes: 45 }, "La prueba de restauración tardó 45 minutos."],
  ["uncopiedChanges", { hours: 6 }, "Hay cambios sin copiar desde hace 6 horas."],
  ["sizeJump", { percent: 80, isSmaller: true }, "La copia nueva es un 80 % más chica que la anterior."],
  ["sizeJump", { percent: 120, isSmaller: false }, "La copia nueva es un 120 % más grande que la anterior."],
  [
    "copyMissing",
    { name: "ferrebress-pruebas-2026-12-20T0600Z-diaria.db.gz" },
    "Falta en Google Drive la copia ferrebress-pruebas-2026-12-20T0600Z-diaria.db.gz, y el sistema no la sacó.",
  ],
];

it.each(texts)("CU-20: %s with %j says «%s»", (reason, params, text) => {
  const { params: schema, text: textOf } = backupReasons[reason] as {
    params: v.GenericSchema;
    text: (params: unknown) => string;
  };
  expect(textOf(v.parse(schema, params))).toBe(text);
});

it("RF-CF-12: every reason has its plain words", () => {
  expect(new Set(texts.map(([reason]) => reason))).toEqual(new Set(Object.keys(backupReasons)));
});
