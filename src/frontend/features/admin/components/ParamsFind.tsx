// CU-02: the search of Parámetros, over the sections: it filters while typing. The cursor is in it when the screen opens
// (RF-TE-44), and Enter goes on to the first box found.
import type { JSX } from "preact";
import { useRef } from "preact/hooks";
import { Button, Empty, SearchField, useViewport } from "@modules/ui-kit/client/ui/index";
import styles from "./ParamsCard.module.css";

export interface ParamsFindProps {
  query: string;
  onSearch: (query: string) => void;
}

const toFirstBox = (): void =>
  document.querySelector<HTMLElement>("[data-params] details[open] input")?.focus();

export const ParamsFind = ({ query, onSearch }: ParamsFindProps): JSX.Element => {
  const box = useRef<HTMLInputElement>(null);
  const clear = (): void => {
    onSearch("");
    box.current?.focus();
  };
  return (
    <div class={styles.find}>
      <SearchField
        inputRef={box}
        value={query}
        placeholder={
          useViewport().isPhone.value ? "Buscá: recargo, redondeo…" : "Buscá un parámetro: recargo, redondeo…"
        }
        data-main-box
        onInput={onSearch}
        onEnter={() => query.trim() && toFirstBox()}
      />
      {query && (
        <Button
          variant="plain"
          size="sm"
          isIcon
          icon="x"
          label="Borrar la búsqueda"
          class={styles.clear}
          onClick={clear}
        />
      )}
    </div>
  );
};

export const NothingFound = ({ query, onSearch }: ParamsFindProps): JSX.Element => (
  <Empty icon="search-x" title={`Ningún parámetro con «${query.trim()}»`} class={styles.nothing}>
    <p>Probá con otra palabra: precio, tarjeta, aviso, factura.</p>
    <Button variant="soft" onClick={() => onSearch("")}>
      Ver todos
    </Button>
  </Empty>
);
