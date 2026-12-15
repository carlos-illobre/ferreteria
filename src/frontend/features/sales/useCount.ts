// CU-10 RF-VE-09
import { useState } from "preact/hooks";
import { formatThousands } from "@lib/format/formatThousands";
import { useNavigate } from "@lib/router/useNavigate";
import { useAfterDelay } from "@lib/ui/index";
import { expectedWith } from "@shared/sales/cashTotals";
import { countedMethods, type CashDifference } from "@shared/sales/types";
import type { PaymentMethodId } from "@shared/sell/types";
import { countedSample, saveClose } from "./api";
import { parseAmount } from "./parseAmount";
import { closeCash } from "./salesActions";
import { useChange } from "./useChange";
import { useSales } from "./useSales";

export interface Count {
  expected: Record<PaymentMethodId, number>;
  counted: Record<PaymentMethodId, string>;
  differences: CashDifference[];
  isBusy: boolean;
  setCounted: (method: PaymentMethodId, value: string) => void;
  confirm: () => void;
}

// What was counted in each method, compared as it is typed with what was expected.
export const useCount = (): Count => {
  const sales = useSales();
  const navigate = useNavigate();
  const change = useChange();
  const { sales: list } = sales.day.value;
  const expected = Object.fromEntries(
    countedMethods.map((method) => [method, expectedWith(list, method, change)]),
  ) as Count["expected"];
  const [counted, setAll] = useState(() =>
    Object.fromEntries(
      countedMethods.map((method) => [
        method,
        formatThousands(countedSample(expected[method], method === "cash")),
      ]),
    ),
  );
  const [isSaving, setSaving] = useState(false);
  const differences = countedMethods
    .map((paymentMethod) => ({
      paymentMethod,
      amount: parseAmount(counted[paymentMethod] ?? "") - expected[paymentMethod],
    }))
    .filter(({ amount }) => amount !== 0);
  const confirm = async (): Promise<void> => {
    setSaving(true);
    await saveClose();
    sales.layer.value = null;
    closeCash(sales, differences, () => navigate("/anomalies"));
  };
  return {
    ...{ expected, counted: counted as Count["counted"], differences },
    isBusy: useAfterDelay(isSaving),
    setCounted: (method, value) => setAll({ ...counted, [method]: value }),
    confirm: () => void confirm(),
  };
};
