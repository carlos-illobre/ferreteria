// CU-26 RF-RS-31: whom to tell that a receipt already sent is no longer good: when it is voided, and after.
import type { JSX } from "preact";
import { Notice } from "@modules/ui-kit/client/ui/index";
import type { ReceiptData } from "@shared/payslips/types";
import { warnTexts } from "../mailTexts";

export const WarnMailed = ({ mail }: Pick<ReceiptData, "mail">): JSX.Element => (
  <>
    {warnTexts(mail?.sent ?? []).map((text) => (
      <Notice key={text} tone="urgent" icon="mail" isInline>
        {text}
      </Notice>
    ))}
  </>
);
