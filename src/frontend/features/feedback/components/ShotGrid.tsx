// CU-17 RF-EM-03
import type { JSX } from "preact";
import { Icon } from "@modules/ui-kit/client/ui/index";
import { ReportShot } from "@domain/ReportShot/ReportShot";
import type { Report } from "@shared/feedback/types";
import { useFeedback } from "../useFeedback";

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
      {report.shots.map(({ name, url }, index) => (
        <button
          key={`${index}-${name}`}
          type="button"
          class={`${styles.shot} ${report.shots.length === 1 ? styles.one : ""}`}
          aria-label={`Ver la captura «${name}»`}
          onClick={() => (store.zoom.value = { report, index })}
        >
          <ReportShot name={name} url={url} index={index} isBig />
        </button>
      ))}
    </div>
  );
};
