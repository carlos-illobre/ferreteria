import { Fragment, type ComponentChildren, type JSX } from "preact";
import styles from "./Facts.module.css";

export interface FactsProps {
  // Each fact: its name and its value.
  rows: readonly (readonly [string, ComponentChildren])[];
  class?: string | undefined;
}

// Name and value in two columns (docs/ux/maqueta/kit/kit.css .facts).
export const Facts = ({ rows, class: className = "" }: FactsProps): JSX.Element => (
  <dl class={`${styles.facts} ${className}`}>
    {rows.map(([name, value]) => (
      <Fragment key={name}>
        <dt>{name}</dt>
        <dd>{value}</dd>
      </Fragment>
    ))}
  </dl>
);
