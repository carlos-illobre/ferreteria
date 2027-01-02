// CU-20 RF-CF-12: the state of the copies: the last and the next copy and restore test, and «Hacer una copia ahora».
import type { JSX } from "preact";
import { Card, Help, useViewport } from "@modules/ui-kit/client/ui/index";
import { canDo } from "@domain/Access/canDo";
import type { BackupConnection } from "@shared/backup/types";
import { useBackup } from "../useBackup";
import { BackupNow } from "./BackupNow";
import { LastCopyStat, LastTestStat, NextCopyStat, NextTestStat } from "./CopyStats";
import styles from "./Parts.module.css";

const BackupHelp = (): JSX.Element => (
  <Help title="Las copias de seguridad" width={360}>
    <p>
      El sistema guarda solo una <b>copia de los datos del negocio</b> en Google Drive: varias veces por día
      en el horario del local y una todos los días después de cerrar.
    </p>
    <p>
      Cada tanto <b>prueba que se puedan restaurar</b>. Restaurar una copia se hace solo por la terminal del
      servidor.
    </p>
    <p>
      Más abajo se elige <b>cada cuánto se copia, qué se copia y cuántas se guardan</b>, con lo que ocuparía.
    </p>
  </Help>
);

const hasCopyNow = (connection: BackupConnection): boolean =>
  connection === "connected" && canDo("backups.copy");

export const StateCard = (): JSX.Element => {
  const isPhone = useViewport().isPhone.value;
  const canCopy = hasCopyNow(useBackup().data.value.connection);
  const help = (
    <>
      <BackupHelp />
      {!isPhone && canCopy && <BackupNow />}
    </>
  );
  return (
    <Card title="Estado" help={help} isPop>
      <div class={styles.body}>
        <div class={styles.stats}>
          <LastCopyStat />
          <NextCopyStat />
          <LastTestStat />
          <NextTestStat />
        </div>
        {isPhone && canCopy && <BackupNow />}
      </div>
    </Card>
  );
};
