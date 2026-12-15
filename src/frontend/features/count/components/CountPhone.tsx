// CU-11 RF-IN-04 RF-IN-10
import type { JSX } from "preact";
import { ActionBar, Disclosure } from "@lib/ui/index";
import { ScanButton } from "@domain/BarcodeScanner/ScanButton";
import { useCount } from "../useCount";
import { CountedNumber } from "./CountedNumber";
import { Keypad } from "./Keypad";
import { PhoneFound } from "./PhoneFound";
import { PhoneProgress } from "./PhoneProgress";
import { SaveButton } from "./SaveButton";
import { TodayList } from "./TodayList";
import styles from "./CountPhone.module.css";

// The phone: the same as the computer in one column; scan and save always at hand in the bar.
export const CountPhone = (): JSX.Element => {
  const count = useCount();
  return (
    <div class={styles.stack}>
      <PhoneProgress />
      <PhoneFound />
      <CountedNumber />
      <Keypad />
      <Disclosure summary="Contados hoy" value={count.today.value.length}>
        <TodayList />
      </Disclosure>
      <ActionBar>
        <ScanButton onScan={() => (count.isScanning.value = true)} />
        <SaveButton />
      </ActionBar>
    </div>
  );
};
