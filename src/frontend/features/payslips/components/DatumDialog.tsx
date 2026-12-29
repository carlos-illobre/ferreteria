// CU-26 RF-RS-56 RF-RS-57 RF-RS-60 RF-RS-63: the window of a datum the accountant fills in or changes: the category from the
// agreement's list, what the pay on top is, or its fields.
import type { JSX } from "preact";
import type { SaveSetting } from "@shared/payslips/types";
import { saveSetting } from "../api";
import type { DatumAnswer, DatumAsk } from "../datumAsk";
import { datumTexts } from "../datumTexts";
import { savePayroll } from "../savePayroll";
import { AgreedKindDialog } from "./AgreedKindDialog";
import { CategoryDialog } from "./CategoryDialog";
import { FieldsDialog } from "./FieldsDialog";

export interface DatumDialogProps {
  ask: DatumAsk;
  month: string;
  reload: () => void;
  onClose: () => void;
}

export interface AskProps {
  ask: DatumAsk;
  month: string;
  onAnswer: (answer: DatumAnswer) => void;
  onClose: () => void;
}

const dialogs = new Map([
  ["category", CategoryDialog],
  ["agreedKind", AgreedKindDialog],
]);

export const DatumDialog = ({ ask, month, reload, onClose }: DatumDialogProps): JSX.Element => {
  const { ownerId, setting, version } = ask;
  const { name } = datumTexts[setting];
  const save = (answer: DatumAnswer): void => {
    // The server checks it as the datum's own.
    const change = { ownerId, setting, seen: version, ...answer } as SaveSetting;
    void savePayroll((key) => saveSetting(change, key), {
      ...{ failed: `No se pudo guardar «${name}»`, saved: `Se guardó «${name}»`, reload },
    });
  };
  const Dialog = dialogs.get(setting) ?? FieldsDialog;
  return <Dialog ask={ask} month={month} onAnswer={save} onClose={onClose} />;
};
