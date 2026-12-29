// CU-26 RF-RS-47: a screen of Recibos de sueldo: its data, read again after each change, with the amounts hidden when the section
// opens.
import type { JSX } from "preact";
import { useLayoutEffect, useState } from "preact/hooks";
import { useLoaded } from "@modules/ui-kit/client/store/useLoaded";
import { MoreBelow } from "@modules/ui-kit/client/ui/index";
import styles from "../Payslips.module.css";
import { sectionPrivacy } from "../sectionPrivacy";

export interface PayrollScreenProps<T> {
  load: () => Promise<T>;
  // What the data are of: another one loads its own.
  of?: string;
  children: (data: T, reload: () => void) => JSX.Element;
}

export const PayrollScreen = <T,>({ load, of = "", children }: PayrollScreenProps<T>): JSX.Element | null => {
  const [round, setRound] = useState(0);
  const data = useLoaded(load, [of, round], { isBeforePaint: true });
  useLayoutEffect(() => {
    sectionPrivacy.enter();
    return () => sectionPrivacy.leave(location.pathname);
  }, []);
  if (data === undefined) return null;
  return (
    <>
      <div class={styles.page}>{children(data, () => setRound((at) => at + 1))}</div>
      <MoreBelow over="page" />
    </>
  );
};
