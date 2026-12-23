// RF-PN-05, RF-PN-19, CU-22 step 4: the text box for a name, over its element at screen size. It opens with the
// whole text chosen; Enter (or leaving it) writes the name, Shift+Enter a new line, Escape leaves it as it was. Its
// keys stay in it: the canvas's own (RF-PN-18) do not act while a name is written. The text is a value, never markup;
// rename cleans and cuts it.
import type { JSX } from "preact";
import { useLayoutEffect, useRef } from "preact/hooks";
import type { Bounds } from "../shared/types";

interface LabelEditorProps {
  box: Bounds;
  text: string;
  label: string;
  onDone: (text: string | null) => void;
}

const minWidth = 140;
const minHeight = 44;

export const LabelEditor = ({ box, text, label, onDone }: LabelEditorProps): JSX.Element => {
  const ref = useRef<HTMLTextAreaElement>(null);
  const isDone = useRef(false);
  useLayoutEffect(() => {
    ref.current?.focus();
    ref.current?.select();
  }, []);
  const done = (value: string | null): void => {
    if (isDone.current) return;
    isDone.current = true;
    onDone(value);
  };
  const width = Math.max(minWidth, box.width);
  const height = Math.max(minHeight, box.height);
  return (
    <foreignObject
      class="bpmnNameBox"
      x={box.x + (box.width - width) / 2}
      y={box.y + (box.height - height) / 2}
      width={width}
      height={height}
    >
      <textarea
        ref={ref}
        class="bpmnNameInput"
        aria-label={label}
        value={text}
        onPointerDown={(event) => event.stopPropagation()}
        onBlur={(event) => done(event.currentTarget.value)}
        onKeyDown={(event) => {
          event.stopPropagation();
          if (event.key === "Escape") done(null);
          if (event.key !== "Enter" || event.shiftKey) return;
          event.preventDefault();
          done(event.currentTarget.value);
        }}
      />
    </foreignObject>
  );
};
