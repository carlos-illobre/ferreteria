// CU-26 RF-RS-20 RF-RS-21 RF-RS-22: Escala: the agreement's basic pays, whether someone confirmed them, and what the law says for everybody.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { agreementId } from "@modules/payslip/shared/agreementId";
import type { ScaleContent } from "@modules/payslip/shared/scaleContent";
import { ActionBar, Button, Notice, Stack, useViewport } from "@modules/ui-kit/client/ui/index";
import type { ScaleData } from "@shared/payslips/types";
import { getScale, saveScale } from "./api";
import { AccountantCard } from "./components/AccountantCard";
import { PayrollScreen } from "./components/PayrollScreen";
import { ScaleForm } from "./components/ScaleForm";
import { ScaleRows } from "./components/ScaleRows";
import { savePayroll } from "./savePayroll";
import { scaleNotice } from "./scaleNotice";
import styles from "./Payslips.module.css";

const agreement = { id: agreementId, name: "Convenio de Empleados de Comercio" };

const looks = {
  confirmed: { tone: "success", icon: "badge-check" },
  proposed: { tone: "urgent", icon: "list-checks" },
  missing: { tone: "urgent", icon: "triangle-alert" },
} as const;

interface ActionsProps {
  data: ScaleData;
  onConfirm: () => void;
  onLoad: () => void;
}

const Actions = ({ data, onConfirm, onLoad }: ActionsProps): JSX.Element => {
  const isPhone = useViewport().isPhone.value;
  const look = { size: isPhone ? "lg" : "sm", class: isPhone ? styles.wholeWords : undefined } as const;
  return (
    <>
      {data.state === "proposed" && (
        <Button {...look} variant="primary" icon="check" onClick={onConfirm}>
          Confirmar
        </Button>
      )}
      <Button
        {...look}
        variant={data.state === "missing" ? "primary" : "default"}
        icon="upload"
        onClick={onLoad}
      >
        Cargar una nueva
      </Button>
    </>
  );
};

const Scale = ({ data, reload }: { data: ScaleData; reload: () => void }): JSX.Element => {
  const isPhone = useViewport().isPhone.value;
  const [isLoading, setLoading] = useState(false);
  const { scale, version: seen, month, settings, state } = data;
  const save = (content: ScaleContent): void =>
    void savePayroll((key) => saveScale({ seen, content }, key), {
      ...{ failed: "No se pudo guardar la escala", saved: "Se guardó la escala", reload },
    });
  const actions = (
    <Actions data={data} onConfirm={() => scale && save(scale)} onLoad={() => setLoading(true)} />
  );
  return (
    <Stack isOneColumn>
      <Notice {...looks[state]} action={isPhone ? undefined : <span class={styles.wrap}>{actions}</span>}>
        {scaleNotice(data)}
      </Notice>
      {isPhone && <ActionBar>{actions}</ActionBar>}
      {scale && <ScaleRows scale={scale} month={month} />}
      <AccountantCard owner={agreement} {...{ settings, month, reload }} />
      {isLoading && <ScaleForm scale={scale} onSave={save} onClose={() => setLoading(false)} />}
    </Stack>
  );
};

export const ScaleScreen = (): JSX.Element => (
  <PayrollScreen load={getScale}>{(data, reload) => <Scale data={data} reload={reload} />}</PayrollScreen>
);
