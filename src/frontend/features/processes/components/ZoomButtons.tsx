// CU-22 RF-PN-05: closer, farther and the whole drawing on screen, gliding (the canvas's zoom and fit).
import type { JSX } from "preact";
import { Button } from "@modules/ui-kit/client/ui/index";
import { useProcesses } from "../useProcesses";
import styles from "./CanvasTools.module.css";

const step = 1.25;

export const ZoomButtons = (): JSX.Element => {
  const { canvas } = useProcesses();
  return (
    <div class={`${styles.float} ${styles.zoom}`}>
      <Button
        variant="plain"
        isIcon
        icon="zoom-out"
        label="Alejar"
        tip="Alejar"
        onClick={() => canvas.current?.zoom(1 / step)}
      />
      <Button
        variant="plain"
        isIcon
        icon="zoom-in"
        label="Acercar"
        tip="Acercar"
        onClick={() => canvas.current?.zoom(step)}
      />
      <span class={styles.rule} />
      <Button
        variant="plain"
        isIcon
        icon="maximize"
        label="Ver el dibujo entero"
        tip="Ver el dibujo entero"
        onClick={() => canvas.current?.fit()}
      />
    </div>
  );
};
