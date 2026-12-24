// CU-11 RF-IN-04
import type { JSX } from "preact";
import { Icon, useViewport } from "@modules/ui-kit/client/ui/index";
import { useCount } from "../useCount";
import { ERASE } from "../typeKey";
import styles from "./Pad.module.css";

const DIGITS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

// RF-IN-04: the count is typed with the keys; the comma only for what is sold by fractions.
export const Keypad = (): JSX.Element => {
  const count = useCount();
  const isPhone = useViewport().isPhone.value;
  const keys = [...DIGITS, count.step.value === null ? "" : ",", "0", ERASE];
  const press = (key: string): void => {
    // A short buzz under the finger.
    if (isPhone) navigator.vibrate?.(8);
    count.press(key);
  };
  return (
    <div class={styles.keys}>
      {keys.map((key, index) =>
        key ? (
          <button
            key={key}
            type="button"
            class={styles.key}
            aria-label={key === ERASE ? "Borrar" : key}
            onClick={() => press(key)}
          >
            {key === ERASE ? <Icon name="delete" class={styles.erase} /> : key}
          </button>
        ) : (
          <span key={index} />
        ),
      )}
    </div>
  );
};
