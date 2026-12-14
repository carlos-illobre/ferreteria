// CU-06 CU-04 CU-12 CU-15 RF-LP-08
import type { JSX, RefObject } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { Icon, Overlay, Popover, useViewport } from "@lib/ui/index";
import { foldText } from "../ProductFinder/foldText";
import { SupplierRow } from "./SupplierRow";
import styles from "./SupplierPicker.module.css";

export interface SupplierPickerProps {
  anchor: HTMLElement;
  suppliers: string[];
  // null: all of them (only offered with allLabel).
  selected: string | null;
  allLabel?: string;
  title?: string;
  // The line under each supplier («3 productos»).
  subOf?: (supplier: string) => string;
  onPick: (supplier: string | null) => void;
  onClose: () => void;
}

type PickListProps = SupplierPickerProps & { isFocusing: boolean };

// The chosen one in sight and, on the computer, the cursor in the search (on the phone the keyboard
// would cover the list: there it waits for a tap).
const useOpening = (
  isFocusing: boolean,
): {
  list: RefObject<HTMLDivElement | null>;
  input: RefObject<HTMLInputElement | null>;
} => {
  const list = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    list.current?.querySelector("[aria-selected=true]")?.scrollIntoView({ block: "nearest" });
    const timer = setTimeout(() => isFocusing && input.current?.focus(), 60);
    return () => clearTimeout(timer);
  }, []);
  return { list, input };
};

const Rows = ({
  props,
  shown,
  isAllShown,
  pick,
}: {
  props: PickListProps;
  shown: string[];
  isAllShown: boolean;
  pick: (supplier: string | null) => void;
}): JSX.Element => (
  <>
    {props.allLabel !== undefined && isAllShown && (
      <SupplierRow label={props.allLabel} isAll isOn={props.selected === null} onPick={() => pick(null)} />
    )}
    {shown.map((each) => (
      <SupplierRow
        key={each}
        label={each}
        sub={props.subOf?.(each)}
        isOn={each === props.selected}
        onPick={() => pick(each)}
      />
    ))}
  </>
);

// Searching by name with a list of fixed height: the screen does not change with 3 or 30 suppliers
// (docs/ux/lineamientos.md «Proveedores: unos 20»; docs/ux/maqueta/fb.js FB.supPick).
const PickList = (props: PickListProps): JSX.Element => {
  const [query, setQuery] = useState("");
  const { list, input } = useOpening(props.isFocusing);
  const typed = foldText(query.trim());
  const shown = props.suppliers.filter((each) => foldText(each).includes(typed));
  const pick = (supplier: string | null): void => {
    props.onClose();
    props.onPick(supplier);
  };
  // Enter picks the first one shown («all» while nothing is typed).
  const first = typed || props.allLabel === undefined ? shown[0] : null;
  return (
    <div class={styles.picker}>
      <div class={styles.find}>
        <Icon name="search" size="s" class={styles.findIcon} />
        <input
          ref={input}
          class={styles.input}
          value={query}
          placeholder={`Buscar entre ${props.suppliers.length} proveedores`}
          aria-label="Buscar proveedor"
          onInput={(event) => setQuery(event.currentTarget.value)}
          onKeyDown={(event) => event.key === "Enter" && first !== undefined && pick(first)}
        />
      </div>
      <div ref={list} class={styles.list} role="listbox">
        <Rows props={props} shown={shown} isAllShown={!typed} pick={pick} />
      </div>
      {!shown.length && <div class={styles.none}>Ningún proveedor con ese nombre</div>}
    </div>
  );
};

// A popover next to its button on the computer, a sheet on the phone.
export const SupplierPicker = (props: SupplierPickerProps): JSX.Element => {
  const isPhone = useViewport().isPhone.value;
  if (isPhone)
    return (
      <Overlay title={props.title ?? "Proveedor"} onClose={props.onClose}>
        <PickList {...props} isFocusing={false} />
      </Overlay>
    );
  return (
    <Popover anchor={props.anchor} width={300} onClose={props.onClose}>
      <PickList {...props} isFocusing />
    </Popover>
  );
};
