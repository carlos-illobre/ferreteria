// RF-RS-09 RF-RS-59: the employees, with what each one is paid in hand and costs: a table on the computer, a list on the phone.
import type { JSX } from "preact";
import { dayMonthYear } from "@modules/es-ar/shared/dayMonthYear";
import { formatDecimal } from "@modules/es-ar/shared/formatDecimal";
import { useNavigate } from "@lib/router/useNavigate";
import text from "@modules/ui-kit/client/theme/text.module.css";
import {
  Avatar,
  Icon,
  List,
  ListItem,
  RowName,
  Table,
  TableCell,
  TableRow,
  useViewport,
} from "@modules/ui-kit/client/ui/index";
import { initialsOf } from "@shared/customers/initialsOf";
import type { EmployeeRow } from "@shared/payslips/types";
import { formatCents } from "../formatCents";
import { plainName } from "@shared/payslips/plainName";
import { sayDatum } from "../sayDatum";
import styles from "../Payslips.module.css";

const columns = [
  { label: "Empleado" },
  { label: "Categoría" },
  { label: "Horas" },
  { label: "En mano", isRight: true },
  { label: "Le cuesta al comercio", isRight: true },
  { label: "" },
];

const shownOf = (employee: EmployeeRow) => {
  const { ordinary, startedOn, leftOn, category, hours, name } = employee;
  return {
    name: plainName(name),
    since: leftOn ? `Hasta el ${dayMonthYear(leftOn)}` : `Desde el ${dayMonthYear(startedOn)}`,
    category: sayDatum("category", { content: category, until: null }),
    hours: `${formatDecimal(hours)} por semana`,
    net: ordinary ? formatCents(ordinary.net) : "Faltan datos",
    cost: ordinary ? formatCents(ordinary.cost) : "—",
  };
};

interface RowProps {
  employee: EmployeeRow;
  onOpen: () => void;
}

const Row = ({ employee, onOpen }: RowProps): JSX.Element => {
  const { name, since, category, hours, net, cost } = shownOf(employee);
  return (
    <TableRow onClick={onOpen}>
      <TableCell isLead>
        <Avatar initials={initialsOf(name)} />
        <span class={styles.two}>
          <RowName>{name}</RowName>
          <span class={text.quieter}>{since}</span>
        </span>
      </TableCell>
      <TableCell>{category}</TableCell>
      <TableCell class={text.quiet}>{hours}</TableCell>
      <TableCell isRight class={`${text.row} ${text.num}`}>
        {net}
      </TableCell>
      <TableCell isRight class={`${text.quiet} ${text.num}`}>
        {cost}
      </TableCell>
      <TableCell>
        <Icon name="chevron-right" size="s" />
      </TableCell>
    </TableRow>
  );
};

const Item = ({ employee, onOpen }: RowProps): JSX.Element => {
  const { name, category, net, cost } = shownOf(employee);
  const end = (
    <span class={styles.end}>
      <span class={`${text.row} ${text.num}`}>{net}</span>
      <span class={`${text.quieter} ${text.num}`}>{`Cuesta ${cost}`}</span>
    </span>
  );
  return (
    <ListItem lead={<Avatar initials={initialsOf(name)} />} end={end} onClick={onOpen}>
      <span class={text.row}>{name}</span>
      <span class={text.quieter}>{category}</span>
    </ListItem>
  );
};

export const EmployeeRows = ({ employees }: { employees: readonly EmployeeRow[] }): JSX.Element | null => {
  const isPhone = useViewport().isPhone.value;
  const navigate = useNavigate();
  if (employees.length === 0) return null;
  const Shown = isPhone ? Item : Row;
  const rows = employees.map((employee) => (
    <Shown key={employee.id} employee={employee} onOpen={() => navigate(`/employee/${employee.id}`)} />
  ));
  return isPhone ? <List>{rows}</List> : <Table columns={columns}>{rows}</Table>;
};
