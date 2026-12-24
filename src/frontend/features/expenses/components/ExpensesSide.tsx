// CU-15 RF-RE-03
import type { JSX } from "preact";
import { Card, CardBody } from "@modules/ui-kit/client/ui/index";
import { AddCostButton } from "./AddCostButton";
import { ByCategory } from "./ByCategory";
import { ToConfirm } from "./ToConfirm";
import styles from "./ExpensesDesktop.module.css";

// The side card: what to confirm (on the board, its own column), the total of each category and, at its foot, the main action.
export const ExpensesSide = ({ isBoard }: { isBoard: boolean }): JSX.Element => (
  <Card
    tag="aside"
    foot={<AddCostButton />}
    footHint="También los impuestos pagados"
    isFootStacked
    isFill
    isPop
  >
    <CardBody gap="s4" isScroll class={styles.oneColumn}>
      {!isBoard && <ToConfirm />}
      <ByCategory />
    </CardBody>
  </Card>
);
