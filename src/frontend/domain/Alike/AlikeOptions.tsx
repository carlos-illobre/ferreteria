// CU-10 CU-13 RF-VE-16 RF-CO-10
import type { JSX } from "preact";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { Pill } from "@modules/ui-kit/client/ui/index";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./AlikeOptions.module.css";

export interface AlikeOption {
  id: string;
  name: string;
  // Its brand, its supplier, its code: what tells it from another.
  facts: string[];
  price: number | null;
  isDiscontinued: boolean;
}

export interface AlikeOptionsProps<O extends AlikeOption> {
  // What they are like, as it was read.
  written: string;
  options: O[];
  // The one Enter picks, from a box beside them.
  marked?: number | undefined;
  class?: string | undefined;
  onPick: (option: O, event: Event) => void;
}

interface OptionProps {
  option: AlikeOption;
  isMarked: boolean;
  onPick: (event: Event) => void;
}

const Option = ({ option, isMarked, onPick }: OptionProps): JSX.Element => (
  <button
    type="button"
    data-mark=""
    class={`${styles.option} ${isMarked ? styles.isMarked : ""}`}
    onClick={onPick}
  >
    <span class={styles.name}>{option.name}</span>
    <span class={styles.facts}>
      {option.facts.filter(Boolean).join(" · ")}
      {option.isDiscontinued && <Pill tone="urgent">Discontinuado</Pill>}
    </span>
    {option.price !== null && <span class={`${text.num} ${styles.price}`}>{formatMoney(option.price)}</span>}
  </button>
);

// The products like what a paper says, to pick one with a tap.
export const AlikeOptions = <O extends AlikeOption>(props: AlikeOptionsProps<O>): JSX.Element => (
  <div
    class={`${styles.options} ${props.class ?? ""}`}
    role="group"
    aria-label={`Parecidos a «${props.written}»`}
  >
    {props.options.map((option, at) => (
      <Option
        key={option.id}
        option={option}
        isMarked={props.marked === at}
        onPick={(event) => props.onPick(option, event)}
      />
    ))}
  </div>
);
