import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { ReportShot } from "@domain/ReportShot/ReportShot";
import { Icon } from "@lib/ui/index";
import styles from "./ReportDialog.module.css";

export interface ReportShotsProps {
  // The captures' names; the first one is the screen the report comes from.
  shots: string[];
  isPhone: boolean;
  onChange: (shots: string[]) => void;
}

// The captures of a report: the screen it comes from, plus the ones the user adds (fake drawings).
export const ReportShots = ({ shots, isPhone, onChange }: ReportShotsProps): JSX.Element => {
  const [added, setAdded] = useState(0);
  const add = (): void => {
    onChange([...shots, `${isPhone ? "Foto" : "Imagen"} ${added + 1}`]);
    setAdded(added + 1);
  };
  return (
    <div class={styles.shots}>
      {shots.map((name, index) => (
        <div key={name} class={styles.shotWrap}>
          <ReportShot name={name} index={index} />
          <button
            type="button"
            class={styles.remove}
            aria-label="Quitar la captura"
            data-tip="Quitar"
            onClick={() => onChange(shots.filter((shot) => shot !== name))}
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
