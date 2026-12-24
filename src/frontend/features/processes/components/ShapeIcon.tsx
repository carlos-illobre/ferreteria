// CU-22 RF-PN-02 RF-PN-03: each element of «Agregar» drawn small with the standard's shape (the same as on the canvas),
// so what is chosen is what appears.
import type { JSX } from "preact";
import type { AddChoice } from "../addChoices";
import styles from "./AddElements.module.css";

export type AddedKind = AddChoice["kind"];

const shapes: Record<AddedKind, JSX.Element> = {
  start: <circle cx="20" cy="16" r="10" />,
  end: <circle cx="20" cy="16" r="9.5" class={styles.thick} />,
  task: <rect x="5" y="5" width="30" height="22" rx="5" />,
  exclusive: (
    <>
      <path d="M20 3 33 16 20 29 7 16Z" />
      <path d="m15.5 11.5 9 9m0-9-9 9" class={styles.mark} />
    </>
  ),
  parallel: (
    <>
      <path d="M20 3 33 16 20 29 7 16Z" />
      <path d="M20 9.5v13M13.5 16h13" class={styles.mark} />
    </>
  ),
  annotation: (
    <>
      <path d="M14 6h-5v20h5" />
      <path d="M17 12h14M17 17h11M17 22h8" class={styles.thin} />
    </>
  ),
  lane: (
    <>
      <rect x="4" y="5" width="32" height="22" rx="3" />
      <path d="M10 5v22M10 16h26" />
    </>
  ),
};

export const ShapeIcon = ({ kind }: { kind: AddedKind }): JSX.Element => (
  <svg class={styles.shape} viewBox="0 0 40 32" aria-hidden="true">
    {shapes[kind]}
  </svg>
);
