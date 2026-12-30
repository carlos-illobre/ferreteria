// CU-26 RF-RS-07 RF-RS-08 RF-RS-60: Comercio: how each business goes on the receipt and what the accountant fills in of it.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { canDo } from "@domain/Access/canDo";
import type { StoredBusiness } from "@modules/payslip/shared/payrollViews";
import {
  Button,
  Card,
  CardBody,
  Empty,
  Facts,
  Select,
  Stack,
  Toolbar,
} from "@modules/ui-kit/client/ui/index";
import type { BusinessDetail } from "@shared/payslips/types";
import { getBusiness, getPeople } from "./api";
import { AccountantCard } from "./components/AccountantCard";
import { BusinessForm } from "./components/BusinessForm";
import { BusinessLogo } from "./components/BusinessLogo";
import { PayrollScreen } from "./components/PayrollScreen";
import { monthText } from "./monthText";
import styles from "./Payslips.module.css";

interface Shown {
  businesses: StoredBusiness[];
  detail: BusinessDetail | null;
}
const nameOf = ({ tradeName, legalName }: StoredBusiness): string => tradeName ?? legalName;

const load = async (picked: string): Promise<Shown> => {
  const { businesses } = await getPeople();
  const id = picked || businesses[0]?.id;
  return { businesses, detail: id === undefined ? null : await getBusiness(id) };
};

const Data = ({
  business,
  reload,
  onEdit,
}: {
  business: StoredBusiness;
  reload: () => void;
  onEdit: () => void;
}) => (
  <Card title="Cómo sale en el recibo">
    <CardBody>
      <BusinessLogo business={business} reload={reload} />
      <Facts
        rows={[
          ["Nombre de fantasía", business.tradeName ?? "Sin nombre de fantasía"],
          ["Razón social", business.legalName],
          ["CUIT", business.taxId],
          ["Domicilio", business.address],
          ["Lugar de pago", business.paymentPlace ?? business.address],
          ["Primer mes acá", business.firstMonth === null ? "Sin completar" : monthText(business.firstMonth)],
          ["Convenio", "Empleados de Comercio, CCT 130/75"],
        ]}
      />
      {canDo("payroll.manage") && (
        <div class={styles.wrap}>
          <Button icon="pencil" onClick={onEdit}>
            Actualizar
          </Button>
        </div>
      )}
    </CardBody>
  </Card>
);

const Business = ({
  detail,
  reload,
  onEdit,
}: {
  detail: BusinessDetail;
  reload: () => void;
  onEdit: () => void;
}) => {
  const { business, settings, month } = detail;
  return (
    <div class={styles.cards}>
      <Data {...{ business, reload, onEdit }} />
      <AccountantCard owner={{ id: business.id, name: nameOf(business) }} {...{ settings, month, reload }} />
    </div>
  );
};

interface HeadProps extends Shown {
  onPick: (id: string) => void;
  onAdd: () => void;
}

const Head = ({ businesses, detail, onPick, onAdd }: HeadProps): JSX.Element => (
  <Toolbar>
    {detail && (
      <Select
        label="Comercio"
        value={detail.business.id}
        options={businesses.map((one) => ({ value: one.id, label: nameOf(one) }))}
        onChange={onPick}
      />
    )}
    {canDo("payroll.manage") && (
      <Button variant={detail ? "default" : "primary"} icon="plus" onClick={onAdd}>
        {detail ? "Agregar otro" : "Agregar el comercio"}
      </Button>
    )}
  </Toolbar>
);

const Businesses = ({
  onPick,
  reload,
  ...shown
}: Omit<HeadProps, "onAdd"> & { reload: () => void }): JSX.Element => {
  const { detail } = shown;
  // The business on its form; null, a new one.
  const [form, setForm] = useState<{ business: StoredBusiness | null } | null>(null);
  const saved = (id: string): void => (id === detail?.business.id ? reload() : onPick(id));
  return (
    <Stack isOneColumn>
      <Head {...shown} onPick={onPick} onAdd={() => setForm({ business: null })} />
      {detail ? (
        <Business {...{ detail, reload }} onEdit={() => setForm({ business: detail.business })} />
      ) : (
        <Empty icon="store" title="Todavía no hay ningún comercio" />
      )}
      {form && <BusinessForm business={form.business} onSaved={saved} onClose={() => setForm(null)} />}
    </Stack>
  );
};

export const BusinessScreen = (): JSX.Element => {
  const [picked, setPicked] = useState("");
  return (
    <PayrollScreen load={() => load(picked)} of={picked}>
      {(shown, reload) => <Businesses {...shown} onPick={setPicked} reload={reload} />}
    </PayrollScreen>
  );
};
