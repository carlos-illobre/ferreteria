// CU-17 RF-EM-03
import type { JSX } from "preact";
import { Icon } from "@lib/ui/index";
import type { Report } from "@shared/feedback/types";
import { shotMorph } from "../shotMorph";
import { useFeedback } from "../useFeedback";
import { ShotDrawing } from "./ShotDrawing";
import styles from "./ShotGrid.module.css";

// The report's captures, two by row (one alone takes the row); a tap shows it big (RF-EM-03).
export const ShotGrid = ({ report }: { report: Report }): JSX.Element => {
  const store = useFeedback();
  if (!report.shots.length)
    return (
      <div class={styles.none}>
        <Icon name="image" size="s" />
        Sin capturas
      </div>
    );
  return (
    <div class={styles.shots}>
      {report.shots.map((name, index) => (
        <button
          key={name}
          type="button"
          class={`${styles.shot} ${report.shots.length === 1 ? styles.one : ""}`}
          aria-label={`Ver la captura «${name}»`}
          onClick={(event) =>
            shotMorph.open((event.currentTarget as Element).firstElementChild as Element, () => {
              store.zoom.value = { report, index };
            })
          }
        >
          <ShotDrawing name={name} index={index} size="big" />
        </button>
      ))}
    </div>
  );
};
