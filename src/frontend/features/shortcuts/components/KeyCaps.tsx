// CU-24 (P-25): a combination drawn as the keys of a keyboard: «Alt» «P».
import type { JSX } from "preact";
import styles from "./KeyCaps.module.css";

export const KeyCaps = ({ keys }: { keys: string }): JSX.Element => (
  <span class={styles.caps}>
    {keys.split("+").map((key) => (
      <kbd key={key}>{key}</kbd>
    ))}
  </span>
);
