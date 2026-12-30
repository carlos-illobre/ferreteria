// docs/ux/lineamientos.md «Dos niveles»: one section of a card that holds several, instead of a tab for each: a big
// title with a line that explains it, what goes at its right end, and a rule between one section and the next.
import type { ComponentChildren, JSX } from "preact";
import styles from "./CardSection.module.css";

export interface CardSectionProps {
  title: string;
  desc?: ComponentChildren;
  // At the right end of its title: its «?», pills.
  help?: ComponentChildren;
  children: ComponentChildren;
}

export const CardSection = ({ title, desc, help, children }: CardSectionProps): JSX.Element => (
  <section class={styles.section}>
    <div class={styles.head}>
      <h2 class={styles.title}>{title}</h2>
      {help}
    </div>
    {desc !== undefined && <p class={styles.desc}>{desc}</p>}
    <div class={styles.body}>{children}</div>
  </section>
);
