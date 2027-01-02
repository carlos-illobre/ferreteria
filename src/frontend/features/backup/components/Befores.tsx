// CU-20 RF-CF-33: the databases of before each recovery, kept on the server: how much disk they take, going back to one («Volver a esta»),
// and deleting it, asked first. None goes by itself.
import type { JSX } from "preact";
import { Button, Overlay, OverlayFoot } from "@modules/ui-kit/client/ui/index";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { sumBy } from "@shared/arrays/sumBy";
import { sizeText } from "@shared/backup/sizeText";
import type { RecoverCopy } from "@shared/backup/types";
import type { Recover } from "../createRecover";
import styles from "./RecoverCard.module.css";

const DeleteDialog = ({ recover, copy }: { recover: Recover; copy: RecoverCopy }): JSX.Element => {
  const close = (): void => void (recover.asking.value = null);
  const foot = (
    <OverlayFoot back={{ onClick: close }}>
      <Button
        data-shortcut="window.main"
        data-shortcut-ask
        variant="dangerStrong"
        icon="trash-2"
        isBusy={recover.isBusy.value}
        onClick={() => void recover.remove()}
      >
        Borrar
      </Button>
    </OverlayFoot>
  );
  return (
    <Overlay
      title="Borrar la base de antes"
      icon="trash-2"
      isIconDesktopOnly
      foot={foot}
      width={440}
      onClose={close}
    >
      <p class={text.body}>
        {`Se liberan ${sizeText(copy.sizeBytes)} en el servidor, y ya no se puede volver a como estaba todo el ${copy.when}. Las copias de Google Drive quedan.`}
      </p>
    </Overlay>
  );
};

const Before = ({ recover, copy }: { recover: Recover; copy: RecoverCopy }): JSX.Element => (
  <li class={styles.row}>
    <span class={styles.text}>
      <b>{copy.when}</b>
      <span class={styles.detail}>{`${sizeText(copy.sizeBytes)} en el servidor`}</span>
    </span>
    <span class={styles.actions}>
      <Button
        size="sm"
        variant="soft"
        label={`Volver a la de ${copy.when}`}
        isBusy={recover.isBusy.value}
        onClick={() => void recover.prepare(copy)}
      >
        Volver a esta
      </Button>
      <Button
        size="sm"
        variant="danger"
        icon="trash-2"
        label={`Borrar la de ${copy.when}`}
        onClick={() => (recover.asking.value = copy)}
      >
        Borrar
      </Button>
    </span>
  </li>
);

export const Befores = ({ recover }: { recover: Recover }): JSX.Element | null => {
  const { befores } = recover.state.value;
  const asking = recover.asking.value;
  if (befores.length === 0) return null;
  const total = sizeText(sumBy(befores, ({ sizeBytes }) => sizeBytes));
  return (
    <div class={styles.befores}>
      <h3 class={styles.title}>{`Cómo estaba antes de recuperar: ${total} en el servidor`}</h3>
      <p class={styles.detail}>Quedan hasta que las borres. Cuando todo ande bien, no hacen falta.</p>
      <ul class={styles.list}>
        {befores.map((copy) => (
          <Before key={copy.id} recover={recover} copy={copy} />
        ))}
      </ul>
      {asking && <DeleteDialog recover={recover} copy={asking} />}
    </div>
  );
};
