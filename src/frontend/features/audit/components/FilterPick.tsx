// P-21 RF-AU-19: one filter's list, with a search and a fixed height, so it reads the same with 3 people or 3.000
// products (lineamientos «Proveedores: unos 20»): a popover next to its chip on the computer, a sheet on the phone.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import {
  Icon,
  type IconName,
  MoreBelow,
  Overlay,
  Popover,
  SearchField,
  useViewport,
} from "@modules/ui-kit/client/ui/index";
import { foldText } from "@modules/es-ar/shared/foldText";
import styles from "./FilterPick.module.css";

export interface PickOption {
  value: string;
  label: string;
  sub?: string | undefined;
}

export interface FilterPickProps {
  // What the filter is («Hecho por»): the sheet's title and the search's name.
  title: string;
  allLabel: string;
  icon: IconName;
  options: readonly PickOption[];
  selected: string | null;
  anchor: HTMLElement;
  onPick: (value: string | null) => void;
  onClose: () => void;
  // What a search that finds nothing says (S4 UI-15: «Hecho a» holds only the latest ones).
  noneText?: string | undefined;
}

interface RowProps {
  label: string;
  sub?: string | undefined;
  icon: IconName;
  isOn: boolean;
  onPick: () => void;
}

// The chosen one carries the check.
const Row = ({ label, sub, icon, isOn, onPick }: RowProps): JSX.Element => (
  <button type="button" role="option" data-mark aria-selected={isOn} class={styles.row} onClick={onPick}>
    <Icon name={isOn ? "check" : icon} class={styles.rowIcon} />
    <span class={styles.text}>
      {label}
      {sub && <small>{sub}</small>}
    </span>
  </button>
);

const Options = ({ props, typed }: { props: FilterPickProps; typed: string }): JSX.Element => {
  const shown = props.options.filter(({ label, sub }) => foldText(`${label} ${sub ?? ""}`).includes(typed));
  const pick = (value: string | null): void => {
    props.onClose();
    props.onPick(value);
  };
  return (
    <>
      <div class={styles.list} role="listbox" aria-label={props.title}>
        {!typed && (
          <Row
            label={props.allLabel}
            icon="layers"
            isOn={props.selected === null}
            onPick={() => pick(null)}
          />
        )}
        {shown.map((option) => (
          <Row
            key={option.value}
            label={option.label}
            sub={option.sub}
            icon={props.icon}
            isOn={option.value === props.selected}
            onPick={() => pick(option.value)}
          />
        ))}
      </div>
      <MoreBelow />
      {!shown.length && <div class={styles.none}>{props.noneText ?? "No hay nada con ese nombre"}</div>}
    </>
  );
};

// On the computer the cursor goes in the search; on the phone the keyboard would cover the list.
const PickList = ({ props, isFocusing }: { props: FilterPickProps; isFocusing: boolean }): JSX.Element => {
  const [query, setQuery] = useState("");
  return (
    <div class={styles.picker}>
      <div class={styles.find}>
        <SearchField
          size="sm"
          value={query}
          placeholder="Buscá…"
          hasFocus={isFocusing}
          focusDelay={60}
          inputProps={{ label: `Buscar en «${props.title}»` }}
          onInput={setQuery}
        />
      </div>
      <Options props={props} typed={foldText(query.trim())} />
    </div>
  );
};

export const FilterPick = (props: FilterPickProps): JSX.Element => {
  if (useViewport().isPhone.value)
    return (
      <Overlay title={props.title} onClose={props.onClose}>
        <PickList props={props} isFocusing={false} />
      </Overlay>
    );
  return (
    <Popover anchor={props.anchor} width={320} onClose={props.onClose}>
      <PickList props={props} isFocusing />
    </Popover>
  );
};
