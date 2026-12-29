// RF-RS-16 RF-RS-26: a line of a receipt: its name, and where its amount comes from or why it was corrected.
import type { JSX } from "preact";
import type { ReceiptLine } from "@modules/payslip/shared/receiptViews";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Icon, RowName } from "@modules/ui-kit/client/ui/index";
import { formatCents } from "../formatCents";
import styles from "../Payslips.module.css";

export interface LineProps {
  line: ReceiptLine;
  // Of its correction, if there is one.
  reason: string | undefined;
  onOpen: (() => void) | undefined;
}

export interface ReceiptLineNameProps extends LineProps {
  // On the phone the unit and the base go under it, and the whole item is the button.
  hasBase?: boolean;
}

const Title = ({ line: { name }, onOpen, hasBase }: ReceiptLineNameProps): JSX.Element =>
  onOpen && !hasBase ? <RowName>{name}</RowName> : <>{name}</>;

export const ReceiptLineName = (props: ReceiptLineNameProps): JSX.Element => {
  const { line, reason, hasBase } = props;
  return (
    <span class={styles.two}>
      <span class={`${text.row} ${styles.wrap}`}>
        <Title {...props} />
        {reason !== undefined && <Icon name="pencil" size="s" />}
      </span>
      <span class={text.quieter}>{reason === undefined ? line.how : `Corregido: ${reason}`}</span>
      {hasBase && (
        <span class={`${text.quieter} ${text.num}`}>{`${line.unit} · base ${formatCents(line.base)}`}</span>
      )}
    </span>
  );
};
