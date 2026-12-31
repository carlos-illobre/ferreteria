// RF-PR-02: «Otro», the last of the markup options: it opens the box of any other %, next to it on the computer and in a sheet
// on the phone. Chosen, it says which one it is.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { formatPercent } from "@modules/es-ar/shared/formatPercent";
import { Overlay, Popover, useViewport } from "@modules/ui-kit/client/ui/index";
import { OtherMarkupBox } from "./OtherMarkupBox";
import styles from "./OtherMarkup.module.css";

export interface OtherMarkupProps {
  markups: number[];
  value: number | null;
  class?: string | undefined;
  onChange: (markup: number) => void;
}

const title = "Otra ganancia";
// The phone's sheet has slid in by then.
const settledMs = 320;

interface OtherWindowProps {
  anchor: HTMLElement;
  value: number | null;
  onChange: (markup: number) => void;
  onClose: () => void;
}

const OtherWindow = ({ anchor, value, onChange, onClose }: OtherWindowProps): JSX.Element => {
  const box = (focusDelay: number, label: string): JSX.Element => (
    <OtherMarkupBox
      {...{ value, focusDelay, label }}
      onChange={(markup) => {
        onClose();
        onChange(markup);
      }}
    />
  );
  if (useViewport().isPhone.value)
    return (
      <Overlay title={title} onClose={onClose}>
        {box(settledMs, "Porcentaje")}
      </Overlay>
    );
  return (
    <Popover anchor={anchor} width={260} onClose={onClose}>
      <div class={styles.pop}>{box(0, title)}</div>
    </Popover>
  );
};

export const OtherMarkup = ({ markups, value, class: look, onChange }: OtherMarkupProps): JSX.Element => {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const other = value === null || markups.includes(value) ? null : value;
  return (
    <>
      <button
        type="button"
        role="radio"
        aria-checked={other !== null}
        aria-haspopup="dialog"
        aria-expanded={anchor !== null}
        class={look}
        data-more={title}
        onClick={(event) => setAnchor(anchor ? null : event.currentTarget)}
      >
        {"Otro"}
        {other !== null && <b class={styles.which}>{` ${formatPercent(other, { isTight: true })}`}</b>}
      </button>
      {anchor && <OtherWindow {...{ anchor, onChange }} value={other} onClose={() => setAnchor(null)} />}
    </>
  );
};
