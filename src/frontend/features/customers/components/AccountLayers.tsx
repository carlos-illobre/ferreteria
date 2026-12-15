// CU-14 RF-CC-01 RF-CC-03 RF-CC-04 RF-CC-05
import type { JSX } from "preact";
import { Button, Overlay, useViewport } from "@lib/ui/index";
import { CustomerForm } from "@domain/CustomerForm/CustomerForm";
import { useAccount } from "../useAccount";
import { fieldsOf } from "../accountText";
import { LineFormula } from "./LineFormula";
import { PayButton } from "./PaySide";
import { PayForm } from "./PayForm";
import styles from "./CustomerPhone.module.css";

const EditForm = (): JSX.Element => {
  const store = useAccount();
  return (
    <CustomerForm
      title="Editar el cliente"
      value={fieldsOf(store.account.value.customer)}
      onSave={store.saveDetails}
      onClose={() => (store.isEditing.value = false)}
    />
  );
};

// The phone: a line's calculation in a sheet (the computer unfolds it under its row).
const FormulaSheet = ({ index }: { index: number }): JSX.Element | null => {
  const store = useAccount();
  const line = store.account.value.lines[index];
  const product = store.products.find(({ id }) => id === line?.productId);
  if (!line || !product) return null;
  const close = (): void => void (store.openLine.value = null);
  return (
    <Overlay
      title="Cuánto debe por esto"
      icon="calculator"
      subtitle={`${product.name} · llevado el ${line.date}`}
      foot={
        <Button variant="soft" isBlock onClick={close}>
          Cerrar
        </Button>
      }
      onClose={close}
    >
      <LineFormula line={line} product={product} />
    </Overlay>
  );
};

// The phone: charging in a sheet, from the bar's «Cobrar» (the computer has it beside the list).
const PaySheet = (): JSX.Element => {
  const store = useAccount();
  return (
    <Overlay
      title="Cobrar"
      foot={<PayButton hasIcon={false} />}
      onClose={() => (store.isPaying.value = false)}
    >
      <div class={styles.stack}>
        <PayForm />
      </div>
    </Overlay>
  );
};

const PhoneLayers = (): JSX.Element => {
  const store = useAccount();
  const line = store.openLine.value;
  return (
    <>
      {line !== null && <FormulaSheet index={line} />}
      {store.isPaying.value && <PaySheet />}
    </>
  );
};

// What Cliente opens over the screen: the customer's form, and on the phone a line's calculation and charging.
export const AccountLayers = (): JSX.Element => (
  <>
    {useAccount().isEditing.value && <EditForm />}
    {useViewport().isPhone.value && <PhoneLayers />}
  </>
);
