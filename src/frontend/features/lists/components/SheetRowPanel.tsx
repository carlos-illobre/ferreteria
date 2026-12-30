// CU-27 RF-VP-21 RF-VP-22 RF-VP-23 RF-VP-24 RF-VP-25: the row touched: our product, with its sale price and stock, and apart
// the whole row as the supplier wrote it.
import type { JSX } from "preact";
import { useNavigate } from "@lib/router/useNavigate";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Button, Drawer, Facts, ForeignText, Notice, Pill } from "@modules/ui-kit/client/ui/index";
import { canDo } from "@domain/Access/canDo";
import { deviceRows } from "@domain/DeviceCatalog/deviceCatalog";
import { ProductPriceHero } from "@domain/ProductDetail/ProductPriceHero";
import { AddToSaleButton } from "@domain/SaleAdd/AddToSaleButton";
import { catalogReaders } from "@shared/catalog/catalogReaders";
import type { CatalogRow } from "@shared/catalog/types";
import type { SheetProduct, SheetRow } from "@shared/lists/sheetTypes";
import { priceFromCost } from "@shared/sell/priceFromCost";
import type { OpenRow, Sheet } from "../createSheet";
import { hidesDigits } from "../hidesDigits";
import { productAt, sheetRowFacts } from "../sheetRowFacts";
import { SheetProductHead } from "./SheetProductHead";
import styles from "./SheetRowPanel.module.css";

const Product = ({ product }: { product: CatalogRow }): JSX.Element => (
  <>
    <SheetProductHead product={product} />
    {product.isDiscontinued && <Pill tone="urgent">Discontinuado</Pill>}
    <ProductPriceHero product={product} price={priceFromCost(product, product.lastMarkup, null).unitPrice} />
  </>
);

// RF-VP-24: why there is neither price nor stock.
const NoProduct = ({ isRead }: { isRead: boolean }): JSX.Element => (
  <Notice icon="info">
    {isRead
      ? "Esta fila no es un producto de la lista: no tiene precio de venta ni stock."
      : "Nadie leyó esta planilla todavía: sus productos no tienen precio de venta ni stock."}
  </Notice>
);

// The product's own actions, each with its permission (RF-VP-23).
const Foot = ({ product }: { product: CatalogRow }): JSX.Element => {
  const navigate = useNavigate();
  return (
    <>
      {canDo("sell.charge") && (
        <AddToSaleButton productId={product.id} isNotForSale={product.status === "notForSale"} />
      )}
      {canDo("products.view") && (
        <Button
          variant="plain"
          size="sm"
          icon="external-link"
          onClick={() => navigate(`/product/${product.id}`)}
        >
          Ver la ficha completa
        </Button>
      )}
    </>
  );
};

interface RowProps {
  sheet: Sheet;
  row: SheetRow;
  linked: SheetProduct | undefined;
}

// RF-VP-11: whose these prices are, again.
const Row = ({ sheet, row, linked }: RowProps): JSX.Element => {
  const facts = sheetRowFacts(sheet.tab.value, row, linked);
  return (
    <section class={styles.row}>
      <h3 class={text.section}>{`En la planilla de ${sheet.data.supplier ?? "este proveedor"}`}</h3>
      <span class={text.quiet}>Los precios de acá son los del proveedor</span>
      <Facts
        rows={facts.map((fact) => [
          fact.name,
          <span key={fact.name} data-amount={hidesDigits(fact.text, fact.isNumber) || undefined}>
            <ForeignText>{fact.text}</ForeignText>
          </span>,
        ])}
      />
    </section>
  );
};

// RF-VP-25: with two products in the row, the other one is a tap away, for the keyboard too.
const Others = ({ sheet, row, linked }: RowProps): JSX.Element | null => {
  const { products = [] } = row;
  const opened = sheet.opened.value;
  if (!linked || !opened || products.length < 2) return null;
  const next = products[(products.indexOf(linked) + 1) % products.length] as SheetProduct;
  return (
    <Button variant="soft" onClick={() => (sheet.opened.value = { ...opened, column: next.from })}>
      Ver el otro producto de la fila
    </Button>
  );
};

// As it is now in the device's catalogue (RF-VP-22), for whoever may have it; without the permission, only the row.
const ourProduct = (linked: SheetProduct | undefined): CatalogRow | undefined =>
  canDo(...catalogReaders) ? deviceRows.value.find(({ id }) => id === linked?.id) : undefined;

const Panel = ({ sheet, opened }: { sheet: Sheet; opened: OpenRow }): JSX.Element => {
  const tab = sheet.tab.value;
  const row = tab.rows[opened.at] as SheetRow;
  const linked = productAt(row, opened.column);
  const product = ourProduct(linked);
  const props = { sheet, row, linked };
  return (
    <Drawer
      title={product ? "Producto" : "Fila de la planilla"}
      subtitle={`Fila ${row.n} · ${tab.name}`}
      back="Planilla"
      foot={product && <Foot product={product} />}
      onClose={() => (sheet.opened.value = null)}
    >
      <div class={styles.panel}>
        {product && <Product product={product} />}
        {!linked && <NoProduct isRead={sheet.data.supplier !== null} />}
        <Row {...props} />
        <Others {...props} />
      </div>
    </Drawer>
  );
};

export const SheetRowPanel = ({ sheet }: { sheet: Sheet }): JSX.Element | null => {
  const opened = sheet.opened.value;
  return opened && <Panel sheet={sheet} opened={opened} />;
};
