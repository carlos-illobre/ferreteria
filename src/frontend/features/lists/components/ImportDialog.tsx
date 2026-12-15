// CU-04 RF-LP-01 RF-LP-02 RF-LP-03 RF-LP-07
import type { JSX } from "preact";
import { formatThousands } from "@lib/format/formatThousands";
import { Button, Icon, Meter, Overlay } from "@lib/ui/index";
import { useLists } from "../useLists";
import { ListsIcon } from "./ListsIcon";
import text from "./listsText.module.css";
import styles from "./ImportDialog.module.css";

const steps = [
  [<ListsIcon name="file-check" />, "Se subió el archivo"],
  [<Icon name="scan-text" />, "Reconociendo el proveedor"],
  [<ListsIcon name="list-checks" />, "Leyendo productos"],
  [<ListsIcon name="git-merge" />, "Comparando con la lista anterior"],
] as const;

// Each step lights up when it is done (docs/ux/maqueta lists.html doImport).
const Step = ({ index, done }: { index: number; done: number }): JSX.Element => {
  const [icon, label] = steps[index] ?? steps[0];
  const isDone = index < done;
  return (
    <div class={`${styles.step} ${isDone ? "" : styles.isOff}`}>
      <span class={styles.tile}>{icon}</span>
      <span class={styles.grow}>{label}</span>
      <span class={text.quieter}>{isDone ? "Listo" : ""}</span>
    </div>
  );
};

// The supplier is recognised and the products read; it can go on in the background (CU-04).
export const ImportDialog = (): JSX.Element => {
  const lists = useLists();
  const done = lists.importStep.value ?? steps.length;
  const percent = (done / steps.length) * 100;
  const { list } = lists.data.sample;
  const close = (): void => void (lists.isImportShown.value = false);
  return (
    <Overlay
      title="Importando"
      icon="upload"
      foot={
        <>
          <span class={styles.grow} />
          <Button variant="plain" onClick={close}>
            Seguir en segundo plano
          </Button>
        </>
      }
      onClose={close}
    >
      <div class={styles.imp}>
        {steps.map((_, index) => (
          <Step key={index} index={index} done={done} />
        ))}
        <Meter value={percent} label="Avance" />
        <span class={`${text.quiet} ${text.num}`}>
          {`${list.file} · ${formatThousands((list.productCount * percent) / 100)} de ${formatThousands(list.productCount)}`}
        </span>
      </div>
    </Overlay>
  );
};
