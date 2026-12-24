// CU-04 RF-LP-01 RF-LP-02 RF-LP-03 RF-LP-07
import type { JSX } from "preact";
import { formatThousands } from "@modules/es-ar/shared/formatThousands";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Button, Icon, Meter, Overlay, OverlayFoot } from "@modules/ui-kit/client/ui/index";
import { useLists } from "../useLists";
import styles from "./ImportDialog.module.css";

const steps = [
  [<Icon name="file-check" />, "Se subió el archivo"],
  [<Icon name="scan-text" />, "Reconociendo el proveedor"],
  [<Icon name="list-checks" />, "Leyendo productos"],
  [<Icon name="git-merge" />, "Comparando con la lista anterior"],
] as const;

// Each step lights up when it is done.
const Step = ({ index, done }: { index: number; done: number }): JSX.Element => {
  const [icon, label] = steps[index] ?? steps[0];
  const isDone = index < done;
  return (
    <div class={`${styles.step} ${isDone ? "" : styles.isOff}`}>
      <span class={styles.tile}>{icon}</span>
      <span class={text.grow}>{label}</span>
      <span class={text.quieter}>{isDone ? "Listo" : ""}</span>
    </div>
  );
};

// While the file uploads its size is not known yet: only its name.
const progressOf = (
  { file, productCount }: { file: string; productCount: number },
  percent: number,
): string =>
  productCount === 0
    ? file
    : `${file} · ${formatThousands((productCount * percent) / 100)} de ${formatThousands(productCount)}`;

// The supplier is recognised and the products read; it can go on in the background (CU-04).
export const ImportDialog = (): JSX.Element => {
  const lists = useLists();
  const done = lists.importStep.value ?? steps.length;
  const percent = (done / steps.length) * 100;
  const list = lists.importing.value;
  const close = (): void => void (lists.isImportShown.value = false);
  return (
    <Overlay
      title="Importando"
      icon="upload"
      foot={
        <OverlayFoot>
          <Button variant="plain" onClick={close}>
            Seguir en segundo plano
          </Button>
        </OverlayFoot>
      }
      onClose={close}
    >
      <div class={styles.imp}>
        {steps.map((_, index) => (
          <Step key={index} index={index} done={done} />
        ))}
        <Meter value={percent} label="Avance" />
        <span class={`${text.quiet} ${text.num}`}>{progressOf(list, percent)}</span>
      </div>
    </Overlay>
  );
};
