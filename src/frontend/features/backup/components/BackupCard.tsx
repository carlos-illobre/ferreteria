// CU-20 RF-CF-08 RF-CF-12 ADR-0048 §3: the section of the part, in the card it shares with the activity: how the copies are connected, the last and the next copy,
// what needs doing now, «Hacer una copia ahora» and the way to everything else.
import type { JSX } from "preact";
import { countText } from "@modules/es-ar/shared/countText";
import { Button, Count, Help } from "@modules/ui-kit/client/ui/index";
import { CardSection } from "@domain/CardSection/CardSection";
import { useBackup } from "../useBackup";
import { Connection, ConnectionPill, DriveReturnNotice } from "./Connection";
import { BackupNow } from "./BackupNow";
import { FolderToMove, UncopiedNotice } from "./BackupAlerts";
import { PayrollNotice } from "./PayrollNotice";
import styles from "./BackupCard.module.css";

// S7 UI-7 RF-CF-23: preproduction makes no copies; its help says what it is for.
const NoCopiesHelp = (): JSX.Element => (
  <Help title="Las copias de seguridad" width={360}>
    <p>
      Este ambiente es una <b>copia para probar</b>: no guarda copias en Google Drive ni prueba restaurarlas.
    </p>
    <p>
      Sus datos se reemplazan con la próxima <b>copia de producción</b>, que se trae solo por la terminal del
      servidor.
    </p>
    <p>
      En <b>Ver todo</b> están sus avisos.
    </p>
  </Help>
);

const BackupHelp = (): JSX.Element =>
  useBackup().data.value.connection === "noCopies" ? <NoCopiesHelp /> : <UsualHelp />;

const UsualHelp = (): JSX.Element => (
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
      En <b>Ver todo</b> están los avisos, las copias que se guardan, las últimas operaciones y los ajustes.
    </p>
  </Help>
);

// RF-CF-13: the notices of the copies show on top of the whole part; the button says how many there are.
const SeeAll = (): JSX.Element => {
  const store = useBackup();
  const count = store.data.value.notices.length;
  return (
    <Button
      variant="plain"
      class={styles.seeAll}
      tip={count ? countText(count, "aviso de las copias", { many: "avisos de las copias" }) : undefined}
      onClick={() => (store.isOpen.value = true)}
    >
      Ver todo
      {count > 0 && <Count value={count} isStrong class={styles.count} />}
    </Button>
  );
};

// The buttons: connect while it is not; a copy now and everything else once it is. Without copies (RF-CF-23), only
// everything else: its notices («Se restauró la copia…»).
const Actions = (): JSX.Element | null => {
  const store = useBackup();
  const { connection } = store.data.value;
  if (connection === "unconfigured") return null;
  if (connection === "noCopies")
    return (
      <div class={styles.actions}>
        <SeeAll />
      </div>
    );
  return (
    <div class={styles.actions}>
      {connection === "connected" ? (
        <BackupNow />
      ) : (
        <Button variant="primary" icon="link" class={styles.grow} onClick={() => void store.connect()}>
          Conectar Google Drive
        </Button>
      )}
      <SeeAll />
    </div>
  );
};

export const BackupCard = (): JSX.Element => (
  <CardSection
    title="Copias de seguridad"
    help={
      <>
        <ConnectionPill />
        <BackupHelp />
      </>
    }
  >
    <div class={styles.body}>
      <DriveReturnNotice />
      <Connection />
      <FolderToMove />
      <UncopiedNotice />
      <PayrollNotice />
      <Actions />
    </div>
  </CardSection>
);
