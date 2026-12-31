// RF-RS-67 RF-RS-46: «Vincular su celular», for whoever may issue: where the employee is, or where a receipt cannot be sent without it.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { canDo } from "@domain/Access/canDo";
import { Button } from "@modules/ui-kit/client/ui/index";
import { LinkPhoneDialog, type LinkPhoneProps } from "./LinkPhoneDialog";

export const LinkPhoneAction = (props: Omit<LinkPhoneProps, "onClose">): JSX.Element | null => {
  const [isAsking, setAsking] = useState(false);
  if (!canDo("payroll.issue")) return null;
  return (
    <>
      <Button size="sm" icon="smartphone" onClick={() => setAsking(true)}>
        Vincular su celular
      </Button>
      {isAsking && <LinkPhoneDialog {...props} onClose={() => setAsking(false)} />}
    </>
  );
};
