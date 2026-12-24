// RF-US-13: one part of Privacidad, with its title.
import type { ComponentChildren, JSX } from "preact";
import styles from "./PrivacyText.module.css";

export interface PrivacyPartProps {
  title: string;
  children: ComponentChildren;
}

export const PrivacyPart = ({ title, children }: PrivacyPartProps): JSX.Element => (
  <section class={styles.part}>
    <h2>{title}</h2>
    {children}
  </section>
);
