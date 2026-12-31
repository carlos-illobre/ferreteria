// CU-26 RF-RS-09 RF-RS-59 RF-RS-61: Empleados: who works, what each one is paid in hand and what they cost.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { canDo } from "@domain/Access/canDo";
import { hasWords } from "@modules/es-ar/shared/hasWords";
import { ActionBar, Button, Empty, SearchField, Stack, useViewport } from "@modules/ui-kit/client/ui/index";
import text from "@modules/ui-kit/client/theme/text.module.css";
import type { PeopleData } from "@shared/payslips/types";
import { getPending, getPeople } from "./api";
import { EmployeeForm } from "./components/EmployeeForm";
import { EmployeeRows } from "./components/EmployeeRows";
import { MissingNotice } from "./components/MissingNotice";
import { PayrollScreen } from "./components/PayrollScreen";
import styles from "./Payslips.module.css";

const load = async (): Promise<PeopleData & { pending: number }> => {
  const [people, pending] = await Promise.all([getPeople(), getPending()]);
  return { ...people, pending: pending.length };
};

interface NobodyProps {
  isShown: boolean;
  hasBusiness: boolean;
  query: string;
}

const Nobody = ({ isShown, hasBusiness, query }: NobodyProps): JSX.Element | null => {
  if (!isShown) return null;
  if (query) return <Empty icon="search-x" title="No hay nadie con ese nombre" />;
  return (
    <Empty icon="users" title="Todavía no hay empleados">
      {!hasBusiness && <div class={text.quiet}>Primero hay que cargar el comercio.</div>}
    </Empty>
  );
};

interface BarProps {
  query: string;
  onSearch: (query: string) => void;
  // Null when nobody can be added: without the permission, or without a business.
  onAdd: (() => void) | null;
}

const Bar = ({ query, onSearch, onAdd }: BarProps): JSX.Element => (
  <div class={styles.bar}>
    <SearchField
      size="lg"
      class={styles.grow}
      value={query}
      placeholder="Buscá un empleado"
      data-main-box
      onInput={onSearch}
    />
    {onAdd && (
      <Button variant="primary" size="lg" icon="user-plus" onClick={onAdd}>
        Agregar un empleado
      </Button>
    )}
  </div>
);

const PhoneBar = ({ query, onSearch, onAdd }: BarProps): JSX.Element => (
  <ActionBar>
    <SearchField size="lg" class={styles.grow} value={query} placeholder="Buscá" onInput={onSearch} />
    {onAdd && (
      <Button variant="primary" size="lg" onClick={onAdd}>
        Agregar
      </Button>
    )}
  </ActionBar>
);

const canAdd = (businesses: readonly unknown[]): boolean => canDo("payroll.manage") && businesses.length > 0;

interface EmployeesProps {
  data: Awaited<ReturnType<typeof load>>;
  reload: () => void;
}

const Employees = ({ data, reload }: EmployeesProps): JSX.Element => {
  const isPhone = useViewport().isPhone.value;
  const [query, setQuery] = useState("");
  const [isAdding, setAdding] = useState(false);
  const { employees, businesses, pending } = data;
  const found = employees.filter(({ name }) => hasWords(name, query));
  const bar = { query, onSearch: setQuery, onAdd: canAdd(businesses) ? () => setAdding(true) : null };
  return (
    <Stack isOneColumn>
      <MissingNotice count={pending} />
      {!isPhone && <Bar {...bar} />}
      <EmployeeRows employees={found} />
      <Nobody isShown={found.length === 0} hasBusiness={businesses.length > 0} query={query} />
      {isPhone && <PhoneBar {...bar} />}
      {isAdding && (
        <EmployeeForm employee={null} {...{ businesses, reload }} onClose={() => setAdding(false)} />
      )}
    </Stack>
  );
};

export const EmployeesScreen = (): JSX.Element => (
  <PayrollScreen load={load}>{(data, reload) => <Employees data={data} reload={reload} />}</PayrollScreen>
);
