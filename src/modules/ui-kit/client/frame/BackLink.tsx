// CU-06 RNF-08
import type { JSX } from "preact";
import { Icon, useViewport } from "../ui/index";
import type { FrameParts } from "./frameProps";
import styles from "./BackLink.module.css";

export interface BackLinkProps {
  parts: Pick<FrameParts, "useGo">;
  label: string;
  screenId: string;
}

// «← Lista» above the title of a screen opened from a list (docs/ux/lineamientos.md «Volver»):
// a soft pill on the computer, the brand's «‹ Lista» on the phone.
export const BackLink = ({ parts, label, screenId }: BackLinkProps): JSX.Element => {
  const go = parts.useGo();
  const isPhone = useViewport().isPhone.value;
  const back = (event: MouseEvent): void => {
    event.preventDefault();
    go(screenId);
  };
  return (
    <div class={isPhone ? styles.phone : styles.crumb}>
      <a href="#" class={styles.back} onClick={back}>
        <Icon name={isPhone ? "chevron-left" : "arrow-left"} size={isPhone ? "l" : "s"} />
        {isPhone ? <span>{label}</span> : label}
      </a>
    </div>
  );
};
