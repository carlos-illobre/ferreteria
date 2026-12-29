// CU-14 RF-CC-03
import type { JSX } from "preact";
import { useLayoutEffect } from "preact/hooks";
import { Notice } from "@modules/ui-kit/client/ui/index";
import { debtChangedText } from "../debtChangedText";
import { useAccount } from "../useAccount";

// What is owed went down since the payment was written: nothing was charged. Once seen, the notice that stayed goes.
export const DebtChangedNotice = (): JSX.Element | null => {
  const store = useAccount();
  const changed = store.debtChanged.value;
  useLayoutEffect(() => changed?.onSeen?.(), [changed]);
  const text = debtChangedText(store);
  return text === null ? null : (
    <Notice tone="urgent" icon="triangle-alert" iconSize="m" isInline>
      {text.replaceAll("$ ", "$\u00a0")}
    </Notice>
  );
};
