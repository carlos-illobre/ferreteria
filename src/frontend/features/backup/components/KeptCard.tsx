// CU-20 RF-CF-10 RF-CF-12 ADR-0048 §7 §11.6: what is kept in Drive of each kind, the next annual copy that is deleted and the
// last monthly or annual copy to keep by hand.
import type { JSX } from "preact";
import { Button, Card, Icon } from "@modules/ui-kit/client/ui/index";
import { openInDrive } from "../openInDrive";
import { useBackup } from "../useBackup";
import { KeptCopies } from "./KeptCopies";
import styles from "./Parts.module.css";

const AnnualDeleted = (): JSX.Element | null => {
  const annual = useBackup().data.value.nextAnnualDeleted;
  if (!annual) return null;
  return (
    <div class={styles.row}>
      <Icon name="calendar-clock" class={styles.icon} />
      <span class={styles.text}>
        <span class={styles.name}>Próxima copia anual que se borra</span>
        <b>{`La de ${annual.year}, el ${annual.when}`}</b>
      </span>
    </div>
  );
};

const ToSafekeep = (): JSX.Element | null => {
  const copy = useBackup().data.value.toSafekeep;
  if (!copy) return null;
  return (
    <div class={styles.row}>
      <Icon name="archive" class={styles.icon} />
      <span class={styles.text}>
        <span class={styles.name}>Para guardar a mano en resguardo</span>
        <b class={styles.file}>{copy.name}</b>
      </span>
      <Button size="sm" icon="external-link" onClick={() => openInDrive(copy.url)}>
        Abrir
      </Button>
    </div>
  );
};

export const KeptCard = (): JSX.Element => (
  <Card title="Copias guardadas" isPop delay={80}>
    <div class={styles.body}>
      <KeptCopies />
      <AnnualDeleted />
      <ToSafekeep />
    </div>
  </Card>
);
