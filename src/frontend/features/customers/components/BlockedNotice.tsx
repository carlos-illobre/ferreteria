// CU-14 RF-CC-06 RF-US-22
import type { JSX } from "preact";
import { Notice } from "@modules/ui-kit/client/ui/index";
import { useAccount } from "../useAccount";

// RF-CC-06: a blocked customer, said above their account to anyone who opens it, may they charge or not.
export const BlockedNotice = (): JSX.Element | null => {
  const account = useAccount().account.value;
  if (!account.customer.isBlocked) return null;
  return (
    <Notice tone="error" icon="ban" isInline iconSize="m">
      {`Bloqueado desde el ${account.blockedSince ?? ""}: no puede llevar más a cuenta.`}
    </Notice>
  );
};
