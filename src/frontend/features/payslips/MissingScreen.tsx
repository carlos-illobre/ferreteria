// CU-26 RF-RS-60 RF-RS-61 RF-RS-62: Lo que falta completar: what a salary needs and nobody confirmed yet, a card for each person or business.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { countText } from "@modules/es-ar/shared/countText";
import { useNavigate } from "@lib/router/useNavigate";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Card, Empty, Notice, Stack } from "@modules/ui-kit/client/ui/index";
import type { PendingRow } from "@shared/payslips/types";
import { getPending, getPeople } from "./api";
import { DatumDialog } from "./components/DatumDialog";
import { MissingLine } from "./components/MissingLine";
import { PayrollScreen } from "./components/PayrollScreen";
import { confirmPending } from "./confirmPending";
import type { DatumAsk } from "./datumAsk";
import { datumTexts } from "./datumTexts";
import { groupsOf } from "./groupsOf";
import { plainName } from "./plainName";
import { savePayroll } from "./savePayroll";

interface Shown {
  month: string;
  rows: PendingRow[];
}

const load = async (): Promise<Shown> => {
  const [{ month, employees }, rows] = await Promise.all([getPeople(), getPending()]);
  const people = new Set(employees.map(({ id }) => id));
  const named = (row: PendingRow): PendingRow =>
    people.has(row.ownerId) ? { ...row, ownerName: plainName(row.ownerName) } : row;
  return { month, rows: rows.map(named) };
};

const Nothing = (): JSX.Element => (
  <Empty icon="circle-check" title="No falta nada">
    <div class={text.quiet}>Ya se pueden aprobar los recibos.</div>
  </Empty>
);

const Missing = ({ month, rows, reload }: Shown & { reload: () => void }): JSX.Element => {
  const navigate = useNavigate();
  const [ask, setAsk] = useState<DatumAsk | null>(null);
  const confirm = (row: PendingRow): void => {
    const { name } = datumTexts[row.setting];
    void savePayroll((key) => confirmPending(row, month, key), {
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
          <div>
            {own.map((row) => (
              <MissingLine
                key={row.setting}
                row={row}
                onConfirm={() => confirm(row)}
                onOpen={() => open(row)}
              />
            ))}
          </div>
        </Card>
      ))}
      {ask && <DatumDialog {...{ ask, month, reload }} onClose={() => setAsk(null)} />}
    </Stack>
  );
};

export const MissingScreen = (): JSX.Element => (
  <PayrollScreen load={load}>
    {({ month, rows }, reload) => (rows.length ? <Missing {...{ month, rows, reload }} /> : <Nothing />)}
  </PayrollScreen>
);
