import type { JSX } from "preact";
import styles from "./Bars.module.css";

export interface BarsItem {
  label: string;
  // Height, 0 to 100.
  value: number;
  tip?: string | undefined;
  // Today stands out; what has not come yet is grey.
  state?: "today" | "future" | undefined;
}

export interface BarsProps {
  items: BarsItem[];
  // Milliseconds between one bar growing and the next.
  stagger?: number;
  class?: string | undefined;
  // With it each column is a button.
  onPick?: (index: number) => void;
}

interface ColumnProps {
  item: BarsItem;
  delay: number;
  onPick: (() => void) | undefined;
}

const Column = ({ item, delay, onPick }: ColumnProps): JSX.Element => {
  const Tag = onPick ? "button" : "div";
  return (
    <Tag
      type={onPick ? "button" : undefined}
      class={`${styles.column} ${item.state ? styles[item.state] : ""}`}
      data-tip={item.tip}
      onClick={onPick}
    >
      <span class={styles.bar} style={{ height: `${item.value}%`, animationDelay: `${delay}ms` }} />
      <span class={styles.label}>{item.label}</span>
    </Tag>
  );
};

// A column chart: the bars grow from the bottom when it appears (docs/ux/maqueta/fb.css .fb-bars).
export const Bars = ({ items, stagger = 0, class: className = "", onPick }: BarsProps): JSX.Element => (
  <div class={`${styles.bars} ${className}`}>
    {items.map((item, index) => (
      <Column
        key={`${index}-${item.label}`}
        item={item}
        delay={index * stagger}
        onPick={onPick && (() => onPick(index))}
      />
    ))}
  </div>
);
