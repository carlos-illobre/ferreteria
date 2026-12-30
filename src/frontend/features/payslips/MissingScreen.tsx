// CU-26 RF-RS-60 RF-RS-61 RF-RS-62: Lo que falta completar: what a salary needs and nobody confirmed yet, a card for each person or business.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { useRoute } from "preact-iso";
import { countText } from "@modules/es-ar/shared/countText";
import { useNavigate } from "@lib/router/useNavigate";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Card, Empty, Notice, Stack } from "@modules/ui-kit/client/ui/index";
import type { PendingRow } from "@shared/payslips/types";
import { getPending, getPeople } from "./api";
import { DatumDialog } from "./components/DatumDialog";
import { MissingLine, type MissingLineProps } from "./components/MissingLine";
import { QuickLine } from "./components/QuickLine";
import { PayrollScreen } from "./components/PayrollScreen";
import { confirmPending } from "./confirmPending";
import type { QuickAnswers } from "./createQuickAnswers";
import type { DatumAsk } from "./datumAsk";
import { datumTexts } from "./datumTexts";
import { groupsOf } from "./groupsOf";
import { plainName } from "./plainName";
import { quickDatum } from "./quickDatum";
import { useQuickAnswers } from "./useQuickAnswers";
import { savePayroll } from "./savePayroll";
import styles from "./Payslips.module.css";

const load = async (month?: string): Promise<PendingRow[]> => {
  const [{ employees }, rows] = await Promise.all([getPeople(), getPending(month)]);
  const people = new Set(employees.map(({ id }) => id));
  return rows.map((row) => (people.has(row.ownerId) ? { ...row, ownerName: plainName(row.ownerName) } : row));
};

const Nothing = (): JSX.Element => (
  <Empty icon="circle-check" title="No falta nada">
    <div class={text.quiet}>Ya se pueden aprobar los recibos.</div>
  </Empty>
);

const Line = ({ answers, ...line }: MissingLineProps & { answers: QuickAnswers }): JSX.Element => {
  const { setting, ...row } = line.row;
  const quick = quickDatum(setting);
  if (!quick || setting === "scale") return <MissingLine {...line} />;
  return (
    <QuickLine
      ask={{ ...row, setting, until: null, from: null }}
      {...{ quick, answers }}
      onOpen={line.onOpen}
    />
  );
};

const Missing = ({ rows, reload }: { rows: PendingRow[]; reload: () => void }): JSX.Element => {
  const navigate = useNavigate();
  const [ask, setAsk] = useState<(DatumAsk & { month: string }) | null>(null);
  const answers = useQuickAnswers(reload);
  const confirm = (row: PendingRow): void => {
    const { name } = datumTexts[row.setting];
    void savePayroll((key) => confirmPending(row, key), {
      ...{ failed: `No se pudo confirmar «${name}»`, saved: `Se confirmó «${name}»`, reload },
    });
  };
  const open = ({ setting, ...row }: PendingRow): void =>
    setting === "scale" ? navigate("/pay-scale") : setAsk({ setting, until: null, ...row });
  return (
    <Stack isOneColumn>
      <Notice icon="list-checks" tone="info">
        {`${countText(rows.length, "dato")} para completar una sola vez. Quedan guardados y se usan todos los meses.`}
      </Notice>
      {groupsOf(rows, ({ ownerId }) => ownerId).map(([ownerId, own]) => (
        <Card key={ownerId} title={own[0]?.ownerName ?? ""}>
          <div class={styles.data}>
            {own.map((row) => (
              <Line
                key={row.setting}
                {...{ row, answers }}
                onConfirm={() => confirm(row)}
                onOpen={() => open(row)}
              />
            ))}
          </div>
        </Card>
      ))}
      {ask && <DatumDialog {...{ ask, month: ask.month, reload }} onClose={() => setAsk(null)} />}
    </Stack>
  );
};

// Opened from a receipt, what is missing for its month.
export const MissingScreen = (): JSX.Element => {
  const { month } = useRoute().query;
  return (
    <PayrollScreen load={() => load(month)}>
      {(rows, reload) => (rows.length ? <Missing {...{ rows, reload }} /> : <Nothing />)}
    </PayrollScreen>
  );
};
