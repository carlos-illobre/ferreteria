// CU-09 RF-PR-02: «Ganancia 100 %», the markup a line has; it opens the options, with the one there is marked, and the box of any
// other. In «Otras cosas» (RF-TE-19) it is one thing, which opens the same.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { formatPercent } from "@modules/es-ar/shared/formatPercent";
import { Icon, Popover } from "@modules/ui-kit/client/ui/index";
import { OtherMarkupBox } from "@domain/MarkupPicker/OtherMarkupBox";
import type { SaleLine } from "@shared/sell/types";
import { useSell } from "../useSell";
import styles from "./LineMarkupPick.module.css";

export interface LineMarkupPickProps {
  line: SaleLine;
  markup: number;
}

interface MarkupListProps {
  markup: number;
  onPick: (markup: number) => void;
}

// The arrows start on the one there is; when it is none of the options, in the box that has it.
const MarkupList = ({ markup, onPick }: MarkupListProps): JSX.Element => {
  const { markups } = useSell().data.settings;
  const isOption = markups.includes(markup);
  return (
    <div class={styles.pop}>
      <div
        class={styles.list}
        role="radiogroup"
        aria-label="Ganancia"
        data-mark-start={isOption ? "" : undefined}
      >
        {markups.map((option) => (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={option === markup}
            class={styles.option}
            onClick={() => onPick(option)}
          >
            {formatPercent(option)}
            {option === markup && <Icon name="check" size="s" />}
          </button>
        ))}
      </div>
      <div class={styles.other}>
        <OtherMarkupBox label="Otro" value={isOption ? null : markup} onChange={onPick} />
      </div>
    </div>
  );
};

export const LineMarkupPick = ({ line, markup }: LineMarkupPickProps): JSX.Element => {
  const sell = useSell();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const close = (): void => setAnchor(null);
  const pick = (chosen: number): void => {
    close();
    sell.setMarkup(line, chosen);
  };
  return (
    <>
      <button
        type="button"
        class={styles.pick}
        aria-haspopup="dialog"
        aria-expanded={anchor !== null}
        data-more={`Ganancia ${formatPercent(markup)}`}
        onClick={(event) => setAnchor(anchor ? null : event.currentTarget)}
      >
        {"Ganancia "}
        <b>{formatPercent(markup)}</b>
        <Icon name="chevron-down" size="s" class={styles.chevron} />
      </button>
      {anchor && (
        <Popover anchor={anchor} width={230} onClose={close}>
          <MarkupList markup={markup} onPick={pick} />
        </Popover>
      )}
    </>
  );
};
