// Dev gallery: the options of the layout pieces and the flash of a changed value.
import type { JSX } from "preact";
import text from "@modules/ui-kit/client/theme/text.module.css";
import {
  Card,
  CardBody,
  Empty,
  HeadActions,
  Pill,
  Stack,
  Table,
  TableCell,
  TableRow,
  Toolbar,
  useFlash,
} from "@modules/ui-kit/client/ui/index";

const noop = (): void => undefined;

const ranks = ["Cemento de contacto Fixnova 250 cc", "Cinta aisladora 3M Temflex 1550 azul 20 m", "Silicona"];

// Stack gap="none" isOneColumn (features/reports TopSold, ReportsPhone) and data-* passed to Stack and
// Toolbar (features/orders OrdersPhone, features/invoices InvoicesDesktop data-view-pane).
export const StackOptionsSample = (): JSX.Element => (
  <Stack gap="none" isOneColumn data-view-pane>
    <Toolbar data-view-pane count="3 productos">
      <Pill tone="outline">Todos</Pill>
    </Toolbar>
    {ranks.map((name) => (
      <span key={name} class={text.row}>
        {name}
      </span>
    ))}
  </Stack>
);

// Card isPopBackwards (features/lists SummarySide, features/price-history ImportsCard and ImportDetail).
export const PopBackwardsSample = (): JSX.Element => (
  <Card title="Importaciones" isPop isPopBackwards>
    <CardBody>Entra una vez y no deja una transformación puesta.</CardBody>
  </Card>
);

// CardBody isScrollFit (features/price-history ImportsCard, features/reports ReportsDesktop TopCard): the
// list keeps its height and scrolls only when the card runs out of room.
export const ScrollFitSample = (): JSX.Element => (
  <div style={{ display: "grid", height: "220px" }}>
    <Card title="Lo más vendido" isFill>
      <CardBody gap="none" isScrollFit>
        {[...ranks, ...ranks, ...ranks].map((name, index) => (
          <div key={index}>{name}</div>
        ))}
      </CardBody>
    </Card>
  </div>
);

// Table isEmptyCard (features/invoices InvoicesEmpty, features/expenses NoCosts): a card on the phone.
export const EmptyCardSample = (): JSX.Element => (
  <Table columns={[]} isEmptyCard empty={<Empty icon="wallet" title="Todavía no hay costos este mes" />} />
);

// TableCell with ref and data-keep (features/sell LineRow's amount, which flashes when it changes).
export const TableCellRefSample = (): JSX.Element => {
  const flash = useFlash<HTMLTableCellElement>("$ 15.388");
  return (
    <Table columns={[{ label: "Producto" }, { label: "Importe", isRight: true }]}>
      <TableRow>
        <TableCell>Llave ajustable</TableCell>
        <TableCell ref={flash} isRight class={text.num} data-keep>
          $ 15.388
        </TableCell>
      </TableRow>
    </Table>
  );
};

// HeadActions with one main action and no «?» (features/receive ReceiveDesktop «Ver el pedido»).
export const HeadMainSample = (): JSX.Element => (
  <HeadActions actions={[{ label: "Ver el pedido", icon: "clipboard-list", isMain: true, onClick: noop }]} />
);
