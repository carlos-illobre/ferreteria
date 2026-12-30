// Name and value in two columns. A value in text comes from elsewhere (a file name, what a report says): it is drawn
// as ForeignText (S5 UI-3, UI-4).
import { Fragment, type ComponentChildren, type JSX } from "preact";
import { ForeignText } from "../ForeignText/ForeignText";
import styles from "./Facts.module.css";

export interface FactsProps {
  // Each fact: its name and its value. Two can have the same name (two products, for example).
  rows: readonly (readonly [string, ComponentChildren])[];
  class?: string | undefined;
}

export const Facts = ({ rows, class: className = "" }: FactsProps): JSX.Element => (
  <dl class={`${styles.facts} ${className}`}>
    {rows.map(([name, value], at) => (
      <Fragment key={`${at} ${name}`}>
        <dt>{name}</dt>
        <dd>{typeof value === "string" ? <ForeignText>{value}</ForeignText> : value}</dd>
      </Fragment>
    ))}
  </dl>
);
