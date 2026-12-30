// RF-TE-19 (ADR-0058 §4): «Otras cosas», the actions a row or the header already has as buttons, each with its letter. The
// module marks its first option, walks it and chooses by letter; Esc or a click outside closes it.
import { createPortal, type JSX } from "preact";
import { useEffect, useLayoutEffect, useMemo, useRef } from "preact/hooks";
import { type MoreItem, moreItems } from "@modules/keyboard-navigation/client/moreItems";
import type { More } from "@modules/keyboard-navigation/client/moreOf";
import { useLayer } from "@modules/ui-kit/client/ui/useLayer/useLayer";
import { placeMore } from "./placeMore";
import styles from "./MoreMenu.module.css";

export interface MoreMenuProps {
  more: More;
  onClose: () => void;
}

const Option = ({ item, onClose }: { item: MoreItem; onClose: () => void }): JSX.Element => (
  <button
    type="button"
    role="menuitem"
    data-mark
    data-key={item.letter}
    class={`${styles.option} ${item.isDanger ? styles.danger : ""}`}
    onClick={() => {
      onClose();
      item.run();
    }}
  >
    <span class={styles.name}>{item.name}</span>
    {item.isOn && <span class={styles.now}>La de ahora</span>}
    <kbd class={styles.letter}>{item.letter}</kbd>
  </button>
);

const isNumbered = (item: MoreItem | undefined): boolean => /\d/.test(item?.letter ?? "");

// The options of a group (the markup) are numbered and go after a line.
const startsGroup = (items: MoreItem[], at: number): boolean =>
  at > 0 && isNumbered(items[at]) && !isNumbered(items[at - 1]);

const useBeside = ({ row, near }: More) => {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const menu = ref.current;
    if (!menu) return;
    const { left, top, right, bottom } = near.getBoundingClientRect();
    const start = near.closest("[data-screen]")?.getBoundingClientRect().left ?? 0;
    const place = placeMore(
      { left, top, right, bottom, start, isRow: row !== null },
      { width: menu.offsetWidth, height: menu.offsetHeight },
      { width: innerWidth, height: innerHeight },
    );
    Object.assign(menu.style, { left: `${place.left}px`, top: `${place.top}px` });
  }, [near]);
  return ref;
};

export const MoreMenu = ({ more, onClose }: MoreMenuProps): JSX.Element => {
  const ref = useBeside(more);
  // As they were when it opened.
  const items = useMemo(() => moreItems(more.buttons), [more]);
  useLayer(onClose);
  useEffect(() => {
    const onDown = ({ target }: MouseEvent): void => {
      if (!ref.current?.contains(target as Node)) onClose();
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [onClose]);
  return createPortal(
    <div ref={ref} role="menu" aria-label="Otras cosas" class={styles.menu}>
      <div class={styles.title}>Otras cosas</div>
      {items.map((item, at) => (
        <div key={at} role="none" class={startsGroup(items, at) ? styles.group : undefined}>
          <Option item={item} onClose={onClose} />
        </div>
      ))}
    </div>,
    document.body,
  );
};
