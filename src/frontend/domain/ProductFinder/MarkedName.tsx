// The name with the words typed in bold, in the finder and in Productos (RF-VE-14).
import type { JSX } from "preact";
import { markedParts } from "./markedParts";
import styles from "./MarkedName.module.css";

export interface MarkedNameProps {
  name: string;
  words: string[];
}

export const MarkedName = ({ name, words }: MarkedNameProps): JSX.Element => (
  <>
    {markedParts(name, words).map(({ text, isMarked }, index) =>
      isMarked ? (
        <mark key={index} class={styles.mark}>
          {text}
        </mark>
      ) : (
        text
      ),
    )}
  </>
);
