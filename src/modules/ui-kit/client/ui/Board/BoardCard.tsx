// A card of the board: the screen draws its content; tapping it (or Enter) opens it.
import type { ComponentChildren, JSX } from "preact";
import styles from "./Board.module.css";

export interface BoardCardProps {
  id: string;
  // Its place in the column, for the cascade of the way in.
  index: number;
  children: ComponentChildren;
  foot?: ComponentChildren;
  class?: string | undefined;
  isTap?: boolean;
  onOpen?: ((id: string, card: HTMLElement) => void) | undefined;
}

const isControl = (target: EventTarget | null): boolean =>
  target instanceof Element && target.closest("button, a, label, input") !== null;

export const BoardCard = (props: BoardCardProps): JSX.Element => {
  const open = (event: Event): void => {
    if (!isControl(event.target)) props.onOpen?.(props.id, event.currentTarget as HTMLElement);
  };
  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.target !== event.currentTarget || (event.key !== "Enter" && event.key !== " ")) return;
    event.preventDefault();
    open(event);
  };
  return (
    <article
      class={`${styles.card} ${props.isTap ? styles.isTap : ""} ${props.class ?? ""}`}
      data-card={props.id}
      data-view-item={props.id}
      data-mark="columns"
      tabIndex={0}
      style={{ "--j": Math.min(props.index, 6) }}
      onClick={open}
      onKeyDown={onKeyDown}
    >
      {props.children}
      {props.foot && <div class={styles.foot}>{props.foot}</div>}
    </article>
  );
};
