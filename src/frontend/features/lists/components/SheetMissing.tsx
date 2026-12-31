// CU-27 RF-VP-29: a sheet that cannot be seen, and why.
import type { JSX } from "preact";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Empty } from "@modules/ui-kit/client/ui/index";
import type { MissingSheet } from "../loadSheet";

const texts: Record<MissingSheet, [title: string, detail: string]> = {
  sheet_not_found: [
    "Esa planilla ya no está",
    "La reemplazó una más nueva. Volvé a Planillas y tocá su nombre.",
  ],
  sheet_unreadable: ["No se pudo abrir la planilla", "Está dañada o es demasiado grande para verla acá."],
};

export const SheetMissing = ({ reason }: { reason: MissingSheet }): JSX.Element => {
  const [title, detail] = texts[reason];
  return (
    <Empty icon="file-question" title={title}>
      <div class={text.quiet}>{detail}</div>
    </Empty>
  );
};
