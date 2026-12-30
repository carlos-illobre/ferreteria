// CU-26 RF-RS-60 RF-RS-62: «Lo que completa el contador» of an employee, a business or the agreement: each datum with what it says, whether
// it is confirmed, and its button.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import type { SettingView } from "@modules/payslip/shared/payrollViews";
import { Button, Card, Pill, Setting } from "@modules/ui-kit/client/ui/index";
import type { DatumAsk } from "../datumAsk";
import { datumState } from "../datumState";
import { datumTexts } from "../datumTexts";
import { quickDatum } from "../quickDatum";
import { useQuickAnswers } from "../useQuickAnswers";
import { DatumDialog } from "./DatumDialog";
import { QuickLine } from "./QuickLine";
import { StatePill } from "./StatePill";
import styles from "../Payslips.module.css";

export interface AccountantCardProps {
  owner: { id: string; name: string };
  settings: readonly SettingView[];
  month: string;
  reload: () => void;
  // What a datum says, if the owner adds something to it.
  sayOf?: (view: SettingView) => string;
}

const plainly = (view: SettingView): string => datumTexts[view.setting].say(view);

interface RowProps {
  view: SettingView;
  sayOf: (view: SettingView) => string;
  onOpen: () => void;
}

const Row = ({ view, sayOf, onOpen }: RowProps): JSX.Element => {
  const { isOpen, isEmpty, button } = datumState(view);
  const { name, empty } = datumTexts[view.setting];
  return (
    <Setting
      name={
        <span class={styles.wrap}>
          {name}
          {isOpen && <StatePill state={view.state} />}
        </span>
      }
      detail={isEmpty ? empty : sayOf(view)}
      control={
        <Button size="sm" class={styles.same} onClick={onOpen}>
          {button}
        </Button>
      }
    />
  );
};

export const AccountantCard = (props: AccountantCardProps): JSX.Element => {
  const { owner, settings, month, reload, sayOf = plainly } = props;
  const [ask, setAsk] = useState<DatumAsk | null>(null);
  const answers = useQuickAnswers(reload);
  const askOf = (view: SettingView) => ({ ownerId: owner.id, ownerName: owner.name, ...view });
  const isWhole = settings.every((view) => !datumState(view).isOpen);
  const confirmed = (
    <Pill size="sm" tone="success" icon="circle-check">
      Confirmado
    </Pill>
  );
  return (
    <Card title="Lo que completa el contador" help={isWhole && confirmed}>
      <div class={styles.data}>
        {settings.map((view) => {
          const quick = quickDatum(view.setting);
          const open = (): void => setAsk(askOf(view));
          return quick ? (
            <QuickLine
              key={view.setting}
              ask={{ ...askOf(view), month }}
              {...{ quick, answers }}
              onOpen={open}
            />
          ) : (
            <Row key={view.setting} view={view} sayOf={sayOf} onOpen={open} />
          );
        })}
      </div>
      {ask && <DatumDialog {...{ ask, month, reload }} onClose={() => setAsk(null)} />}
    </Card>
  );
};
