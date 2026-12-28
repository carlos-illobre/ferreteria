// «Pasar a X» when the card can go to one column only; «Pasar a…» opens the choice otherwise.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Button } from "../Button/Button";
import { Icon } from "../Icon/Icon";
import { Menu, type MenuItem } from "../Menu/Menu";
import type { BoardColumn } from "./boardTypes";
import styles from "./Board.module.css";

export interface BoardMoveButtonProps {
  targets: BoardColumn[];
  // «Pasar a»: before the column's name, and the menu's title.
  label: string;
  subOf?: ((to: string) => string) | undefined;
  tipOf?: ((to: string) => string) | undefined;
  onPick: (to: string, anchor: HTMLElement) => void;
}

const itemOf = (props: BoardMoveButtonProps, to: BoardColumn, anchor: HTMLElement): MenuItem => ({
  icon: to.icon,
  label: to.title,
  ...(props.subOf ? { sub: props.subOf(to.id) } : {}),
  isDanger: to.isDanger ?? false,
  onClick: () => props.onPick(to.id, anchor),
});

// The one column a card can go to, if there is only one.
const onlyOf = (targets: BoardColumn[]): BoardColumn | null =>
  targets.length === 1 ? (targets[0] ?? null) : null;

const textOf = (label: string, only: BoardColumn | null): string =>
  only ? `${label} ${only.shortTitle ?? only.title}` : `${label}…`;

const tipOf = (props: BoardMoveButtonProps, only: BoardColumn | null): string | undefined =>
  (only && props.tipOf?.(only.id)) || undefined;

export const BoardMoveButton = (props: BoardMoveButtonProps): JSX.Element | null => {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const only = onlyOf(props.targets);
  if (!props.targets.length) return null;
  const onClick = (event: MouseEvent): void => {
    const button = event.currentTarget as HTMLElement;
    if (only) props.onPick(only.id, button);
    else setAnchor(button);
  };
  return (
    <>
      <Button
        variant="soft"
        size="sm"
        data-more
        class={styles.move}
        tip={tipOf(props, only)}
        onClick={onClick}
      >
        <Icon name="arrow-right" size="s" />
        {textOf(props.label, only)}
      </Button>
      {anchor && (
        <Menu
          anchor={anchor}
          isAlignedRight
          title={props.label}
          items={props.targets.map((to) => itemOf(props, to, anchor))}
          onClose={() => setAnchor(null)}
        />
      )}
    </>
  );
};
