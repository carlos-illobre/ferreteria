// CU-20 RF-CF-33 RF-CF-14: «Recuperar una copia», only for the SuperAdministrador: the copies, newest first, and the database of before an
// earlier recovery; the one chosen is prepared apart, touching nothing, and says what would be lost; then, writing a
// word, it is put in place.
import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { Button, Card, Notice, Pill } from "@modules/ui-kit/client/ui/index";
import { copyKindNames } from "@shared/backup/copyKindNames";
import { driveName } from "@shared/backup/driveSlots";
import { sizeText } from "@shared/backup/sizeText";
import type { RecoverCopy } from "@shared/backup/types";
import { createRecover, type Recover } from "../createRecover";
import { useBackup } from "../useBackup";
import { RecoverPlanView } from "./RecoverPlanView";
import styles from "./RecoverCard.module.css";

const shownAtFirst = 8;

const placeOf = ({ drives }: RecoverCopy): string =>
  drives.length > 0 ? drives.map(driveName).join(" y ") : "En el servidor";

const Row = ({ copy, recover }: { copy: RecoverCopy; recover: Recover }): JSX.Element => (
  <li class={styles.row}>
    <span class={styles.text}>
      <b>{copy.kind ? copy.when : `Como estaba antes de recuperar: ${copy.when}`}</b>
      <span class={styles.detail}>
        {[copy.kind && `Copia ${copyKindNames[copy.kind].one}`, sizeText(copy.sizeBytes), placeOf(copy)]
          .filter(Boolean)
          .join(" · ")}
      </span>
    </span>
    <Button
      size="sm"
      variant="soft"
      label={`Preparar la de ${copy.when}`}
      isBusy={recover.isBusy.value}
      onClick={() => void recover.prepare(copy)}
    >
      Preparar
    </Button>
  </li>
);

const Copies = ({ recover, copies }: { recover: Recover; copies: RecoverCopy[] }): JSX.Element => {
  const [isWhole, setWhole] = useState(false);
  const shown = isWhole ? copies : copies.slice(0, shownAtFirst);
  if (copies.length === 0) return <Notice isInline>No hay copias para recuperar todavía.</Notice>;
  return (
    <>
      <ul class={styles.list}>
        {shown.map((copy) => (
          <Row key={copy.id} copy={copy} recover={recover} />
        ))}
      </ul>
      {shown.length < copies.length && (
        <Button size="sm" variant="plain" onClick={() => setWhole(true)}>
          {`Ver las ${copies.length}`}
        </Button>
      )}
    </>
  );
};

const Choosing = ({ recover }: { recover: Recover }): JSX.Element => {
  const copies = recover.copies.value;
  if (copies) return <Copies recover={recover} copies={copies} />;
  return (
    <Button
      variant="soft"
      icon="history"
      class={styles.start}
      isBusy={recover.isBusy.value}
      onClick={() => void recover.look()}
    >
      Elegir una copia
    </Button>
  );
};

const Body = ({ recover }: { recover: Recover }): JSX.Element => {
  const { stage, plan, problem } = recover.state.value;
  if (stage === "preparing")
    return (
      <Notice isInline icon="hourglass">
        Bajando y revisando la copia. No se tocó nada: se puede seguir trabajando.
      </Notice>
    );
  if (stage === "ready" && plan) return <RecoverPlanView recover={recover} plan={plan} />;
  return (
    <>
      {problem && (
        <Notice tone="urgent" icon="triangle-alert" isInline>
          {problem}
        </Notice>
      )}
      <Choosing recover={recover} />
    </>
  );
};

export const RecoverCard = (): JSX.Element => {
  const [recover] = useState(createRecover);
  const { data } = useBackup();
  // Each change of the copies, told by the server, may be of this one too.
  useEffect(() => void recover.refresh(), [recover, data.value]);
  return (
    <Card title="Recuperar una copia" help={<Pill size="sm">Solo SuperAdministrador</Pill>} isPop delay={160}>
      <div class={styles.body}>
        <p class={styles.detail}>
          Todo el sistema vuelve a como estaba en la copia. Primero se prepara aparte, sin tocar nada, y dice
          qué se perdería.
        </p>
        <Body recover={recover} />
      </div>
    </Card>
  );
};
