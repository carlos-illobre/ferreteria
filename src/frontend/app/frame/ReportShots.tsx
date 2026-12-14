import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Icon } from "@lib/ui/index";
import styles from "./ReportDialog.module.css";

export interface ReportShotsProps {
  from: string;
  isPhone: boolean;
}

// The captures of a report: the screen it comes from, plus the ones the user adds (fake drawings).
export const ReportShots = ({ from, isPhone }: ReportShotsProps): JSX.Element => {
  const [shots, setShots] = useState([from]);
  const [added, setAdded] = useState(0);
  const add = (): void => {
    setShots([...shots, `${isPhone ? "Foto" : "Imagen"} ${added + 1}`]);
    setAdded(added + 1);
  };
  return (
    <div class={styles.shots}>
      {shots.map((name, index) => (
        <div key={name} class={styles.shotWrap}>
          <figure class={`${styles.shot} ${styles[`v${index % 3}`] ?? ""}`}>
            <span class={styles.side} />
            <span class={styles.head} />
            <span class={styles.a} />
            <span class={styles.b} />
            <span class={styles.c} />
            <figcaption>{name}</figcaption>
          </figure>
          <button
            type="button"
            class={styles.remove}
            aria-label="Quitar la captura"
            data-tip="Quitar"
            onClick={() => setShots(shots.filter((shot) => shot !== name))}
          >
            <Icon name="x" size="s" />
          </button>
        </div>
      ))}
      <button type="button" class={styles.add} onClick={add}>
        <Icon name="image-plus" />
        <span>Sumar</span>
      </button>
    </div>
  );
};
