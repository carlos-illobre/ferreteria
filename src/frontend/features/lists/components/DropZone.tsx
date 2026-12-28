// CU-04 RF-LP-01 RF-LP-02 RF-LP-03 RF-LP-10
import type { HTMLAttributes, JSX } from "preact";
import { useState } from "preact/hooks";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Button, Help, Icon } from "@modules/ui-kit/client/ui/index";
import { useLists } from "../useLists";
import { useListFile } from "./useListFile";
import styles from "./DropZone.module.css";

const HowTo = (): JSX.Element => (
  <Help title="Cómo se importa" width={360}>
    <p>Cuando un proveedor te manda su lista nueva (más o menos una vez por mes):</p>
    <ol>
      <li>
        Tocá <b>Elegir archivo</b> o arrastrá la planilla a la zona de arriba.
      </li>
      <li>Ferrebress reconoce de qué proveedor es y lee todos los productos.</li>
      <li>
        Al terminar te muestra qué cambió: productos nuevos, precios que subieron y los que ya no están.
      </li>
    </ol>
    <p>La lista nueva reemplaza a la anterior. Los precios viejos quedan guardados en el historial.</p>
  </Help>
);

// Dragging a file over it lights it up; dropping it imports it.
const useDrag = (onDrop: (file: File) => void): [boolean, HTMLAttributes<HTMLDivElement>] => {
  const [isOver, setIsOver] = useState(false);
  const over = (event: DragEvent): void => {
    event.preventDefault();
    setIsOver(true);
  };
  const leave = (event: DragEvent): void => {
    const into = event.relatedTarget as Node | null;
    if (!(event.currentTarget as Element).contains(into)) setIsOver(false);
  };
  const drop = (event: DragEvent): void => {
    event.preventDefault();
    setIsOver(false);
    const file = event.dataTransfer?.files[0];
    if (file) onDrop(file);
  };
  return [
    isOver,
    { onDragEnter: over, onDragOver: over, onDragLeave: leave, onDragEnd: leave, onDrop: drop },
  ];
};

// The only way in on the computer: drag the file here or choose it (lineamientos «Planillas»). The
// reader recognises the supplier by itself (RF-LP-02, RF-LP-03).
export const DropZone = (): JSX.Element => {
  const lists = useLists();
  const picker = useListFile();
  const [isOver, drag] = useDrag(lists.startImport);
  return (
    <div
      class={`${styles.drop} ${isOver ? styles.isOver : ""}`}
      {...drag}
      onClick={(event) => (event.target as Element).closest("button") || picker.open()}
    >
      <span class={styles.tile}>
        <Icon name="upload" size="l" class={styles.bob} />
      </span>
      <span class={styles.grow}>
        <span class={text.section}>Arrastrá la planilla acá</span>
        <span class={text.quiet}>
          O tocá para elegirla. Excel (.xlsx, .xls) o .csv: reconoce solo de qué proveedor es.
        </span>
      </span>
      <Button
        variant="primary"
        icon="folder-open"
        class={styles.pick}
        data-mark-main
        // Alt + P is the question's while there is one (VatAsk).
        data-shortcut={lists.side.value === "vat" ? undefined : "lists.choose"}
        onClick={picker.open}
      >
        Elegir archivo
      </Button>
      <HowTo />
      {picker.input}
      <svg class={styles.line} aria-hidden="true">
        <rect />
      </svg>
    </div>
  );
};
