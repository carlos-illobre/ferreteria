// RF-RS-57 RF-RS-59: what a month without news pays an employee and costs the business.
import type { JSX } from "preact";
import type { OrdinaryMonth } from "@modules/payslip/shared/payrollViews";
import { useNavigate } from "@lib/router/useNavigate";
import { Button, Card, CardBody, Hero, MiniStat, Notice } from "@modules/ui-kit/client/ui/index";
import { formatCents } from "../formatCents";
import { Cents } from "./Cents";
import styles from "../Payslips.module.css";

const Unknown = (): JSX.Element => {
  const navigate = useNavigate();
  return (
    <Notice
      isInline
      tone="urgent"
      icon="list-checks"
      action={
        <Button size="sm" onClick={() => navigate("/pay-missing")}>
          Ver qué falta
        </Button>
      }
    >
      Faltan datos para calcularlo.
    </Notice>
  );
};

const Compared = ({ month }: { month: OrdinaryMonth }): JSX.Element | null => {
  const { isBelowScale, extra, leastNet } = month;
  if (isBelowScale)
    return (
      <Notice isInline tone="urgent" icon="triangle-alert">
        Lo acordado es menos que el convenio: se paga el del convenio.
      </Notice>
    );
  if (extra === 0) return null;
  return (
    <Notice isInline icon="info">
      {`Por el convenio le tocan ${formatCents(leastNet)} en mano. Cobra más.`}
    </Notice>
  );
};

const Amounts = ({ month }: { month: OrdinaryMonth }): JSX.Element => (
  <>
    <Hero label="Le cuesta al comercio" size="md">
      <Cents cents={month.cost} />
    </Hero>
    <div class={styles.pair}>
      <MiniStat label="Cobra en mano">
        <Cents cents={month.net} />
      </MiniStat>
      <MiniStat label="Bruto">
        <Cents cents={month.gross} />
      </MiniStat>
    </div>
    <Compared month={month} />
  </>
);

export const EmployeeCost = ({ month }: { month: OrdinaryMonth | null }): JSX.Element => (
  <Card title="En un mes sin novedades">
    <CardBody>{month ? <Amounts month={month} /> : <Unknown />}</CardBody>
  </Card>
);
