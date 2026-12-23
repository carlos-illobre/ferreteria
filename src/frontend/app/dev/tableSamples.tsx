// Dev gallery: the tables, as Clientes and the other desktop lists use them.
import type { JSX } from "preact";
import { Avatar, Icon, Pill, Table, TableCell, TableRow } from "@modules/ui-kit/client/ui/index";
import { RawIcon } from "./RawIcon";
import text from "./UiGallery.module.css";

// Customers: the table of customers.
const rows = [
  ["LA", "Constructora Los Álamos", "Obras en el barrio; paga a fin de mes", "Hoy", "$ 464.779"],
  ["PR", "Plomería Ruiz", "Plomero del barrio", "Hace 3 días", "$ 132.500"],
  ["DT", "Electricidad Don Tito", "Electricista, paga los viernes", "Hace 6 días", "$ 98.000"],
  ["VN", "Club Social Villa Norte", "Mantenimiento del club", "Hace 12 días", "$ 64.000"],
  [
    "PC",
    "Pinturerías del Centro (sucursal 2) — compras de mantenimiento",
    "Nombre largo de prueba",
    "Hace 20 días",
    "$ 21.000",
  ],
] as const;

const columns = [
  { label: "Cliente" },
  { label: "Última compra" },
  { label: "Debe hoy", isRight: true },
  { label: "" },
];

interface NameProps {
  initials: string;
  name: string;
  detail: string;
}

const Name = ({ initials, name, detail }: NameProps): JSX.Element => (
  <TableCell isLead>
    <Avatar initials={initials} />
    <span class={text.nm}>
      <span class={text.row}>{name}</span>
      <span class={text.quieter}>{detail}</span>
    </span>
  </TableCell>
);

const Last = ({
  initials,
  name,
  detail,
  last,
  debt,
}: NameProps & { last: string; debt: JSX.Element }): JSX.Element => (
  <TableRow onClick={() => undefined}>
    <Name initials={initials} name={name} detail={detail} />
    <TableCell>
      <span class={text.quiet}>{last}</span>
    </TableCell>
    <TableCell isRight>{debt}</TableCell>
    <TableCell>
      {initials === "VE" ? (
        <Pill tone="error" icon="ban">
          Bloqueado
        </Pill>
      ) : (
        <Icon name="chevron-right" size="s" />
      )}
    </TableCell>
  </TableRow>
);

const debtOf = (debt: string): JSX.Element => <span class={`${text.row} ${text.num}`}>{debt}</span>;

export const TableSample = (): JSX.Element => (
  <Table columns={columns}>
    {rows.map(([initials, name, detail, last, debt]) => (
      <Last key={initials} {...{ initials, name, detail, last }} debt={debtOf(debt)} />
    ))}
    <Last
      initials="MS"
      name="Metalúrgica Sur SRL"
      detail="Paga en el momento · Factura A"
      last="Ayer"
      debt={
        <Pill tone="outline">
          <RawIcon name="receipt" size={14} />
          Sin cuenta
        </Pill>
      }
    />
    <Last
      initials="HG"
      name="Herrería Hermanos Gómez"
      detail="Herrería de obra"
      last="Hace 1 mes"
      debt={
        <Pill tone="success" icon="circle-check">
          Al día
        </Pill>
      }
    />
    <Last
      initials="VE"
      name="Vecino de la esquina"
      detail="Paga a fin de mes"
      last="Hace 41 días"
      debt={debtOf("$ 47.000")}
    />
  </Table>
);
