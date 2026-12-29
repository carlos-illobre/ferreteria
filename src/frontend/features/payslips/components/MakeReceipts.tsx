// CU-26 RF-RS-13: «Hacer los de diciembre». With more than one month waiting (somebody loaded late), it asks which.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { countText } from "@modules/es-ar/shared/countText";
import { monthName } from "@modules/payslip/shared/monthName";
import { Button, useViewport } from "@modules/ui-kit/client/ui/index";
import type { ReceiptsData } from "@shared/payslips/types";
import { makeReceipts } from "../api";
import { monthWords } from "../monthWords";
import { savePayroll } from "../savePayroll";
import { OptionList } from "./OptionList";
import { SaveDialog } from "./SaveDialog";

export interface MakeReceiptsProps {
  toMake: ReceiptsData["toMake"];
  reload: () => void;
}

const MonthDialog = ({
  toMake,
  onMake,
  onClose,
}: Pick<MakeReceiptsProps, "toMake"> & { onMake: (month: string) => void; onClose: () => void }) => {
  const [picked, setPicked] = useState(String(toMake[0]?.month));
  const options = toMake.map(({ month, count }) => ({
    ...{ id: month, name: monthWords(month), detail: `Falta el de ${countText(count, "empleado")}` },
  }));
  return (
    <SaveDialog
      {...{ title: "¿De qué mes?", icon: "calendar", saveText: "Hacer", onClose }}
      onSave={() => onMake(picked)}
    >
      <OptionList label="Mes" options={options} picked={picked} onPick={setPicked} />
    </SaveDialog>
  );
};

export const MakeReceipts = ({ toMake, reload }: MakeReceiptsProps): JSX.Element | null => {
  const isPhone = useViewport().isPhone.value;
  const [isAsking, setAsking] = useState(false);
  const [first, second] = toMake;
  if (!first) return null;
  const make = (month: string): void =>
    void savePayroll((key) => makeReceipts({ month }, key), {
      ...{
        failed: "No se pudieron hacer los recibos",
        saved: `Se hicieron los de ${monthName(month)}`,
        reload,
      },
    });
  return (
    <>
      <Button
        {...{ variant: "primary", size: "lg", icon: isPhone ? undefined : "plus" }}
        onClick={() => (second ? setAsking(true) : make(first.month))}
      >
        {second ? "Hacer recibos" : `Hacer los de ${monthName(first.month)}`}
      </Button>
      {isAsking && <MonthDialog {...{ toMake, onMake: make }} onClose={() => setAsking(false)} />}
    </>
  );
};
