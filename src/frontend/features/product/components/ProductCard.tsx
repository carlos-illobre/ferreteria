// CU-07
import type { ComponentChildren, JSX } from "preact";
import styles from "./card.module.css";

export interface ProductCardProps {
  title: string;
  // After the title: a state pill, a switch, the «?».
  head?: ComponentChildren;
  children: ComponentChildren;
  class?: string | undefined;
  // Its turn to pop in (fb-pop with animation-delay).
  delay?: number;
}

// A card of the product's screen: its title, what goes next to it, and its content.
export const ProductCard = ({
  title,
  head,
  children,
  class: className = "",
  delay = 0,
}: ProductCardProps): JSX.Element => (
  <section class={`${styles.card} ${className}`} style={delay ? { animationDelay: `${delay}ms` } : undefined}>
    <div class={styles.head}>
      <h2 class={styles.title}>{title}</h2>
      {head}
    </div>
    {children}
  </section>
);
