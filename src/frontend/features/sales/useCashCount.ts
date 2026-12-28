// CU-10 RF-VE-09 RF-GE-02
import { useState } from "preact/hooks";
import { formatThousands } from "@modules/es-ar/shared/formatThousands";
import { useNavigate } from "@lib/router/useNavigate";
import { saveOrRetry } from "@modules/ui-kit/client/ui/Toast/saveOrRetry";
import { useAfterDelay } from "@modules/ui-kit/client/ui/useAfterDelay/useAfterDelay";
import { expectedWith } from "@shared/sales/cashTotals";
import { countedMethods, type CashDifference } from "@shared/sales/types";
import type { PaymentMethodId } from "@shared/sell/types";
import { countedSample, saveClose } from "./api";
import { parseAmount } from "./parseAmount";
import type { SalesStore } from "./SalesContext";
import { useChange } from "./useChange";
import { useSales } from "./useSales";

export interface CashCount {
  expected: Record<PaymentMethodId, number>;
  counted: Record<PaymentMethodId, string>;
  differences: CashDifference[];
  isBusy: boolean;
  setCounted: (method: PaymentMethodId, value: string) => void;
  confirm: () => void;
}

const sampleOf = (expected: number, method: PaymentMethodId): string => {
  const sample = countedSample(expected, method === "cash");
  return sample === null ? "" : formatThousands(sample);
};

// RF-VE-09: the server closes it with what was counted; if that fails, the window stays and the notice offers
// «Reintentar», which closes it once it works (RF-GE-02).
const close = async (sales: SalesStore, counted: Record<PaymentMethodId, string>, onSee: () => void) => {
  const key = crypto.randomUUID();
  const body = {
    day: sales.day.value.date,
    counted: countedMethods.map((paymentMethod) => ({
      paymentMethod,
      amount: parseAmount(counted[paymentMethod] as string),
    })),
  };
  await saveOrRetry(
    async () => {
      const saved = await saveClose(body, key);
      sales.layer.value = null;
      sales.closeCash(saved, onSee);
    },
    { text: "No se pudo cerrar la caja", retriedText: "Caja cerrada" },
  );
};

// What was counted in each method, compared as it is typed with what was expected.
export const useCashCount = (): CashCount => {
  const sales = useSales();
  const navigate = useNavigate();
  const change = useChange();
  const { sales: list } = sales.day.value;
  const expected = Object.fromEntries(
    countedMethods.map((method) => [method, expectedWith(list, method, change)]),
  ) as CashCount["expected"];
  const [counted, setAll] = useState(() =>
    Object.fromEntries(countedMethods.map((method) => [method, sampleOf(expected[method], method)])),
  );
  const [isSaving, setSaving] = useState(false);
  const differences = countedMethods
    .map((paymentMethod) => ({
      paymentMethod,
      amount: parseAmount(counted[paymentMethod] as string) - expected[paymentMethod],
    }))
    .filter(({ amount }) => amount !== 0);
  const confirm = async (): Promise<void> => {
    if (isSaving) return;
    setSaving(true);
    await close(sales, counted as CashCount["counted"], () => navigate("/anomalies"));
    setSaving(false);
  };
  return {
    ...{ expected, counted: counted as CashCount["counted"], differences },
    isBusy: useAfterDelay(isSaving),
    setCounted: (method, value) => setAll({ ...counted, [method]: value }),
    confirm: () => void confirm(),
  };
};
