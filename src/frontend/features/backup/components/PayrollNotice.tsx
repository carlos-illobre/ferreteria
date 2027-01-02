// RF-RS-50: the copies carry the salary receipts, so that Google account needs its second step.
import type { JSX } from "preact";
import { Notice } from "@modules/ui-kit/client/ui/index";
import { isPayrollOpen } from "@shared/roles/isPayrollOpen";
import { useBackup } from "../useBackup";

export const PayrollNotice = (): JSX.Element | null =>
  useBackup().data.value.connection === "connected" && isPayrollOpen() ? (
    <Notice isInline icon="shield-check">
      Las copias llevan los recibos de sueldo. Tené activada la verificación en dos pasos en cada cuenta de
      Google.
    </Notice>
  ) : null;
