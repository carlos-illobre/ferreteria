// CU-06 RNF-08
import type { JSX } from "preact";
import { Icon, useViewport } from "@lib/ui/index";
import { useGo } from "../useGo";
import styles from "./BackLink.module.css";

export interface BackLinkProps {
  label: string;
  screenId: string;
}

// Going back, the title flies into what the list marks with data-back-target (the product's name).
const backMorph = {
  from: () => document.querySelector("[data-screen-title]"),
  to: () => document.querySelector("[data-back-target]"),
};

// «← Lista» above the title of a screen opened from a list (docs/ux/lineamientos.md «Volver»):
// a soft pill on the computer (fb.css .crumb-back), the brand's «‹ Lista» on the phone (kit.css .ph-back).

export const BackLink = ({ label, screenId }: BackLinkProps): JSX.Element => {
  const go = useGo();
  const isPhone = useViewport().isPhone.value;
  const back = (event: MouseEvent): void => {
    event.preventDefault();
    go(screenId, backMorph);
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
