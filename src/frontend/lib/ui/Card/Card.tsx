import type { ComponentChildren, JSX } from "preact";
import styles from "./Card.module.css";

// Replaces the card shells written by hand (step 3 migrates them): the desktop side cards (catalog
// CatalogSide, anomalies AnomalySide, feedback FeedbackSide, customers DebtSide and PaySide, expenses
// ExpensesSide, invoices OwedSide, orders OrderSide and ToOrderCard, lists SummarySide), the cards with a
// local head (count countCard, product card, receive PhotoCard and ReadCard, reports ChartCard and
// ReportsDesktop, price-history HistoryDesktop) and the phone cards (with CardBody).
export interface CardProps {
  children?: ComponentChildren;
  title?: string;
  // After the title, at the right end of the head (its «?», pills, buttons).
  help?: ComponentChildren;
  // A head that is not a plain title: replaces title and help.
  head?: ComponentChildren;
  // Head items 8 px apart instead of 12 (the local heads of count, product, orders, receive).
  isHeadTight?: boolean;
  foot?: ComponentChildren;
  // A centred 12 px line under the foot's action.
  footHint?: ComponentChildren;
  // The side cards' foot: a grid without a rule; isFootLoose starts it 16 px under the body, not 12.
  isFootStacked?: boolean;
  isFootLoose?: boolean;
  // In a column of the screen: isFill keeps it inside (its CardBody isScroll scrolls); isScroll scrolls
  // the whole card.
  isFill?: boolean;
  isScroll?: boolean;
  // It pops in (fb.css .fb-pop), after delay ms when several come one after the other; isPopBackwards
  // leaves no transform behind once in.
  isPop?: boolean;
  isPopBackwards?: boolean;
  delay?: number;
  tag?: "div" | "aside" | "section";
  class?: string | undefined;
}

const classOf = (props: CardProps): string =>
  [
    styles.card,
    props.isFill && styles.isFill,
    props.isScroll && styles.isScroll,
    props.isPop && styles.isPop,
    props.isPopBackwards && styles.isPopBackwards,
    props.class,
  ]
    .filter(Boolean)
    .join(" ");

const Head = (props: CardProps): JSX.Element | null => {
  const content =
    props.head ??
    (props.title !== undefined && (
      <>
        <h2 class={styles.title}>{props.title}</h2>
        {props.help}
      </>
    ));
  if (!content) return null;
  return <div class={`${styles.head} ${props.isHeadTight ? styles.isHeadTight : ""}`}>{content}</div>;
};

const footClassOf = ({ isFootStacked, isFootLoose }: CardProps): string =>
  `${styles.foot} ${isFootStacked ? styles.isStacked : ""} ${isFootLoose ? styles.isLoose : ""}`;

const Foot = (props: CardProps): JSX.Element | null => {
  if (!props.foot && !props.footHint) return null;
  return (
    <div class={footClassOf(props)}>
      {props.foot}
      {props.footHint && <span class={styles.hint}>{props.footHint}</span>}
    </div>
  );
};

export const Card = (props: CardProps): JSX.Element => {
  const Tag = props.tag ?? "div";
  const style = props.delay ? { animationDelay: `${props.delay}ms` } : undefined;
  return (
    <Tag class={classOf(props)} style={style}>
      <Head {...props} />
      {props.children}
      <Foot {...props} />
    </Tag>
  );
};
