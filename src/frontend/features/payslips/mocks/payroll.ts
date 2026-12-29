// The invented businesses, people and pay scale of the mocks (CU-26), kept while the page is open. Everything the accountant fills in
// is confirmed; the sums are the module's own.
import { agreementId } from "@modules/payslip/shared/agreementId";
import { allRows } from "@modules/payslip/shared/settledFixtures";
import type { StoredBusiness, StoredEmployee } from "@modules/payslip/shared/payrollViews";
import { factoryScale } from "@modules/payslip/shared/scaleContent";
import type { PayrollRecord, ScaleRow, SettingRow } from "@modules/payslip/shared/settledRows";
import { type Contents, type OwnerKind, type SettingId, settings } from "@modules/payslip/shared/settings";

export const month = "2026-12";

const rowsOf = (owner: OwnerKind, changes: Partial<Contents> = {}): SettingRow[] => {
  const kept = allRows.filter(({ setting }) => settings[setting].owner === owner && !(setting in changes));
  const changed = Object.entries(changes).map(([setting, content]) => ({
    ...{ setting: setting as SettingId, version: 1, from: month, until: null, source: "", content },
  }));
  return [...kept, ...changed];
};

const business = {
  ...{ legalName: "Comercio de Prueba S.R.L.", tradeName: "El Tornillo Contento", taxId: "30-00000001-5" },
  address: "Calle Inventada 123, Ciudad de Ejemplo, Buenos Aires",
  paymentPlace: "Acreditación en cuenta sueldo, Banco de Prueba",
  firstMonth: "2026-10",
};
const person = (id: string, name: string, more: Partial<StoredEmployee>): StoredEmployee => ({
  ...{
    id,
    version: 1,
    businessId: "shop",
    file: "",
    name,
    taxId: "",
    startedOn: "",
    leftOn: null,
    email: null,
  },
  ...more,
});

export const payroll: {
  businesses: StoredBusiness[];
  employees: StoredEmployee[];
  rows: Map<string, SettingRow[]>;
  scales: (ScaleRow & { savedAt: string })[];
  logos: Map<string, string>;
} = {
  businesses: [{ id: "shop", version: 1, hasLogo: true, ...business }],
  employees: [
    person("ana", "Ejemplo, Ana", {
      ...{ file: "001", taxId: "27-00000001-4", startedOn: "2021-12-01", email: "empleado1@ejemplo.com" },
    }),
    person("bruno", "Ejemplo, Bruno", {
      ...{ file: "002", taxId: "20-00000002-8", startedOn: "2024-03-15", email: "empleado2@ejemplo.com" },
    }),
    person("carla", "Ejemplo, Carla", {
      ...{ file: "003", taxId: "27-00000003-0", startedOn: "2016-08-01", email: "empleado3@ejemplo.com" },
    }),
  ],
  rows: new Map([
    ["shop", rowsOf("business")],
    [agreementId, rowsOf("agreement")],
    ["ana", rowsOf("employee")],
    [
      "bruno",
      rowsOf("employee", {
        ...{ seniorityFrom: "2024-03-15", agreedPay: { as: "net", cents: 190_000_000 } },
        agreedKind: { kind: "onAccount" },
      }),
    ],
    [
      "carla",
      rowsOf("employee", {
        ...{ seniorityFrom: "2016-08-01", category: "officeA", hours: { hours: 24, fullWeek: 48 } },
      }),
    ],
  ]),
  scales: [{ version: 1, content: factoryScale, savedAt: "2026-11-03T15:00:00.000Z" }],
  logos: new Map(),
};

export const recordOf = (employee: StoredEmployee): PayrollRecord => ({
  employee,
  staff: { people: payroll.employees, openFrom: null },
  rows: [employee.id, employee.businessId, agreementId].flatMap((id) => payroll.rows.get(id) ?? []),
  scales: payroll.scales,
});
