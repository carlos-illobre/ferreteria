// RF-EM-04: over a text of the picture, the frame that says it can be moved and corrected or, while it is written, its box: the letters seen are
// the picture's own, under it, and the box gives the cursor.
import type { CSSProperties, JSX, RefObject } from "preact";
import { useLayoutEffect, useRef } from "preact/hooks";
import type { Marking } from "./createMarking";
import type { TextMark } from "./drawing";
import { markKeys } from "./markKeys";
import type { PictureFit } from "./pictureFit";
import type { TextBox } from "./textBox";
import styles from "./MarkPicture.module.css";

export interface MarkTextProps {
  mark: TextMark;
  box: TextBox;
  fit: PictureFit;
  // While it is written.
  marking: Marking | null;
  layer: RefObject<HTMLElement | null>;
}

const longest = 200;

const placeOf = (box: TextBox, { scale, left, top }: PictureFit): CSSProperties => ({
  left: `${left + box.x * scale}px`,
  top: `${top + box.y * scale}px`,
  // A little more than the letters: the box must not pass a word to the next line by a hair.
  width: `${box.width * scale + 2}px`,
  height: `${box.height * scale}px`,
  fontSize: `${box.fontSize * scale}px`,
  lineHeight: `${box.lineHeight * scale}px`,
});

const WrittenText = ({
  mark,
  box,
  fit,
  marking,
  layer,
}: MarkTextProps & { marking: Marking }): JSX.Element => {
  const input = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => input.current?.focus({ preventScroll: true }), []);
  const onKeyDown = (event: KeyboardEvent): void => {
    if (!markKeys.leavesText(event)) return;
    event.preventDefault();
    // Esc is not also of the window.
    event.stopPropagation();
    marking.leaveText();
    layer.current?.focus();
  };
  return (
    <textarea
      ref={input}
      class={`${styles.text} ${styles.written}`}
      style={placeOf(box, fit)}
      aria-label="Texto de la marca"
      maxLength={longest}
      enterkeyhint="done"
      spellcheck={false}
      value={mark.text}
      onInput={({ currentTarget }) => marking.write(currentTarget.value.replace(/\s/g, " "))}
      onKeyDown={onKeyDown}
      onBlur={marking.leaveText}
    />
  );
};

export const MarkText = ({ marking, ...props }: MarkTextProps): JSX.Element =>
  marking ? (
    <WrittenText {...props} marking={marking} />
  ) : (
    <span class={styles.text} style={placeOf(props.box, props.fit)} aria-hidden="true" />
  );
