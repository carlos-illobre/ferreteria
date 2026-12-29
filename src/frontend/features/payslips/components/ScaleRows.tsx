// RF-RS-20 RF-RS-56: the agreement's categories with what each one does and its basic pay of the month.
import type { JSX } from "preact";
import { type Category, categories } from "@modules/payslip/shared/commerceScale";
import type { ScaleContent } from "@modules/payslip/shared/scaleContent";
import text from "@modules/ui-kit/client/theme/text.module.css";
import {
  GroupHead,
  List,
  ListItem,
  Table,
  TableCell,
  TableRow,
  useViewport,
} from "@modules/ui-kit/client/ui/index";
import { basicIn } from "../basicIn";
import { fixedIn } from "../fixedIn";
import { groupsOf } from "../groupsOf";
import { formatCents } from "../formatCents";
import styles from "../Payslips.module.css";

export interface ScaleRowsProps {
  scale: ScaleContent;
  month: string;
}

const columns = [
  { label: "Categoría" },
  { label: "Qué hace" },
  { label: "Básico", isRight: true },
  { label: "No remunerativo", isRight: true },
];

const PhoneGroup = ({
  rows,
  basicOf,
}: {
  rows: Category[];
  basicOf: (id: string) => string;
}): JSX.Element => (
  <div>
    <GroupHead>{rows[0]?.group}</GroupHead>
    <List>
      {rows.map(({ id, name, tasks }) => (
        <ListItem key={id} end={<span class={`${text.row} ${text.num}`}>{basicOf(id)}</span>}>
          <span class={text.row}>{name}</span>
          <span class={text.quieter}>{tasks}</span>
        </ListItem>
      ))}
    </List>
  </div>
);

export const ScaleRows = ({ scale, month }: ScaleRowsProps): JSX.Element => {
  const isPhone = useViewport().isPhone.value;
  const basicOf = (id: string): string => formatCents(basicIn(scale, id, month) ?? 0);
  if (isPhone)
    return (
      <>
        {groupsOf(categories, ({ group }) => group).map(([group, rows]) => (
          <PhoneGroup key={group} rows={rows} basicOf={basicOf} />
        ))}
      </>
    );
  return (
    <Table columns={columns} class={styles.scroll}>
      {categories.map(({ id, name, tasks }) => (
        <TableRow key={id}>
          <TableCell>
            <span class={text.row}>{name}</span>
          </TableCell>
          <TableCell class={text.quiet}>{tasks}</TableCell>
          <TableCell isRight class={`${text.row} ${text.num}`}>
            {basicOf(id)}
          </TableCell>
          <TableCell isRight class={`${text.quiet} ${text.num}`}>
            {formatCents(fixedIn(scale, month))}
          </TableCell>
        </TableRow>
      ))}
    </Table>
  );
};
