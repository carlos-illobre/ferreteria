// RF-LP-23: the product's row in its supplier's sheet, as it came, with the cell its price came from marked; «Ver en la planilla» and «Descargar», each with
// its permission.
import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { privacy } from "@lib/privacy/privacy";
import { useNavigate } from "@lib/router/useNavigate";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Button, ForeignText, Notice, Pill, Skeleton } from "@modules/ui-kit/client/ui/index";
import type { ProductRow, SupplierRow } from "@shared/lists/productRowTypes";
import { createProductRow, type ProductRowStore } from "./createProductRow";
import { markDoubted } from "./markDoubted";
import { getRowFile } from "./productRowApi";
import { PriceWrong } from "./PriceWrong";
import { missingText, placeText, rowNotes } from "./rowTexts";
import styles from "./SupplierRow.module.css";

export interface SupplierRowBodyProps {
  productId: string;
  onPlace: (place: string | null) => void;
  onDoubt?: ((isDoubted: boolean) => void) | undefined;
}

const Cells = ({ row: { tab, row, cells }, isOne }: { row: SupplierRow; isOne: boolean }): JSX.Element => (
  <div class={styles.row}>
    {!isOne && <span class={text.quiet}>{`Fila ${row} · ${tab}`}</span>}
    <dl class={styles.cells}>
      {cells
        .filter((cell) => cell.text)
        .map(({ column, title, text: said, datum }) => (
          <div key={column} class={datum === "price" ? styles.isPrice : undefined}>
            <dt>
              <ForeignText>{title}</ForeignText>
            </dt>
            <dd>
              <ForeignText>{said}</ForeignText>
              {datum === "price" && <Pill tone="brand">El precio que usamos</Pill>}
            </dd>
          </div>
        ))}
    </dl>
  </div>
);

const Links = ({ row: { sheetId, fileUrl, list, rows } }: { row: ProductRow }): JSX.Element => {
  const navigate = useNavigate();
  const [first] = rows;
  const place = first ? `?tab=${encodeURIComponent(first.tab)}&row=${first.row}` : "";
  return (
    <>
      {sheetId && (
        <Button
          size="sm"
          icon="external-link"
          onClick={() => navigate(`/lists/sheet/${encodeURIComponent(sheetId)}${place}`)}
        >
          Ver en la planilla
        </Button>
      )}
      {fileUrl && (
        <Button size="sm" icon="download" onClick={() => getRowFile(fileUrl, list?.file ?? "")}>
          Descargar
        </Button>
      )}
    </>
  );
};

const Shown = ({ row, store }: { row: ProductRow; store: ProductRowStore }): JSX.Element => {
  const missing = missingText(row);
  return (
    <>
      {row.list && (
        <span class={text.quiet}>
          <ForeignText>{`${row.list.file} · del ${row.list.day}`}</ForeignText>
        </span>
      )}
      {missing && <Notice icon="info">{missing}</Notice>}
      {rowNotes(row).map((note) => (
        <Notice key={note} tone="urgent" icon="info" isInline>
          {note}
        </Notice>
      ))}
      {row.rows.map((one) => (
        <Cells key={`${one.tab} ${one.row}`} row={one} isOne={row.rows.length === 1} />
      ))}
      <PriceWrong row={row} store={store} links={<Links row={row} />} />
    </>
  );
};

const Failed = ({ store }: { store: ProductRowStore }): JSX.Element => (
  <Notice
    icon="cloud-off"
    action={
      <Button size="sm" onClick={() => void store.load()}>
        Reintentar
      </Button>
    }
  >
    No se pudo traer la fila. Necesita internet.
  </Notice>
);

const Brought = ({ store }: { store: ProductRowStore }): JSX.Element => {
  const row = store.row.value;
  if (row === null) return <Skeleton />;
  return row === "failed" ? <Failed store={store} /> : <Shown row={row} store={store} />;
};

const useRow = ({ productId, onPlace, onDoubt }: SupplierRowBodyProps): ProductRowStore => {
  const [store] = useState(() =>
    createProductRow(productId, (isDoubted) => {
      markDoubted(productId, isDoubted);
      onDoubt?.(isDoubted);
    }),
  );
  const isHidden = privacy.isPrivate.value;
  const row = store.row.value;
  useEffect(() => void (isHidden || row || store.load()), [isHidden]);
  useEffect(() => onPlace(row && row !== "failed" ? placeText(row) : null), [row]);
  return store;
};

export const SupplierRowBody = (props: SupplierRowBodyProps): JSX.Element => {
  const store = useRow(props);
  if (privacy.isPrivate.value)
    return (
      <span class={text.quiet}>Tiene lo que cuesta: se ve con los importes a la vista (el ojo, arriba).</span>
    );
  return (
    <div class={styles.part}>
      <Brought store={store} />
    </div>
  );
};
