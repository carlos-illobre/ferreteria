// CU-21 RF-AU-15 RF-AU-16 RF-US-29 ADR-0050 §7: the two numbers of the activity record, each in its tile with
// «Entre … y …» and its initial value. Lowering the years says first from which day the older activity starts to be
// deleted and that, until then, it can go back; saving asks to confirm who acts.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { FormDialog, Notice, showToast } from "@modules/ui-kit/client/ui/index";
import { keepingProblems } from "../keepingProblems";
import { keepingValue } from "../keepingValue";
import { loweringDay } from "../loweringDay";
import { saveKeeping } from "../saveKeeping";
import type { AuditKeeping, AuditKeepingChange } from "@shared/audit/keepingTypes";
import { KeepingField } from "./KeepingField";
import styles from "./AuditKeeping.module.css";

type Typed = Record<"years" | "checkDays", string>;

export interface AuditKeepingDialogProps {
  data: AuditKeeping;
  onSaved: (saved: AuditKeeping) => void;
  // Someone changed the numbers meanwhile: opened again, it reads them.
  onStale: () => void;
  onClose: () => void;
}

// Only the numbers that changed, once both are valid; null with nothing to save.
const changeOf = (data: AuditKeeping, typed: Typed): AuditKeepingChange | null => {
  const years = keepingValue(data.years, typed.years);
  const checkDays = keepingValue(data.checkDays, typed.checkDays);
  if (years === null || checkDays === null) return null;
  const change = Object.fromEntries(
    Object.entries({ years, checkDays }).filter(([id, value]) => value !== data[id as keyof Typed].value),
  );
  const seen = { years: data.years.value, checkDays: data.checkDays.value };
  return Object.keys(change).length ? { ...change, seen } : null;
};

// Lowered before and waiting its days.
const Waiting = ({ lowering }: { lowering: AuditKeeping["lowering"] | undefined }): JSX.Element | null =>
  lowering ? (
    <Notice tone="urgent" icon="clock" isInline>
      {`Rige desde el ${lowering.from}. Hasta ese día podés volver atrás sin perder nada.`}
    </Notice>
  ) : null;

const Lowering = ({ years }: { years: number }): JSX.Element => (
  <Notice tone="urgent" icon="eraser" isInline>
    <b>{`Se borrará la actividad de más de ${years} años a partir del ${loweringDay(new Date())}.`}</b> Hasta
    ese día podés volver atrás sin perder nada, y todos los que ven la actividad reciben un aviso.
  </Notice>
);

// The two tiles, each written as it is typed.
const Fields = ({
  data,
  typed,
  onType,
}: {
  data: AuditKeeping;
  typed: Typed;
  onType: (typed: Typed) => void;
}) => (
  <div class={styles.grid}>
    <KeepingField
      id="years"
      number={data.years}
      typed={typed.years}
      onType={(years) => onType({ ...typed, years })}
    />
    <KeepingField
      id="checkDays"
      number={data.checkDays}
      typed={typed.checkDays}
      onType={(checkDays) => onType({ ...typed, checkDays })}
    />
  </div>
);

// S4 UI-7: it deletes when it is below the years in force, not below the last ones saved.
const loweredOf = ({ inForce }: AuditKeeping, change: AuditKeepingChange | null): number | null =>
  change?.years !== undefined && change.years < inForce ? change.years : null;

const useSave = (
  change: AuditKeepingChange | null,
  { onSaved, onStale }: Pick<AuditKeepingDialogProps, "onSaved" | "onStale">,
) => {
  const [isSaving, setIsSaving] = useState(false);
  const save = async (): Promise<void> => {
    if (!change) return;
    setIsSaving(true);
    await saveKeeping(change, {
      onSaved: (saved) => {
        showToast({ text: "Se guardó cuánto se guarda la actividad", icon: "circle-check" });
        onSaved(saved);
      },
      onStale,
    });
    setIsSaving(false);
  };
  return { isSaving, save };
};

export const AuditKeepingDialog = ({
  data,
  onSaved,
  onStale,
  onClose,
}: AuditKeepingDialogProps): JSX.Element => {
  const [typed, setTyped] = useState<Typed>({
    years: String(data.years.value),
    checkDays: String(data.checkDays.value),
  });
  const change = changeOf(data, typed);
  const { isSaving, save } = useSave(change, { onSaved, onStale });
  const problems = keepingProblems(data, typed);
  const isSame = !change && !problems.length;
  const lowered = loweredOf(data, change);
  return (
    <FormDialog
      title="Cuánto se guarda la actividad"
      icon="scroll-text"
      isIconDesktopOnly
      width={480}
      problems={problems}
      saveLook={{
        ...{ variant: "primary", icon: "check", isBusy: isSaving },
        offWhy: isSame ? "No hay cambios para guardar." : null,
      }}
      onSave={() => void save()}
      onClose={onClose}
    >
      <div class={styles.dialog}>
        <Fields data={data} typed={typed} onType={setTyped} />
        {lowered === null ? <Waiting lowering={data.lowering} /> : <Lowering years={lowered} />}
        <Notice tone="info" icon="fingerprint" isInline>
          Para este cambio te pedimos que confirmes que sos vos.
        </Notice>
      </div>
    </FormDialog>
  );
};
