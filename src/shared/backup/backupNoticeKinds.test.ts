// RF-CF-13, ADR-0048 §11.10: the notices of the copies are for everyone who holds backups.manage, at the top of
// «Copias de seguridad», in plain words without emails nor data of the business.
import * as v from "valibot";
import { describe, expect, it } from "vitest";
import { permissionCatalog } from "@shared/roles/permissionCatalog";
import { backupNoticeKinds } from "./backupNoticeKinds";

const kinds = Object.values(backupNoticeKinds);

describe("backupNoticeKinds", () => {
  it("RF-CF-13: every kind asks for backups.manage, exclusive, and shows at the place «backups»", () => {
    expect(new Set(kinds.map(({ permission }) => permission))).toEqual(new Set(["backups.manage"]));
    expect(permissionCatalog.exclusive.has("backups.manage")).toBe(true);
    expect(new Set(kinds.map(({ place }) => place))).toEqual(new Set(["backups"]));
  });

  it.each([
    [
      backupNoticeKinds.backupAnnualSoon.text({ year: 2027, days: 30 }),
      "Dentro de 30 días se borra la copia anual de 2027. Si la necesitás, guardala a mano.",
    ],
    [
      backupNoticeKinds.backupSafekeep.text({ kind: "mensual", environment: "produccion" }),
      "Hay una copia mensual nueva: copiala a resguardo-produccion.",
    ],
    [
      backupNoticeKinds.backupSettingChanged.text({
        who: "Usuario de prueba",
        setting: "Cada cuántas horas se hace una copia",
        before: "2 horas",
        after: "4 horas",
      }),
      "Usuario de prueba cambió «Cada cuántas horas se hace una copia» de 2 horas a 4 horas.",
    ],
    [
      backupNoticeKinds.backupShopHoursChanged.text({
        who: "Usuario de prueba",
        before: "lunes a viernes de 9 a 17",
        after: "lunes a sábado de 9 a 13",
      }),
      "Usuario de prueba cambió el horario del local de lunes a viernes de 9 a 17 a lunes a sábado de 9 a 13.",
    ],
    [
      backupNoticeKinds.backupDriveConnected.text({ who: "Usuario de prueba" }),
      "Usuario de prueba conectó Google Drive para las copias.",
    ],
    [
      backupNoticeKinds.backupDriveDisconnected.text({ who: "Usuario de prueba" }),
      "Usuario de prueba desconectó Google Drive: se dejan de hacer copias. Las que están en Drive quedan.",
    ],
    [
      backupNoticeKinds.backupRestored.text({ name: "ferrebress-pruebas-2026-12-20T0600Z-diaria.db.gz" }),
      "Se restauró la copia ferrebress-pruebas-2026-12-20T0600Z-diaria.db.gz desde la terminal del servidor.",
    ],
    // ADR-0048 §12 (S2 report 1 SRV-2): the changes of roles and permissions after the copy, left as it has them.
    [
      backupNoticeKinds.backupRestored.text({ name: "ferrebress-pruebas-copia.db.gz", changes: 0 }),
      "Se restauró la copia ferrebress-pruebas-copia.db.gz desde la terminal del servidor.",
    ],
    [
      backupNoticeKinds.backupRestored.text({ name: "ferrebress-pruebas-copia.db.gz", changes: 1 }),
      "Se restauró la copia ferrebress-pruebas-copia.db.gz desde la terminal del servidor. Un cambio de roles o permisos hecho después de la copia quedó como estaba en ella: revisalo en Administración.",
    ],
    [
      backupNoticeKinds.backupRestored.text({ name: "ferrebress-pruebas-copia.db.gz", changes: 3 }),
      "Se restauró la copia ferrebress-pruebas-copia.db.gz desde la terminal del servidor. 3 cambios de roles o permisos hechos después de la copia quedaron como estaban en ella: revisalos en Administración.",
    ],
  ])("ADR-0048 §11.10: «%s»", (text, expected) => {
    expect(text).toBe(expected);
  });

  it("RF-CF-13: who did it is a name, never an email", () => {
    const { params } = backupNoticeKinds.backupDriveConnected;
    expect(v.safeParse(params, { who: "Usuario de prueba" }).success).toBe(true);
    expect(v.safeParse(params, { who: "usuario1@ejemplo.com" }).success).toBe(false);
  });
});
