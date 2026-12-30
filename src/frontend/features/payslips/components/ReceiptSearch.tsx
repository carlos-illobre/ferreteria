// CU-26 RF-RS-43 RF-RS-44: the receipts with their search and their filters by state, and how many they are.
import type { ComponentChildren, JSX } from "preact";
import { useState } from "preact/hooks";
import { countText } from "@modules/es-ar/shared/countText";
import text from "@modules/ui-kit/client/theme/text.module.css";
import {
  ActionBar,
  ChipGroup,
  Empty,
  SearchField,
  Stack,
  useViewport,
} from "@modules/ui-kit/client/ui/index";
import type { ReceiptsData } from "@shared/payslips/types";
import { receiptSearch, type StateFilter } from "../receiptSearch";
import { ReceiptRows } from "./ReceiptRows";
import styles from "../Payslips.module.css";

interface BarProps {
  query: string;
  onSearch: (query: string) => void;
  // «Hacer los de diciembre».
  children: ComponentChildren;
}

const Bar = ({ query, onSearch, children }: BarProps): JSX.Element => {
  const isPhone = useViewport().isPhone.value;
  const field = (
    <SearchField
      size="lg"
      class={styles.grow}
      value={query}
      placeholder={isPhone ? "Buscá" : "Buscá por empleado o por mes"}
      onInput={onSearch}
      data-main-box
    />
  );
  const content = (
    <>
      {field}
      {children}
    </>
  );
  return isPhone ? <ActionBar>{content}</ActionBar> : <div class={styles.bar}>{content}</div>;
};

export interface ReceiptSearchProps {
  receipts: ReceiptsData["receipts"];
  children: ComponentChildren;
}

export const ReceiptSearch = ({ receipts, children }: ReceiptSearchProps): JSX.Element => {
  const isPhone = useViewport().isPhone.value;
  const [query, setQuery] = useState("");
  const [state, setState] = useState<StateFilter>("all");
  const { shown, options } = receiptSearch(receipts, { query, state });
  return (
    <Stack isOneColumn>
      <Bar query={query} onSearch={setQuery}>
        {children}
      </Bar>
      <div class={styles.bar}>
        <ChipGroup
          {...{ options, value: state, label: "Filtrar los recibos", look: "stat", hidesEmpty: true }}
          class={styles.grow}
          onChange={setState}
        />
        {!isPhone && <span class={text.quieter}>{countText(shown.length, "recibo")}</span>}
      </div>
      {shown.length > 0 ? (
        <ReceiptRows receipts={shown} />
      ) : (
        <Empty icon="search-x" title="No hay ningún recibo así" />
      )}
    </Stack>
  );
};
