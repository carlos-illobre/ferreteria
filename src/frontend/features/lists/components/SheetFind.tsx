// CU-27 RF-VP-16 RF-VP-17 RF-VP-18 RF-VP-26: the search over a sheet: how many rows match, the next and the one before, and
// seeing only them.
import type { JSX } from "preact";
import { useLayoutEffect, useRef } from "preact/hooks";
import { formatThousands } from "@modules/es-ar/shared/formatThousands";
import { Button, Help, SearchField, Switch, useViewport } from "@modules/ui-kit/client/ui/index";
import type { Sheet } from "../createSheet";
import { sheetGridId } from "./SheetBox";
import styles from "./SheetFind.module.css";

const Steps = ({ sheet: { search } }: { sheet: Sheet }): JSX.Element => {
  const total = search.matches.value.length;
  const count = total
    ? `${formatThousands(search.matchAt.value + 1)} de ${formatThousands(total)}`
    : "Ninguna";
  const step = (by: 1 | -1, label: string): JSX.Element => (
    <Button
      variant="soft"
      size="sm"
      isIcon
      icon={by === 1 ? "chevron-down" : "chevron-up"}
      label={label}
      tip={label}
      offWhy={total ? null : "Ninguna fila tiene eso."}
      onClick={() => search.step(by)}
    />
  );
  return (
    <>
      <span class={`${styles.count} ${total ? "" : styles.isNone}`} role="status">
        {count}
      </span>
      {step(-1, "La anterior")}
      {step(1, "La siguiente")}
    </>
  );
};

const Only = ({ sheet: { search } }: { sheet: Sheet }): JSX.Element => (
  <span class={styles.only}>
    <Switch
      isOn={search.isOnlyMatches.value}
      label="Ver solo esas filas"
      onChange={(isOn) => (search.isOnlyMatches.value = isOn)}
    />
    {useViewport().isPhone.value ? "Solo esas" : "Ver solo esas filas"}
  </span>
);

const FindHelp = (): JSX.Element => (
  <Help title="Buscar en la planilla" width={340}>
    <p>
      Escribí una o varias palabras, un código o un precio. <b>Enter</b> va a la siguiente y{" "}
      <b>Mayúsculas + Enter</b>, a la anterior.
    </p>
    <p>Las filas en gris no son productos de la lista: una nota, o un precio a consultar.</p>
  </Help>
);

const isFindKey = ({ ctrlKey, metaKey, altKey, key }: KeyboardEvent): boolean =>
  (ctrlKey || metaKey) && !altKey && key.toLowerCase() === "f";

// Ctrl + F comes here: the browser's own search only finds the rows that are drawn (ADR-0059 §5). From
// before the sheet is painted, so none goes to the browser's.
const useFindKey = (focus: () => void): void =>
  useLayoutEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.defaultPrevented || !isFindKey(event)) return;
      event.preventDefault();
      focus();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

export const SheetFind = ({ sheet }: { sheet: Sheet }): JSX.Element => {
  const field = useRef<HTMLInputElement>(null);
  const { search } = sheet;
  useFindKey(() => {
    field.current?.focus();
    field.current?.select();
  });
  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.key === "Enter") search.step(event.shiftKey ? -1 : 1);
    else if (event.key === "ArrowDown") document.getElementById(sheetGridId)?.focus();
    else return;
    event.preventDefault();
  };
  return (
    <div class={styles.find}>
      <div class={styles.field}>
        <SearchField
          value={search.query.value}
          placeholder="Buscá en la planilla"
          data-main-box
          inputRef={field}
          inputProps={{ onKeyDown, controls: sheetGridId }}
          onInput={search.find}
        />
      </div>
      {search.words.value.length > 0 && (
        <div class={styles.steps}>
          <Steps sheet={sheet} />
          <Only sheet={sheet} />
        </div>
      )}
      {!useViewport().isPhone.value && <FindHelp />}
    </div>
  );
};
