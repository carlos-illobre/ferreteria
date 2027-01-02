// CU-20 RF-CF-12: the state of the copies: the last and the next copy and restore test, «Hacer una copia ahora» and the way
// to the settings.
import type { JSX } from "preact";
import { Button, Card, Help, useViewport } from "@modules/ui-kit/client/ui/index";
import { canDo } from "@domain/Access/canDo";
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
      En <b>Ajustes</b> se elige cada cuánto se copia, cuántas se guardan y cuándo avisa.
    </p>
  </Help>
);

const Actions = (): JSX.Element => {
  const store = useBackup();
  return (
    <div class={styles.actions}>
      {canDo("backups.settings") && (
        <Button
          variant="soft"
          icon="sliders-horizontal"
          data-shortcut="backups.settings"
          onClick={() => (store.isOpen.value = true)}
        >
          Ajustes
        </Button>
      )}
      {store.data.value.connection === "connected" && canDo("backups.copy") && <BackupNow />}
    </div>
  );
};

export const StateCard = (): JSX.Element => {
  const isPhone = useViewport().isPhone.value;
  const help = (
    <>
      <BackupHelp />
      {!isPhone && <Actions />}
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
        {isPhone && <Actions />}
      </div>
    </Card>
  );
};
